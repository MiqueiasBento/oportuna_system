import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { AppError } from '../../middlewares/AppError.js';
import { autenticar, exigirPapel } from '../../middlewares/autenticacao.js';
import { Area } from '../../models/Area.js';
import { Oportunidade } from '../../models/Oportunidade.js';
import { Programa } from '../../models/Programa.js';
import { Usuario } from '../../models/Usuario.js';
import { notificarNovaOportunidade } from '../../services/notificacoes.js';
import { fimDoDiaEmFortaleza } from '../../utils/datas.js';

export const oportunidadesRouter = Router();
export const catalogoRouter = Router();
export const minhasOportunidadesRouter = Router();

const id = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Identificador inválido');
const entradaSchema = z.object({
  titulo: z.string().trim().min(1),
  descricao: z.string().trim().min(1),
  requisitos: z.string().trim().optional(),
  cargaHorariaSemanal: z.number().int().positive(),
  programaId: id,
  edicao: z.number().int().min(2000).optional(),
  modalidade: z.enum(['REMUNERADA', 'VOLUNTARIA']),
  valorBolsa: z.number().positive().nullable().optional(),
  vagasTotal: z.number().int().min(1),
  prazo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  contatoEmail: z.email().refine((email) => email.toLowerCase().endsWith('@ufc.br'), 'Use e-mail institucional @ufc.br'),
  editalUrl: z.url().nullable().optional(),
  orientador: z.object({ nome: z.string().trim().min(1), departamento: z.string().trim().min(1) }).optional(),
  areaIds: z.array(id).min(1),
}).strict();
type Entrada = z.infer<typeof entradaSchema>;

function validar<T>(schema: z.ZodType<T>, entrada: unknown): T {
  const resultado = schema.safeParse(entrada);
  if (!resultado.success) throw new AppError(400, 'Dados inválidos', resultado.error.issues.map((item) => ({
    campo: item.path.join('.'), mensagem: item.message,
  })));
  return resultado.data;
}

function idValido(valor: string): string {
  return validar(id, valor);
}

async function preparar(dados: Entrada) {
  const programa = await Programa.findById(dados.programaId);
  if (!programa || !programa.ativo) throw new AppError(400, 'Programa indisponível');
  const areaIds = [...new Set(dados.areaIds.map((area) => area.toLowerCase()))];
  if (await Area.countDocuments({ _id: { $in: areaIds } }) !== areaIds.length) {
    throw new AppError(400, 'Uma ou mais áreas são inválidas');
  }
  if (dados.modalidade === 'REMUNERADA' && !(dados.valorBolsa && dados.valorBolsa > 0)) {
    throw new AppError(400, 'Informe o valor mensal da bolsa');
  }
  if (dados.modalidade === 'VOLUNTARIA' && dados.valorBolsa != null) {
    throw new AppError(400, 'Oportunidade voluntária não pode ter valor de bolsa');
  }
  if (programa.exigeEdital && !dados.editalUrl) throw new AppError(400, 'Este programa exige o link do edital');
  const prazo = fimDoDiaEmFortaleza(dados.prazo);
  if (!prazo || prazo <= new Date()) throw new AppError(400, 'Informe um prazo futuro válido');
  return { programa: { id: programa._id, nome: programa.nome, categoria: programa.categoria },
    areaIds: areaIds.map((area) => new mongoose.Types.ObjectId(area)), prazo,
    valorBolsa: dados.modalidade === 'REMUNERADA' ? dados.valorBolsa! : undefined,
    editalUrl: dados.editalUrl || undefined };
}

async function oportunidadeDoDono(idOportunidade: string, usuarioId: string) {
  const oportunidade = await Oportunidade.findById(idValido(idOportunidade));
  if (!oportunidade) throw new AppError(404, 'Oportunidade não encontrada');
  if (String(oportunidade.publicadorId) !== usuarioId) throw new AppError(403, 'Acesso não permitido');
  return oportunidade;
}

catalogoRouter.get('/programas', async (_req, res) => {
  res.json(await Programa.find({ ativo: true }).sort({ nome: 1 }));
});
catalogoRouter.get('/areas', async (_req, res) => {
  res.json(await Area.find().sort({ nome: 1 }));
});

minhasOportunidadesRouter.get('/', autenticar, exigirPapel('PUBLICADOR'), async (req, res) => {
  res.json(await Oportunidade.find({ publicadorId: req.usuario!.id }).sort({ criadoEm: -1 }));
});

oportunidadesRouter.get('/', async (req, res) => {
  const filtros = validar(z.object({
    categoria: z.enum(['PESQUISA', 'EXTENSAO', 'ENSINO', 'OUTRO']).optional(),
    programa: id.optional(),
    modalidade: z.enum(['REMUNERADA', 'VOLUNTARIA']).optional(),
    area: id.optional(),
    edicao: z.coerce.number().int().min(2000).optional(),
    q: z.string().trim().min(1).optional(),
    ordem: z.enum(['recentes', 'prazo']).optional(),
  }).strict(), req.query);
  const anoAtual = Number(new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: 'America/Fortaleza' }).format(new Date()));
  const consulta: Record<string, unknown> = { status: 'ABERTA', prazo: { $gte: new Date() },
    edicao: filtros.edicao ?? anoAtual };
  if (filtros.categoria) consulta['programa.categoria'] = filtros.categoria;
  if (filtros.programa) consulta['programa.id'] = filtros.programa;
  if (filtros.modalidade) consulta.modalidade = filtros.modalidade;
  if (filtros.area) consulta.areaIds = filtros.area;
  if (filtros.q) consulta.$text = { $search: filtros.q };
  const ordem: Record<string, mongoose.SortOrder> = filtros.ordem === 'prazo' ? { prazo: 1, criadoEm: -1 } : { criadoEm: -1 };
  res.json(await Oportunidade.find(consulta as any).sort(ordem));
});

oportunidadesRouter.get('/:id', async (req, res) => {
  const oportunidade = await Oportunidade.findById(idValido(req.params.id as string));
  if (!oportunidade) throw new AppError(404, 'Oportunidade não encontrada');
  res.json(oportunidade);
});

oportunidadesRouter.post('/', autenticar, exigirPapel('PUBLICADOR'), async (req, res) => {
  const dados = validar(entradaSchema, req.body);
  const complemento = await preparar(dados);
  const publicador = await Usuario.findById(req.usuario!.id);
  if (!publicador) throw new AppError(401, 'Usuário não encontrado');
  const orientador = dados.orientador ?? { nome: publicador.nome, departamento: publicador.departamento };
  const oportunidade = await Oportunidade.create({ ...dados, ...complemento, orientador,
    edicao: dados.edicao ?? Number(new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: 'America/Fortaleza' }).format(new Date())), publicadorId: req.usuario!.id });
  try {
    await notificarNovaOportunidade(oportunidade);
  } catch (erro) {
    console.error('Falha ao notificar nova oportunidade:', erro);
  }
  res.status(201).json(oportunidade);
});

oportunidadesRouter.put('/:id', autenticar, exigirPapel('PUBLICADOR'), async (req, res) => {
  const oportunidade = await oportunidadeDoDono(req.params.id as string, req.usuario!.id);
  if (oportunidade.status === 'ENCERRADA') throw new AppError(409, 'Oportunidade encerrada não pode ser editada');
  const dados = validar(entradaSchema, req.body);
  if (dados.vagasTotal < oportunidade.vagasPreenchidas) {
    throw new AppError(400, 'Vagas totais não podem ser menores que as preenchidas');
  }
  const complemento = await preparar(dados);
  const { programaId: _programaId, ...campos } = dados;
  const atualizacao = { ...campos, ...complemento, edicao: dados.edicao ?? oportunidade.edicao,
    orientador: dados.orientador ?? oportunidade.orientador };
  oportunidade.set(atualizacao);
  await oportunidade.validate();
  const atualizada = await Oportunidade.findOneAndUpdate(
    { _id: oportunidade._id, publicadorId: req.usuario!.id, status: 'ABERTA',
      vagasPreenchidas: { $lte: dados.vagasTotal } },
    { $set: atualizacao, $unset: { ...(atualizacao.valorBolsa == null ? { valorBolsa: 1 } : {}),
      ...(atualizacao.editalUrl == null ? { editalUrl: 1 } : {}) } },
    { returnDocument: 'after' },
  );
  if (!atualizada) throw new AppError(409, 'Oportunidade mudou durante a edição');
  res.json(atualizada);
});

oportunidadesRouter.patch('/:id/encerrar', autenticar, exigirPapel('PUBLICADOR'), async (req, res) => {
  const oportunidade = await oportunidadeDoDono(req.params.id as string, req.usuario!.id);
  if (oportunidade.status === 'ENCERRADA') throw new AppError(409, 'Oportunidade já encerrada');
  const encerrada = await Oportunidade.findOneAndUpdate(
    { _id: oportunidade._id, status: 'ABERTA' }, { $set: { status: 'ENCERRADA' } }, { returnDocument: 'after' },
  );
  if (!encerrada) throw new AppError(409, 'Oportunidade já encerrada');
  res.json(encerrada);
});

import mongoose from 'mongoose';
import { z } from 'zod';
import { AppError } from '../../middlewares/AppError.js';
import { Area } from '../../models/Area.js';
import { Oportunidade } from '../../models/Oportunidade.js';
import { Programa } from '../../models/Programa.js';
import { Usuario } from '../../models/Usuario.js';
import { notificarNovaOportunidade } from '../../services/notificacoes.js';
import { fimDoDiaEmFortaleza } from '../../utils/datas.js';
import { idSchema, idValido, validar } from '../../utils/validacao.js';

const entradaSchema = z.object({
  titulo: z.string().trim().min(1),
  descricao: z.string().trim().min(1),
  requisitos: z.string().trim().optional(),
  cargaHorariaSemanal: z.number().int().positive(),
  programaId: idSchema,
  edicao: z.number().int().min(2000).optional(),
  modalidade: z.enum(['REMUNERADA', 'VOLUNTARIA']),
  valorBolsa: z.number().positive().nullable().optional(),
  vagasTotal: z.number().int().min(1),
  prazo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  contatoEmail: z.email().refine((email) => email.toLowerCase().endsWith('@ufc.br'), 'Use e-mail institucional @ufc.br'),
  editalUrl: z.url().nullable().optional(),
  orientador: z.object({ nome: z.string().trim().min(1), departamento: z.string().trim().min(1) }).optional(),
  areaIds: z.array(idSchema).min(1),
}).strict();
type Entrada = z.infer<typeof entradaSchema>;

const filtrosSchema = z.object({
  categoria: z.enum(['PESQUISA', 'EXTENSAO', 'ENSINO', 'OUTRO']).optional(),
  programa: idSchema.optional(),
  modalidade: z.enum(['REMUNERADA', 'VOLUNTARIA']).optional(),
  area: idSchema.optional(),
  edicao: z.coerce.number().int().min(2000).optional(),
  q: z.string().trim().min(1).optional(),
  ordem: z.enum(['recentes', 'prazo']).optional(),
  incluirEncerradas: z.enum(['true', 'false']).optional(),
}).strict();

function anoAtual() {
  return Number(new Intl.DateTimeFormat('en-US', {
    year: 'numeric', timeZone: 'America/Fortaleza',
  }).format(new Date()));
}

async function validarEPrepararOportunidade(dados: Entrada) {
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
  if (programa.exigeEdital && !dados.editalUrl) {
    throw new AppError(400, 'Este programa exige o link do edital');
  }

  const prazo = fimDoDiaEmFortaleza(dados.prazo);
  if (!prazo || prazo <= new Date()) throw new AppError(400, 'Informe um prazo futuro válido');
  return {
    programa: { id: programa._id, nome: programa.nome, categoria: programa.categoria },
    areaIds: areaIds.map((area) => new mongoose.Types.ObjectId(area)),
    prazo,
    valorBolsa: dados.modalidade === 'REMUNERADA' ? dados.valorBolsa! : undefined,
    editalUrl: dados.editalUrl || undefined,
  };
}

async function oportunidadeDoDono(id: unknown, usuarioId: string) {
  const oportunidade = await obterOportunidade(id);
  if (String(oportunidade.publicadorId) !== usuarioId) {
    throw new AppError(403, 'Acesso não permitido');
  }
  return oportunidade;
}

export function listarProgramas() {
  return Programa.find({ ativo: true }).sort({ nome: 1 });
}

export function listarAreas() {
  return Area.find().sort({ nome: 1 });
}

export function listarMinhasOportunidades(usuarioId: string) {
  return Oportunidade.find({ publicadorId: usuarioId }).sort({ criadoEm: -1 });
}

export function listarOportunidades(entrada: unknown) {
  const filtros = validar(filtrosSchema, entrada);
  // RN-15 e RN-23: o padrão é só abertas e no prazo; `incluirEncerradas=true` dá acesso a edições anteriores.
  const consulta: Record<string, unknown> = filtros.incluirEncerradas === 'true'
    ? { edicao: filtros.edicao ?? anoAtual() }
    : { status: 'ABERTA', prazo: { $gte: new Date() }, edicao: filtros.edicao ?? anoAtual() };
  if (filtros.categoria) consulta['programa.categoria'] = filtros.categoria;
  if (filtros.programa) consulta['programa.id'] = filtros.programa;
  if (filtros.modalidade) consulta.modalidade = filtros.modalidade;
  if (filtros.area) consulta.areaIds = filtros.area;
  if (filtros.q) consulta.$text = { $search: filtros.q };
  const ordem: Record<string, mongoose.SortOrder> = filtros.ordem === 'prazo'
    ? { prazo: 1, criadoEm: -1 } : { criadoEm: -1 };
  return Oportunidade.find(consulta as any).sort(ordem);
}

export async function obterOportunidade(id: unknown) {
  const oportunidade = await Oportunidade.findById(idValido(id));
  if (!oportunidade) throw new AppError(404, 'Oportunidade não encontrada');
  return oportunidade;
}

export async function criarOportunidade(entrada: unknown, usuarioId: string) {
  const dados = validar(entradaSchema, entrada);
  const complemento = await validarEPrepararOportunidade(dados);
  const publicador = await Usuario.findById(usuarioId);
  if (!publicador) throw new AppError(401, 'Usuário não encontrado');
  const orientador = dados.orientador ?? {
    nome: publicador.nome, departamento: publicador.departamento,
  };
  const oportunidade = await Oportunidade.create({
    ...dados, ...complemento, orientador, edicao: dados.edicao ?? anoAtual(), publicadorId: usuarioId,
  });
  try {
    await notificarNovaOportunidade(oportunidade);
  } catch (erro) {
    console.error('Falha ao notificar nova oportunidade:', erro);
  }
  return oportunidade;
}

export async function editarOportunidade(id: unknown, usuarioId: string, entrada: unknown) {
  const oportunidade = await oportunidadeDoDono(id, usuarioId);
  if (oportunidade.status === 'ENCERRADA') {
    throw new AppError(409, 'Oportunidade encerrada não pode ser editada');
  }
  const dados = validar(entradaSchema, entrada);
  if (dados.vagasTotal < oportunidade.vagasPreenchidas) {
    throw new AppError(400, 'Vagas totais não podem ser menores que as preenchidas');
  }
  const complemento = await validarEPrepararOportunidade(dados);
  const { programaId: _programaId, ...campos } = dados;
  const atualizacao = {
    ...campos, ...complemento, edicao: dados.edicao ?? oportunidade.edicao,
    orientador: dados.orientador ?? oportunidade.orientador,
  };
  oportunidade.set(atualizacao);
  await oportunidade.validate();
  const atualizada = await Oportunidade.findOneAndUpdate(
    {
      _id: oportunidade._id, publicadorId: usuarioId, status: 'ABERTA',
      vagasPreenchidas: { $lte: dados.vagasTotal },
    },
    {
      $set: atualizacao,
      $unset: {
        ...(atualizacao.valorBolsa == null ? { valorBolsa: 1 } : {}),
        ...(atualizacao.editalUrl == null ? { editalUrl: 1 } : {}),
      },
    },
    { returnDocument: 'after' },
  );
  if (!atualizada) throw new AppError(409, 'Oportunidade mudou durante a edição');
  return atualizada;
}

export async function encerrarOportunidade(id: unknown, usuarioId: string) {
  const oportunidade = await oportunidadeDoDono(id, usuarioId);
  if (oportunidade.status === 'ENCERRADA') throw new AppError(409, 'Oportunidade já encerrada');
  const encerrada = await Oportunidade.findOneAndUpdate(
    { _id: oportunidade._id, status: 'ABERTA' },
    { $set: { status: 'ENCERRADA' } },
    { returnDocument: 'after' },
  );
  if (!encerrada) throw new AppError(409, 'Oportunidade já encerrada');
  return encerrada;
}

import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../../middlewares/AppError.js';
import { autenticar, exigirPapel } from '../../middlewares/autenticacao.js';
import { Candidatura } from '../../models/Candidatura.js';
import type { StatusCandidatura } from '../../models/Candidatura.js';
import { Oportunidade } from '../../models/Oportunidade.js';
import { notificar } from '../../services/notificacoes.js';
import { idSchema, idValido, validar } from '../../utils/validacao.js';

export const candidaturasRouter = Router();
/** Montado em `/oportunidades/:id/candidaturas`. */
export const candidaturasDaOportunidadeRouter = Router({ mergeParams: true });

const PENDENTES: StatusCandidatura[] = ['RECEBIDA', 'EM_ANALISE'];
const ROTULOS: Record<string, string> = {
  EM_ANALISE: 'em análise', APROVADA: 'aprovada', RECUSADA: 'recusada', CANCELADA: 'cancelada',
};

const candidaturaSchema = z.object({
  oportunidadeId: idSchema,
  mensagem: z.string().trim().max(2000).optional(),
  curriculoUrl: z.url({ protocol: /^https?$/, error: 'URL de currículo inválida' }).optional(),
}).strict();
const statusSchema = z.object({ status: z.enum(['EM_ANALISE', 'APROVADA', 'RECUSADA']) }).strict();

const resumoOportunidade = 'titulo status prazo programa modalidade vagasTotal vagasPreenchidas edicao';

async function oportunidadeExistente(id: string) {
  const oportunidade = await Oportunidade.findById(id);
  if (!oportunidade) throw new AppError(404, 'Oportunidade não encontrada');
  return oportunidade;
}

candidaturasRouter.post('/', autenticar, exigirPapel('ESTUDANTE'), async (req, res) => {
  const dados = validar(candidaturaSchema, req.body);
  const oportunidade = await oportunidadeExistente(dados.oportunidadeId);
  if (!oportunidade.aceitaCandidaturas()) {
    throw new AppError(409, 'Esta oportunidade não está aceitando candidaturas');
  }
  let candidatura;
  try {
    candidatura = await Candidatura.create({ ...dados, estudanteId: req.usuario!.id });
  } catch (erro) {
    // RN-17: no máximo uma candidatura por oportunidade, mesmo depois de cancelada.
    if ((erro as { code?: number }).code === 11000) throw new AppError(409, 'Você já se candidatou a esta oportunidade');
    throw erro;
  }
  await notificar(oportunidade.publicadorId, 'NOVA_CANDIDATURA',
    `Nova candidatura recebida em "${oportunidade.titulo}"`,
    { oportunidadeId: oportunidade._id, candidaturaId: candidatura._id });
  res.status(201).json(candidatura);
});

candidaturasRouter.get('/minhas', autenticar, exigirPapel('ESTUDANTE'), async (req, res) => {
  res.json(await Candidatura.find({ estudanteId: req.usuario!.id })
    .sort({ criadoEm: -1 }).populate('oportunidadeId', resumoOportunidade));
});

candidaturasRouter.patch('/:id/cancelar', autenticar, exigirPapel('ESTUDANTE'), async (req, res) => {
  const candidatura = await Candidatura.findById(idValido(req.params.id));
  if (!candidatura) throw new AppError(404, 'Candidatura não encontrada');
  if (String(candidatura.estudanteId) !== req.usuario!.id) throw new AppError(403, 'Acesso não permitido');
  const cancelada = await Candidatura.findOneAndUpdate(
    { _id: candidatura._id, status: { $in: PENDENTES } },
    { $set: { status: 'CANCELADA' } },
    { returnDocument: 'after' },
  );
  if (!cancelada) throw new AppError(409, 'Apenas candidaturas recebidas ou em análise podem ser canceladas');
  res.json(cancelada);
});

candidaturasRouter.patch('/:id/status', autenticar, exigirPapel('PUBLICADOR'), async (req, res) => {
  const { status } = validar(statusSchema, req.body);
  const candidatura = await Candidatura.findById(idValido(req.params.id));
  if (!candidatura) throw new AppError(404, 'Candidatura não encontrada');
  const oportunidade = await oportunidadeExistente(String(candidatura.oportunidadeId));
  if (String(oportunidade.publicadorId) !== req.usuario!.id) throw new AppError(403, 'Acesso não permitido');

  // Seção 7.4: EM_ANALISE só a partir de RECEBIDA; decisões a partir de RECEBIDA ou EM_ANALISE.
  const origens: StatusCandidatura[] = status === 'EM_ANALISE' ? ['RECEBIDA'] : PENDENTES;
  const transicaoInvalida = () => new AppError(409, `Não é possível mudar a candidatura de ${candidatura.status} para ${status}`);
  if (!origens.includes(candidatura.status)) throw transicaoInvalida();

  if (status === 'APROVADA') {
    // RN-20: reserva a vaga de forma atômica antes de aprovar.
    const reservada = await Oportunidade.findOneAndUpdate(
      { _id: oportunidade._id, $expr: { $lt: ['$vagasPreenchidas', '$vagasTotal'] } },
      { $inc: { vagasPreenchidas: 1 } },
    );
    if (!reservada) throw new AppError(409, 'Vagas preenchidas');
  }

  let atualizada;
  try {
    atualizada = await Candidatura.findOneAndUpdate(
      { _id: candidatura._id, status: { $in: origens } },
      { $set: { status } },
      { returnDocument: 'after' },
    );
  } finally {
    if (status === 'APROVADA' && !atualizada) {
      await Oportunidade.updateOne({ _id: oportunidade._id, vagasPreenchidas: { $gt: 0 } }, { $inc: { vagasPreenchidas: -1 } });
    }
  }
  if (!atualizada) throw transicaoInvalida();

  await notificar(candidatura.estudanteId, 'STATUS_CANDIDATURA',
    `Sua candidatura em "${oportunidade.titulo}" está ${ROTULOS[status]}`,
    { oportunidadeId: oportunidade._id, candidaturaId: candidatura._id });
  res.json(atualizada);
});

candidaturasDaOportunidadeRouter.get('/', autenticar, exigirPapel('PUBLICADOR'), async (req, res) => {
  const oportunidade = await oportunidadeExistente(idValido((req.params as { id?: string }).id));
  if (String(oportunidade.publicadorId) !== req.usuario!.id) throw new AppError(403, 'Acesso não permitido');
  res.json(await Candidatura.find({ oportunidadeId: oportunidade._id })
    .sort({ criadoEm: 1 }).populate('estudanteId', 'nome email curso'));
});

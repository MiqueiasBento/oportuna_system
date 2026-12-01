import { z } from 'zod';
import { AppError } from '../../middlewares/AppError.js';
import { Candidatura, type StatusCandidatura } from '../../models/Candidatura.js';
import { Oportunidade } from '../../models/Oportunidade.js';
import { notificar } from '../../services/notificacoes.js';
import { idSchema, idValido, validar } from '../../utils/validacao.js';

const ORIGENS_POR_STATUS: Record<StatusCandidatura, readonly StatusCandidatura[]> = {
  RECEBIDA: [],
  EM_ANALISE: ['RECEBIDA'],
  APROVADA: ['RECEBIDA', 'EM_ANALISE'],
  RECUSADA: ['RECEBIDA', 'EM_ANALISE'],
  CANCELADA: ['RECEBIDA', 'EM_ANALISE'],
};
const ROTULOS: Record<string, string> = {
  EM_ANALISE: 'em análise',
  APROVADA: 'aprovada',
  RECUSADA: 'recusada',
  CANCELADA: 'cancelada',
};
const resumoOportunidade = 'titulo status prazo programa modalidade vagasTotal vagasPreenchidas edicao';

const candidaturaSchema = z.object({
  oportunidadeId: idSchema,
  mensagem: z.string().trim().max(2000).optional(),
  curriculoUrl: z.url({ protocol: /^https?$/, error: 'URL de currículo inválida' }).optional(),
}).strict();
const statusSchema = z.object({
  status: z.enum(['EM_ANALISE', 'APROVADA', 'RECUSADA']),
}).strict();

async function oportunidadeExistente(id: string) {
  const oportunidade = await Oportunidade.findById(id);
  if (!oportunidade) throw new AppError(404, 'Oportunidade não encontrada');
  return oportunidade;
}

export async function criarCandidatura(entrada: unknown, estudanteId: string) {
  const dados = validar(candidaturaSchema, entrada);
  const oportunidade = await oportunidadeExistente(dados.oportunidadeId);
  if (!oportunidade.aceitaCandidaturas()) {
    throw new AppError(409, 'Esta oportunidade não está aceitando candidaturas');
  }
  let candidatura;
  try {
    candidatura = await Candidatura.create({ ...dados, estudanteId });
  } catch (erro) {
    if ((erro as { code?: number }).code === 11000) {
      throw new AppError(409, 'Você já se candidatou a esta oportunidade');
    }
    throw erro;
  }
  await notificar(
    oportunidade.publicadorId, 'NOVA_CANDIDATURA',
    `Nova candidatura recebida em "${oportunidade.titulo}"`,
    { oportunidadeId: oportunidade._id, candidaturaId: candidatura._id },
  );
  return candidatura;
}

export function listarMinhasCandidaturas(estudanteId: string) {
  return Candidatura.find({ estudanteId })
    .sort({ criadoEm: -1 })
    .populate('oportunidadeId', resumoOportunidade);
}

export async function cancelarCandidatura(id: unknown, estudanteId: string) {
  const candidatura = await Candidatura.findById(idValido(id));
  if (!candidatura) throw new AppError(404, 'Candidatura não encontrada');
  if (String(candidatura.estudanteId) !== estudanteId) {
    throw new AppError(403, 'Acesso não permitido');
  }
  const cancelada = await Candidatura.findOneAndUpdate(
    { _id: candidatura._id, status: { $in: ORIGENS_POR_STATUS.CANCELADA } },
    { $set: { status: 'CANCELADA' } },
    { returnDocument: 'after' },
  );
  if (!cancelada) {
    throw new AppError(409, 'Apenas candidaturas recebidas ou em análise podem ser canceladas');
  }
  return cancelada;
}

export async function mudarStatus(id: unknown, publicadorId: string, entrada: unknown) {
  const { status } = validar(statusSchema, entrada);
  const candidatura = await Candidatura.findById(idValido(id));
  if (!candidatura) throw new AppError(404, 'Candidatura não encontrada');
  const oportunidade = await oportunidadeExistente(String(candidatura.oportunidadeId));
  if (String(oportunidade.publicadorId) !== publicadorId) {
    throw new AppError(403, 'Acesso não permitido');
  }

  const origens = ORIGENS_POR_STATUS[status];
  const transicaoInvalida = () => new AppError(
    409, `Não é possível mudar a candidatura de ${candidatura.status} para ${status}`,
  );
  if (!origens.includes(candidatura.status)) throw transicaoInvalida();

  if (status === 'APROVADA') {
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
      await Oportunidade.updateOne(
        { _id: oportunidade._id, vagasPreenchidas: { $gt: 0 } },
        { $inc: { vagasPreenchidas: -1 } },
      );
    }
  }
  if (!atualizada) throw transicaoInvalida();

  await notificar(
    candidatura.estudanteId, 'STATUS_CANDIDATURA',
    `Sua candidatura em "${oportunidade.titulo}" está ${ROTULOS[status]}`,
    { oportunidadeId: oportunidade._id, candidaturaId: candidatura._id },
  );
  return atualizada;
}

export async function listarCandidaturasDaOportunidade(id: unknown, publicadorId: string) {
  const oportunidade = await oportunidadeExistente(idValido(id));
  if (String(oportunidade.publicadorId) !== publicadorId) {
    throw new AppError(403, 'Acesso não permitido');
  }
  return Candidatura.find({ oportunidadeId: oportunidade._id })
    .sort({ criadoEm: 1 })
    .populate('estudanteId', 'nome email curso');
}

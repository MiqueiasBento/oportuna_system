import mongoose from 'mongoose';
import type { HydratedDocument } from 'mongoose';
import { Notificacao } from '../models/Notificacao.js';
import type { IOportunidade } from '../models/Oportunidade.js';
import { Usuario } from '../models/Usuario.js';
import type { IUsuario } from '../models/Usuario.js';
import { enviarEmail } from './email.js';

type TipoNotificacao = 'NOVA_OPORTUNIDADE' | 'STATUS_CANDIDATURA' | 'NOVA_CANDIDATURA'
  | 'OPORTUNIDADE_ENCERRADA' | 'PRAZO_PROXIMO';
type Referencias = { oportunidadeId?: mongoose.Types.ObjectId | string; candidaturaId?: mongoose.Types.ObjectId | string };
export type OportunidadeDoc = Pick<IOportunidade, 'titulo' | 'modalidade' | 'programa' | 'areaIds' | 'prazo'>
  & { _id: mongoose.Types.ObjectId };

type DestinatarioNotificacao = Pick<IUsuario, 'email' | 'assinatura'> & { _id: mongoose.Types.ObjectId };
type ConteudoNotificacao = {
  tipo: TipoNotificacao;
  mensagem: string;
  assunto: string;
  oportunidadeId: mongoose.Types.ObjectId;
};
type EstrategiaCanal = {
  enviar(estudantes: readonly DestinatarioNotificacao[], conteudo: ConteudoNotificacao): Promise<number>;
};

const canaisNotificacao: Record<'sistema' | 'email', EstrategiaCanal> = {
  sistema: {
    async enviar(estudantes, conteudo) {
      const destinatarios = estudantes.filter((estudante) => estudante.assinatura?.avisoSistema);
      if (destinatarios.length) {
        await Notificacao.insertMany(destinatarios.map((estudante) => ({
          usuarioId: estudante._id,
          tipo: conteudo.tipo,
          mensagem: conteudo.mensagem,
          oportunidadeId: conteudo.oportunidadeId,
        })));
      }
      return destinatarios.length;
    },
  },
  email: {
    async enviar(estudantes, conteudo) {
      const destinatarios = estudantes.filter((estudante) => estudante.assinatura?.avisoEmail);
      // E-mails não bloqueiam a resposta; enviarEmail nunca lança (RN-27).
      void Promise.allSettled(destinatarios.map((estudante) =>
        enviarEmail({ para: estudante.email, assunto: conteudo.assunto, texto: conteudo.mensagem })));
      return destinatarios.length;
    },
  },
};

/** Aviso dentro do sistema em melhor esforço: uma falha é registrada e não interrompe o fluxo. */
export async function notificar(usuarioId: mongoose.Types.ObjectId | string, tipo: TipoNotificacao,
  mensagem: string, referencias: Referencias = {}) {
  try {
    await Notificacao.create({ usuarioId, tipo, mensagem, ...referencias });
  } catch (erro) {
    console.error(`Falha ao registrar notificação ${tipo}:`, erro);
  }
}

/** RN-24 a RN-26: modalidade E programa E área combinam, com lista vazia valendo "qualquer". */
export function filtroAssinaturaCompativel(oportunidade: OportunidadeDoc): mongoose.QueryFilter<IUsuario> {
  return {
    papel: 'ESTUDANTE',
    'assinatura.modalidade': { $in: [oportunidade.modalidade, 'AMBAS'] },
    $and: [
      { $or: [{ 'assinatura.areaIds': { $size: 0 } }, { 'assinatura.areaIds': { $in: oportunidade.areaIds } }] },
      { $or: [{ 'assinatura.programaIds': { $size: 0 } }, { 'assinatura.programaIds': oportunidade.programa.id }] },
      { $or: [{ 'assinatura.avisoSistema': true }, { 'assinatura.avisoEmail': true }] },
    ],
  };
}

/** Avisa os estudantes compatíveis pelos canais da assinatura; `excluirIds` remove destinatários. */
export async function avisarCompativeis(oportunidade: OportunidadeDoc, tipo: TipoNotificacao, mensagem: string,
  assunto: string, excluirIds: mongoose.Types.ObjectId[] = []) {
  const estudantes = await Usuario.find({
    ...filtroAssinaturaCompativel(oportunidade),
    ...(excluirIds.length ? { _id: { $nin: excluirIds } } : {}),
  }).select('email assinatura');

  const conteudo = { tipo, mensagem, assunto, oportunidadeId: oportunidade._id };
  const sistema = await canaisNotificacao.sistema.enviar(estudantes, conteudo);
  const email = await canaisNotificacao.email.enviar(estudantes, conteudo);
  return { sistema, email };
}

export async function notificarNovaOportunidade(oportunidade: HydratedDocument<IOportunidade> | OportunidadeDoc) {
  return avisarCompativeis(oportunidade, 'NOVA_OPORTUNIDADE',
    `Nova oportunidade compatível com seus interesses: ${oportunidade.titulo}`,
    `Oportuna: ${oportunidade.titulo}`);
}

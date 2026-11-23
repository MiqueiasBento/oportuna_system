import { z } from 'zod';
import { AppError } from '../../middlewares/AppError.js';
import { Notificacao } from '../../models/Notificacao.js';
import { idValido, validar } from '../../utils/validacao.js';

const filtroSchema = z.object({ lida: z.enum(['true', 'false']).optional() }).strict();

export async function listarNotificacoes(usuarioId: string, entrada: unknown) {
  const { lida } = validar(filtroSchema, entrada);
  const [notificacoes, naoLidas] = await Promise.all([
    Notificacao.find({ usuarioId, ...(lida ? { lida: lida === 'true' } : {}) })
      .sort({ criadoEm: -1 }).limit(50),
    Notificacao.countDocuments({ usuarioId, lida: false }),
  ]);
  return { notificacoes, naoLidas };
}

export async function marcarTodasLidas(usuarioId: string) {
  const resultado = await Notificacao.updateMany(
    { usuarioId, lida: false }, { $set: { lida: true } },
  );
  return { atualizadas: resultado.modifiedCount };
}

export async function marcarLida(usuarioId: string, id: unknown) {
  const notificacao = await Notificacao.findOneAndUpdate(
    { _id: idValido(id), usuarioId },
    { $set: { lida: true } },
    { returnDocument: 'after' },
  );
  if (!notificacao) throw new AppError(404, 'Notificação não encontrada');
  return notificacao;
}

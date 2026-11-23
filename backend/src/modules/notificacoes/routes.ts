import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../../middlewares/AppError.js';
import { autenticar } from '../../middlewares/autenticacao.js';
import { Notificacao } from '../../models/Notificacao.js';
import { idValido, validar } from '../../utils/validacao.js';

export const notificacoesRouter = Router();

notificacoesRouter.use(autenticar);

notificacoesRouter.get('/', async (req, res) => {
  const { lida } = validar(z.object({ lida: z.enum(['true', 'false']).optional() }).strict(), req.query);
  const usuarioId = req.usuario!.id;
  const [notificacoes, naoLidas] = await Promise.all([
    Notificacao.find({ usuarioId, ...(lida ? { lida: lida === 'true' } : {}) }).sort({ criadoEm: -1 }).limit(50),
    Notificacao.countDocuments({ usuarioId, lida: false }),
  ]);
  res.json({ notificacoes, naoLidas });
});

notificacoesRouter.patch('/lidas', async (req, res) => {
  const resultado = await Notificacao.updateMany({ usuarioId: req.usuario!.id, lida: false }, { $set: { lida: true } });
  res.json({ atualizadas: resultado.modifiedCount });
});

notificacoesRouter.patch('/:id/lida', async (req, res) => {
  const notificacao = await Notificacao.findOneAndUpdate(
    { _id: idValido(req.params.id), usuarioId: req.usuario!.id },
    { $set: { lida: true } },
    { returnDocument: 'after' },
  );
  if (!notificacao) throw new AppError(404, 'Notificação não encontrada');
  res.json(notificacao);
});

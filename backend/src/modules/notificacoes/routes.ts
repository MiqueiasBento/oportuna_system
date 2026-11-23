import { Router } from 'express';
import { autenticar } from '../../middlewares/autenticacao.js';
import { listarNotificacoes, marcarLida, marcarTodasLidas } from './service.js';

export const notificacoesRouter = Router();
notificacoesRouter.use(autenticar);

notificacoesRouter.get('/', async (req, res) => {
  res.json(await listarNotificacoes(req.usuario!.id, req.query));
});

notificacoesRouter.patch('/lidas', async (req, res) => {
  res.json(await marcarTodasLidas(req.usuario!.id));
});

notificacoesRouter.patch('/:id/lida', async (req, res) => {
  res.json(await marcarLida(req.usuario!.id, req.params.id));
});

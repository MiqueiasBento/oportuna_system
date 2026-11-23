import { Router } from 'express';
import { autenticar, exigirPapel } from '../../middlewares/autenticacao.js';
import { atualizarAssinatura, consultarAssinatura } from './service.js';

export const assinaturasRouter = Router();
assinaturasRouter.use(autenticar, exigirPapel('ESTUDANTE'));

assinaturasRouter.get('/', async (req, res) => {
  res.json(await consultarAssinatura(req.usuario!.id));
});

assinaturasRouter.put('/', async (req, res) => {
  res.json(await atualizarAssinatura(req.usuario!.id, req.body));
});

import { Router } from 'express';
import { autenticar } from '../../middlewares/autenticacao.js';
import { cadastrar, consultarUsuario, entrar } from './service.js';

export const authRouter = Router();

authRouter.post('/cadastro', async (req, res) => {
  res.status(201).json(await cadastrar(req.body));
});

authRouter.post('/login', async (req, res) => {
  res.json(await entrar(req.body));
});

authRouter.get('/me', autenticar, async (req, res) => {
  res.json(await consultarUsuario(req.usuario!.id));
});

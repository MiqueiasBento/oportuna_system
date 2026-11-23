import { Router } from 'express';
import { autenticar, exigirPapel } from '../../middlewares/autenticacao.js';
import {
  cancelarCandidatura, criarCandidatura, listarCandidaturasDaOportunidade,
  listarMinhasCandidaturas, mudarStatus,
} from './service.js';

export const candidaturasRouter = Router();
export const candidaturasDaOportunidadeRouter = Router({ mergeParams: true });

candidaturasRouter.post('/', autenticar, exigirPapel('ESTUDANTE'), async (req, res) => {
  res.status(201).json(await criarCandidatura(req.body, req.usuario!.id));
});

candidaturasRouter.get('/minhas', autenticar, exigirPapel('ESTUDANTE'), async (req, res) => {
  res.json(await listarMinhasCandidaturas(req.usuario!.id));
});

candidaturasRouter.patch('/:id/cancelar', autenticar, exigirPapel('ESTUDANTE'), async (req, res) => {
  res.json(await cancelarCandidatura(req.params.id, req.usuario!.id));
});

candidaturasRouter.patch('/:id/status', autenticar, exigirPapel('PUBLICADOR'), async (req, res) => {
  res.json(await mudarStatus(req.params.id, req.usuario!.id, req.body));
});

candidaturasDaOportunidadeRouter.get('/', autenticar, exigirPapel('PUBLICADOR'), async (req, res) => {
  res.json(await listarCandidaturasDaOportunidade(req.params.id, req.usuario!.id));
});

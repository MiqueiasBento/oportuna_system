import { Router } from 'express';
import { autenticar, exigirPapel } from '../../middlewares/autenticacao.js';
import {
  criarOportunidade, editarOportunidade, encerrarOportunidade, listarAreas,
  listarMinhasOportunidades, listarOportunidades, listarProgramas, obterOportunidade,
} from './service.js';

export const oportunidadesRouter = Router();
export const catalogoRouter = Router();
export const minhasOportunidadesRouter = Router();

catalogoRouter.get('/programas', async (_req, res) => {
  res.json(await listarProgramas());
});

catalogoRouter.get('/areas', async (_req, res) => {
  res.json(await listarAreas());
});

minhasOportunidadesRouter.get('/', autenticar, exigirPapel('PUBLICADOR'), async (req, res) => {
  res.json(await listarMinhasOportunidades(req.usuario!.id));
});

oportunidadesRouter.get('/', async (req, res) => {
  res.json(await listarOportunidades(req.query));
});

oportunidadesRouter.get('/:id', async (req, res) => {
  res.json(await obterOportunidade(req.params.id));
});

oportunidadesRouter.post('/', autenticar, exigirPapel('PUBLICADOR'), async (req, res) => {
  res.status(201).json(await criarOportunidade(req.body, req.usuario!.id));
});

oportunidadesRouter.put('/:id', autenticar, exigirPapel('PUBLICADOR'), async (req, res) => {
  res.json(await editarOportunidade(req.params.id, req.usuario!.id, req.body));
});

oportunidadesRouter.patch('/:id/encerrar', autenticar, exigirPapel('PUBLICADOR'), async (req, res) => {
  res.json(await encerrarOportunidade(req.params.id, req.usuario!.id));
});

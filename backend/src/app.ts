import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { tratarErro } from './middlewares/tratarErro.js';
import { authRouter } from './modules/auth/routes.js';
import { oportunidadesRouter, catalogoRouter, minhasOportunidadesRouter } from './modules/oportunidades/routes.js';
import { candidaturasRouter, candidaturasDaOportunidadeRouter } from './modules/candidaturas/routes.js';
import { assinaturasRouter } from './modules/assinaturas/routes.js';
import { notificacoesRouter } from './modules/notificacoes/routes.js';

export function createApp() {
  const app = express();

  const origens = process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(',').map((o) => o.trim())
    : true;
  app.use(cors({ origin: origens }));
  app.use(express.json());

  // Verificação de saúde: útil para Docker, deploy e testes.
  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      banco: mongoose.connection.readyState === 1 ? 'conectado' : 'desconectado',
    });
  });

  app.use('/auth', authRouter);
  app.use('/', catalogoRouter);
  app.use('/oportunidades/:id/candidaturas', candidaturasDaOportunidadeRouter);
  app.use('/oportunidades', oportunidadesRouter);
  app.use('/minhas-oportunidades', minhasOportunidadesRouter);
  app.use('/candidaturas', candidaturasRouter);
  app.use('/assinatura', assinaturasRouter);
  app.use('/notificacoes', notificacoesRouter);

  app.use((_req, res) => {
    res.status(404).json({ erro: 'Rota não encontrada' });
  });

  app.use(tratarErro);

  return app;
}

import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import type { ErrorRequestHandler } from 'express';
import { AppError } from './middlewares/AppError.js';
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

  const tratarErro: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
    if (!(err instanceof Error)) err = new Error('Erro desconhecido');
    const erro = err as Error & { code?: number };
    let status = erro instanceof AppError ? erro.status : 500;
    let detalhes = erro instanceof AppError ? erro.detalhes : undefined;
    if (erro instanceof mongoose.Error.ValidationError) {
      status = 400;
      detalhes = Object.values(erro.errors).map((item) => ({ campo: item.path, mensagem: item.message }));
    } else if (erro instanceof mongoose.Error.CastError) {
      status = 400;
    } else if (erro.code === 11000) {
      status = 409;
    } else if (['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(erro.name)) {
      status = 401;
    }
    if (status >= 500) console.error(erro);
    res.status(status).json({
      erro: status >= 500 ? 'Erro interno do servidor' : (erro as Error & { code?: number }).code === 11000 ? 'Registro já existe' : erro.message,
      ...(detalhes ? { detalhes } : {}),
    });
  };
  app.use(tratarErro);

  return app;
}

import type { ErrorRequestHandler } from 'express';
import mongoose from 'mongoose';
import { AppError } from './AppError.js';

type ErroComCodigo = Error & { code?: number };
type CorpoErro = { erro: string; detalhes?: unknown };

export function normalizarErro(entrada: unknown): { status: number; corpo: CorpoErro; erro: Error } {
  const erro = entrada instanceof Error ? entrada : new Error('Erro desconhecido');
  const erroComCodigo = erro as ErroComCodigo;
  let status = erro instanceof AppError ? erro.status : 500;
  let detalhes = erro instanceof AppError ? erro.detalhes : undefined;

  if (erro instanceof mongoose.Error.ValidationError) {
    status = 400;
    detalhes = Object.values(erro.errors).map((item) => ({ campo: item.path, mensagem: item.message }));
  } else if (erro instanceof mongoose.Error.CastError) {
    status = 400;
  } else if (erroComCodigo.code === 11000) {
    status = 409;
  } else if (['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(erro.name)) {
    status = 401;
  }

  const corpo: CorpoErro = {
    erro: status >= 500
      ? 'Erro interno do servidor'
      : erroComCodigo.code === 11000 ? 'Registro já existe' : erro.message,
    ...(detalhes ? { detalhes } : {}),
  };
  return { status, corpo, erro };
}

export const tratarErro: ErrorRequestHandler = (entrada, _req, res, _next) => {
  const resultado = normalizarErro(entrada);
  if (resultado.status >= 500) console.error(resultado.erro);
  res.status(resultado.status).json(resultado.corpo);
};

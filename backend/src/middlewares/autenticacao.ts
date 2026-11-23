import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';

import { AppError } from './AppError.js';

export const autenticar: RequestHandler = (req, _res, next) => {
  const token = /^Bearer (.+)$/i.exec(req.headers.authorization ?? '')?.[1];

  if (!token) {
    return next(new AppError(401, 'Autenticação necessária'));
  }

  if (!process.env.JWT_SECRET) {
    return next(new Error('JWT_SECRET não definida'));
  }

  try {
    const dados = jwt.verify(token, process.env.JWT_SECRET);

    if (
      typeof dados === 'string' ||
      !dados.sub ||
      !['ESTUDANTE', 'PUBLICADOR'].includes(dados.papel)
    ) {
      throw new AppError(401, 'Token inválido');
    }

    req.usuario = { id: dados.sub, papel: dados.papel };
    next();
  } catch (erro) {
    next(erro);
  }
};

export function exigirPapel(
  papel: 'ESTUDANTE' | 'PUBLICADOR',
): RequestHandler {
  return (req, _res, next) => {
    if (req.usuario?.papel !== papel) {
      return next(new AppError(403, 'Acesso não permitido'));
    }

    next();
  };
}

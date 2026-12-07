import { test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { AppError } from '../src/middlewares/AppError.js';
import { normalizarErro } from '../src/middlewares/tratarErro.js';

test('normalizarErro preserva os mapeamentos HTTP existentes', () => {
  const erroDeValidacao = normalizarErro(new AppError(400, 'Dados inválidos', [{ campo: 'nome' }]));
  assert.equal(erroDeValidacao.status, 400);
  assert.deepEqual(erroDeValidacao.corpo, {
    erro: 'Dados inválidos',
    detalhes: [{ campo: 'nome' }],
  });

  const duplicado = Object.assign(new Error('E11000'), { code: 11000 });
  const resultadoDuplicado = normalizarErro(duplicado);
  assert.equal(resultadoDuplicado.status, 409);
  assert.deepEqual(resultadoDuplicado.corpo, { erro: 'Registro já existe' });

  const erroDeConversao = new mongoose.Error.CastError('ObjectId', 'invalido', '_id');
  assert.equal(normalizarErro(erroDeConversao).status, 400);

  const erroDeToken = Object.assign(new Error('inválido'), { name: 'JsonWebTokenError' });
  assert.equal(normalizarErro(erroDeToken).status, 401);

  const erroInterno = normalizarErro('erro inesperado');
  assert.equal(erroInterno.status, 500);
  assert.deepEqual(erroInterno.corpo, { erro: 'Erro interno do servidor' });
  assert.equal(erroInterno.erro.message, 'Erro desconhecido');
});

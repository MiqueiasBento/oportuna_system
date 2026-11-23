import { z } from 'zod';
import { AppError } from '../middlewares/AppError.js';

export const idSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Identificador inválido');

export function validar<T>(schema: z.ZodType<T>, entrada: unknown): T {
  const resultado = schema.safeParse(entrada);
  if (!resultado.success) {
    throw new AppError(400, 'Dados inválidos', resultado.error.issues.map((item) => ({
      campo: item.path.join('.'), mensagem: item.message,
    })));
  }
  return resultado.data;
}

export function idValido(valor: unknown): string {
  return validar(idSchema, valor);
}

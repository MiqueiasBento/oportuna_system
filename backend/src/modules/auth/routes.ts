import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { Usuario } from '../../models/Usuario.js';
import type { HydratedDocument } from 'mongoose';
import type { IUsuario } from '../../models/Usuario.js';
import { AppError } from '../../middlewares/AppError.js';
import { autenticar } from '../../middlewares/autenticacao.js';

export const authRouter = Router();

const cadastroSchema = z.object({
  nome: z.string().trim().min(1),
  email: z.email().transform((email) => email.toLowerCase()),
  senha: z.string().min(8),
  curso: z.string().trim().min(1).optional(),
  departamento: z.string().trim().min(1).optional(),
}).strict();
const loginSchema = z.object({ email: z.email(), senha: z.string().min(1) }).strict();

function validar<T>(schema: z.ZodType<T>, entrada: unknown): T {
  const resultado = schema.safeParse(entrada);
  if (!resultado.success) {
    throw new AppError(400, 'Dados inválidos', resultado.error.issues.map((item) => ({
      campo: item.path.join('.'), mensagem: item.message,
    })));
  }
  return resultado.data;
}

function papelDoEmail(email: string): 'ESTUDANTE' | 'PUBLICADOR' {
  if (email.endsWith('@alu.ufc.br')) return 'ESTUDANTE';
  if (email.endsWith('@ufc.br')) return 'PUBLICADOR';
  throw new AppError(400, 'Use um e-mail institucional @alu.ufc.br ou @ufc.br');
}

function gerarToken(usuario: HydratedDocument<IUsuario>): string {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET não definida');
  return jwt.sign({ papel: usuario.papel }, process.env.JWT_SECRET, {
    subject: usuario.id, expiresIn: (process.env.JWT_EXPIRES_IN ?? '1d') as jwt.SignOptions['expiresIn'],
  });
}

function usuarioPublico(usuario: HydratedDocument<IUsuario>) {
  return { id: usuario.id, nome: usuario.nome, email: usuario.email, papel: usuario.papel,
    curso: usuario.curso, departamento: usuario.departamento, assinatura: usuario.assinatura };
}

authRouter.post('/cadastro', async (req, res) => {
  const dados = validar(cadastroSchema, req.body);
  const papel = papelDoEmail(dados.email);
  if (papel === 'ESTUDANTE' && !dados.curso) throw new AppError(400, 'Curso é obrigatório');
  if (papel === 'PUBLICADOR' && !dados.departamento) throw new AppError(400, 'Departamento é obrigatório');
  const usuario = await Usuario.create({
    nome: dados.nome, email: dados.email, papel, curso: papel === 'ESTUDANTE' ? dados.curso : undefined,
    departamento: papel === 'PUBLICADOR' ? dados.departamento : undefined,
    senhaHash: await bcrypt.hash(dados.senha, 12),
  });
  res.status(201).json({ usuario: usuarioPublico(usuario), token: gerarToken(usuario) });
});

authRouter.post('/login', async (req, res) => {
  const dados = validar(loginSchema, req.body);
  const usuario = await Usuario.findOne({ email: dados.email.toLowerCase() }).select('+senhaHash');
  if (!usuario || !await bcrypt.compare(dados.senha, usuario.senhaHash)) {
    throw new AppError(401, 'E-mail ou senha inválidos');
  }
  res.json({ usuario: usuarioPublico(usuario), token: gerarToken(usuario) });
});

authRouter.get('/me', autenticar, async (req, res) => {
  const usuario = await Usuario.findById(req.usuario!.id);
  if (!usuario) throw new AppError(401, 'Usuário não encontrado');
  res.json({ usuario: usuarioPublico(usuario) });
});

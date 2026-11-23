import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import type { HydratedDocument } from 'mongoose';
import { AppError } from '../../middlewares/AppError.js';
import { Usuario, type IUsuario } from '../../models/Usuario.js';
import { validar } from '../../utils/validacao.js';

const cadastroSchema = z.object({
  nome: z.string().trim().min(1),
  email: z.email().transform((email) => email.toLowerCase()),
  senha: z.string().min(8),
  curso: z.string().trim().min(1).optional(),
  departamento: z.string().trim().min(1).optional(),
}).strict();
const loginSchema = z.object({ email: z.email(), senha: z.string().min(1) }).strict();

function papelDoEmail(email: string): 'ESTUDANTE' | 'PUBLICADOR' {
  if (email.endsWith('@alu.ufc.br')) return 'ESTUDANTE';
  if (email.endsWith('@ufc.br')) return 'PUBLICADOR';
  throw new AppError(400, 'Use um e-mail institucional @alu.ufc.br ou @ufc.br');
}

function gerarToken(usuario: HydratedDocument<IUsuario>): string {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET não definida');
  return jwt.sign({ papel: usuario.papel }, process.env.JWT_SECRET, {
    subject: usuario.id,
    expiresIn: (process.env.JWT_EXPIRES_IN ?? '1d') as jwt.SignOptions['expiresIn'],
  });
}

function usuarioPublico(usuario: HydratedDocument<IUsuario>) {
  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    papel: usuario.papel,
    curso: usuario.curso,
    departamento: usuario.departamento,
    assinatura: usuario.assinatura,
  };
}

export async function cadastrar(entrada: unknown) {
  const dados = validar(cadastroSchema, entrada);
  const papel = papelDoEmail(dados.email);
  if (papel === 'ESTUDANTE' && !dados.curso) throw new AppError(400, 'Curso é obrigatório');
  if (papel === 'PUBLICADOR' && !dados.departamento) throw new AppError(400, 'Departamento é obrigatório');

  const usuario = await Usuario.create({
    nome: dados.nome,
    email: dados.email,
    papel,
    curso: papel === 'ESTUDANTE' ? dados.curso : undefined,
    departamento: papel === 'PUBLICADOR' ? dados.departamento : undefined,
    senhaHash: await bcrypt.hash(dados.senha, 12),
  });
  return { usuario: usuarioPublico(usuario), token: gerarToken(usuario) };
}

export async function entrar(entrada: unknown) {
  const dados = validar(loginSchema, entrada);
  const usuario = await Usuario.findOne({ email: dados.email.toLowerCase() }).select('+senhaHash');
  if (!usuario || !await bcrypt.compare(dados.senha, usuario.senhaHash)) {
    throw new AppError(401, 'E-mail ou senha inválidos');
  }
  return { usuario: usuarioPublico(usuario), token: gerarToken(usuario) };
}

export async function consultarUsuario(id: string) {
  const usuario = await Usuario.findById(id);
  if (!usuario) throw new AppError(401, 'Usuário não encontrado');
  return { usuario: usuarioPublico(usuario) };
}

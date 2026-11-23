import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { Area } from '../src/models/Area.js';
import { Candidatura } from '../src/models/Candidatura.js';
import { Oportunidade } from '../src/models/Oportunidade.js';
import { Programa } from '../src/models/Programa.js';

export type Requisitar = (caminho: string, metodo?: string, corpo?: unknown, token?: string)
  => Promise<{ status: number; dados: any }>;

export interface Contexto {
  requisitar: Requisitar;
  cadastrar: (dados: Record<string, string>) => Promise<{ token: string; id: string }>;
  entradaOportunidade: (extra?: Record<string, unknown>) => Record<string, unknown>;
  programa: InstanceType<typeof Programa>;
  semEdital: InstanceType<typeof Programa>;
  area: InstanceType<typeof Area>;
  outraArea: InstanceType<typeof Area>;
}

export const anoAtual = () =>
  Number(new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: 'America/Fortaleza' }).format(new Date()));

export function diasAPartirDeHoje(dias: number): string {
  const data = new Date();
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}

/** Sobe a API com um banco temporário `oportuna_test_*`, executa `fn` e descarta tudo ao final. */
export async function comAmbiente(fn: (ctx: Contexto) => Promise<void>) {
  process.env.JWT_SECRET ??= 'segredo-exclusivo-dos-testes';
  const uri = new URL(process.env.MONGODB_URI ?? 'mongodb://localhost:27017/oportuna');
  uri.pathname = `/oportuna_test_${randomBytes(4).toString('hex')}`;
  await mongoose.connect(uri.toString());
  await Promise.all([Candidatura.init(), Oportunidade.init()]);
  const servidor = createApp().listen(0);
  const base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;

  const requisitar: Requisitar = async (caminho, metodo = 'GET', corpo, token) => {
    const resposta = await fetch(`${base}${caminho}`, {
      method: metodo,
      headers: { ...(corpo ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    return { status: resposta.status, dados: await resposta.json() };
  };
  const cadastrar = async (dados: Record<string, string>) => {
    const resposta = await requisitar('/auth/cadastro', 'POST', { senha: 'senha1234', ...dados });
    if (resposta.status !== 201) throw new Error(`Cadastro falhou: ${JSON.stringify(resposta.dados)}`);
    return { token: resposta.dados.token as string, id: resposta.dados.usuario.id as string };
  };

  try {
    const programa = await Programa.create({ nome: 'PIBIC', categoria: 'PESQUISA', exigeEdital: true });
    const semEdital = await Programa.create({ nome: 'Sem programa formal', categoria: 'OUTRO', exigeEdital: false });
    const area = await Area.create({ nome: 'Computação' });
    const outraArea = await Area.create({ nome: 'Saúde' });
    const entradaOportunidade = (extra: Record<string, unknown> = {}) => ({
      titulo: 'Bolsa de pesquisa', descricao: 'Pesquisa aplicada', cargaHorariaSemanal: 20,
      programaId: String(programa._id), edicao: anoAtual(), modalidade: 'REMUNERADA', valorBolsa: 700,
      vagasTotal: 1, prazo: diasAPartirDeHoje(10), contatoEmail: 'bruno@ufc.br',
      editalUrl: 'https://ufc.br/edital', areaIds: [String(area._id)], ...extra,
    });
    await fn({ requisitar, cadastrar, entradaOportunidade, programa, semEdital, area, outraArea });
  } finally {
    servidor.closeAllConnections();
    servidor.close();
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
}

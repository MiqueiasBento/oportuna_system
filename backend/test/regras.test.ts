import 'dotenv/config';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { Area } from '../src/models/Area.js';
import { Oportunidade } from '../src/models/Oportunidade.js';
import { Programa } from '../src/models/Programa.js';
import { Usuario } from '../src/models/Usuario.js';

test('regras de cadastro, autorização e oportunidades', { timeout: 30000 }, async () => {
  process.env.JWT_SECRET ??= 'segredo-exclusivo-dos-testes';
  const uri = new URL(process.env.MONGODB_URI ?? 'mongodb://localhost:27017/oportuna');
  uri.pathname = `/oportuna_test_${randomBytes(4).toString('hex')}`;
  await mongoose.connect(uri.toString());
  const servidor = createApp().listen(0);
  const base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  const requisitar = async (caminho: string, metodo = 'GET', corpo?: unknown, token?: string) => {
    const resposta = await fetch(`${base}${caminho}`, {
      method: metodo,
      headers: { ...(corpo ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    return { status: resposta.status, dados: await resposta.json() };
  };

  try {
    const programa = await Programa.create({ nome: 'Programa de teste', categoria: 'PESQUISA', exigeEdital: true });
    const area = await Area.create({ nome: 'Área de teste' });
    assert.equal((await requisitar('/programas')).dados.length, 1);
    assert.equal((await requisitar('/areas')).dados.length, 1);

    const estudante = { nome: 'Ana', curso: 'Computação', email: 'ana@alu.ufc.br', senha: 'senha1234' };
    assert.equal((await requisitar('/auth/cadastro', 'POST', { ...estudante, email: 'ana@gmail.com' })).status, 400);
    assert.equal((await requisitar('/auth/cadastro', 'POST', { ...estudante, curso: undefined })).status, 400);
    const cadastroEstudante = await requisitar('/auth/cadastro', 'POST', estudante);
    assert.equal(cadastroEstudante.status, 201);
    assert.equal(cadastroEstudante.dados.usuario.papel, 'ESTUDANTE');
    assert.equal(cadastroEstudante.dados.usuario.senhaHash, undefined);
    const estudanteNoBanco = await Usuario.findOne({ email: estudante.email }).select('+senhaHash');
    assert.notEqual(estudanteNoBanco!.senhaHash, estudante.senha);

    const publicador = { nome: 'Bruno', departamento: 'Computação', email: 'bruno@ufc.br', senha: 'senha1234' };
    assert.equal((await requisitar('/auth/cadastro', 'POST', { ...publicador, departamento: undefined })).status, 400);
    const cadastroPublicador = await requisitar('/auth/cadastro', 'POST', publicador);
    assert.equal(cadastroPublicador.status, 201);
    assert.equal(cadastroPublicador.dados.usuario.papel, 'PUBLICADOR');
    assert.equal((await requisitar('/auth/cadastro', 'POST', publicador)).status, 409);
    assert.equal((await requisitar('/auth/login', 'POST', { email: publicador.email, senha: 'errada' })).status, 401);
    const login = await requisitar('/auth/login', 'POST', { email: publicador.email, senha: publicador.senha });
    assert.equal(login.status, 200);
    assert.equal((await requisitar('/auth/me', 'GET', undefined, login.dados.token)).dados.usuario.email, publicador.email);
    assert.equal((await requisitar('/auth/me')).status, 401);
    assert.equal((await requisitar('/auth/me', 'GET', undefined, 'token-invalido')).status, 401);

    const outro = await requisitar('/auth/cadastro', 'POST', {
      nome: 'Carlos', departamento: 'Matemática', email: 'carlos@ufc.br', senha: 'senha1234',
    });
    const prazo = new Date();
    prazo.setUTCDate(prazo.getUTCDate() + 5);
    const entrada = {
      titulo: 'Bolsa de pesquisa', descricao: 'Pesquisa aplicada', cargaHorariaSemanal: 20,
      programaId: String(programa._id), edicao: Number(new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: 'America/Fortaleza' }).format(new Date())),
      modalidade: 'REMUNERADA', valorBolsa: 700, vagasTotal: 2, prazo: prazo.toISOString().slice(0, 10),
      contatoEmail: publicador.email, editalUrl: 'https://ufc.br/edital', areaIds: [String(area._id)],
    };
    assert.equal((await requisitar('/oportunidades', 'POST', entrada, cadastroEstudante.dados.token)).status, 403);
    assert.equal((await requisitar('/oportunidades', 'POST', { ...entrada, valorBolsa: undefined }, cadastroPublicador.dados.token)).status, 400);
    assert.equal((await requisitar('/oportunidades', 'POST', { ...entrada, editalUrl: undefined }, cadastroPublicador.dados.token)).status, 400);
    assert.equal((await requisitar('/oportunidades', 'POST', { ...entrada, vagasTotal: 0 }, cadastroPublicador.dados.token)).status, 400);
    const criada = await requisitar('/oportunidades', 'POST', entrada, cadastroPublicador.dados.token);
    assert.equal(criada.status, 201);
    assert.equal(criada.dados.orientador.nome, publicador.nome);
    await Oportunidade.init();
    assert.equal((await requisitar('/oportunidades')).dados.length, 1);
    assert.equal((await requisitar('/oportunidades?q=pesquisa')).dados.length, 1);
    assert.equal((await requisitar('/oportunidades?categoria=ENSINO')).dados.length, 0);
    assert.equal((await requisitar('/minhas-oportunidades', 'GET', undefined, cadastroPublicador.dados.token)).dados.length, 1);
    assert.equal((await requisitar(`/oportunidades/${criada.dados._id}`, 'PUT', entrada, outro.dados.token)).status, 403);

    await Oportunidade.updateOne({ _id: criada.dados._id }, { $set: { vagasPreenchidas: 2 } });
    assert.equal((await requisitar(`/oportunidades/${criada.dados._id}`, 'PUT', { ...entrada, vagasTotal: 1 }, cadastroPublicador.dados.token)).status, 400);
    const cheia = await Oportunidade.findById(criada.dados._id);
    assert.equal(cheia!.aceitaCandidaturas(), false);
    const editada = await requisitar(`/oportunidades/${criada.dados._id}`, 'PUT', {
      ...entrada, modalidade: 'VOLUNTARIA', valorBolsa: null, vagasTotal: 2,
    }, cadastroPublicador.dados.token);
    assert.equal(editada.status, 200);
    assert.equal(editada.dados.valorBolsa, undefined);
    assert.equal((await requisitar(`/oportunidades/${criada.dados._id}/encerrar`, 'PATCH', undefined, outro.dados.token)).status, 403);
    assert.equal((await requisitar(`/oportunidades/${criada.dados._id}/encerrar`, 'PATCH', undefined, cadastroPublicador.dados.token)).status, 200);
    assert.equal((await requisitar('/oportunidades')).dados.length, 0);
    assert.equal((await requisitar(`/oportunidades/${criada.dados._id}`)).status, 200);
    assert.equal((await requisitar(`/oportunidades/${criada.dados._id}/encerrar`, 'PATCH', undefined, cadastroPublicador.dados.token)).status, 409);

    await Oportunidade.create({
      titulo: 'Vaga vencida', descricao: 'Não aparece no feed', cargaHorariaSemanal: 10,
      programa: { id: programa._id, nome: programa.nome, categoria: programa.categoria },
      edicao: entrada.edicao, modalidade: 'VOLUNTARIA', vagasTotal: 1,
      prazo: new Date('2020-01-02T02:59:59.999Z'), contatoEmail: publicador.email,
      orientador: { nome: publicador.nome, departamento: publicador.departamento },
      areaIds: [area._id], publicadorId: cadastroPublicador.dados.usuario.id,
    });
    assert.equal((await requisitar('/oportunidades')).dados.length, 0);

    // Encerradas e vencidas só aparecem com incluirEncerradas=true.
    assert.equal((await requisitar('/oportunidades?incluirEncerradas=true')).dados.length, 2);
    assert.equal((await requisitar('/oportunidades?incluirEncerradas=sim')).status, 400);
  } finally {
    servidor.closeAllConnections();
    servidor.close();
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

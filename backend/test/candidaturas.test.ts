import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Notificacao } from '../src/models/Notificacao.js';
import { Oportunidade } from '../src/models/Oportunidade.js';
import { comAmbiente } from './apoio.js';

test('candidaturas: criação, acompanhamento, decisões e cancelamento', { timeout: 30000 }, async () => {
  await comAmbiente(async ({ requisitar, cadastrar, entradaOportunidade }) => {
    const bruno = await cadastrar({ nome: 'Bruno', departamento: 'Computação', email: 'bruno@ufc.br' });
    const carlos = await cadastrar({ nome: 'Carlos', departamento: 'Matemática', email: 'carlos@ufc.br' });
    const ana = await cadastrar({ nome: 'Ana', curso: 'Computação', email: 'ana@alu.ufc.br' });
    const bia = await cadastrar({ nome: 'Bia', curso: 'Engenharia', email: 'bia@alu.ufc.br' });
    const caio = await cadastrar({ nome: 'Caio', curso: 'Física', email: 'caio@alu.ufc.br' });

    const criada = await requisitar('/oportunidades', 'POST', entradaOportunidade({ vagasTotal: 2 }), bruno.token);
    assert.equal(criada.status, 201);
    const oportunidadeId = criada.dados._id as string;

    // Criação (RN-16, RN-17, RN-18)
    assert.equal((await requisitar('/candidaturas', 'POST', { oportunidadeId })).status, 401);
    assert.equal((await requisitar('/candidaturas', 'POST', { oportunidadeId }, bruno.token)).status, 403);
    assert.equal((await requisitar('/candidaturas', 'POST', { oportunidadeId: '0'.repeat(24) }, ana.token)).status, 404);
    assert.equal((await requisitar('/candidaturas', 'POST', { oportunidadeId, curriculoUrl: 'ftp://x' }, ana.token)).status, 400);
    const daAna = await requisitar('/candidaturas', 'POST',
      { oportunidadeId, mensagem: 'Tenho interesse', curriculoUrl: 'https://lattes.cnpq.br/ana' }, ana.token);
    assert.equal(daAna.status, 201);
    assert.equal(daAna.dados.status, 'RECEBIDA');
    const duplicada = await requisitar('/candidaturas', 'POST', { oportunidadeId }, ana.token);
    assert.equal(duplicada.status, 409);
    assert.equal(duplicada.dados.erro, 'Você já se candidatou a esta oportunidade');
    const daBia = await requisitar('/candidaturas', 'POST', { oportunidadeId }, bia.token);
    const doCaio = await requisitar('/candidaturas', 'POST', { oportunidadeId }, caio.token);
    assert.equal(daBia.status, 201);
    assert.equal(doCaio.status, 201);
    assert.equal(await Notificacao.countDocuments({ usuarioId: bruno.id, tipo: 'NOVA_CANDIDATURA' }), 3);

    // Listas do estudante e do publicador dono (RN-05)
    const minhas = await requisitar('/candidaturas/minhas', 'GET', undefined, ana.token);
    assert.equal(minhas.dados.length, 1);
    assert.equal(minhas.dados[0].oportunidadeId.titulo, 'Bolsa de pesquisa');
    assert.equal((await requisitar('/candidaturas/minhas', 'GET', undefined, bruno.token)).status, 403);
    const candidatos = await requisitar(`/oportunidades/${oportunidadeId}/candidaturas`, 'GET', undefined, bruno.token);
    assert.equal(candidatos.status, 200);
    assert.equal(candidatos.dados.length, 3);
    assert.equal(candidatos.dados[0].estudanteId.nome, 'Ana');
    assert.equal(candidatos.dados[0].estudanteId.senhaHash, undefined);
    assert.equal((await requisitar(`/oportunidades/${oportunidadeId}/candidaturas`, 'GET', undefined, carlos.token)).status, 403);
    assert.equal((await requisitar(`/oportunidades/${oportunidadeId}/candidaturas`, 'GET', undefined, ana.token)).status, 403);

    // Transições (seção 7.4)
    const status = (id: string, valor: string, token = bruno.token) =>
      requisitar(`/candidaturas/${id}/status`, 'PATCH', { status: valor }, token);
    assert.equal((await status(daAna.dados._id, 'EM_ANALISE', carlos.token)).status, 403);
    assert.equal((await status(daAna.dados._id, 'CANCELADA')).status, 400);
    assert.equal((await status(daAna.dados._id, 'EM_ANALISE')).dados.status, 'EM_ANALISE');
    assert.equal((await status(daAna.dados._id, 'EM_ANALISE')).status, 409);
    const aprovada = await status(daAna.dados._id, 'APROVADA');
    assert.equal(aprovada.status, 200);
    assert.equal(aprovada.dados.status, 'APROVADA');
    assert.equal((await status(daAna.dados._id, 'RECUSADA')).status, 409);
    assert.equal((await Oportunidade.findById(oportunidadeId))!.vagasPreenchidas, 1);
    const avisos = await Notificacao.find({ usuarioId: ana.id, tipo: 'STATUS_CANDIDATURA' });
    assert.equal(avisos.length, 2);

    // Cancelamento pelo estudante dono
    assert.equal((await requisitar(`/candidaturas/${daAna.dados._id}/cancelar`, 'PATCH', undefined, ana.token)).status, 409);
    assert.equal((await requisitar(`/candidaturas/${doCaio.dados._id}/cancelar`, 'PATCH', undefined, ana.token)).status, 403);
    assert.equal((await requisitar(`/candidaturas/${doCaio.dados._id}/cancelar`, 'PATCH', undefined, bruno.token)).status, 403);
    const cancelada = await requisitar(`/candidaturas/${doCaio.dados._id}/cancelar`, 'PATCH', undefined, caio.token);
    assert.equal(cancelada.dados.status, 'CANCELADA');
    assert.equal((await status(doCaio.dados._id, 'APROVADA')).status, 409);
    assert.equal((await Oportunidade.findById(oportunidadeId))!.vagasPreenchidas, 1);
    assert.equal((await requisitar('/candidaturas', 'POST', { oportunidadeId }, caio.token)).status, 409);

    // Última vaga: oportunidade cheia deixa de aceitar candidaturas (RN-19)
    assert.equal((await status(daBia.dados._id, 'APROVADA')).status, 200);
    const davi = await cadastrar({ nome: 'Davi', curso: 'Química', email: 'davi@alu.ufc.br' });
    const cheia = await requisitar('/candidaturas', 'POST', { oportunidadeId }, davi.token);
    assert.equal(cheia.status, 409);

    // Encerrada não aceita candidaturas, mas pendentes continuam decidíveis (RN-23)
    const outra = await requisitar('/oportunidades', 'POST', entradaOportunidade({ titulo: 'Outra' }), bruno.token);
    const pendente = await requisitar('/candidaturas', 'POST', { oportunidadeId: outra.dados._id }, davi.token);
    await requisitar(`/oportunidades/${outra.dados._id}/encerrar`, 'PATCH', undefined, bruno.token);
    assert.equal((await requisitar('/candidaturas', 'POST', { oportunidadeId: outra.dados._id }, ana.token)).status, 409);
    assert.equal((await status(pendente.dados._id, 'RECUSADA')).dados.status, 'RECUSADA');
  });
});

test('candidaturas: aprovações simultâneas nunca ultrapassam as vagas (RN-20)', { timeout: 30000 }, async () => {
  await comAmbiente(async ({ requisitar, cadastrar, entradaOportunidade }) => {
    const bruno = await cadastrar({ nome: 'Bruno', departamento: 'Computação', email: 'bruno@ufc.br' });
    const criada = await requisitar('/oportunidades', 'POST', entradaOportunidade({ vagasTotal: 1 }), bruno.token);
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) {
      const estudante = await cadastrar({ nome: `Estudante ${i}`, curso: 'Computação', email: `e${i}@alu.ufc.br` });
      ids.push((await requisitar('/candidaturas', 'POST', { oportunidadeId: criada.dados._id }, estudante.token)).dados._id);
    }
    const respostas = await Promise.all(ids.map((id) =>
      requisitar(`/candidaturas/${id}/status`, 'PATCH', { status: 'APROVADA' }, bruno.token)));
    assert.equal(respostas.filter((r) => r.status === 200).length, 1);
    assert.equal(respostas.filter((r) => r.status === 409).length, 4);
    assert.equal((await Oportunidade.findById(criada.dados._id))!.vagasPreenchidas, 1);
  });
});

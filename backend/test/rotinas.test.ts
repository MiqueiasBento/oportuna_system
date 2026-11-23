import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avisarPrazoProximo, encerrarVencidas } from '../src/jobs/prazos.js';
import { Notificacao } from '../src/models/Notificacao.js';
import { Oportunidade } from '../src/models/Oportunidade.js';
import { comAmbiente } from './apoio.js';

const HORA = 60 * 60 * 1000;

test('rotinas de prazo: encerramento automático e aviso de prazo próximo', { timeout: 30000 }, async () => {
  await comAmbiente(async ({ requisitar, cadastrar, entradaOportunidade }) => {
    const bruno = await cadastrar({ nome: 'Bruno', departamento: 'Computação', email: 'bruno@ufc.br' });
    const ana = await cadastrar({ nome: 'Ana', curso: 'Computação', email: 'ana@alu.ufc.br' });
    const bia = await cadastrar({ nome: 'Bia', curso: 'Computação', email: 'bia@alu.ufc.br' });

    const criar = async (titulo: string) =>
      (await requisitar('/oportunidades', 'POST', entradaOportunidade({ titulo }), bruno.token)).dados._id as string;
    const vencida = await criar('Vencida');
    const proxima = await criar('Próxima');
    const distante = await criar('Distante');
    const agora = new Date();
    await Oportunidade.updateOne({ _id: vencida }, { $set: { prazo: new Date(agora.getTime() - HORA) } });
    await Oportunidade.updateOne({ _id: proxima }, { $set: { prazo: new Date(agora.getTime() + 12 * HORA) } });
    await requisitar('/candidaturas', 'POST', { oportunidadeId: proxima }, ana.token);
    await Notificacao.deleteMany({});

    // Encerramento automático (RN-22), idempotente
    assert.equal(await encerrarVencidas(agora), 1);
    assert.equal(await encerrarVencidas(agora), 0);
    assert.equal((await Oportunidade.findById(vencida))!.status, 'ENCERRADA');
    assert.equal((await Oportunidade.findById(proxima))!.status, 'ABERTA');
    const avisosPublicador = await Notificacao.find({ usuarioId: bruno.id, tipo: 'OPORTUNIDADE_ENCERRADA' });
    assert.equal(avisosPublicador.length, 1);
    assert.equal(String(avisosPublicador[0].oportunidadeId), vencida);
    assert.equal((await requisitar(`/oportunidades/${vencida}`)).dados.status, 'ENCERRADA');

    // Prazo próximo: só compatíveis que não se candidataram, uma única vez
    assert.equal(await avisarPrazoProximo(agora), 1);
    assert.equal(await avisarPrazoProximo(agora), 0);
    const avisos = await Notificacao.find({ tipo: 'PRAZO_PROXIMO' });
    assert.deepEqual(avisos.map((aviso) => String(aviso.usuarioId)), [bia.id]);
    assert.equal(String(avisos[0].oportunidadeId), proxima);
    assert.equal((await requisitar(`/oportunidades/${proxima}`)).dados.avisoPrazoEnviado, undefined);
    assert.equal((await Oportunidade.findById(distante))!.status, 'ABERTA');
  });
});

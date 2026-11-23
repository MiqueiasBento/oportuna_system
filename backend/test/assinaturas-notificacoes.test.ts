import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comAmbiente } from './apoio.js';

test('assinatura do estudante', { timeout: 30000 }, async () => {
  await comAmbiente(async ({ requisitar, cadastrar, programa, area }) => {
    const ana = await cadastrar({ nome: 'Ana', curso: 'Computação', email: 'ana@alu.ufc.br' });
    const bruno = await cadastrar({ nome: 'Bruno', departamento: 'Computação', email: 'bruno@ufc.br' });

    assert.equal((await requisitar('/assinatura')).status, 401);
    assert.equal((await requisitar('/assinatura', 'GET', undefined, bruno.token)).status, 403);
    const padrao = await requisitar('/assinatura', 'GET', undefined, ana.token);
    assert.deepEqual(padrao.dados, { modalidade: 'AMBAS', avisoSistema: true, avisoEmail: false, areaIds: [], programaIds: [] });

    const valida = { modalidade: 'REMUNERADA', avisoSistema: true, avisoEmail: true,
      areaIds: [String(area._id), String(area._id)], programaIds: [String(programa._id)] };
    assert.equal((await requisitar('/assinatura', 'PUT', { ...valida, modalidade: 'QUALQUER' }, ana.token)).status, 400);
    assert.equal((await requisitar('/assinatura', 'PUT', { ...valida, extra: 1 }, ana.token)).status, 400);
    assert.equal((await requisitar('/assinatura', 'PUT', { ...valida, areaIds: ['0'.repeat(24)] }, ana.token)).status, 400);
    assert.equal((await requisitar('/assinatura', 'PUT', { ...valida, programaIds: ['0'.repeat(24)] }, ana.token)).status, 400);
    const salva = await requisitar('/assinatura', 'PUT', valida, ana.token);
    assert.equal(salva.status, 200);
    assert.deepEqual(salva.dados.areaIds, [String(area._id)]);
    assert.deepEqual((await requisitar('/assinatura', 'GET', undefined, ana.token)).dados, salva.dados);
    assert.equal((await requisitar('/auth/me', 'GET', undefined, ana.token)).dados.usuario.assinatura.modalidade, 'REMUNERADA');
  });
});

test('notificação de nova oportunidade e caixa de avisos', { timeout: 30000 }, async () => {
  await comAmbiente(async ({ requisitar, cadastrar, entradaOportunidade, programa, semEdital, area, outraArea }) => {
    const bruno = await cadastrar({ nome: 'Bruno', departamento: 'Computação', email: 'bruno@ufc.br' });
    const assinar = async (email: string, assinatura: Record<string, unknown>) => {
      const estudante = await cadastrar({ nome: email, curso: 'Computação', email });
      const corpo = { modalidade: 'AMBAS', avisoSistema: true, avisoEmail: false, areaIds: [], programaIds: [], ...assinatura };
      assert.equal((await requisitar('/assinatura', 'PUT', corpo, estudante.token)).status, 200);
      return estudante;
    };
    const qualquer = await assinar('qualquer@alu.ufc.br', {});
    const porArea = await assinar('area@alu.ufc.br', { areaIds: [String(area._id)], programaIds: [String(programa._id)] });
    const soEmail = await assinar('email@alu.ufc.br', { avisoSistema: false, avisoEmail: true });
    const voluntaria = await assinar('voluntaria@alu.ufc.br', { modalidade: 'VOLUNTARIA' });
    const outraAreaEst = await assinar('saude@alu.ufc.br', { areaIds: [String(outraArea._id)] });
    const outroPrograma = await assinar('programa@alu.ufc.br', { programaIds: [String(semEdital._id)] });
    const semCanal = await assinar('mudo@alu.ufc.br', { avisoSistema: false });

    assert.equal((await requisitar('/oportunidades', 'POST', entradaOportunidade(), bruno.token)).status, 201);
    const caixa = async (token: string) => (await requisitar('/notificacoes', 'GET', undefined, token)).dados;
    assert.equal((await caixa(qualquer.token)).naoLidas, 1);
    assert.equal((await caixa(qualquer.token)).notificacoes[0].tipo, 'NOVA_OPORTUNIDADE');
    assert.equal((await caixa(porArea.token)).naoLidas, 1);
    for (const estudante of [soEmail, voluntaria, outraAreaEst, outroPrograma, semCanal]) {
      assert.equal((await caixa(estudante.token)).naoLidas, 0);
    }

    // Voluntária do programa "Sem programa formal" na outra área
    await requisitar('/oportunidades', 'POST', entradaOportunidade({
      titulo: 'Projeto voluntário', modalidade: 'VOLUNTARIA', valorBolsa: null, editalUrl: null,
      programaId: String(semEdital._id), areaIds: [String(outraArea._id)],
    }), bruno.token);
    assert.equal((await caixa(qualquer.token)).naoLidas, 2);
    assert.equal((await caixa(voluntaria.token)).naoLidas, 1);
    assert.equal((await caixa(outraAreaEst.token)).naoLidas, 1);
    assert.equal((await caixa(outroPrograma.token)).naoLidas, 1);
    assert.equal((await caixa(porArea.token)).naoLidas, 1);

    // Marcar como lida (RN-28)
    assert.equal((await requisitar('/notificacoes')).status, 401);
    assert.equal((await requisitar('/notificacoes?lida=talvez', 'GET', undefined, qualquer.token)).status, 400);
    const [primeira] = (await caixa(qualquer.token)).notificacoes;
    assert.equal((await requisitar(`/notificacoes/${primeira._id}/lida`, 'PATCH', undefined, porArea.token)).status, 404);
    assert.equal((await requisitar('/notificacoes/abc/lida', 'PATCH', undefined, qualquer.token)).status, 400);
    const marcada = await requisitar(`/notificacoes/${primeira._id}/lida`, 'PATCH', undefined, qualquer.token);
    assert.equal(marcada.dados.lida, true);
    assert.equal((await caixa(qualquer.token)).naoLidas, 1);
    assert.equal((await requisitar('/notificacoes?lida=true', 'GET', undefined, qualquer.token)).dados.notificacoes.length, 1);
    assert.equal((await requisitar('/notificacoes/lidas', 'PATCH', undefined, qualquer.token)).dados.atualizadas, 1);
    assert.equal((await caixa(qualquer.token)).naoLidas, 0);
    assert.equal((await caixa(qualquer.token)).notificacoes.length, 2);
    assert.equal((await caixa(porArea.token)).naoLidas, 1);
  });
});

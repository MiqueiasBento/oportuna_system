import { describe, expect, it } from 'vitest';
import { situacaoDaOportunidade } from './rotulos';

// 26/11/2026 às 10h em Fortaleza (UTC−3).
const agora = new Date('2026-11-26T13:00:00Z');
const fimDoDia = (dia: string) => `${dia}T23:59:59.999-03:00`;

function oportunidade(mudancas: Partial<Parameters<typeof situacaoDaOportunidade>[0]> = {}) {
  return { status: 'ABERTA' as const, prazo: fimDoDia('2026-12-20'), vagasTotal: 3, vagasPreenchidas: 0, ...mudancas };
}

describe('situacaoDaOportunidade', () => {
  it('mostra "Aberta" quando o prazo está longe', () => {
    const situacao = situacaoDaOportunidade(oportunidade(), agora);
    expect(situacao).toMatchObject({ tipo: 'ABERTA', rotulo: 'Aberta', aceitaCandidaturas: true, vagasRestantes: 3 });
  });

  it('avisa quantos dias faltam quando o prazo está perto', () => {
    expect(situacaoDaOportunidade(oportunidade({ prazo: fimDoDia('2026-11-30') }), agora).rotulo).toBe('Faltam 4 dias');
    expect(situacaoDaOportunidade(oportunidade({ prazo: fimDoDia('2026-11-27') }), agora).rotulo).toBe('Falta 1 dia');
    expect(situacaoDaOportunidade(oportunidade({ prazo: fimDoDia('2026-11-26') }), agora).rotulo).toBe('Último dia');
  });

  it('o prazo vale até o fim do dia em Fortaleza (RN-12)', () => {
    // 23h30 em Fortaleza = 02h30 UTC do dia seguinte: ainda é o último dia.
    const tarde = new Date('2026-11-27T02:30:00Z');
    const situacao = situacaoDaOportunidade(oportunidade({ prazo: fimDoDia('2026-11-26') }), tarde);
    expect(situacao.tipo).toBe('PRAZO_PROXIMO');
    expect(situacao.aceitaCandidaturas).toBe(true);
  });

  it('trata como encerrada a oportunidade com prazo vencido, mesmo antes da rotina rodar', () => {
    const situacao = situacaoDaOportunidade(oportunidade({ prazo: fimDoDia('2026-11-25') }), agora);
    expect(situacao).toMatchObject({ tipo: 'ENCERRADA', aceitaCandidaturas: false });
  });

  it('encerrada pelo publicador não aceita candidaturas', () => {
    expect(situacaoDaOportunidade(oportunidade({ status: 'ENCERRADA' }), agora).tipo).toBe('ENCERRADA');
  });

  it('sem vagas restantes mostra "Todas as vagas preenchidas" (RN-19)', () => {
    const situacao = situacaoDaOportunidade(oportunidade({ vagasPreenchidas: 3 }), agora);
    expect(situacao).toMatchObject({ tipo: 'PREENCHIDA', rotulo: 'Todas as vagas preenchidas', aceitaCandidaturas: false, vagasRestantes: 0 });
  });
});

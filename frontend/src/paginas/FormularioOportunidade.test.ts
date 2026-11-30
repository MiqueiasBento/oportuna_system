import { describe, expect, it } from 'vitest';
import { lerValorMonetario, validarOportunidade } from './FormularioOportunidade';

const valido = {
  titulo: 'Bolsista',
  descricao: 'Descrição',
  requisitos: '',
  programaId: 'abc',
  edicao: '2026',
  areaIds: ['a1'],
  modalidade: 'REMUNERADA' as const,
  valorBolsa: '700,00',
  vagasTotal: '2',
  cargaHorariaSemanal: '20',
  prazo: '2026-12-20',
  orientadorNome: 'Profa. Helena',
  orientadorDepartamento: 'Computação',
  contatoEmail: 'helena@ufc.br',
  editalUrl: 'https://ufc.br/edital',
};
const contexto = { exigeEdital: true, vagasPreenchidas: 0, hoje: '2026-11-26' };

describe('lerValorMonetario', () => {
  it('entende o formato brasileiro', () => {
    expect(lerValorMonetario('1.200,50')).toBe(1200.5);
    expect(lerValorMonetario('1.200')).toBe(1200);
    expect(lerValorMonetario('R$ 700,00')).toBe(700);
    expect(lerValorMonetario('700.5')).toBe(700.5);
  });
});

describe('validarOportunidade', () => {
  it('aceita uma oportunidade completa', () => {
    expect(validarOportunidade(valido, contexto)).toEqual({});
  });

  it('exige valor da bolsa só quando remunerada (RN-10)', () => {
    expect(validarOportunidade({ ...valido, valorBolsa: '0' }, contexto).valorBolsa).toBeDefined();
    expect(validarOportunidade({ ...valido, modalidade: 'VOLUNTARIA', valorBolsa: '' }, contexto).valorBolsa).toBeUndefined();
  });

  it('exige edital quando o programa pede (RN-09)', () => {
    expect(validarOportunidade({ ...valido, editalUrl: '' }, contexto).editalUrl).toBe('Este programa exige o link do edital.');
    expect(validarOportunidade({ ...valido, editalUrl: '' }, { ...contexto, exigeEdital: false }).editalUrl).toBeUndefined();
  });

  it('não deixa reduzir vagas abaixo das aprovadas (RN-11)', () => {
    expect(validarOportunidade({ ...valido, vagasTotal: '1' }, { ...contexto, vagasPreenchidas: 2 }).vagasTotal).toMatch(/2 aprovados/);
  });

  it('exige prazo de hoje em diante (RN-12), área (RN-13) e e-mail @ufc.br', () => {
    const erros = validarOportunidade({ ...valido, prazo: '2026-11-25', areaIds: [], contatoEmail: 'x@gmail.com' }, contexto);
    expect(Object.keys(erros).sort()).toEqual(['areaIds', 'contatoEmail', 'prazo']);
  });
});

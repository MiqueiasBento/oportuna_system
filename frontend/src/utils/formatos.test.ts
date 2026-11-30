import { describe, expect, it } from 'vitest';
import { queryDoFeed } from '../api';
import { diaEmFortaleza, diasAtePrazo } from './datas';
import { completarUrl, iniciais, papelPorEmail, primeiroNome, urlValida } from './formatos';

describe('papelPorEmail (RN-01)', () => {
  it('define o perfil pelo domínio', () => {
    expect(papelPorEmail('ana@alu.ufc.br')).toBe('ESTUDANTE');
    expect(papelPorEmail(' Helena@UFC.br ')).toBe('PUBLICADOR');
  });

  it('rejeita outros domínios', () => {
    expect(papelPorEmail('ana@gmail.com')).toBeNull();
    expect(papelPorEmail('ana@fake-ufc.br')).toBeNull();
    expect(papelPorEmail('ana@alu.ufc.br.com')).toBeNull();
  });
});

describe('links', () => {
  it('completa o protocolo quando falta', () => {
    expect(completarUrl('lattes.cnpq.br/123')).toBe('https://lattes.cnpq.br/123');
    expect(completarUrl('http://exemplo.com')).toBe('http://exemplo.com');
    expect(completarUrl('  ')).toBe('');
    expect(completarUrl('sem-ponto')).toBe('sem-ponto');
  });

  it('aceita só http e https', () => {
    expect(urlValida('https://ufc.br/edital.pdf')).toBe(true);
    expect(urlValida('javascript:alert(1)')).toBe(false);
    expect(urlValida('ufc.br')).toBe(false);
  });
});

describe('nomes', () => {
  it('ignora títulos acadêmicos', () => {
    expect(primeiroNome('Profa. Helena Martins')).toBe('Helena');
    expect(iniciais('Prof. Ricardo Alves')).toBe('RA');
    expect(iniciais('Ana')).toBe('A');
  });
});

describe('datas no fuso de Fortaleza', () => {
  it('converte o fim do dia para o mesmo dia local', () => {
    expect(diaEmFortaleza('2026-12-21T02:59:59.999Z')).toBe('2026-12-20');
  });

  it('conta dias de calendário', () => {
    const agora = new Date('2026-11-26T13:00:00Z');
    expect(diasAtePrazo('2026-12-21T02:59:59.999Z', agora)).toBe(24);
  });
});

describe('queryDoFeed', () => {
  it('envia só os filtros preenchidos', () => {
    expect(queryDoFeed({})).toBe('');
    expect(queryDoFeed({ q: '  robótica ', categoria: 'EXTENSAO', incluirEncerradas: false })).toBe('?q=rob%C3%B3tica&categoria=EXTENSAO');
    expect(queryDoFeed({ edicao: 2025, incluirEncerradas: true })).toBe('?edicao=2025&incluirEncerradas=true');
  });
});

import { describe, expect, it } from 'vitest';
import { destinoDepoisDoLogin } from './Entrar';

describe('destinoDepoisDoLogin', () => {
  it('volta para a página que pediu a sessão', () => {
    expect(destinoDepoisDoLogin({ de: '/notificacoes' }, 'ESTUDANTE')).toBe('/notificacoes');
    expect(destinoDepoisDoLogin({ de: '/oportunidades/abc?x=1' }, 'PUBLICADOR')).toBe('/oportunidades/abc?x=1');
    expect(destinoDepoisDoLogin({ de: '/minhas-vagas/abc/candidatos' }, 'PUBLICADOR')).toBe('/minhas-vagas/abc/candidatos');
  });

  it('usa a inicial do perfil sem página de origem ou com origem externa', () => {
    expect(destinoDepoisDoLogin(null, 'ESTUDANTE')).toBe('/');
    expect(destinoDepoisDoLogin(undefined, 'PUBLICADOR')).toBe('/minhas-vagas');
    expect(destinoDepoisDoLogin({ de: '//site.com' }, 'ESTUDANTE')).toBe('/');
    expect(destinoDepoisDoLogin({ de: 'https://site.com' }, 'ESTUDANTE')).toBe('/');
  });

  it('não leva ninguém para uma página do outro perfil', () => {
    expect(destinoDepoisDoLogin({ de: '/interesses' }, 'PUBLICADOR')).toBe('/minhas-vagas');
    expect(destinoDepoisDoLogin({ de: '/minhas-candidaturas' }, 'PUBLICADOR')).toBe('/minhas-vagas');
    expect(destinoDepoisDoLogin({ de: '/minhas-vagas' }, 'ESTUDANTE')).toBe('/');
    expect(destinoDepoisDoLogin({ de: '/oportunidades/nova' }, 'ESTUDANTE')).toBe('/');
    expect(destinoDepoisDoLogin({ de: '/oportunidades/abc/editar' }, 'ESTUDANTE')).toBe('/');
  });
});

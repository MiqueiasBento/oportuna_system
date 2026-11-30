import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { api, EVENTO_SESSAO_EXPIRADA, token } from '../api';
import type { DadosCadastro } from '../api';
import type { Usuario } from '../api/tipos';

interface ValorAutenticacao {
  usuario: Usuario | null;
  /** Verdadeiro enquanto a sessão salva é conferida com a API ao abrir a página. */
  iniciando: boolean;
  sessaoExpirada: boolean;
  /** Página em que a pessoa clicou em "Sair": se for protegida, ela vai para o início, e não para "Entrar". */
  saiuDe: string | null;
  entrar: (email: string, senha: string) => Promise<Usuario>;
  cadastrar: (dados: DadosCadastro) => Promise<Usuario>;
  /** `pagina`: onde a pessoa estava ao sair (veja `saiuDe`). */
  sair: (pagina?: string) => void;
}

const ContextoAutenticacao = createContext<ValorAutenticacao | null>(null);

export function ProvedorAutenticacao({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [iniciando, setIniciando] = useState(() => Boolean(token.ler()));
  const [sessaoExpirada, setSessaoExpirada] = useState(false);
  const [saiuDe, setSaiuDe] = useState<string | null>(null);

  useEffect(() => {
    if (!token.ler()) return;
    let ativo = true;
    api.auth
      .eu()
      .then(({ usuario: atual }) => {
        if (ativo) setUsuario(atual);
      })
      .catch(() => {
        // Token inválido, expirado ou API fora do ar: começa deslogado.
        token.apagar();
      })
      .finally(() => {
        if (ativo) setIniciando(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    function aoExpirar() {
      token.apagar();
      setUsuario(null);
      setSaiuDe(null);
      setSessaoExpirada(true);
    }
    window.addEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar);
    return () => window.removeEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar);
  }, []);

  const entrar = useCallback(async (email: string, senha: string) => {
    const sessao = await api.auth.entrar(email.trim().toLowerCase(), senha);
    token.salvar(sessao.token);
    setSaiuDe(null);
    setSessaoExpirada(false);
    setUsuario(sessao.usuario);
    return sessao.usuario;
  }, []);

  const cadastrar = useCallback(async (dados: DadosCadastro) => {
    const sessao = await api.auth.cadastrar(dados);
    token.salvar(sessao.token);
    setSaiuDe(null);
    setSessaoExpirada(false);
    setUsuario(sessao.usuario);
    return sessao.usuario;
  }, []);

  const sair = useCallback((pagina?: string) => {
    token.apagar();
    setSessaoExpirada(false);
    setSaiuDe(pagina ?? null);
    setUsuario(null);
  }, []);

  const valor = useMemo(
    () => ({ usuario, iniciando, sessaoExpirada, saiuDe, entrar, cadastrar, sair }),
    [usuario, iniciando, sessaoExpirada, saiuDe, entrar, cadastrar, sair],
  );
  return <ContextoAutenticacao.Provider value={valor}>{children}</ContextoAutenticacao.Provider>;
}

export function useAutenticacao(): ValorAutenticacao {
  const valor = useContext(ContextoAutenticacao);
  if (!valor) throw new Error('useAutenticacao precisa estar dentro de ProvedorAutenticacao');
  return valor;
}

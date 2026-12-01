import { useEffect } from 'react';
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useAutenticacao } from '../contextos/Autenticacao';
import { useNotificacoes } from '../contextos/Notificacoes';
import { Cabecalho } from './Cabecalho';

export function Layout() {
  const local = useLocation();
  const { atualizarContador } = useNotificacoes();
  const { usuario } = useAutenticacao();

  // Atualiza o contador do sino a cada troca de página.
  useEffect(() => {
    if (usuario) void atualizarContador();
  }, [local.pathname, usuario, atualizarContador]);

  return (
    <>
      <a href="#conteudo" className="pular-conteudo">
        Pular para o conteúdo
      </a>
      <Cabecalho />
      <main id="conteudo" className="principal" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="rodape">
        <div className="rodape__conteudo">
          <p>
            <strong>oportuna</strong> · A oportunidade certa, na hora certa.
          </p>
          <p>O edital oficial é sempre a fonte de verdade. Confira as regras completas antes de se candidatar.</p>
          <Link to="/como-funciona">Como funciona</Link>
        </div>
      </footer>
      <ScrollRestoration />
    </>
  );
}

/** Define o título da aba do navegador. */
export function useTitulo(titulo: string | undefined) {
  useEffect(() => {
    document.title = titulo ? `${titulo} · Oportuna` : 'Oportuna';
  }, [titulo]);
}

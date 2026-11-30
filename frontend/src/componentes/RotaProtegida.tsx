import { Link, Navigate, Outlet, useLocation } from 'react-router';
import type { Papel } from '../api/tipos';
import { useAutenticacao } from '../contextos/Autenticacao';
import { Carregando, EstadoVazio } from './Avisos';

/** Exige sessão; com `papel`, exige também o perfil certo (RN-05 e RN-06). */
export function RotaProtegida({ papel }: { papel?: Papel }) {
  const { usuario, iniciando, saiuDe } = useAutenticacao();
  const local = useLocation();

  if (iniciando) return <Carregando texto="Conferindo sua sessão…" />;
  if (!usuario) {
    // Quem acabou de clicar em "Sair" aqui não quer ver a tela de login.
    if (saiuDe === local.pathname) return <Navigate to="/" replace />;
    return <Navigate to="/entrar" replace state={{ de: `${local.pathname}${local.search}` }} />;
  }
  if (papel && usuario.papel !== papel) {
    return (
      <div className="pagina">
        <EstadoVazio
          titulo="Esta área não é para o seu perfil"
          acao={
            <Link className="botao botao--primario" to="/">
              Ver oportunidades
            </Link>
          }
        >
          {papel === 'PUBLICADOR'
            ? 'Só professores e servidores com e-mail @ufc.br publicam e gerenciam oportunidades.'
            : 'Esta área é dos estudantes com e-mail @alu.ufc.br.'}
        </EstadoVazio>
      </div>
    );
  }
  return <Outlet />;
}

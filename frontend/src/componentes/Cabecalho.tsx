import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { useAutenticacao } from '../contextos/Autenticacao';
import { useNotificacoes } from '../contextos/Notificacoes';
import { iniciais } from '../utils/formatos';
import { IconeFechar, IconeMais, IconeMenu, IconeSair, IconeSino } from './Icones';
import { Logo } from './Logo';

function MenuUsuario() {
  const { usuario, sair } = useAutenticacao();
  const local = useLocation();
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    function aoClicarFora(evento: MouseEvent) {
      if (!raiz.current?.contains(evento.target as Node)) setAberto(false);
    }
    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        setAberto(false);
        botao.current?.focus();
      }
    }
    document.addEventListener('mousedown', aoClicarFora);
    document.addEventListener('keydown', aoTeclar);
    return () => {
      document.removeEventListener('mousedown', aoClicarFora);
      document.removeEventListener('keydown', aoTeclar);
    };
  }, [aberto]);

  if (!usuario) return null;
  const perfil = usuario.papel === 'ESTUDANTE' ? usuario.curso : usuario.departamento;

  return (
    <div className="menu-usuario" ref={raiz}>
      <button
        ref={botao}
        type="button"
        className="menu-usuario__botao"
        aria-expanded={aberto}
        aria-haspopup="true"
        aria-controls="menu-usuario-painel"
        onClick={() => setAberto((atual) => !atual)}
      >
        <span className="avatar" aria-hidden="true">
          {iniciais(usuario.nome)}
        </span>
        <span className="visualmente-oculto">Abrir menu da conta de {usuario.nome}</span>
      </button>
      {aberto && (
        <div className="menu-usuario__painel" id="menu-usuario-painel">
          <div className="menu-usuario__identidade">
            <strong>{usuario.nome}</strong>
            <span>{usuario.email}</span>
            <span className="menu-usuario__papel">
              {usuario.papel === 'ESTUDANTE' ? 'Estudante' : 'Publicador'}
              {perfil ? ` · ${perfil}` : ''}
            </span>
          </div>
          <button
            type="button"
            className="menu-usuario__item"
            onClick={() => sair(local.pathname)}
          >
            <IconeSair tamanho={16} /> Sair
          </button>
        </div>
      )}
    </div>
  );
}

function Sino() {
  const { naoLidas } = useNotificacoes();
  const rotulo = naoLidas === 0 ? 'Notificações' : `Notificações, ${naoLidas} não ${naoLidas === 1 ? 'lida' : 'lidas'}`;
  return (
    <NavLink to="/notificacoes" className="sino" aria-label={rotulo} title="Notificações">
      <IconeSino tamanho={20} />
      {naoLidas > 0 && (
        <span className="sino__contador" aria-hidden="true">
          {naoLidas > 99 ? '99+' : naoLidas}
        </span>
      )}
    </NavLink>
  );
}

export function Cabecalho() {
  const { usuario, iniciando } = useAutenticacao();
  const [menuAberto, setMenuAberto] = useState(false);
  const local = useLocation();

  useEffect(() => {
    setMenuAberto(false);
  }, [local.pathname]);

  const classeLink = ({ isActive }: { isActive: boolean }) => `navegacao__link${isActive ? ' navegacao__link--ativo' : ''}`;

  return (
    <header className="cabecalho">
      <div className="cabecalho__conteudo">
        <Logo />

        <nav
          className={`navegacao${menuAberto ? ' navegacao--aberta' : ''}`}
          aria-label="Principal"
          id="navegacao-principal"
        >
          <NavLink to="/" end className={classeLink}>
            Oportunidades
          </NavLink>
          {usuario?.papel === 'ESTUDANTE' && (
            <>
              <NavLink to="/minhas-candidaturas" className={classeLink}>
                Minhas candidaturas
              </NavLink>
              <NavLink to="/interesses" className={classeLink}>
                Meus interesses
              </NavLink>
            </>
          )}
          {usuario?.papel === 'PUBLICADOR' && (
            <>
              <NavLink to="/minhas-vagas" className={classeLink}>
                Minhas vagas
              </NavLink>
              <Link to="/oportunidades/nova" className="botao botao--primario botao--pequeno navegacao__publicar">
                <IconeMais tamanho={16} /> Publicar
              </Link>
            </>
          )}
          {!usuario && !iniciando && (
            <div className="navegacao__visitante">
              <NavLink to="/entrar" className={classeLink}>
                Entrar
              </NavLink>
              <Link to="/cadastro" className="botao botao--primario botao--pequeno">
                Criar conta
              </Link>
            </div>
          )}
        </nav>

        <div className="cabecalho__acoes">
          {usuario && <Sino />}
          {usuario && <MenuUsuario />}
          <button
            type="button"
            className="cabecalho__menu"
            aria-expanded={menuAberto}
            aria-controls="navegacao-principal"
            onClick={() => setMenuAberto((atual) => !atual)}
          >
            {menuAberto ? <IconeFechar tamanho={22} /> : <IconeMenu tamanho={22} />}
            <span className="visualmente-oculto">{menuAberto ? 'Fechar menu' : 'Abrir menu'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { Alerta, AlertaErro } from '../componentes/Avisos';
import { Campo, CampoSenha } from '../componentes/Formulario';
import { useTitulo } from '../componentes/Layout';
import { IconeMarca } from '../componentes/Logo';
import { useAutenticacao } from '../contextos/Autenticacao';

/** Rotas de um perfil só; quem tem o outro perfil não volta para elas depois do login. */
const ROTAS_DO_PAPEL: Record<'ESTUDANTE' | 'PUBLICADOR', RegExp[]> = {
  ESTUDANTE: [/^\/minhas-candidaturas(\/|$)/, /^\/interesses(\/|$)/],
  PUBLICADOR: [/^\/minhas-vagas(\/|$)/, /^\/oportunidades\/nova(\/|$)/, /^\/oportunidades\/[^/]+\/editar(\/|$)/],
};

/** Destino depois do login: a página que pediu a sessão, ou a inicial do perfil se a página for do outro perfil. */
export function destinoDepoisDoLogin(estado: unknown, papel: 'ESTUDANTE' | 'PUBLICADOR'): string {
  const inicio = papel === 'PUBLICADOR' ? '/minhas-vagas' : '/';
  const de = (estado as { de?: unknown } | null)?.de;
  if (typeof de !== 'string' || !de.startsWith('/') || de.startsWith('//')) return inicio;
  const caminho = de.split(/[?#]/)[0];
  const outroPapel = papel === 'PUBLICADOR' ? 'ESTUDANTE' : 'PUBLICADOR';
  return ROTAS_DO_PAPEL[outroPapel].some((rota) => rota.test(caminho)) ? inicio : de;
}

export function Entrar() {
  const { usuario, entrar, sessaoExpirada } = useAutenticacao();
  const local = useLocation();
  const navegar = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erros, setErros] = useState<{ email?: string; senha?: string }>({});
  const [erro, setErro] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);

  useTitulo('Entrar');

  if (usuario && !enviando) return <Navigate to={destinoDepoisDoLogin(local.state, usuario.papel)} replace />;

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    const novos: typeof erros = {};
    if (!email.trim()) novos.email = 'Informe seu e-mail institucional.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) novos.email = 'Este e-mail não parece válido.';
    if (!senha) novos.senha = 'Informe sua senha.';
    setErros(novos);
    if (Object.keys(novos).length > 0) return;

    setErro(null);
    setEnviando(true);
    try {
      const entrou = await entrar(email, senha);
      navegar(destinoDepoisDoLogin(local.state, entrou.papel), { replace: true });
    } catch (falha) {
      setErro(falha);
      setEnviando(false);
    }
  }

  return (
    <div className="pagina pagina--estreita">
      <div className="cartao acesso">
        <div className="acesso__cabecalho">
          <IconeMarca tamanho={44} />
          <h1>Entrar na Oportuna</h1>
          <p>Use o e-mail institucional da universidade.</p>
        </div>

        {sessaoExpirada && <Alerta tipo="atencao" titulo="Sua sessão expirou. Entre de novo para continuar." />}
        <AlertaErro erro={erro} />

        <form onSubmit={enviar} noValidate className="formulario">
          <Campo rotulo="E-mail institucional" erro={erros.email} obrigatorio>
            {(props) => (
              <input
                {...props}
                className="entrada"
                type="email"
                autoComplete="username"
                inputMode="email"
                placeholder="voce@alu.ufc.br"
                value={email}
                onChange={(evento) => {
                  setEmail(evento.target.value);
                  setErros((atuais) => ({ ...atuais, email: undefined }));
                }}
              />
            )}
          </Campo>
          <Campo rotulo="Senha" erro={erros.senha} obrigatorio>
            {(props) => (
              <CampoSenha
                {...props}
                valor={senha}
                aoMudar={(valor) => {
                  setSenha(valor);
                  setErros((atuais) => ({ ...atuais, senha: undefined }));
                }}
                autoComplete="current-password"
              />
            )}
          </Campo>
          <button type="submit" className="botao botao--primario botao--largo" disabled={enviando}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
        </form>

        <p className="acesso__rodape">
          Ainda não tem conta?{' '}
          <Link to="/cadastro" state={local.state}>
            Crie a sua
          </Link>
        </p>
      </div>
    </div>
  );
}

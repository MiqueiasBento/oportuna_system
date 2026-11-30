import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { ErroApi } from '../api';
import { AlertaErro } from '../componentes/Avisos';
import { Campo, CampoSenha } from '../componentes/Formulario';
import { useTitulo } from '../componentes/Layout';
import { IconeMarca } from '../componentes/Logo';
import { useAutenticacao } from '../contextos/Autenticacao';
import { papelPorEmail } from '../utils/formatos';
import { destinoDepoisDoLogin } from './Entrar';

interface Erros {
  nome?: string;
  email?: string;
  curso?: string;
  departamento?: string;
  senha?: string;
}

const SENHA_MINIMA = 8;

export function Cadastro() {
  const { usuario, cadastrar } = useAutenticacao();
  const local = useLocation();
  const navegar = useNavigate();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [curso, setCurso] = useState('');
  const [departamento, setDepartamento] = useState('');
  const [senha, setSenha] = useState('');
  const [erros, setErros] = useState<Erros>({});
  const [erro, setErro] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);

  useTitulo('Criar conta');

  if (usuario && !enviando) return <Navigate to={destinoDepoisDoLogin(local.state, usuario.papel)} replace />;

  // RN-01 e RN-02: o perfil vem do domínio do e-mail, o usuário não escolhe.
  const papel = papelPorEmail(email);

  /** Some com o erro do campo assim que a pessoa mexe nele. */
  function limparErro(campo: keyof Erros) {
    setErros((atuais) => (atuais[campo] ? { ...atuais, [campo]: undefined } : atuais));
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    const novos: Erros = {};
    if (!nome.trim()) novos.nome = 'Informe seu nome completo.';
    if (!email.trim()) novos.email = 'Informe seu e-mail institucional.';
    else if (!papel) novos.email = 'Use um e-mail @alu.ufc.br (estudantes) ou @ufc.br (professores e servidores).';
    if (papel === 'ESTUDANTE' && !curso.trim()) novos.curso = 'Informe seu curso.';
    if (papel === 'PUBLICADOR' && !departamento.trim()) novos.departamento = 'Informe seu departamento.';
    if (senha.length < SENHA_MINIMA) novos.senha = `A senha precisa de pelo menos ${SENHA_MINIMA} caracteres.`;
    setErros(novos);
    if (Object.keys(novos).length > 0) return;

    setErro(null);
    setEnviando(true);
    try {
      const criado = await cadastrar({
        nome: nome.trim(),
        email: email.trim().toLowerCase(),
        senha,
        ...(papel === 'ESTUDANTE' ? { curso: curso.trim() } : { departamento: departamento.trim() }),
      });
      navegar(criado.papel === 'ESTUDANTE' ? '/interesses?boas-vindas=1' : destinoDepoisDoLogin(local.state, criado.papel), {
        replace: true,
      });
    } catch (falha) {
      if (falha instanceof ErroApi && falha.status === 409) {
        // A API só diz "Registro já existe"; aqui o único dado único é o e-mail.
        setErros({ email: 'Já existe uma conta com este e-mail. Use “Entrar” para acessar.' });
      } else {
        setErro(falha);
      }
      setEnviando(false);
    }
  }

  return (
    <div className="pagina pagina--estreita">
      <div className="cartao acesso">
        <div className="acesso__cabecalho">
          <IconeMarca tamanho={44} />
          <h1>Criar conta</h1>
          <p>Estudantes usam o e-mail @alu.ufc.br. Professores e servidores, o @ufc.br.</p>
        </div>

        <AlertaErro erro={erro} />

        <form onSubmit={enviar} noValidate className="formulario">
          <Campo rotulo="Nome completo" erro={erros.nome} obrigatorio>
            {(props) => (
              <input
                {...props}
                className="entrada"
                autoComplete="name"
                value={nome}
                onChange={(evento) => {
                  setNome(evento.target.value);
                  limparErro('nome');
                }}
              />
            )}
          </Campo>

          <Campo
            rotulo="E-mail institucional"
            erro={erros.email}
            obrigatorio
            ajuda={
              papel === 'ESTUDANTE'
                ? 'Sua conta será de estudante: você poderá se candidatar e receber avisos.'
                : papel === 'PUBLICADOR'
                  ? 'Sua conta será de publicador: você poderá divulgar oportunidades e avaliar candidatos.'
                  : 'O tipo de conta é definido pelo domínio do e-mail.'
            }
          >
            {(props) => (
              <input
                {...props}
                className="entrada"
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder="voce@alu.ufc.br"
                value={email}
                onChange={(evento) => {
                  setEmail(evento.target.value);
                  limparErro('email');
                }}
              />
            )}
          </Campo>

          {papel === 'ESTUDANTE' && (
            <Campo rotulo="Curso" erro={erros.curso} obrigatorio>
              {(props) => (
                <input
                  {...props}
                  className="entrada"
                  placeholder="Ex.: Ciência da Computação"
                  value={curso}
                  onChange={(evento) => {
                  setCurso(evento.target.value);
                  limparErro('curso');
                }}
                />
              )}
            </Campo>
          )}
          {papel === 'PUBLICADOR' && (
            <Campo rotulo="Departamento" erro={erros.departamento} obrigatorio>
              {(props) => (
                <input
                  {...props}
                  className="entrada"
                  placeholder="Ex.: Departamento de Computação"
                  value={departamento}
                  onChange={(evento) => {
                  setDepartamento(evento.target.value);
                  limparErro('departamento');
                }}
                />
              )}
            </Campo>
          )}

          <Campo rotulo="Senha" erro={erros.senha} obrigatorio ajuda={`Pelo menos ${SENHA_MINIMA} caracteres.`}>
            {(props) => (
              <CampoSenha
                {...props}
                valor={senha}
                aoMudar={(valor) => {
                  setSenha(valor);
                  limparErro('senha');
                }}
                autoComplete="new-password"
              />
            )}
          </Campo>

          <button type="submit" className="botao botao--primario botao--largo" disabled={enviando}>
            {enviando ? 'Criando conta…' : 'Criar conta'}
          </button>
        </form>

        <p className="acesso__rodape">
          Já tem conta?{' '}
          <Link to="/entrar" state={local.state}>
            Entrar
          </Link>
        </p>
      </div>
    </div>
  );
}

import { Link } from 'react-router';
import { useTitulo } from '../componentes/Layout';

const passosEstudante = [
  {
    titulo: 'Encontre uma oportunidade',
    descricao: 'Busque bolsas e projetos por programa, área, modalidade ou edição. Confira o prazo e leia o edital antes de decidir.',
  },
  {
    titulo: 'Cadastre seus interesses',
    descricao: 'Crie sua conta com e-mail de estudante e escolha os temas sobre os quais deseja receber avisos.',
  },
  {
    titulo: 'Candidate-se e acompanhe',
    descricao: 'Envie sua candidatura pela página da vaga e acompanhe a decisão em Minhas candidaturas.',
  },
];

const passosPublicador = [
  {
    titulo: 'Publique a vaga',
    descricao: 'Entre com seu e-mail institucional e informe programa, orientador, requisitos, vagas e prazo de inscrição.',
  },
  {
    titulo: 'Acompanhe os candidatos',
    descricao: 'Consulte as candidaturas recebidas em Minhas vagas e registre a decisão de cada uma.',
  },
];

function ListaDePassos({ passos }: { passos: typeof passosEstudante }) {
  return (
    <ol className="como-funciona__passos">
      {passos.map((passo, indice) => (
        <li className="cartao como-funciona__passo" key={passo.titulo}>
          <span className="como-funciona__numero" aria-hidden="true">{indice + 1}</span>
          <div>
            <h3>{passo.titulo}</h3>
            <p>{passo.descricao}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function ComoFunciona() {
  useTitulo('Como funciona');

  return (
    <div className="pagina pagina--media como-funciona">
      <header className="como-funciona__introducao">
        <p className="cabecalho-pagina__sobretitulo">Conheça a Oportuna</p>
        <h1>Como funciona</h1>
        <p>Um lugar para divulgar oportunidades acadêmicas e encontrar projetos que combinam com você.</p>
      </header>

      <section aria-labelledby="passos-estudante">
        <h2 id="passos-estudante">Para estudantes</h2>
        <ListaDePassos passos={passosEstudante} />
        <Link to="/" className="botao botao--primario">Explorar oportunidades</Link>
      </section>

      <section aria-labelledby="passos-publicador">
        <h2 id="passos-publicador">Para professores e servidores</h2>
        <ListaDePassos passos={passosPublicador} />
        <Link to="/cadastro" className="botao botao--secundario">Criar conta para publicar</Link>
      </section>

      <p className="nota">O edital oficial define as regras de cada seleção. Leia-o antes de se candidatar.</p>
    </div>
  );
}

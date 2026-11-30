import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api';
import type { MinhaCandidatura, StatusCandidatura } from '../api/tipos';
import { AlertaErro, EsqueletoCartoes, ErroCarregamento, EstadoVazio } from '../componentes/Avisos';
import { BotaoConfirmar } from '../componentes/BotaoConfirmar';
import { EtiquetaModalidade, EtiquetaPrograma, EtiquetaSituacao, EtiquetaStatusCandidatura } from '../componentes/Etiquetas';
import { useTitulo } from '../componentes/Layout';
import { formatarData, tempoRelativo } from '../utils/datas';
import { PENDENTES } from '../utils/rotulos';
import { useRecurso } from '../utils/useRecurso';

type Aba = 'andamento' | 'finalizadas' | 'todas';

const PASSOS = ['Recebida', 'Em análise', 'Decisão'];

function indicePasso(status: StatusCandidatura): number {
  if (status === 'RECEBIDA') return 0;
  if (status === 'EM_ANALISE') return 1;
  return 2;
}

/** Linha do tempo resumida da seção 7.4: Recebida → Em análise → Aprovada ou Recusada. */
function Trilha({ status }: { status: StatusCandidatura }) {
  if (status === 'CANCELADA') return <p className="nota">Você cancelou esta candidatura.</p>;
  const atual = indicePasso(status);
  return (
    <ol className="trilha" aria-label="Andamento da candidatura">
      {PASSOS.map((passo, indice) => {
        const rotulo = indice === 2 && atual === 2 ? (status === 'APROVADA' ? 'Aprovada' : 'Recusada') : passo;
        const estado = indice < atual ? 'feito' : indice === atual ? 'atual' : 'pendente';
        const final = indice === 2 && atual === 2 ? (status === 'APROVADA' ? ' trilha__passo--aprovada' : ' trilha__passo--recusada') : '';
        return (
          <li
            key={passo}
            className={`trilha__passo trilha__passo--${estado}${final}`}
            aria-current={estado === 'atual' ? 'step' : undefined}
          >
            <span className="trilha__marcador" aria-hidden="true" />
            <span className="trilha__rotulo">{rotulo}</span>
          </li>
        );
      })}
    </ol>
  );
}

function CartaoCandidatura({ candidatura, aoCancelar }: { candidatura: MinhaCandidatura; aoCancelar: (id: string) => Promise<void> }) {
  const oportunidade = candidatura.oportunidadeId;
  return (
    <article className="cartao cartao-candidatura">
      <div className="cartao-candidatura__topo">
        <div className="etiquetas">
          {oportunidade && <EtiquetaPrograma nome={oportunidade.programa.nome} />}
          {oportunidade && <EtiquetaModalidade modalidade={oportunidade.modalidade} />}
          {oportunidade && <EtiquetaSituacao oportunidade={oportunidade} />}
        </div>
        <EtiquetaStatusCandidatura status={candidatura.status} />
      </div>
      <h2 className="cartao-candidatura__titulo">
        {oportunidade ? (
          <Link to={`/oportunidades/${oportunidade._id}`}>{oportunidade.titulo}</Link>
        ) : (
          'Oportunidade indisponível'
        )}
      </h2>
      <p className="nota">
        Enviada em {formatarData(candidatura.criadoEm)}
        {candidatura.atualizadoEm !== candidatura.criadoEm && ` · atualizada ${tempoRelativo(candidatura.atualizadoEm)}`}
        {oportunidade && ` · inscrições até ${formatarData(oportunidade.prazo)}`}
      </p>
      <Trilha status={candidatura.status} />
      {candidatura.mensagem && (
        <details className="detalhes">
          <summary>Sua mensagem</summary>
          <p className="texto-livre">{candidatura.mensagem}</p>
        </details>
      )}
      {PENDENTES.includes(candidatura.status) && (
        <div className="cartao-candidatura__acoes">
          <BotaoConfirmar
            variante="perigo"
            tamanho="pequeno"
            pergunta="Cancelar? Você não poderá se candidatar de novo a esta vaga."
            confirmar="Sim, cancelar"
            aoConfirmar={() => aoCancelar(candidatura._id)}
          >
            Cancelar candidatura
          </BotaoConfirmar>
        </div>
      )}
    </article>
  );
}

export function MinhasCandidaturas() {
  const { dados, erro, carregando, recarregar, definir } = useRecurso(() => api.candidaturas.minhas(), []);
  const [aba, setAba] = useState<Aba>('andamento');
  const [erroAcao, setErroAcao] = useState<unknown>(null);

  useTitulo('Minhas candidaturas');

  async function cancelar(id: string) {
    setErroAcao(null);
    try {
      const cancelada = await api.candidaturas.cancelar(id);
      definir((atuais) => atuais?.map((item) => (item._id === id ? { ...item, ...cancelada, oportunidadeId: item.oportunidadeId } : item)));
    } catch (falha) {
      setErroAcao(falha);
      void recarregar();
    }
  }

  const andamento = dados?.filter((item) => PENDENTES.includes(item.status)) ?? [];
  const finalizadas = dados?.filter((item) => !PENDENTES.includes(item.status)) ?? [];
  const visiveis = aba === 'andamento' ? andamento : aba === 'finalizadas' ? finalizadas : (dados ?? []);

  return (
    <div className="pagina">
      <div className="cabecalho-pagina">
        <div>
          <h1>Minhas candidaturas</h1>
          <p className="cabecalho-pagina__subtitulo">Acompanhe cada etapa até a decisão do orientador.</p>
        </div>
      </div>

      {dados && dados.length > 0 && (
        <div className="abas" role="group" aria-label="Filtrar candidaturas">
          {(
            [
              ['andamento', `Em andamento (${andamento.length})`],
              ['finalizadas', `Finalizadas (${finalizadas.length})`],
              ['todas', `Todas (${dados.length})`],
            ] as [Aba, string][]
          ).map(([valor, rotulo]) => (
            <button
              key={valor}
              type="button"
              aria-pressed={aba === valor}
              className={`abas__aba${aba === valor ? ' abas__aba--ativa' : ''}`}
              onClick={() => setAba(valor)}
            >
              {rotulo}
            </button>
          ))}
        </div>
      )}

      <AlertaErro erro={erroAcao} />

      {carregando && !dados ? (
        <EsqueletoCartoes quantidade={2} />
      ) : erro ? (
        <ErroCarregamento erro={erro} tentarDeNovo={recarregar} />
      ) : !dados || dados.length === 0 ? (
        <EstadoVazio
          titulo="Você ainda não se candidatou"
          acao={
            <Link to="/" className="botao botao--primario">
              Ver oportunidades abertas
            </Link>
          }
        >
          Quando encontrar uma bolsa ou projeto que combine com você, a candidatura aparece aqui.
        </EstadoVazio>
      ) : visiveis.length === 0 ? (
        <EstadoVazio titulo={aba === 'andamento' ? 'Nada em andamento' : 'Nenhuma candidatura finalizada'} />
      ) : (
        <div className="lista-cartoes">
          {visiveis.map((candidatura) => (
            <CartaoCandidatura key={candidatura._id} candidatura={candidatura} aoCancelar={cancelar} />
          ))}
        </div>
      )}
    </div>
  );
}

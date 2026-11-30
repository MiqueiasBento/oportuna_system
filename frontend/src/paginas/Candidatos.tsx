import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { api, ErroApi } from '../api';
import type { CandidaturaRecebida, StatusCandidatura } from '../api/tipos';
import { Alerta, AlertaErro, Carregando, ErroCarregamento, EstadoVazio } from '../componentes/Avisos';
import { BotaoConfirmar } from '../componentes/BotaoConfirmar';
import { EtiquetaSituacao, EtiquetaStatusCandidatura } from '../componentes/Etiquetas';
import { IconeEmail, IconeLink, IconeVoltar } from '../componentes/Icones';
import { useTitulo } from '../componentes/Layout';
import { formatarData, formatarDataHora } from '../utils/datas';
import { iniciais, plural } from '../utils/formatos';
import { PENDENTES, situacaoDaOportunidade } from '../utils/rotulos';
import { useRecurso } from '../utils/useRecurso';

type Aba = 'pendentes' | 'aprovadas' | 'recusadas' | 'canceladas' | 'todas';

const FILTRO_ABA: Record<Aba, (status: StatusCandidatura) => boolean> = {
  pendentes: (status) => PENDENTES.includes(status),
  aprovadas: (status) => status === 'APROVADA',
  recusadas: (status) => status === 'RECUSADA',
  canceladas: (status) => status === 'CANCELADA',
  todas: () => true,
};

const ROTULO_ABA: Record<Aba, string> = {
  pendentes: 'Pendentes',
  aprovadas: 'Aprovadas',
  recusadas: 'Recusadas',
  canceladas: 'Canceladas',
  todas: 'Todas',
};

function CartaoCandidato({
  candidatura,
  semVagas,
  aoMudar,
}: {
  candidatura: CandidaturaRecebida;
  semVagas: boolean;
  aoMudar: (id: string, status: 'EM_ANALISE' | 'APROVADA' | 'RECUSADA') => Promise<void>;
}) {
  const estudante = candidatura.estudanteId;
  const [ocupado, setOcupado] = useState(false);
  const pendente = PENDENTES.includes(candidatura.status);

  async function mudar(status: 'EM_ANALISE' | 'APROVADA' | 'RECUSADA') {
    setOcupado(true);
    try {
      await aoMudar(candidatura._id, status);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <article className="cartao candidato">
      <div className="candidato__topo">
        <span className="avatar avatar--grande" aria-hidden="true">
          {estudante ? iniciais(estudante.nome) : '?'}
        </span>
        <div className="candidato__identidade">
          <h2 className="candidato__nome">{estudante?.nome ?? 'Estudante indisponível'}</h2>
          {estudante?.curso && <p className="nota">{estudante.curso}</p>}
        </div>
        <EtiquetaStatusCandidatura status={candidatura.status} />
      </div>

      <div className="candidato__contatos">
        {estudante?.email && (
          <a href={`mailto:${estudante.email}`} className="link-icone">
            <IconeEmail tamanho={16} /> {estudante.email}
          </a>
        )}
        {candidatura.curriculoUrl && (
          <a href={candidatura.curriculoUrl} target="_blank" rel="noopener noreferrer" className="link-icone">
            <IconeLink tamanho={16} /> Currículo
            <span className="visualmente-oculto"> (abre em nova aba)</span>
          </a>
        )}
        <span className="nota" title={formatarDataHora(candidatura.criadoEm)}>
          Enviada em {formatarData(candidatura.criadoEm)}
        </span>
      </div>

      {candidatura.mensagem ? (
        <blockquote className="candidato__mensagem texto-livre">{candidatura.mensagem}</blockquote>
      ) : (
        <p className="nota">Sem mensagem.</p>
      )}

      {pendente && (
        <div className="candidato__acoes">
          {candidatura.status === 'RECEBIDA' && (
            <button type="button" className="botao botao--fantasma botao--pequeno" onClick={() => mudar('EM_ANALISE')} disabled={ocupado}>
              Marcar em análise
            </button>
          )}
          <BotaoConfirmar
            variante="perigo"
            tamanho="pequeno"
            pergunta="Recusar esta candidatura? A decisão é final."
            confirmar="Sim, recusar"
            aoConfirmar={() => mudar('RECUSADA')}
            desabilitado={ocupado}
          >
            Recusar
          </BotaoConfirmar>
          <BotaoConfirmar
            variante="primario"
            tamanho="pequeno"
            pergunta="Aprovar? A decisão é final e ocupa uma vaga."
            confirmar="Sim, aprovar"
            aoConfirmar={() => mudar('APROVADA')}
            desabilitado={ocupado || semVagas}
          >
            Aprovar
          </BotaoConfirmar>
        </div>
      )}
    </article>
  );
}

export function Candidatos() {
  const { id = '' } = useParams();
  const oportunidade = useRecurso(() => api.oportunidades.obter(id), [id]);
  const candidaturas = useRecurso(() => api.oportunidades.candidaturas(id), [id]);
  const [aba, setAba] = useState<Aba>('pendentes');
  const [erroAcao, setErroAcao] = useState<unknown>(null);
  const [erroEncerrar, setErroEncerrar] = useState<unknown>(null);

  useTitulo(oportunidade.dados ? `Candidatos · ${oportunidade.dados.titulo}` : 'Candidatos');

  const carregando = (oportunidade.carregando && !oportunidade.dados) || (candidaturas.carregando && !candidaturas.dados);
  if (carregando) return <Carregando />;

  const erro = oportunidade.erro ?? candidaturas.erro;
  if (erro) {
    const semAcesso = erro instanceof ErroApi && erro.status === 403;
    const naoExiste = erro instanceof ErroApi && (erro.status === 404 || erro.status === 400);
    return (
      <div className="pagina">
        {semAcesso ? (
          <EstadoVazio
            titulo="Só quem publicou vê os candidatos desta oportunidade"
            acao={
              <Link to="/minhas-vagas" className="botao botao--primario">
                Ir para minhas vagas
              </Link>
            }
          />
        ) : naoExiste ? (
          <EstadoVazio
            titulo="Oportunidade não encontrada"
            acao={
              <Link to="/minhas-vagas" className="botao botao--primario">
                Ir para minhas vagas
              </Link>
            }
          />
        ) : (
          <ErroCarregamento
            erro={erro}
            tentarDeNovo={() => {
              void oportunidade.recarregar();
              void candidaturas.recarregar();
            }}
          />
        )}
      </div>
    );
  }

  const vaga = oportunidade.dados!;
  const lista = candidaturas.dados ?? [];
  const situacao = situacaoDaOportunidade(vaga);
  const semVagas = situacao.vagasRestantes === 0;
  const visiveis = lista.filter((candidatura) => FILTRO_ABA[aba](candidatura.status));
  const pendentes = lista.filter((candidatura) => PENDENTES.includes(candidatura.status)).length;

  async function mudarStatus(idCandidatura: string, status: 'EM_ANALISE' | 'APROVADA' | 'RECUSADA') {
    setErroAcao(null);
    try {
      const atualizada = await api.candidaturas.mudarStatus(idCandidatura, status);
      candidaturas.definir((atuais) =>
        atuais?.map((item) => (item._id === idCandidatura ? { ...item, status: atualizada.status, atualizadoEm: atualizada.atualizadoEm } : item)),
      );
      if (status === 'APROVADA') void oportunidade.recarregar();
    } catch (falha) {
      setErroAcao(falha);
      void oportunidade.recarregar();
      void candidaturas.recarregar();
    }
  }

  return (
    <div className="pagina">
      <Link to="/minhas-vagas" className="voltar">
        <IconeVoltar tamanho={16} /> Minhas vagas
      </Link>

      <div className="cabecalho-pagina">
        <div>
          <p className="cabecalho-pagina__sobretitulo">Candidatos</p>
          <h1>{vaga.titulo}</h1>
          <p className="cabecalho-pagina__subtitulo">
            <EtiquetaSituacao oportunidade={vaga} /> {vaga.vagasPreenchidas} de {plural(vaga.vagasTotal, 'vaga')} preenchida
            {vaga.vagasPreenchidas === 1 ? '' : 's'} · inscrições até {formatarData(vaga.prazo)}
          </p>
        </div>
        <Link to={`/oportunidades/${vaga._id}`} className="botao botao--secundario">
          Ver página da oportunidade
        </Link>
      </div>

      {semVagas && vaga.status === 'ABERTA' && (
        <div className="alerta-com-acao">
          <Alerta tipo="atencao" titulo="Todas as vagas foram preenchidas.">
            A oportunidade não recebe mais candidaturas. Você pode encerrá-la; as candidaturas pendentes mantêm o status.
          </Alerta>
          <AlertaErro erro={erroEncerrar} />
          <BotaoConfirmar
            variante="perigo"
            pergunta="Encerrar agora? Não há como reabrir."
            confirmar="Sim, encerrar"
            aoConfirmar={async () => {
              setErroEncerrar(null);
              try {
                oportunidade.definir(await api.oportunidades.encerrar(vaga._id));
              } catch (falha) {
                setErroEncerrar(falha);
              }
            }}
          >
            Encerrar oportunidade
          </BotaoConfirmar>
        </div>
      )}
      {vaga.status === 'ENCERRADA' && pendentes > 0 && (
        <Alerta tipo="info" titulo="Esta oportunidade está encerrada.">
          Você ainda pode decidir as {plural(pendentes, 'candidatura pendente', 'candidaturas pendentes')}.
        </Alerta>
      )}

      {lista.length > 0 && (
        <div className="abas" role="group" aria-label="Filtrar candidatos">
          {(Object.keys(ROTULO_ABA) as Aba[]).map((valor) => {
            const quantidade = lista.filter((candidatura) => FILTRO_ABA[valor](candidatura.status)).length;
            if (quantidade === 0 && valor !== 'pendentes' && valor !== 'todas') return null;
            return (
              <button
                key={valor}
                type="button"
                aria-pressed={aba === valor}
                className={`abas__aba${aba === valor ? ' abas__aba--ativa' : ''}`}
                onClick={() => setAba(valor)}
              >
                {ROTULO_ABA[valor]} ({quantidade})
              </button>
            );
          })}
        </div>
      )}

      <AlertaErro erro={erroAcao} />

      {lista.length === 0 ? (
        <EstadoVazio titulo="Nenhuma candidatura ainda">
          Você recebe um aviso no sino a cada nova candidatura.
        </EstadoVazio>
      ) : visiveis.length === 0 ? (
        <EstadoVazio titulo={aba === 'pendentes' ? 'Nenhuma candidatura aguardando decisão' : 'Nada nesta lista'} />
      ) : (
        <div className="lista-cartoes">
          {visiveis.map((candidatura) => (
            <CartaoCandidato key={candidatura._id} candidatura={candidatura} semVagas={semVagas} aoMudar={mudarStatus} />
          ))}
        </div>
      )}
    </div>
  );
}

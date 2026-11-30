import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { api, ErroApi } from '../api';
import type { MinhaCandidatura, Oportunidade } from '../api/tipos';
import { Alerta, AlertaErro, Carregando, ErroCarregamento, EstadoVazio } from '../componentes/Avisos';
import { BotaoConfirmar } from '../componentes/BotaoConfirmar';
import {
  EtiquetaCategoria,
  EtiquetaModalidade,
  EtiquetaPrograma,
  EtiquetaSituacao,
  EtiquetaStatusCandidatura,
} from '../componentes/Etiquetas';
import { Campo } from '../componentes/Formulario';
import {
  IconeCalendario,
  IconeEmail,
  IconeLink,
  IconeLivro,
  IconeMoeda,
  IconePessoas,
  IconeRelogio,
  IconeVoltar,
} from '../componentes/Icones';
import { useTitulo } from '../componentes/Layout';
import { useAutenticacao } from '../contextos/Autenticacao';
import { useCatalogo } from '../contextos/Catalogo';
import { formatarData, formatarDataLonga } from '../utils/datas';
import { completarUrl, formatarMoeda, plural, urlValida } from '../utils/formatos';
import { PENDENTES, situacaoDaOportunidade } from '../utils/rotulos';
import { useRecurso } from '../utils/useRecurso';

const LIMITE_MENSAGEM = 2000;

function FormularioCandidatura({
  oportunidade,
  aoEnviar,
}: {
  oportunidade: Oportunidade;
  aoEnviar: (candidatura: MinhaCandidatura) => void;
}) {
  const [aberto, setAberto] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const [curriculoUrl, setCurriculoUrl] = useState('');
  const [erroCurriculo, setErroCurriculo] = useState<string>();
  const [erro, setErro] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);

  if (!aberto) {
    return (
      <button type="button" className="botao botao--primario botao--largo" onClick={() => setAberto(true)}>
        Candidatar-se
      </button>
    );
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    const url = completarUrl(curriculoUrl);
    if (url !== curriculoUrl) setCurriculoUrl(url);
    if (url && !urlValida(url)) {
      setErroCurriculo('Informe um link completo, começando com https://');
      return;
    }
    setErroCurriculo(undefined);
    setErro(null);
    setEnviando(true);
    try {
      const criada = await api.candidaturas.criar({
        oportunidadeId: oportunidade._id,
        mensagem: mensagem.trim() || undefined,
        curriculoUrl: url || undefined,
      });
      aoEnviar({ ...criada, oportunidadeId: oportunidade });
    } catch (falha) {
      setErro(falha);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form className="formulario-candidatura" onSubmit={enviar} noValidate>
      <h3>Sua candidatura</h3>
      <AlertaErro erro={erro} />
      <Campo
        rotulo="Mensagem ao orientador"
        ajuda={`Conte por que você se interessa e o que já fez. ${mensagem.length}/${LIMITE_MENSAGEM} caracteres.`}
      >
        {(props) => (
          <textarea
            {...props}
            className="entrada"
            rows={5}
            maxLength={LIMITE_MENSAGEM}
            value={mensagem}
            onChange={(evento) => setMensagem(evento.target.value)}
          />
        )}
      </Campo>
      <Campo
        rotulo="Link do currículo"
        erro={erroCurriculo}
        ajuda="Lattes, LinkedIn ou um arquivo compartilhado. A plataforma não recebe anexos."
      >
        {(props) => (
          <input
            {...props}
            className="entrada"
            type="url"
            inputMode="url"
            placeholder="https://lattes.cnpq.br/…"
            value={curriculoUrl}
            onChange={(evento) => setCurriculoUrl(evento.target.value)}
          />
        )}
      </Campo>
      <p className="nota">Você pode se candidatar uma única vez a cada oportunidade, mesmo se cancelar depois.</p>
      <div className="acoes">
        <button type="submit" className="botao botao--primario" disabled={enviando}>
          {enviando ? 'Enviando…' : 'Enviar candidatura'}
        </button>
        <button type="button" className="botao botao--fantasma" onClick={() => setAberto(false)} disabled={enviando}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

function PainelEstudante({ oportunidade }: { oportunidade: Oportunidade }) {
  const minhas = useRecurso(() => api.candidaturas.minhas(), []);
  const [recemEnviada, setRecemEnviada] = useState(false);
  const situacao = situacaoDaOportunidade(oportunidade);

  if (minhas.carregando && !minhas.dados) return <Carregando texto="Conferindo suas candidaturas…" />;
  const existente = minhas.dados?.find((candidatura) => candidatura.oportunidadeId?._id === oportunidade._id);

  if (existente) {
    return (
      <div className="painel-acao">
        {recemEnviada && (
          <Alerta tipo="sucesso" titulo="Candidatura enviada">
            O orientador foi avisado. Acompanhe o status em Minhas candidaturas.
          </Alerta>
        )}
        <p className="painel-acao__linha">
          Sua candidatura: <EtiquetaStatusCandidatura status={existente.status} />
        </p>
        <p className="nota">Enviada em {formatarData(existente.criadoEm)}.</p>
        <Link to="/minhas-candidaturas" className="botao botao--secundario botao--largo">
          {PENDENTES.includes(existente.status) ? 'Acompanhar ou cancelar' : 'Ver minhas candidaturas'}
        </Link>
      </div>
    );
  }

  if (!situacao.aceitaCandidaturas) {
    return (
      <div className="painel-acao">
        <p className="nota">
          {situacao.tipo === 'PREENCHIDA'
            ? 'Todas as vagas já foram preenchidas. Esta oportunidade não recebe novas candidaturas.'
            : 'As inscrições estão encerradas.'}
        </p>
      </div>
    );
  }

  return (
    <div className="painel-acao">
      <FormularioCandidatura
        oportunidade={oportunidade}
        aoEnviar={(candidatura) => {
          setRecemEnviada(true);
          minhas.definir((atuais) => [candidatura, ...(atuais ?? [])]);
        }}
      />
    </div>
  );
}

function PainelPublicador({ oportunidade, aoAtualizar }: { oportunidade: Oportunidade; aoAtualizar: (o: Oportunidade) => void }) {
  const [erro, setErro] = useState<unknown>(null);
  const aberta = oportunidade.status === 'ABERTA';
  return (
    <div className="painel-acao">
      <p className="painel-acao__titulo">Você publicou esta oportunidade</p>
      <AlertaErro erro={erro} />
      <Link to={`/minhas-vagas/${oportunidade._id}/candidatos`} className="botao botao--primario botao--largo">
        Ver candidatos
      </Link>
      {aberta && (
        <>
          <Link to={`/oportunidades/${oportunidade._id}/editar`} className="botao botao--secundario botao--largo">
            Editar
          </Link>
          <BotaoConfirmar
            variante="perigo"
            pergunta="Encerrar agora? Não há como reabrir."
            confirmar="Sim, encerrar"
            aoConfirmar={async () => {
              setErro(null);
              try {
                aoAtualizar(await api.oportunidades.encerrar(oportunidade._id));
              } catch (falha) {
                setErro(falha);
              }
            }}
          >
            Encerrar inscrições
          </BotaoConfirmar>
        </>
      )}
    </div>
  );
}

export function DetalheOportunidade() {
  const { id = '' } = useParams();
  const local = useLocation();
  const { usuario } = useAutenticacao();
  const { nomeDaArea } = useCatalogo();
  const { dados: oportunidade, erro, carregando, recarregar, definir } = useRecurso(() => api.oportunidades.obter(id), [id]);

  useTitulo(oportunidade?.titulo ?? 'Oportunidade');

  if (carregando && !oportunidade) return <Carregando />;
  if (erro instanceof ErroApi && (erro.status === 404 || erro.status === 400)) {
    return (
      <div className="pagina">
        <EstadoVazio
          titulo="Oportunidade não encontrada"
          acao={
            <Link to="/" className="botao botao--primario">
              Ver oportunidades
            </Link>
          }
        >
          O link pode estar incorreto.
        </EstadoVazio>
      </div>
    );
  }
  if (erro || !oportunidade) {
    return (
      <div className="pagina">
        <ErroCarregamento erro={erro} tentarDeNovo={recarregar} />
      </div>
    );
  }

  const situacao = situacaoDaOportunidade(oportunidade);
  const dono = usuario?.papel === 'PUBLICADOR' && usuario.id === oportunidade.publicadorId;
  const areas = oportunidade.areaIds.map((areaId) => nomeDaArea(areaId)).filter(Boolean) as string[];
  const aviso = dono ? (local.state as { aviso?: 'publicada' | 'editada' } | null)?.aviso : undefined;

  return (
    <div className="pagina">
      <Link to={dono ? '/minhas-vagas' : '/'} className="voltar">
        <IconeVoltar tamanho={16} /> {dono ? 'Minhas vagas' : 'Oportunidades'}
      </Link>

      {aviso && (
        <Alerta tipo="sucesso" titulo={aviso === 'publicada' ? 'Oportunidade publicada.' : 'Alterações salvas.'}>
          {aviso === 'publicada' && 'Os estudantes com interesses compatíveis foram avisados.'}
        </Alerta>
      )}

      <div className="detalhe">
        <article className="detalhe__principal">
          <header className="detalhe__cabecalho">
            <div className="etiquetas">
              <EtiquetaCategoria categoria={oportunidade.programa.categoria} />
              <EtiquetaPrograma nome={oportunidade.programa.nome} />
              <EtiquetaModalidade modalidade={oportunidade.modalidade} />
              <EtiquetaSituacao oportunidade={oportunidade} />
            </div>
            <h1>{oportunidade.titulo}</h1>
            <p className="detalhe__orientador">
              Orientação de <strong>{oportunidade.orientador.nome}</strong> · {oportunidade.orientador.departamento}
            </p>
          </header>

          <section className="cartao secao-texto" aria-labelledby="sobre">
            <h2 id="sobre">Sobre a oportunidade</h2>
            <p className="texto-livre">{oportunidade.descricao}</p>
          </section>

          {oportunidade.requisitos && (
            <section className="cartao secao-texto" aria-labelledby="requisitos">
              <h2 id="requisitos">Requisitos</h2>
              <p className="texto-livre">{oportunidade.requisitos}</p>
            </section>
          )}

          {areas.length > 0 && (
            <section className="cartao secao-texto" aria-labelledby="areas">
              <h2 id="areas">Áreas e cursos</h2>
              <ul className="areas areas--grandes">
                {areas.map((area) => (
                  <li key={area}>{area}</li>
                ))}
              </ul>
            </section>
          )}
        </article>

        <aside className="detalhe__lateral">
          <div className="cartao resumo">
            <dl className="resumo__lista">
              <div className={situacao.tipo === 'PRAZO_PROXIMO' ? 'resumo__item resumo__item--atencao' : 'resumo__item'}>
                <dt>
                  <IconeCalendario tamanho={18} /> Inscrições até
                </dt>
                <dd>
                  {formatarDataLonga(oportunidade.prazo)}
                  {situacao.tipo === 'PRAZO_PROXIMO' && <span className="resumo__extra">{situacao.rotulo}</span>}
                </dd>
              </div>
              <div className="resumo__item">
                <dt>
                  <IconePessoas tamanho={18} /> Vagas
                </dt>
                <dd>
                  {situacao.vagasRestantes === 0
                    ? `Todas as ${plural(oportunidade.vagasTotal, 'vaga')} preenchidas`
                    : `${plural(situacao.vagasRestantes, 'restante')} de ${oportunidade.vagasTotal}`}
                </dd>
              </div>
              <div className="resumo__item">
                <dt>
                  <IconeRelogio tamanho={18} /> Carga horária
                </dt>
                <dd>{oportunidade.cargaHorariaSemanal} horas por semana</dd>
              </div>
              <div className="resumo__item">
                <dt>
                  <IconeMoeda tamanho={18} /> Bolsa
                </dt>
                <dd>
                  {oportunidade.modalidade === 'REMUNERADA' && oportunidade.valorBolsa != null
                    ? `${formatarMoeda(oportunidade.valorBolsa)} por mês`
                    : 'Voluntária, sem bolsa'}
                </dd>
              </div>
              <div className="resumo__item">
                <dt>
                  <IconeLivro tamanho={18} /> Edição
                </dt>
                <dd>{oportunidade.edicao}</dd>
              </div>
              <div className="resumo__item">
                <dt>
                  <IconeEmail tamanho={18} /> Contato
                </dt>
                <dd>
                  <a href={`mailto:${oportunidade.contatoEmail}`}>{oportunidade.contatoEmail}</a>
                </dd>
              </div>
            </dl>

            {oportunidade.editalUrl && (
              <a className="botao botao--secundario botao--largo" href={oportunidade.editalUrl} target="_blank" rel="noopener noreferrer">
                <IconeLink tamanho={16} /> Ler o edital
                <span className="visualmente-oculto"> (abre em nova aba)</span>
              </a>
            )}

            {!usuario && (
              <div className="painel-acao">
                {situacao.aceitaCandidaturas ? (
                  <>
                    <p className="nota">Entre com seu e-mail @alu.ufc.br para se candidatar.</p>
                    <Link to="/entrar" state={{ de: local.pathname }} className="botao botao--primario botao--largo">
                      Entrar para se candidatar
                    </Link>
                  </>
                ) : (
                  <p className="nota">Esta oportunidade não recebe novas candidaturas.</p>
                )}
              </div>
            )}
            {usuario?.papel === 'ESTUDANTE' && <PainelEstudante oportunidade={oportunidade} />}
            {dono && <PainelPublicador oportunidade={oportunidade} aoAtualizar={definir} />}
            {usuario?.papel === 'PUBLICADOR' && !dono && (
              <p className="nota painel-acao">Apenas estudantes podem se candidatar.</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

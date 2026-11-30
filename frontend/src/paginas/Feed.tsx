import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api } from '../api';
import type { Categoria, FiltrosFeed, Modalidade } from '../api/tipos';
import { EsqueletoCartoes, ErroCarregamento, EstadoVazio } from '../componentes/Avisos';
import { CartaoOportunidade } from '../componentes/CartaoOportunidade';
import { IconeBusca, IconeFiltro } from '../componentes/Icones';
import { useTitulo } from '../componentes/Layout';
import { useAutenticacao } from '../contextos/Autenticacao';
import { useCatalogo } from '../contextos/Catalogo';
import { anoAtual } from '../utils/datas';
import { plural } from '../utils/formatos';
import { CATEGORIAS, ROTULO_CATEGORIA, ROTULO_MODALIDADE } from '../utils/rotulos';
import { useRecurso } from '../utils/useRecurso';

const CHAVES_FILTRO = ['categoria', 'programa', 'modalidade', 'area', 'edicao', 'encerradas'] as const;

/** Lê os filtros da URL, para que a busca possa ser compartilhada e sobreviva ao "voltar". */
function filtrosDaUrl(params: URLSearchParams): FiltrosFeed {
  const categoria = params.get('categoria');
  const modalidade = params.get('modalidade');
  const edicao = Number(params.get('edicao'));
  const ano = anoAtual();
  const edicaoValida = Number.isInteger(edicao) && edicao >= 2000 ? edicao : undefined;
  return {
    q: params.get('q') ?? undefined,
    categoria: CATEGORIAS.includes(categoria as Categoria) ? (categoria as Categoria) : undefined,
    programa: params.get('programa') ?? undefined,
    modalidade: modalidade === 'REMUNERADA' || modalidade === 'VOLUNTARIA' ? modalidade : undefined,
    area: params.get('area') ?? undefined,
    edicao: edicaoValida,
    ordem: params.get('ordem') === 'prazo' ? 'prazo' : 'recentes',
    // Edições anteriores só têm oportunidades encerradas (RN-23).
    incluirEncerradas: params.get('encerradas') === '1' || (edicaoValida !== undefined && edicaoValida < ano),
  };
}

export function Feed() {
  const [params, setParams] = useSearchParams();
  const paramsAtuais = useRef(params);
  useEffect(() => {
    paramsAtuais.current = params;
  }, [params]);
  const { usuario } = useAutenticacao();
  const catalogo = useCatalogo();
  const filtros = useMemo(() => filtrosDaUrl(params), [params]);
  const [busca, setBusca] = useState(filtros.q ?? '');
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const idPainel = useId();
  const ano = anoAtual();
  const edicaoExibida = filtros.edicao ?? ano;
  const edicaoAnterior = edicaoExibida < ano;

  useTitulo('Oportunidades');

  const chave = JSON.stringify(filtros);
  const { dados, erro, carregando, recarregar } = useRecurso(() => api.oportunidades.listar(filtros), [chave]);

  // A busca por texto vai para a URL depois de uma pausa na digitação.
  useEffect(() => {
    const atual = params.get('q') ?? '';
    if (busca.trim() === atual) return;
    const espera = window.setTimeout(() => alterar({ q: busca.trim() || null }), 350);
    return () => window.clearTimeout(espera);
  }, [busca]);

  // Mantém o campo de busca coerente quando o "q" da URL muda (voltar/avançar ou "Limpar filtros").
  // Depende só do "q": mudar outro filtro durante a pausa da digitação não pode desfazer o que foi digitado.
  const qDaUrl = params.get('q') ?? '';
  useEffect(() => {
    setBusca((atual) => (atual.trim() === qDaUrl ? atual : qDaUrl));
  }, [qDaUrl]);

  function alterar(mudancas: Record<string, string | null>) {
    // Parte da ref, não de "params": a busca chama isto de um timeout criado num render anterior, e o
    // setParams do react-router (até na forma de função) entrega os parâmetros daquele render,
    // o que apagaria um filtro escolhido durante a pausa da digitação.
    const novos = new URLSearchParams(paramsAtuais.current);
    for (const [chaveFiltro, valor] of Object.entries(mudancas)) {
      if (valor) novos.set(chaveFiltro, valor);
      else novos.delete(chaveFiltro);
    }
    paramsAtuais.current = novos;
    setParams(novos, { replace: true });
  }

  function limpar() {
    setBusca('');
    setParams(new URLSearchParams(), { replace: true });
  }

  const programasVisiveis = filtros.categoria
    ? catalogo.programas.filter((programa) => programa.categoria === filtros.categoria)
    : catalogo.programas;
  const quantidadeFiltros = CHAVES_FILTRO.filter((chaveFiltro) => params.get(chaveFiltro)).length;
  const edicoes = Array.from({ length: 5 }, (_, indice) => ano - indice);

  const titulo = edicaoAnterior
    ? `Oportunidades de ${edicaoExibida}`
    : filtros.incluirEncerradas
      ? 'Todas as oportunidades'
      : 'Oportunidades abertas';

  return (
    <div className="pagina">
      {!usuario && (
        <section className="destaque" aria-labelledby="destaque-titulo">
          <div>
            <p className="destaque__selo">Bolsas e projetos da universidade</p>
            <h1 id="destaque-titulo" className="destaque__titulo">
              A oportunidade certa, na hora certa.
            </h1>
            <p className="destaque__texto">
              Encontre bolsas de pesquisa, extensão e ensino em um só lugar. Diga o que te interessa e a Oportuna avisa
              quando surgir uma vaga para você.
            </p>
          </div>
          <div className="destaque__acoes">
            <Link to="/cadastro" className="botao botao--primario">
              Criar conta com e-mail institucional
            </Link>
            <Link to="/entrar" className="botao botao--secundario">
              Já tenho conta
            </Link>
          </div>
        </section>
      )}

      <div className="cabecalho-pagina">
        <div>
          {usuario ? <h1>{titulo}</h1> : <h2 className="cabecalho-pagina__h2">{titulo}</h2>}
          <p className="cabecalho-pagina__subtitulo">
            Edição {edicaoExibida}
            {!filtros.incluirEncerradas && ' · somente com inscrições abertas'}
          </p>
        </div>
        {usuario?.papel === 'PUBLICADOR' && (
          <Link to="/oportunidades/nova" className="botao botao--primario">
            Publicar oportunidade
          </Link>
        )}
      </div>

      <div className="feed">
        <div className="feed__barra">
          <form
            className="busca"
            role="search"
            onSubmit={(evento) => {
              evento.preventDefault();
              alterar({ q: busca.trim() || null });
            }}
          >
            <label htmlFor="busca-texto" className="visualmente-oculto">
              Buscar oportunidades
            </label>
            <IconeBusca className="busca__icone" />
            <input
              id="busca-texto"
              className="entrada busca__entrada"
              type="search"
              placeholder="Buscar por título ou descrição"
              value={busca}
              onChange={(evento) => setBusca(evento.target.value)}
            />
          </form>
          <div className="feed__ordem">
            <label htmlFor="ordem">Ordenar por</label>
            <select
              id="ordem"
              className="entrada entrada--compacta"
              value={filtros.ordem}
              onChange={(evento) => alterar({ ordem: evento.target.value === 'prazo' ? 'prazo' : null })}
            >
              <option value="recentes">Mais recentes</option>
              <option value="prazo">Prazo mais próximo</option>
            </select>
          </div>
          <button
            type="button"
            className="botao botao--secundario feed__alternar-filtros"
            aria-expanded={filtrosAbertos}
            aria-controls={idPainel}
            onClick={() => setFiltrosAbertos((atual) => !atual)}
          >
            <IconeFiltro tamanho={16} /> Filtros{quantidadeFiltros > 0 ? ` (${quantidadeFiltros})` : ''}
          </button>
        </div>

        <aside
          id={idPainel}
          className={`filtros cartao${filtrosAbertos ? ' filtros--abertos' : ''}`}
          aria-label="Filtros"
        >
          <div className="filtros__cabecalho">
            <h2 className="filtros__titulo">Filtrar</h2>
            {(quantidadeFiltros > 0 || filtros.q) && (
              <button type="button" className="link-botao" onClick={limpar}>
                Limpar filtros
              </button>
            )}
          </div>

          <div className="filtros__campo">
            <label htmlFor="filtro-categoria">Categoria</label>
            <select
              id="filtro-categoria"
              className="entrada"
              value={filtros.categoria ?? ''}
              onChange={(evento) => {
                const categoria = evento.target.value || null;
                const programaAtual = filtros.programa ? catalogo.programaPorId(filtros.programa) : undefined;
                alterar({
                  categoria,
                  programa: programaAtual && categoria && programaAtual.categoria !== categoria ? null : (filtros.programa ?? null),
                });
              }}
            >
              <option value="">Todas</option>
              {CATEGORIAS.map((categoria) => (
                <option key={categoria} value={categoria}>
                  {ROTULO_CATEGORIA[categoria]}
                </option>
              ))}
            </select>
          </div>

          <div className="filtros__campo">
            <label htmlFor="filtro-programa">Programa</label>
            <select
              id="filtro-programa"
              className="entrada"
              value={filtros.programa ?? ''}
              onChange={(evento) => alterar({ programa: evento.target.value || null })}
            >
              <option value="">Todos</option>
              {programasVisiveis.map((programa) => (
                <option key={programa._id} value={programa._id}>
                  {programa.nome}
                </option>
              ))}
            </select>
          </div>

          <div className="filtros__campo">
            <label htmlFor="filtro-modalidade">Modalidade</label>
            <select
              id="filtro-modalidade"
              className="entrada"
              value={filtros.modalidade ?? ''}
              onChange={(evento) => alterar({ modalidade: evento.target.value || null })}
            >
              <option value="">Todas</option>
              {(['REMUNERADA', 'VOLUNTARIA'] as Modalidade[]).map((modalidade) => (
                <option key={modalidade} value={modalidade}>
                  {ROTULO_MODALIDADE[modalidade]}
                </option>
              ))}
            </select>
          </div>

          <div className="filtros__campo">
            <label htmlFor="filtro-area">Área ou curso</label>
            <select
              id="filtro-area"
              className="entrada"
              value={filtros.area ?? ''}
              onChange={(evento) => alterar({ area: evento.target.value || null })}
            >
              <option value="">Todas</option>
              {catalogo.areas.map((area) => (
                <option key={area._id} value={area._id}>
                  {area.nome}
                </option>
              ))}
            </select>
          </div>

          <div className="filtros__campo">
            <label htmlFor="filtro-edicao">Edição</label>
            <select
              id="filtro-edicao"
              className="entrada"
              value={edicaoExibida}
              onChange={(evento) => {
                const valor = Number(evento.target.value);
                alterar({ edicao: valor === ano ? null : String(valor) });
              }}
            >
              {edicoes.map((edicao) => (
                <option key={edicao} value={edicao}>
                  {edicao}
                  {edicao === ano ? ' (atual)' : ''}
                </option>
              ))}
            </select>
          </div>

          <label className="caixa">
            <input
              type="checkbox"
              checked={Boolean(filtros.incluirEncerradas)}
              disabled={edicaoAnterior}
              onChange={(evento) => alterar({ encerradas: evento.target.checked ? '1' : null })}
            />
            <span>
              Incluir encerradas
              {edicaoAnterior && <span className="caixa__ajuda">Edições anteriores mostram todas.</span>}
            </span>
          </label>
        </aside>

        <section className="feed__resultados" aria-labelledby="titulo-resultados">
          <h2 id="titulo-resultados" className="visualmente-oculto">
            Resultados
          </h2>
          <p className="feed__contagem" aria-live="polite">
            {carregando ? 'Buscando…' : dados ? plural(dados.length, 'oportunidade encontrada', 'oportunidades encontradas') : ''}
          </p>
          {carregando && !dados ? (
            <EsqueletoCartoes />
          ) : erro ? (
            <ErroCarregamento erro={erro} tentarDeNovo={recarregar} />
          ) : dados && dados.length === 0 ? (
            <EstadoVazio
              titulo="Nenhuma oportunidade por aqui"
              acao={
                quantidadeFiltros > 0 || filtros.q ? (
                  <button type="button" className="botao botao--secundario" onClick={limpar}>
                    Limpar filtros
                  </button>
                ) : usuario?.papel === 'ESTUDANTE' ? (
                  <Link to="/interesses" className="botao botao--secundario">
                    Configurar meus interesses
                  </Link>
                ) : undefined
              }
            >
              {quantidadeFiltros > 0 || filtros.q
                ? 'Tente outros termos ou remova alguns filtros.'
                : usuario?.papel === 'ESTUDANTE'
                  ? 'Assim que surgir uma vaga que combine com seus interesses, você recebe um aviso.'
                  : 'Novas bolsas e projetos aparecem aqui assim que forem publicados.'}
            </EstadoVazio>
          ) : (
            <div className={`lista-cartoes${carregando ? ' lista-cartoes--atualizando' : ''}`}>
              {dados?.map((oportunidade) => (
                <CartaoOportunidade key={oportunidade._id} oportunidade={oportunidade} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

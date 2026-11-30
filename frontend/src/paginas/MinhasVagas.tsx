import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api';
import type { Oportunidade } from '../api/tipos';
import { EsqueletoCartoes, ErroCarregamento, EstadoVazio } from '../componentes/Avisos';
import { CartaoOportunidade } from '../componentes/CartaoOportunidade';
import { IconeEditar, IconeMais, IconePessoas } from '../componentes/Icones';
import { useTitulo } from '../componentes/Layout';
import { PENDENTES } from '../utils/rotulos';
import { useRecurso } from '../utils/useRecurso';

type Aba = 'abertas' | 'encerradas' | 'todas';

interface Contagem {
  total: number;
  pendentes: number;
}

/** Busca as candidaturas de cada vaga para mostrar quantas aguardam decisão. Falhas viram "sem contagem". */
async function carregarVagas(): Promise<{ oportunidades: Oportunidade[]; contagens: Record<string, Contagem | undefined> }> {
  const oportunidades = await api.oportunidades.minhas();
  const pares = await Promise.all(
    oportunidades.map(async (oportunidade) => {
      try {
        const candidaturas = await api.oportunidades.candidaturas(oportunidade._id);
        const contagem: Contagem = {
          total: candidaturas.length,
          pendentes: candidaturas.filter((candidatura) => PENDENTES.includes(candidatura.status)).length,
        };
        return [oportunidade._id, contagem] as const;
      } catch {
        return [oportunidade._id, undefined] as const;
      }
    }),
  );
  return { oportunidades, contagens: Object.fromEntries(pares) };
}

export function MinhasVagas() {
  const { dados, erro, carregando, recarregar } = useRecurso(carregarVagas, []);
  const [aba, setAba] = useState<Aba>('abertas');

  useTitulo('Minhas vagas');

  const todas = dados?.oportunidades ?? [];
  const agora = Date.now();
  const estaAberta = (oportunidade: Oportunidade) =>
    oportunidade.status === 'ABERTA' && new Date(oportunidade.prazo).getTime() >= agora;
  const abertas = todas.filter(estaAberta);
  const encerradas = todas.filter((oportunidade) => !estaAberta(oportunidade));
  const visiveis = aba === 'abertas' ? abertas : aba === 'encerradas' ? encerradas : todas;
  const totalPendentes = Object.values(dados?.contagens ?? {}).reduce((soma, contagem) => soma + (contagem?.pendentes ?? 0), 0);

  return (
    <div className="pagina">
      <div className="cabecalho-pagina">
        <div>
          <h1>Minhas vagas</h1>
          <p className="cabecalho-pagina__subtitulo">
            {totalPendentes > 0
              ? `${totalPendentes} ${totalPendentes === 1 ? 'candidatura aguarda' : 'candidaturas aguardam'} sua decisão.`
              : 'Oportunidades que você publicou e os candidatos de cada uma.'}
          </p>
        </div>
        <Link to="/oportunidades/nova" className="botao botao--primario">
          <IconeMais tamanho={16} /> Publicar oportunidade
        </Link>
      </div>

      {todas.length > 0 && (
        <div className="abas" role="group" aria-label="Filtrar vagas">
          {(
            [
              ['abertas', `Abertas (${abertas.length})`],
              ['encerradas', `Encerradas (${encerradas.length})`],
              ['todas', `Todas (${todas.length})`],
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

      {carregando && !dados ? (
        <EsqueletoCartoes quantidade={2} />
      ) : erro ? (
        <ErroCarregamento erro={erro} tentarDeNovo={recarregar} />
      ) : todas.length === 0 ? (
        <EstadoVazio
          titulo="Você ainda não publicou oportunidades"
          acao={
            <Link to="/oportunidades/nova" className="botao botao--primario">
              Publicar a primeira
            </Link>
          }
        >
          Ao publicar, os estudantes com interesses compatíveis são avisados na hora.
        </EstadoVazio>
      ) : visiveis.length === 0 ? (
        <EstadoVazio titulo={aba === 'abertas' ? 'Nenhuma vaga aberta' : 'Nenhuma vaga encerrada'} />
      ) : (
        <div className="lista-cartoes">
          {visiveis.map((oportunidade) => {
            const contagem = dados?.contagens[oportunidade._id];
            return (
              <CartaoOportunidade
                key={oportunidade._id}
                oportunidade={oportunidade}
                rodape={
                  <>
                    <p className="cartao-oportunidade__candidatos">
                      <IconePessoas tamanho={16} />
                      {contagem === undefined
                        ? 'Candidaturas indisponíveis'
                        : contagem.total === 0
                          ? 'Nenhuma candidatura ainda'
                          : `${contagem.total} ${contagem.total === 1 ? 'candidatura' : 'candidaturas'}`}
                      {contagem && contagem.pendentes > 0 && (
                        <span className="contador-pendentes">
                          {contagem.pendentes} {contagem.pendentes === 1 ? 'pendente' : 'pendentes'}
                        </span>
                      )}
                    </p>
                    <div className="acoes">
                      {estaAberta(oportunidade) && (
                        <Link to={`/oportunidades/${oportunidade._id}/editar`} className="botao botao--fantasma botao--pequeno">
                          <IconeEditar tamanho={15} /> Editar
                        </Link>
                      )}
                      <Link to={`/minhas-vagas/${oportunidade._id}/candidatos`} className="botao botao--secundario botao--pequeno">
                        Ver candidatos
                      </Link>
                    </div>
                  </>
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

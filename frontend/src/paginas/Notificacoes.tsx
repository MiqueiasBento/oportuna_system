import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api';
import type { Notificacao, TipoNotificacao } from '../api/tipos';
import { AlertaErro, EsqueletoCartoes, ErroCarregamento, EstadoVazio } from '../componentes/Avisos';
import { IconeAlerta, IconeCalendario, IconeCheck, IconePessoas, IconeSino } from '../componentes/Icones';
import { useTitulo } from '../componentes/Layout';
import { useNotificacoes } from '../contextos/Notificacoes';
import { formatarDataHora, tempoRelativo } from '../utils/datas';
import { ROTULO_NOTIFICACAO } from '../utils/rotulos';
import { useRecurso } from '../utils/useRecurso';

/** Para onde cada aviso leva. */
export function destinoDaNotificacao(notificacao: Pick<Notificacao, 'tipo' | 'oportunidadeId'>): string | null {
  const id = notificacao.oportunidadeId;
  switch (notificacao.tipo) {
    case 'STATUS_CANDIDATURA':
      return '/minhas-candidaturas';
    case 'NOVA_CANDIDATURA':
    case 'OPORTUNIDADE_ENCERRADA':
      return id ? `/minhas-vagas/${id}/candidatos` : '/minhas-vagas';
    case 'NOVA_OPORTUNIDADE':
    case 'PRAZO_PROXIMO':
      return id ? `/oportunidades/${id}` : '/';
    default:
      return null;
  }
}

const ICONE: Record<TipoNotificacao, typeof IconeSino> = {
  NOVA_OPORTUNIDADE: IconeSino,
  PRAZO_PROXIMO: IconeCalendario,
  STATUS_CANDIDATURA: IconeCheck,
  NOVA_CANDIDATURA: IconePessoas,
  OPORTUNIDADE_ENCERRADA: IconeAlerta,
};

export function Notificacoes() {
  const [somenteNaoLidas, setSomenteNaoLidas] = useState(false);
  const { definirNaoLidas } = useNotificacoes();
  const { dados, erro, carregando, recarregar, definir } = useRecurso(async () => {
    const resposta = await api.notificacoes.listar(somenteNaoLidas ? false : undefined);
    definirNaoLidas(resposta.naoLidas);
    return resposta;
  }, [somenteNaoLidas]);
  const [erroAcao, setErroAcao] = useState<unknown>(null);
  const [marcandoTodas, setMarcandoTodas] = useState(false);

  useTitulo('Notificações');

  function aplicarLida(ids: string[] | 'todas') {
    if (!dados) return;
    const alvo = (item: Notificacao) => ids === 'todas' || ids.includes(item._id);
    const marcadasAgora = dados.notificacoes.filter((item) => alvo(item) && !item.lida).length;
    const naoLidas = ids === 'todas' ? 0 : Math.max(0, dados.naoLidas - marcadasAgora);
    definir({ notificacoes: dados.notificacoes.map((item) => (alvo(item) ? { ...item, lida: true } : item)), naoLidas });
    definirNaoLidas(naoLidas);
  }

  async function marcar(notificacao: Notificacao) {
    if (notificacao.lida) return;
    aplicarLida([notificacao._id]);
    try {
      await api.notificacoes.marcar(notificacao._id);
    } catch (falha) {
      setErroAcao(falha);
      void recarregar();
    }
  }

  async function marcarTodas() {
    setErroAcao(null);
    setMarcandoTodas(true);
    try {
      await api.notificacoes.marcarTodas();
      aplicarLida('todas');
    } catch (falha) {
      setErroAcao(falha);
    } finally {
      setMarcandoTodas(false);
    }
  }

  const lista = dados?.notificacoes ?? [];
  const naoLidas = dados?.naoLidas ?? 0;

  return (
    <div className="pagina pagina--media">
      <div className="cabecalho-pagina">
        <div>
          <h1>Notificações</h1>
          <p className="cabecalho-pagina__subtitulo">
            {naoLidas === 0 ? 'Tudo em dia.' : `${naoLidas} ${naoLidas === 1 ? 'aviso não lido' : 'avisos não lidos'}.`}
          </p>
        </div>
        <button type="button" className="botao botao--secundario" onClick={marcarTodas} disabled={naoLidas === 0 || marcandoTodas}>
          <IconeCheck tamanho={16} /> Marcar todas como lidas
        </button>
      </div>

      <div className="abas" role="group" aria-label="Filtrar notificações">
        <button type="button" aria-pressed={!somenteNaoLidas} className={`abas__aba${!somenteNaoLidas ? ' abas__aba--ativa' : ''}`} onClick={() => setSomenteNaoLidas(false)}>
          Todas
        </button>
        <button type="button" aria-pressed={somenteNaoLidas} className={`abas__aba${somenteNaoLidas ? ' abas__aba--ativa' : ''}`} onClick={() => setSomenteNaoLidas(true)}>
          Não lidas
        </button>
      </div>

      <AlertaErro erro={erroAcao} />

      {carregando && !dados ? (
        <EsqueletoCartoes quantidade={3} />
      ) : erro ? (
        <ErroCarregamento erro={erro} tentarDeNovo={recarregar} />
      ) : lista.length === 0 ? (
        <EstadoVazio titulo={somenteNaoLidas ? 'Nenhum aviso não lido' : 'Nenhuma notificação ainda'}>
          Avisos sobre novas oportunidades e candidaturas aparecem aqui.
        </EstadoVazio>
      ) : (
        <ul className="notificacoes">
          {lista.map((notificacao) => {
            const Icone = ICONE[notificacao.tipo] ?? IconeSino;
            const destino = destinoDaNotificacao(notificacao);
            return (
              <li key={notificacao._id} className={`notificacao${notificacao.lida ? '' : ' notificacao--nova'}`}>
                <span className={`notificacao__icone notificacao__icone--${notificacao.tipo.toLowerCase()}`} aria-hidden="true">
                  <Icone tamanho={18} />
                </span>
                <div className="notificacao__corpo">
                  <p className="notificacao__tipo">
                    {ROTULO_NOTIFICACAO[notificacao.tipo] ?? 'Aviso'}
                    {!notificacao.lida && <span className="visualmente-oculto"> (não lida)</span>}
                  </p>
                  {destino ? (
                    <Link to={destino} className="notificacao__mensagem" onClick={() => void marcar(notificacao)}>
                      {notificacao.mensagem}
                    </Link>
                  ) : (
                    <p className="notificacao__mensagem">{notificacao.mensagem}</p>
                  )}
                  <time className="notificacao__tempo" dateTime={notificacao.criadoEm} title={formatarDataHora(notificacao.criadoEm)}>
                    {tempoRelativo(notificacao.criadoEm)}
                  </time>
                </div>
                {!notificacao.lida && (
                  <button type="button" className="botao botao--fantasma botao--pequeno notificacao__marcar" onClick={() => void marcar(notificacao)}>
                    Marcar como lida
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

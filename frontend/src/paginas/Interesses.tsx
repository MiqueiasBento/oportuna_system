import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api } from '../api';
import type { Assinatura, Categoria, ModalidadeAssinatura } from '../api/tipos';
import { Alerta, AlertaErro, Carregando, ErroCarregamento } from '../componentes/Avisos';
import { Grupo } from '../componentes/Formulario';
import { IconeCheck } from '../componentes/Icones';
import { useTitulo } from '../componentes/Layout';
import { useCatalogo } from '../contextos/Catalogo';
import { CATEGORIAS, ROTULO_CATEGORIA, ROTULO_MODALIDADE_ASSINATURA } from '../utils/rotulos';
import { useRecurso } from '../utils/useRecurso';

function alternar(lista: string[], id: string): string[] {
  return lista.includes(id) ? lista.filter((item) => item !== id) : [...lista, id];
}

function listarNomes(nomes: string[]): string {
  if (nomes.length <= 1) return nomes.join('');
  return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
}

/** Caixa de categoria: marca ou desmarca todos os programas dela (RN-24). Fica "parcial" quando só alguns estão marcados. */
function CaixaCategoria({ categoria, ids, selecionados, aoMudar }: {
  categoria: Categoria;
  ids: string[];
  selecionados: string[];
  aoMudar: (ids: string[], marcar: boolean) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const marcados = ids.filter((id) => selecionados.includes(id)).length;
  const todos = ids.length > 0 && marcados === ids.length;
  const parcial = marcados > 0 && !todos;
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = parcial;
  }, [parcial]);
  return (
    <label className="caixa caixa--categoria">
      <input ref={ref} type="checkbox" checked={todos} onChange={() => aoMudar(ids, !todos)} />
      <span>
        <span className={`categoria categoria--${categoria.toLowerCase()}`}>
          <span className="categoria__ponto" aria-hidden="true" />
          {ROTULO_CATEGORIA[categoria]}
        </span>
        <span className="caixa__ajuda">Todos os programas desta categoria</span>
      </span>
    </label>
  );
}

export function Interesses() {
  const [params] = useSearchParams();
  const boasVindas = params.get('boas-vindas') === '1';
  const catalogo = useCatalogo();
  const { dados, erro, carregando, recarregar } = useRecurso(() => api.assinatura.obter(), []);
  const [rascunho, setRascunho] = useState<Assinatura | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erroSalvar, setErroSalvar] = useState<unknown>(null);
  const [salvo, setSalvo] = useState(false);

  useTitulo('Meus interesses');

  useEffect(() => {
    if (dados) setRascunho({ ...dados, areaIds: dados.areaIds ?? [], programaIds: dados.programaIds ?? [] });
  }, [dados]);

  const alterado = useMemo(() => {
    if (!dados || !rascunho) return false;
    const ordenar = (lista: string[]) => [...lista].sort().join(',');
    return (
      dados.modalidade !== rascunho.modalidade ||
      dados.avisoSistema !== rascunho.avisoSistema ||
      dados.avisoEmail !== rascunho.avisoEmail ||
      ordenar(dados.areaIds ?? []) !== ordenar(rascunho.areaIds) ||
      ordenar(dados.programaIds ?? []) !== ordenar(rascunho.programaIds)
    );
  }, [dados, rascunho]);

  if ((carregando && !dados) || (catalogo.carregando && catalogo.programas.length === 0)) return <Carregando />;
  if (erro || catalogo.erro) {
    return (
      <div className="pagina">
        <ErroCarregamento erro={erro ?? catalogo.erro} tentarDeNovo={() => { void recarregar(); void catalogo.recarregar(); }} />
      </div>
    );
  }
  if (!rascunho) return <Carregando />;

  function atualizar(mudanca: Partial<Assinatura>) {
    setSalvo(false);
    setRascunho((atual) => (atual ? { ...atual, ...mudanca } : atual));
  }

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    if (!rascunho) return;
    setSalvando(true);
    setErroSalvar(null);
    try {
      const salva = await api.assinatura.salvar(rascunho);
      setRascunho(salva);
      setSalvo(true);
      void recarregar();
    } catch (falha) {
      setErroSalvar(falha);
    } finally {
      setSalvando(false);
    }
  }

  const nomesAreas = rascunho.areaIds.map((id) => catalogo.nomeDaArea(id)).filter(Boolean) as string[];
  const nomesProgramas = rascunho.programaIds.map((id) => catalogo.programaPorId(id)?.nome).filter(Boolean) as string[];
  const semCanal = !rascunho.avisoSistema && !rascunho.avisoEmail;
  const canais = [rascunho.avisoSistema && 'aqui no sistema', rascunho.avisoEmail && 'por e-mail'].filter(Boolean) as string[];
  const modalidadeTexto =
    rascunho.modalidade === 'AMBAS' ? 'remuneradas e voluntárias' : rascunho.modalidade === 'REMUNERADA' ? 'remuneradas' : 'voluntárias';

  return (
    <div className="pagina pagina--media">
      <div className="cabecalho-pagina">
        <div>
          <h1>Meus interesses</h1>
          <p className="cabecalho-pagina__subtitulo">
            A Oportuna avisa você quando for publicada uma oportunidade que combine com o que marcar aqui.
          </p>
        </div>
      </div>

      {boasVindas && (
        <Alerta tipo="sucesso" titulo="Conta criada!">
          Para começar, diga o que te interessa. Você pode mudar isso quando quiser.{' '}
          <Link to="/">Pular e ver as oportunidades</Link>
        </Alerta>
      )}

      <form className="formulario-interesses" onSubmit={salvar}>
        <section className="cartao secao-formulario">
          <Grupo legenda="Modalidade">
            <div className="segmentado segmentado--largo">
              {(['AMBAS', 'REMUNERADA', 'VOLUNTARIA'] as ModalidadeAssinatura[]).map((modalidade) => (
                <label key={modalidade} className="segmentado__opcao">
                  <input
                    type="radio"
                    name="modalidade"
                    checked={rascunho.modalidade === modalidade}
                    onChange={() => atualizar({ modalidade })}
                  />
                  <span>{ROTULO_MODALIDADE_ASSINATURA[modalidade]}</span>
                </label>
              ))}
            </div>
          </Grupo>
        </section>

        <section className="cartao secao-formulario">
          <Grupo legenda="Áreas e cursos" ajuda="Nenhuma marcada significa qualquer área.">
            <div className="fichas">
              {catalogo.areas.map((area) => (
                <label key={area._id} className="ficha">
                  <input
                    type="checkbox"
                    checked={rascunho.areaIds.includes(area._id)}
                    onChange={() => atualizar({ areaIds: alternar(rascunho.areaIds, area._id) })}
                  />
                  <span>{area.nome}</span>
                </label>
              ))}
            </div>
          </Grupo>
        </section>

        <section className="cartao secao-formulario">
          <Grupo legenda="Programas" ajuda="Marcar uma categoria escolhe todos os programas dela. Nenhum marcado significa qualquer programa.">
            <div className="categorias-programas">
              {CATEGORIAS.map((categoria) => {
                const programas = catalogo.programasDaCategoria(categoria);
                if (programas.length === 0) return null;
                const ids = programas.map((programa) => programa._id);
                return (
                  <div key={categoria} className="categorias-programas__grupo">
                    <CaixaCategoria
                      categoria={categoria}
                      ids={ids}
                      selecionados={rascunho.programaIds}
                      aoMudar={(alvo, marcar) =>
                        atualizar({
                          programaIds: marcar
                            ? [...new Set([...rascunho.programaIds, ...alvo])]
                            : rascunho.programaIds.filter((id) => !alvo.includes(id)),
                        })
                      }
                    />
                    <div className="categorias-programas__lista">
                      {programas.map((programa) => (
                        <label key={programa._id} className="caixa">
                          <input
                            type="checkbox"
                            checked={rascunho.programaIds.includes(programa._id)}
                            onChange={() => atualizar({ programaIds: alternar(rascunho.programaIds, programa._id) })}
                          />
                          <span>{programa.nome}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </Grupo>
        </section>

        <section className="cartao secao-formulario">
          <Grupo legenda="Como avisar">
            <label className="interruptor">
              <input type="checkbox" checked={rascunho.avisoSistema} onChange={(evento) => atualizar({ avisoSistema: evento.target.checked })} />
              <span className="interruptor__trilho" aria-hidden="true" />
              <span>
                Aviso aqui no sistema
                <span className="caixa__ajuda">Aparece no sino, no topo da página.</span>
              </span>
            </label>
            <label className="interruptor">
              <input type="checkbox" checked={rascunho.avisoEmail} onChange={(evento) => atualizar({ avisoEmail: evento.target.checked })} />
              <span className="interruptor__trilho" aria-hidden="true" />
              <span>
                E-mail
                <span className="caixa__ajuda">Enviado para o seu e-mail institucional.</span>
              </span>
            </label>
          </Grupo>
          {semCanal && (
            <Alerta tipo="atencao" titulo="Com os dois canais desligados, você não recebe avisos de novas oportunidades.">
              Os avisos sobre suas candidaturas continuam aparecendo no sino.
            </Alerta>
          )}
        </section>

        <div className="resumo-interesses" aria-live="polite">
          <p>
            {semCanal ? (
              'Você não será avisado sobre novas oportunidades.'
            ) : (
              <>
                Você será avisado {listarNomes(canais)} sobre oportunidades <strong>{modalidadeTexto}</strong>
                {nomesProgramas.length > 0 ? (
                  <>
                    {nomesProgramas.length === 1 ? ' do programa ' : ' dos programas '}
                    <strong>{listarNomes(nomesProgramas)}</strong>
                  </>
                ) : (
                  ' de qualquer programa'
                )}
                {nomesAreas.length > 0 ? (
                  <>
                    {nomesAreas.length === 1 ? ' na área ' : ' nas áreas '}
                    <strong>{listarNomes(nomesAreas)}</strong>.
                  </>
                ) : (
                  ' em qualquer área.'
                )}
              </>
            )}
          </p>
        </div>

        <AlertaErro erro={erroSalvar} />

        <div className="barra-salvar">
          <button type="submit" className="botao botao--primario" disabled={salvando || !alterado}>
            {salvando ? 'Salvando…' : 'Salvar interesses'}
          </button>
          {alterado && (
            <button type="button" className="botao botao--fantasma" onClick={() => dados && setRascunho({ ...dados })} disabled={salvando}>
              Desfazer alterações
            </button>
          )}
          <span className="barra-salvar__estado" role="status">
            {salvo && !alterado && (
              <>
                <IconeCheck tamanho={16} /> Interesses salvos
              </>
            )}
          </span>
        </div>
      </form>
    </div>
  );
}

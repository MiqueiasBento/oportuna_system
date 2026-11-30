import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api, ErroApi } from '../api';
import type { EntradaOportunidade, Modalidade, Oportunidade, Usuario } from '../api/tipos';
import { Alerta, AlertaErro, Carregando, ErroCarregamento, EstadoVazio } from '../componentes/Avisos';
import { Campo, Grupo } from '../componentes/Formulario';
import { IconeVoltar } from '../componentes/Icones';
import { useTitulo } from '../componentes/Layout';
import { useAutenticacao } from '../contextos/Autenticacao';
import { useCatalogo } from '../contextos/Catalogo';
import { anoAtual, diaEmFortaleza } from '../utils/datas';
import { completarUrl, urlValida } from '../utils/formatos';
import { CATEGORIAS, ROTULO_CATEGORIA, ROTULO_MODALIDADE } from '../utils/rotulos';

interface Valores {
  titulo: string;
  descricao: string;
  requisitos: string;
  programaId: string;
  edicao: string;
  areaIds: string[];
  modalidade: Modalidade;
  valorBolsa: string;
  vagasTotal: string;
  cargaHorariaSemanal: string;
  prazo: string;
  orientadorNome: string;
  orientadorDepartamento: string;
  contatoEmail: string;
  editalUrl: string;
}

type Erros = Partial<Record<keyof Valores, string>>;

function valoresIniciais(usuario: Usuario | null): Valores {
  return {
    titulo: '',
    descricao: '',
    requisitos: '',
    programaId: '',
    edicao: String(anoAtual()),
    areaIds: [],
    modalidade: 'REMUNERADA',
    valorBolsa: '',
    vagasTotal: '1',
    cargaHorariaSemanal: '',
    prazo: '',
    // RN-07: o orientador vem com os dados do publicador e pode ser alterado.
    orientadorNome: usuario?.nome ?? '',
    orientadorDepartamento: usuario?.departamento ?? '',
    contatoEmail: usuario?.email ?? '',
    editalUrl: '',
  };
}

function valoresDaOportunidade(oportunidade: Oportunidade): Valores {
  return {
    titulo: oportunidade.titulo,
    descricao: oportunidade.descricao,
    requisitos: oportunidade.requisitos ?? '',
    programaId: oportunidade.programa.id,
    edicao: String(oportunidade.edicao),
    areaIds: oportunidade.areaIds,
    modalidade: oportunidade.modalidade,
    valorBolsa: oportunidade.valorBolsa != null ? oportunidade.valorBolsa.toFixed(2).replace('.', ',') : '',
    vagasTotal: String(oportunidade.vagasTotal),
    cargaHorariaSemanal: String(oportunidade.cargaHorariaSemanal),
    prazo: diaEmFortaleza(oportunidade.prazo),
    orientadorNome: oportunidade.orientador.nome,
    orientadorDepartamento: oportunidade.orientador.departamento,
    contatoEmail: oportunidade.contatoEmail,
    editalUrl: oportunidade.editalUrl ?? '',
  };
}

/** Aceita "1.200,50", "1.200", "1200,50" e "1200.50". */
export function lerValorMonetario(texto: string): number {
  const limpo = texto.trim().replace(/[R$\s]/g, '');
  // Com vírgula, ou com pontos só como separador de milhar ("1.200"), segue o formato brasileiro.
  const formatoBrasileiro = limpo.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(limpo);
  const normalizado = formatoBrasileiro ? limpo.replace(/\./g, '').replace(',', '.') : limpo;
  return Number(normalizado);
}

/** Regras da seção 6.2 e RN-07 a RN-13, conferidas antes de enviar. A API valida de novo. */
export function validarOportunidade(
  valores: Valores,
  contexto: { exigeEdital: boolean; vagasPreenchidas: number; hoje: string },
): Erros {
  const erros: Erros = {};
  if (!valores.titulo.trim()) erros.titulo = 'Informe o título.';
  if (!valores.descricao.trim()) erros.descricao = 'Descreva a oportunidade.';
  if (!valores.programaId) erros.programaId = 'Escolha o programa.';
  const edicao = Number(valores.edicao);
  if (!Number.isInteger(edicao) || edicao < 2000) erros.edicao = 'Informe um ano válido.';
  if (valores.areaIds.length === 0) erros.areaIds = 'Marque pelo menos uma área ou curso.';
  if (valores.modalidade === 'REMUNERADA') {
    const valor = lerValorMonetario(valores.valorBolsa);
    if (!valores.valorBolsa.trim() || !Number.isFinite(valor) || valor <= 0) erros.valorBolsa = 'Informe o valor mensal, maior que zero.';
  }
  const vagas = Number(valores.vagasTotal);
  if (!Number.isInteger(vagas) || vagas < 1) erros.vagasTotal = 'Informe ao menos 1 vaga.';
  else if (vagas < contexto.vagasPreenchidas) {
    erros.vagasTotal = `Já há ${contexto.vagasPreenchidas} ${contexto.vagasPreenchidas === 1 ? 'aprovado' : 'aprovados'}. O total não pode ser menor.`;
  }
  const carga = Number(valores.cargaHorariaSemanal);
  if (!Number.isInteger(carga) || carga < 1) erros.cargaHorariaSemanal = 'Informe as horas por semana (número inteiro).';
  if (!valores.prazo) erros.prazo = 'Informe o prazo de inscrição.';
  else if (valores.prazo < contexto.hoje) erros.prazo = 'O prazo precisa ser hoje ou uma data futura.';
  if (!valores.orientadorNome.trim()) erros.orientadorNome = 'Informe o nome do orientador.';
  if (!valores.orientadorDepartamento.trim()) erros.orientadorDepartamento = 'Informe o departamento do orientador.';
  if (!/^[^\s@]+@ufc\.br$/i.test(valores.contatoEmail.trim())) erros.contatoEmail = 'Use um e-mail institucional @ufc.br.';
  const edital = completarUrl(valores.editalUrl);
  if (edital && !urlValida(edital)) erros.editalUrl = 'Informe um link completo, começando com https://';
  else if (!edital && contexto.exigeEdital) erros.editalUrl = 'Este programa exige o link do edital.';
  return erros;
}

function paraEntrada(valores: Valores): EntradaOportunidade {
  return {
    titulo: valores.titulo.trim(),
    descricao: valores.descricao.trim(),
    requisitos: valores.requisitos.trim(),
    cargaHorariaSemanal: Number(valores.cargaHorariaSemanal),
    programaId: valores.programaId,
    edicao: Number(valores.edicao),
    modalidade: valores.modalidade,
    ...(valores.modalidade === 'REMUNERADA' ? { valorBolsa: lerValorMonetario(valores.valorBolsa) } : {}),
    vagasTotal: Number(valores.vagasTotal),
    prazo: valores.prazo,
    contatoEmail: valores.contatoEmail.trim().toLowerCase(),
    ...(valores.editalUrl.trim() ? { editalUrl: completarUrl(valores.editalUrl) } : {}),
    orientador: { nome: valores.orientadorNome.trim(), departamento: valores.orientadorDepartamento.trim() },
    areaIds: valores.areaIds,
  };
}

export function FormularioOportunidade() {
  const { id } = useParams();
  const edicaoDeVaga = Boolean(id);
  const { usuario } = useAutenticacao();
  const catalogo = useCatalogo();
  const navegar = useNavigate();
  const [valores, setValores] = useState<Valores>(() => valoresIniciais(usuario));
  const [original, setOriginal] = useState<Oportunidade | null>(null);
  const [carregando, setCarregando] = useState(edicaoDeVaga);
  const [erroCarregar, setErroCarregar] = useState<unknown>(null);
  const [erros, setErros] = useState<Erros>({});
  const [erroEnvio, setErroEnvio] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);

  useTitulo(edicaoDeVaga ? 'Editar oportunidade' : 'Publicar oportunidade');

  useEffect(() => {
    if (!id) return;
    let ativo = true;
    setCarregando(true);
    api.oportunidades
      .obter(id)
      .then((oportunidade) => {
        if (!ativo) return;
        setOriginal(oportunidade);
        setValores(valoresDaOportunidade(oportunidade));
      })
      .catch((falha) => ativo && setErroCarregar(falha))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, [id]);

  if (carregando || (catalogo.carregando && catalogo.programas.length === 0)) return <Carregando />;
  if (erroCarregar) {
    const naoExiste = erroCarregar instanceof ErroApi && (erroCarregar.status === 404 || erroCarregar.status === 400);
    return (
      <div className="pagina">
        {naoExiste ? (
          <EstadoVazio
            titulo="Oportunidade não encontrada"
            acao={
              <Link to="/minhas-vagas" className="botao botao--primario">
                Ir para minhas vagas
              </Link>
            }
          />
        ) : (
          <ErroCarregamento erro={erroCarregar} />
        )}
      </div>
    );
  }
  if (original && usuario && original.publicadorId !== usuario.id) {
    return (
      <div className="pagina">
        <EstadoVazio
          titulo="Só quem publicou pode editar esta oportunidade"
          acao={
            <Link to="/minhas-vagas" className="botao botao--primario">
              Ir para minhas vagas
            </Link>
          }
        />
      </div>
    );
  }
  if (original?.status === 'ENCERRADA') {
    return (
      <div className="pagina">
        <EstadoVazio
          titulo="Esta oportunidade está encerrada"
          acao={
            <Link to={`/minhas-vagas/${original._id}/candidatos`} className="botao botao--secundario">
              Ver candidatos
            </Link>
          }
        >
          Oportunidades encerradas não podem ser editadas nem reabertas.
        </EstadoVazio>
      </div>
    );
  }

  const programa = valores.programaId ? catalogo.programaPorId(valores.programaId) : undefined;
  const hoje = diaEmFortaleza();

  function mudar<C extends keyof Valores>(campo: C, valor: Valores[C]) {
    setValores((atuais) => ({ ...atuais, [campo]: valor }));
    if (erros[campo]) setErros((atuais) => ({ ...atuais, [campo]: undefined }));
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    const encontrados = validarOportunidade(valores, {
      exigeEdital: Boolean(programa?.exigeEdital),
      vagasPreenchidas: original?.vagasPreenchidas ?? 0,
      hoje,
    });
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) {
      // Leva o foco ao primeiro campo com erro.
      window.requestAnimationFrame(() => {
        document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      });
      return;
    }
    setErroEnvio(null);
    setEnviando(true);
    try {
      const salva = original
        ? await api.oportunidades.editar(original._id, paraEntrada(valores))
        : await api.oportunidades.criar(paraEntrada(valores));
      navegar(`/oportunidades/${salva._id}`, { state: { aviso: original ? 'editada' : 'publicada' } });
    } catch (falha) {
      setErroEnvio(falha);
      setEnviando(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  return (
    <div className="pagina pagina--media">
      <Link to={original ? `/oportunidades/${original._id}` : '/minhas-vagas'} className="voltar">
        <IconeVoltar tamanho={16} /> {original ? 'Voltar para a oportunidade' : 'Minhas vagas'}
      </Link>
      <div className="cabecalho-pagina">
        <div>
          <h1>{original ? 'Editar oportunidade' : 'Publicar oportunidade'}</h1>
          <p className="cabecalho-pagina__subtitulo">
            {original
              ? 'As mudanças aparecem na hora para os estudantes. Quem já foi avisado não recebe um novo aviso.'
              : 'Ao publicar, os estudantes com interesses compatíveis são avisados.'}
          </p>
        </div>
      </div>

      <AlertaErro erro={erroEnvio} titulo={original ? 'Não foi possível salvar' : 'Não foi possível publicar'} />
      {Object.values(erros).some(Boolean) && (
        <Alerta tipo="erro" titulo="Revise os campos destacados antes de continuar." />
      )}

      <form className="formulario" onSubmit={enviar} noValidate>
        <section className="cartao secao-formulario">
          <h2 className="secao-formulario__titulo">A oportunidade</h2>
          <Campo rotulo="Título" erro={erros.titulo} obrigatorio>
            {(props) => (
              <input
                {...props}
                className="entrada"
                placeholder="Ex.: Bolsista em visão computacional para agricultura"
                value={valores.titulo}
                onChange={(evento) => mudar('titulo', evento.target.value)}
              />
            )}
          </Campo>
          <Campo rotulo="Descrição" erro={erros.descricao} obrigatorio ajuda="O que o estudante vai fazer, o que vai aprender e como é a rotina.">
            {(props) => (
              <textarea
                {...props}
                className="entrada"
                rows={6}
                value={valores.descricao}
                onChange={(evento) => mudar('descricao', evento.target.value)}
              />
            )}
          </Campo>
          <Campo rotulo="Requisitos" ajuda="Semestre mínimo, disciplinas cursadas, conhecimentos desejados.">
            {(props) => (
              <textarea
                {...props}
                className="entrada"
                rows={3}
                value={valores.requisitos}
                onChange={(evento) => mudar('requisitos', evento.target.value)}
              />
            )}
          </Campo>
        </section>

        <section className="cartao secao-formulario">
          <h2 className="secao-formulario__titulo">Classificação</h2>
          <div className="grade-campos">
            <Campo
              rotulo="Programa"
              erro={erros.programaId}
              obrigatorio
              ajuda={
                programa
                  ? `Categoria: ${ROTULO_CATEGORIA[programa.categoria]}. ${programa.exigeEdital ? 'Exige link do edital.' : 'Não exige edital.'}`
                  : 'A categoria é definida pelo programa.'
              }
            >
              {(props) => (
                <select {...props} className="entrada" value={valores.programaId} onChange={(evento) => mudar('programaId', evento.target.value)}>
                  <option value="">Escolha…</option>
                  {CATEGORIAS.map((categoria) => {
                    const programas = catalogo.programasDaCategoria(categoria);
                    if (programas.length === 0) return null;
                    return (
                      <optgroup key={categoria} label={ROTULO_CATEGORIA[categoria]}>
                        {programas.map((item) => (
                          <option key={item._id} value={item._id}>
                            {item.nome}
                          </option>
                        ))}
                      </optgroup>
                    );
                  })}
                </select>
              )}
            </Campo>
            <Campo rotulo="Edição (ano)" erro={erros.edicao} obrigatorio>
              {(props) => (
                <input
                  {...props}
                  className="entrada"
                  type="number"
                  inputMode="numeric"
                  min={2000}
                  value={valores.edicao}
                  onChange={(evento) => mudar('edicao', evento.target.value)}
                />
              )}
            </Campo>
          </div>
          <Grupo legenda="Áreas ou cursos" obrigatorio erro={erros.areaIds} ajuda="Usadas para avisar os estudantes interessados.">
            <div className="fichas">
              {catalogo.areas.map((area) => (
                <label key={area._id} className="ficha">
                  <input
                    type="checkbox"
                    checked={valores.areaIds.includes(area._id)}
                    aria-invalid={erros.areaIds ? true : undefined}
                    onChange={() =>
                      mudar(
                        'areaIds',
                        valores.areaIds.includes(area._id)
                          ? valores.areaIds.filter((item) => item !== area._id)
                          : [...valores.areaIds, area._id],
                      )
                    }
                  />
                  <span>{area.nome}</span>
                </label>
              ))}
            </div>
          </Grupo>
        </section>

        <section className="cartao secao-formulario">
          <h2 className="secao-formulario__titulo">Vagas e prazo</h2>
          <Grupo legenda="Modalidade" obrigatorio>
            <div className="segmentado segmentado--largo">
              {(['REMUNERADA', 'VOLUNTARIA'] as Modalidade[]).map((modalidade) => (
                <label key={modalidade} className="segmentado__opcao">
                  <input
                    type="radio"
                    name="modalidade"
                    checked={valores.modalidade === modalidade}
                    onChange={() => mudar('modalidade', modalidade)}
                  />
                  <span>{ROTULO_MODALIDADE[modalidade]}</span>
                </label>
              ))}
            </div>
          </Grupo>
          <div className="grade-campos">
            {valores.modalidade === 'REMUNERADA' && (
              <Campo rotulo="Valor mensal da bolsa (R$)" erro={erros.valorBolsa} obrigatorio>
                {(props) => (
                  <input
                    {...props}
                    className="entrada"
                    inputMode="decimal"
                    placeholder="700,00"
                    value={valores.valorBolsa}
                    onChange={(evento) => mudar('valorBolsa', evento.target.value)}
                  />
                )}
              </Campo>
            )}
            <Campo
              rotulo="Número de vagas"
              erro={erros.vagasTotal}
              obrigatorio
              ajuda={original && original.vagasPreenchidas > 0 ? `${original.vagasPreenchidas} já preenchida(s).` : undefined}
            >
              {(props) => (
                <input
                  {...props}
                  className="entrada"
                  type="number"
                  inputMode="numeric"
                  min={Math.max(1, original?.vagasPreenchidas ?? 0)}
                  value={valores.vagasTotal}
                  onChange={(evento) => mudar('vagasTotal', evento.target.value)}
                />
              )}
            </Campo>
            <Campo rotulo="Carga horária semanal (horas)" erro={erros.cargaHorariaSemanal} obrigatorio>
              {(props) => (
                <input
                  {...props}
                  className="entrada"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={valores.cargaHorariaSemanal}
                  onChange={(evento) => mudar('cargaHorariaSemanal', evento.target.value)}
                />
              )}
            </Campo>
            <Campo rotulo="Inscrições até" erro={erros.prazo} obrigatorio ajuda="Vale até o fim do dia, no horário de Fortaleza.">
              {(props) => (
                <input
                  {...props}
                  className="entrada"
                  type="date"
                  min={hoje}
                  value={valores.prazo}
                  onChange={(evento) => mudar('prazo', evento.target.value)}
                />
              )}
            </Campo>
          </div>
        </section>

        <section className="cartao secao-formulario">
          <h2 className="secao-formulario__titulo">Orientação e contato</h2>
          <div className="grade-campos">
            <Campo rotulo="Professor orientador" erro={erros.orientadorNome} obrigatorio>
              {(props) => (
                <input
                  {...props}
                  className="entrada"
                  value={valores.orientadorNome}
                  onChange={(evento) => mudar('orientadorNome', evento.target.value)}
                />
              )}
            </Campo>
            <Campo rotulo="Departamento do orientador" erro={erros.orientadorDepartamento} obrigatorio>
              {(props) => (
                <input
                  {...props}
                  className="entrada"
                  value={valores.orientadorDepartamento}
                  onChange={(evento) => mudar('orientadorDepartamento', evento.target.value)}
                />
              )}
            </Campo>
            <Campo rotulo="E-mail de contato" erro={erros.contatoEmail} obrigatorio>
              {(props) => (
                <input
                  {...props}
                  className="entrada"
                  type="email"
                  inputMode="email"
                  value={valores.contatoEmail}
                  onChange={(evento) => mudar('contatoEmail', evento.target.value)}
                />
              )}
            </Campo>
            <Campo
              rotulo="Link do edital"
              erro={erros.editalUrl}
              obrigatorio={Boolean(programa?.exigeEdital)}
              ajuda="O edital oficial é a fonte de verdade sobre a seleção."
            >
              {(props) => (
                <input
                  {...props}
                  className="entrada"
                  type="url"
                  inputMode="url"
                  placeholder="https://"
                  value={valores.editalUrl}
                  onChange={(evento) => mudar('editalUrl', evento.target.value)}
                />
              )}
            </Campo>
          </div>
        </section>

        <div className="barra-salvar">
          <button type="submit" className="botao botao--primario" disabled={enviando}>
            {enviando ? 'Salvando…' : original ? 'Salvar alterações' : 'Publicar oportunidade'}
          </button>
          <Link to={original ? `/oportunidades/${original._id}` : '/minhas-vagas'} className="botao botao--fantasma">
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  );
}

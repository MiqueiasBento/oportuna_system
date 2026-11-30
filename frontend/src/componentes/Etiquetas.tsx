import type { Categoria, Modalidade, Oportunidade, StatusCandidatura } from '../api/tipos';
import {
  ROTULO_CATEGORIA,
  ROTULO_MODALIDADE,
  ROTULO_STATUS_CANDIDATURA,
  situacaoDaOportunidade,
} from '../utils/rotulos';

export function EtiquetaCategoria({ categoria }: { categoria: Categoria }) {
  return (
    <span className={`categoria categoria--${categoria.toLowerCase()}`}>
      <span className="categoria__ponto" aria-hidden="true" />
      {ROTULO_CATEGORIA[categoria]}
    </span>
  );
}

export function EtiquetaPrograma({ nome }: { nome: string }) {
  return <span className="etiqueta etiqueta--contorno">{nome}</span>;
}

export function EtiquetaModalidade({ modalidade }: { modalidade: Modalidade }) {
  return (
    <span className={`etiqueta etiqueta--${modalidade === 'REMUNERADA' ? 'remunerada' : 'voluntaria'}`}>
      {ROTULO_MODALIDADE[modalidade]}
    </span>
  );
}

const CLASSE_STATUS: Record<StatusCandidatura, string> = {
  RECEBIDA: 'neutra',
  EM_ANALISE: 'atencao',
  APROVADA: 'sucesso',
  RECUSADA: 'perigo',
  CANCELADA: 'apagada',
};

export function EtiquetaStatusCandidatura({ status }: { status: StatusCandidatura }) {
  return (
    <span className={`status status--${CLASSE_STATUS[status]}`}>{ROTULO_STATUS_CANDIDATURA[status]}</span>
  );
}

const CLASSE_SITUACAO = {
  ABERTA: 'aberta',
  PRAZO_PROXIMO: 'atencao',
  PREENCHIDA: 'perigo',
  ENCERRADA: 'neutra',
} as const;

export function EtiquetaSituacao({
  oportunidade,
}: {
  oportunidade: Pick<Oportunidade, 'status' | 'prazo' | 'vagasTotal' | 'vagasPreenchidas'>;
}) {
  const situacao = situacaoDaOportunidade(oportunidade);
  return <span className={`status status--${CLASSE_SITUACAO[situacao.tipo]}`}>{situacao.rotulo}</span>;
}

import type {
  Categoria,
  Modalidade,
  ModalidadeAssinatura,
  Oportunidade,
  StatusCandidatura,
  TipoNotificacao,
} from '../api/tipos';
import { diasAtePrazo } from './datas';

export const ROTULO_CATEGORIA: Record<Categoria, string> = {
  PESQUISA: 'Pesquisa',
  EXTENSAO: 'Extensão',
  ENSINO: 'Ensino',
  OUTRO: 'Outro',
};
export const CATEGORIAS = Object.keys(ROTULO_CATEGORIA) as Categoria[];

export const ROTULO_MODALIDADE: Record<Modalidade, string> = {
  REMUNERADA: 'Remunerada',
  VOLUNTARIA: 'Voluntária',
};

export const ROTULO_MODALIDADE_ASSINATURA: Record<ModalidadeAssinatura, string> = {
  AMBAS: 'Ambas',
  REMUNERADA: 'Só remuneradas',
  VOLUNTARIA: 'Só voluntárias',
};

export const ROTULO_STATUS_CANDIDATURA: Record<StatusCandidatura, string> = {
  RECEBIDA: 'Recebida',
  EM_ANALISE: 'Em análise',
  APROVADA: 'Aprovada',
  RECUSADA: 'Recusada',
  CANCELADA: 'Cancelada',
};

export const ROTULO_NOTIFICACAO: Record<TipoNotificacao, string> = {
  NOVA_OPORTUNIDADE: 'Nova oportunidade',
  STATUS_CANDIDATURA: 'Candidatura',
  NOVA_CANDIDATURA: 'Nova candidatura',
  OPORTUNIDADE_ENCERRADA: 'Oportunidade encerrada',
  PRAZO_PROXIMO: 'Prazo próximo',
};

export const PENDENTES: StatusCandidatura[] = ['RECEBIDA', 'EM_ANALISE'];

/** A partir de quantos dias o prazo aparece em destaque ("Faltam N dias"). */
export const DIAS_ALERTA_PRAZO = 7;

export type TipoSituacao = 'ABERTA' | 'PRAZO_PROXIMO' | 'PREENCHIDA' | 'ENCERRADA';

export interface Situacao {
  tipo: TipoSituacao;
  rotulo: string;
  aceitaCandidaturas: boolean;
  vagasRestantes: number;
  dias: number;
}

/** Situação exibida da oportunidade (identidade visual: Aberta, Encerrada, "Faltam N dias", "Todas as vagas preenchidas"). */
export function situacaoDaOportunidade(
  oportunidade: Pick<Oportunidade, 'status' | 'prazo' | 'vagasTotal' | 'vagasPreenchidas'>,
  agora: Date = new Date(),
): Situacao {
  const vagasRestantes = Math.max(0, oportunidade.vagasTotal - oportunidade.vagasPreenchidas);
  const dias = diasAtePrazo(oportunidade.prazo, agora);
  const vencida = new Date(oportunidade.prazo).getTime() < agora.getTime();
  if (oportunidade.status === 'ENCERRADA' || vencida) {
    return { tipo: 'ENCERRADA', rotulo: 'Encerrada', aceitaCandidaturas: false, vagasRestantes, dias };
  }
  if (vagasRestantes === 0) {
    return { tipo: 'PREENCHIDA', rotulo: 'Todas as vagas preenchidas', aceitaCandidaturas: false, vagasRestantes, dias };
  }
  if (dias <= DIAS_ALERTA_PRAZO) {
    const rotulo = dias <= 0 ? 'Último dia' : dias === 1 ? 'Falta 1 dia' : `Faltam ${dias} dias`;
    return { tipo: 'PRAZO_PROXIMO', rotulo, aceitaCandidaturas: true, vagasRestantes, dias };
  }
  return { tipo: 'ABERTA', rotulo: 'Aberta', aceitaCandidaturas: true, vagasRestantes, dias };
}

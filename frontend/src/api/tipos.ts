// Tipos das respostas da API. Os nomes seguem o modelo de dados (docs/modelo-dados.md).

export type Papel = 'ESTUDANTE' | 'PUBLICADOR';
export type Categoria = 'PESQUISA' | 'EXTENSAO' | 'ENSINO' | 'OUTRO';
export type Modalidade = 'REMUNERADA' | 'VOLUNTARIA';
export type ModalidadeAssinatura = Modalidade | 'AMBAS';
export type StatusOportunidade = 'ABERTA' | 'ENCERRADA';
export type StatusCandidatura = 'RECEBIDA' | 'EM_ANALISE' | 'APROVADA' | 'RECUSADA' | 'CANCELADA';
export type TipoNotificacao =
  | 'NOVA_OPORTUNIDADE'
  | 'STATUS_CANDIDATURA'
  | 'NOVA_CANDIDATURA'
  | 'OPORTUNIDADE_ENCERRADA'
  | 'PRAZO_PROXIMO';

export interface Assinatura {
  modalidade: ModalidadeAssinatura;
  avisoSistema: boolean;
  avisoEmail: boolean;
  areaIds: string[];
  programaIds: string[];
}

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  papel: Papel;
  curso?: string;
  departamento?: string;
  assinatura?: Assinatura;
}

export interface Sessao {
  usuario: Usuario;
  token: string;
}

export interface Programa {
  _id: string;
  nome: string;
  categoria: Categoria;
  exigeEdital: boolean;
  ativo: boolean;
}

export interface Area {
  _id: string;
  nome: string;
}

export interface Oportunidade {
  _id: string;
  titulo: string;
  descricao: string;
  requisitos?: string;
  cargaHorariaSemanal: number;
  programa: { id: string; nome: string; categoria: Categoria };
  edicao: number;
  modalidade: Modalidade;
  valorBolsa?: number;
  vagasTotal: number;
  vagasPreenchidas: number;
  /** ISO. Vale até o fim do dia no fuso de Fortaleza (RN-12). */
  prazo: string;
  contatoEmail: string;
  editalUrl?: string;
  orientador: { nome: string; departamento: string };
  areaIds: string[];
  status: StatusOportunidade;
  publicadorId: string;
  criadoEm: string;
  atualizadoEm: string;
}

/** Corpo de criação e edição (`POST` e `PUT /oportunidades`). */
export interface EntradaOportunidade {
  titulo: string;
  descricao: string;
  requisitos?: string;
  cargaHorariaSemanal: number;
  programaId: string;
  edicao?: number;
  modalidade: Modalidade;
  valorBolsa?: number;
  vagasTotal: number;
  /** AAAA-MM-DD */
  prazo: string;
  contatoEmail: string;
  editalUrl?: string;
  orientador?: { nome: string; departamento: string };
  areaIds: string[];
}

export type ResumoOportunidade = Pick<
  Oportunidade,
  '_id' | 'titulo' | 'status' | 'prazo' | 'programa' | 'modalidade' | 'vagasTotal' | 'vagasPreenchidas' | 'edicao'
>;

export interface Candidatura {
  _id: string;
  oportunidadeId: string;
  estudanteId: string;
  mensagem?: string;
  curriculoUrl?: string;
  status: StatusCandidatura;
  criadoEm: string;
  atualizadoEm: string;
}

/** `GET /candidaturas/minhas`: a oportunidade vem resumida (ou nula, se não existir mais). */
export interface MinhaCandidatura extends Omit<Candidatura, 'oportunidadeId'> {
  oportunidadeId: ResumoOportunidade | null;
}

/** `GET /oportunidades/:id/candidaturas`: o estudante vem com nome, e-mail e curso. */
export interface CandidaturaRecebida extends Omit<Candidatura, 'estudanteId'> {
  estudanteId: { _id: string; nome: string; email: string; curso?: string } | null;
}

export interface Notificacao {
  _id: string;
  tipo: TipoNotificacao;
  mensagem: string;
  lida: boolean;
  criadoEm: string;
  oportunidadeId?: string;
  candidaturaId?: string;
}

export interface FiltrosFeed {
  q?: string;
  categoria?: Categoria;
  programa?: string;
  modalidade?: Modalidade;
  area?: string;
  edicao?: number;
  ordem?: 'recentes' | 'prazo';
  incluirEncerradas?: boolean;
}

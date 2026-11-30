import { requisicao } from './cliente';
import type {
  Area,
  Assinatura,
  Candidatura,
  CandidaturaRecebida,
  EntradaOportunidade,
  FiltrosFeed,
  MinhaCandidatura,
  Notificacao,
  Oportunidade,
  Programa,
  Sessao,
  StatusCandidatura,
  Usuario,
} from './tipos';

export { ErroApi, mensagemDeErro, token, API_URL, EVENTO_SESSAO_EXPIRADA } from './cliente';
export type { DetalheErro } from './cliente';

export interface DadosCadastro {
  nome: string;
  email: string;
  senha: string;
  curso?: string;
  departamento?: string;
}

/** Monta a query string do feed só com os filtros preenchidos. */
export function queryDoFeed(filtros: FiltrosFeed): string {
  const params = new URLSearchParams();
  if (filtros.q?.trim()) params.set('q', filtros.q.trim());
  if (filtros.categoria) params.set('categoria', filtros.categoria);
  if (filtros.programa) params.set('programa', filtros.programa);
  if (filtros.modalidade) params.set('modalidade', filtros.modalidade);
  if (filtros.area) params.set('area', filtros.area);
  if (filtros.edicao) params.set('edicao', String(filtros.edicao));
  if (filtros.ordem) params.set('ordem', filtros.ordem);
  if (filtros.incluirEncerradas) params.set('incluirEncerradas', 'true');
  const texto = params.toString();
  return texto ? `?${texto}` : '';
}

export const api = {
  auth: {
    entrar: (email: string, senha: string) => requisicao<Sessao>('POST', '/auth/login', { email, senha }),
    cadastrar: (dados: DadosCadastro) => requisicao<Sessao>('POST', '/auth/cadastro', dados),
    eu: () => requisicao<{ usuario: Usuario }>('GET', '/auth/me'),
  },
  catalogo: {
    programas: () => requisicao<Programa[]>('GET', '/programas'),
    areas: () => requisicao<Area[]>('GET', '/areas'),
  },
  oportunidades: {
    listar: (filtros: FiltrosFeed = {}) => requisicao<Oportunidade[]>('GET', `/oportunidades${queryDoFeed(filtros)}`),
    obter: (id: string) => requisicao<Oportunidade>('GET', `/oportunidades/${id}`),
    minhas: () => requisicao<Oportunidade[]>('GET', '/minhas-oportunidades'),
    criar: (dados: EntradaOportunidade) => requisicao<Oportunidade>('POST', '/oportunidades', dados),
    editar: (id: string, dados: EntradaOportunidade) => requisicao<Oportunidade>('PUT', `/oportunidades/${id}`, dados),
    encerrar: (id: string) => requisicao<Oportunidade>('PATCH', `/oportunidades/${id}/encerrar`),
    candidaturas: (id: string) => requisicao<CandidaturaRecebida[]>('GET', `/oportunidades/${id}/candidaturas`),
  },
  candidaturas: {
    criar: (dados: { oportunidadeId: string; mensagem?: string; curriculoUrl?: string }) =>
      requisicao<Candidatura>('POST', '/candidaturas', dados),
    minhas: () => requisicao<MinhaCandidatura[]>('GET', '/candidaturas/minhas'),
    cancelar: (id: string) => requisicao<Candidatura>('PATCH', `/candidaturas/${id}/cancelar`),
    mudarStatus: (id: string, status: Exclude<StatusCandidatura, 'RECEBIDA' | 'CANCELADA'>) =>
      requisicao<Candidatura>('PATCH', `/candidaturas/${id}/status`, { status }),
  },
  assinatura: {
    obter: () => requisicao<Assinatura>('GET', '/assinatura'),
    salvar: (dados: Assinatura) => requisicao<Assinatura>('PUT', '/assinatura', dados),
  },
  notificacoes: {
    listar: (lida?: boolean) =>
      requisicao<{ notificacoes: Notificacao[]; naoLidas: number }>(
        'GET',
        `/notificacoes${lida === undefined ? '' : `?lida=${lida}`}`,
      ),
    marcarTodas: () => requisicao<{ atualizadas: number }>('PATCH', '/notificacoes/lidas'),
    marcar: (id: string) => requisicao<Notificacao>('PATCH', `/notificacoes/${id}/lida`),
  },
};

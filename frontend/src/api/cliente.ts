export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');

const CHAVE_TOKEN = 'oportuna.token';

export interface DetalheErro {
  campo: string;
  mensagem: string;
}

/** Erro devolvido pela API no formato `{ erro, detalhes? }`, ou falha de rede (status 0). */
export class ErroApi extends Error {
  readonly status: number;
  readonly detalhes: DetalheErro[];

  constructor(status: number, mensagem: string, detalhes: DetalheErro[] = []) {
    super(mensagem);
    this.name = 'ErroApi';
    this.status = status;
    this.detalhes = detalhes;
  }
}

export const token = {
  ler(): string | null {
    try {
      return localStorage.getItem(CHAVE_TOKEN);
    } catch {
      return null;
    }
  },
  salvar(valor: string) {
    try {
      localStorage.setItem(CHAVE_TOKEN, valor);
    } catch {
      // Sem armazenamento (aba privada restrita): a sessão dura só até recarregar a página.
    }
  },
  apagar() {
    try {
      localStorage.removeItem(CHAVE_TOKEN);
    } catch {
      // ignora
    }
  },
};

/** Disparado quando a API recusa o token (expirado ou inválido). O contexto de autenticação escuta e encerra a sessão. */
export const EVENTO_SESSAO_EXPIRADA = 'oportuna:sessao-expirada';

type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH';

export async function requisicao<T>(metodo: Metodo, caminho: string, corpo?: unknown): Promise<T> {
  const atual = token.ler();
  const cabecalhos: Record<string, string> = { Accept: 'application/json' };
  if (corpo !== undefined) cabecalhos['Content-Type'] = 'application/json';
  if (atual) cabecalhos.Authorization = `Bearer ${atual}`;

  let resposta: Response;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      method: metodo,
      headers: cabecalhos,
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
  } catch {
    throw new ErroApi(0, 'Não foi possível falar com o servidor. Verifique sua conexão e tente de novo.');
  }

  const texto = await resposta.text();
  let dados: unknown = null;
  if (texto) {
    try {
      dados = JSON.parse(texto);
    } catch {
      dados = null;
    }
  }

  if (!resposta.ok) {
    const corpoErro = (dados ?? {}) as { erro?: string; detalhes?: DetalheErro[] };
    if (resposta.status === 401 && atual) {
      window.dispatchEvent(new Event(EVENTO_SESSAO_EXPIRADA));
    }
    throw new ErroApi(
      resposta.status,
      corpoErro.erro ?? `Erro ${resposta.status} ao falar com o servidor`,
      Array.isArray(corpoErro.detalhes) ? corpoErro.detalhes : [],
    );
  }
  return dados as T;
}

/** Texto amigável para mostrar ao usuário a partir de qualquer erro. */
export function mensagemDeErro(erro: unknown): string {
  if (erro instanceof ErroApi) return erro.message;
  if (erro instanceof Error) return erro.message;
  return 'Algo deu errado. Tente de novo.';
}

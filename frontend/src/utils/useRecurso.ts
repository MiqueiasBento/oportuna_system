import { useCallback, useEffect, useRef, useState } from 'react';
import type { DependencyList, Dispatch, SetStateAction } from 'react';

export interface Recurso<T> {
  dados: T | undefined;
  erro: unknown;
  carregando: boolean;
  recarregar: () => Promise<void>;
  definir: Dispatch<SetStateAction<T | undefined>>;
}

/**
 * Carrega dados da API ao montar e sempre que `deps` mudar.
 * Respostas que chegam depois de uma troca de `deps` são descartadas.
 */
export function useRecurso<T>(carregar: () => Promise<T>, deps: DependencyList): Recurso<T> {
  const [dados, definir] = useState<T>();
  const [erro, setErro] = useState<unknown>(null);
  const [carregando, setCarregando] = useState(true);
  const versao = useRef(0);

  const carregarMemo = useCallback(carregar, deps);

  const recarregar = useCallback(async () => {
    const atual = ++versao.current;
    setCarregando(true);
    setErro(null);
    try {
      const resultado = await carregarMemo();
      if (atual === versao.current) definir(resultado);
    } catch (falha) {
      if (atual === versao.current) setErro(falha);
    } finally {
      if (atual === versao.current) setCarregando(false);
    }
  }, [carregarMemo]);

  useEffect(() => {
    void recarregar();
  }, [recarregar]);

  return { dados, erro, carregando, recarregar, definir };
}

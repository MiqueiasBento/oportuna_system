import { createContext, useContext, useMemo } from 'react';
import type { ReactNode } from 'react';
import { api } from '../api';
import type { Area, Categoria, Programa } from '../api/tipos';
import { useRecurso } from '../utils/useRecurso';

interface ValorCatalogo {
  programas: Programa[];
  areas: Area[];
  carregando: boolean;
  erro: unknown;
  recarregar: () => Promise<void>;
  nomeDaArea: (id: string) => string | undefined;
  programaPorId: (id: string) => Programa | undefined;
  programasDaCategoria: (categoria: Categoria) => Programa[];
}

const ContextoCatalogo = createContext<ValorCatalogo | null>(null);

/** Programas e áreas mudam raramente: são carregados uma vez e compartilhados pelas telas. */
export function ProvedorCatalogo({ children }: { children: ReactNode }) {
  const recurso = useRecurso(
    () => Promise.all([api.catalogo.programas(), api.catalogo.areas()]),
    [],
  );
  const programas = useMemo(() => recurso.dados?.[0] ?? [], [recurso.dados]);
  const areas = useMemo(() => recurso.dados?.[1] ?? [], [recurso.dados]);

  const valor = useMemo<ValorCatalogo>(() => {
    const areasPorId = new Map(areas.map((area) => [area._id, area.nome]));
    const programasPorId = new Map(programas.map((programa) => [programa._id, programa]));
    return {
      programas,
      areas,
      carregando: recurso.carregando,
      erro: recurso.erro,
      recarregar: recurso.recarregar,
      nomeDaArea: (id) => areasPorId.get(id),
      programaPorId: (id) => programasPorId.get(id),
      programasDaCategoria: (categoria) => programas.filter((programa) => programa.categoria === categoria),
    };
  }, [programas, areas, recurso.carregando, recurso.erro, recurso.recarregar]);

  return <ContextoCatalogo.Provider value={valor}>{children}</ContextoCatalogo.Provider>;
}

export function useCatalogo(): ValorCatalogo {
  const valor = useContext(ContextoCatalogo);
  if (!valor) throw new Error('useCatalogo precisa estar dentro de ProvedorCatalogo');
  return valor;
}

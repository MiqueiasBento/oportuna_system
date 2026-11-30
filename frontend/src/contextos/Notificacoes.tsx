import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { api } from '../api';
import { useAutenticacao } from './Autenticacao';

/** Intervalo da consulta ao contador de não lidas. */
const INTERVALO_MS = 60_000;

interface ValorNotificacoes {
  naoLidas: number;
  atualizarContador: () => Promise<void>;
  definirNaoLidas: (valor: number) => void;
}

const ContextoNotificacoes = createContext<ValorNotificacoes | null>(null);

export function ProvedorNotificacoes({ children }: { children: ReactNode }) {
  const { usuario } = useAutenticacao();
  const [naoLidas, setNaoLidas] = useState(0);

  const atualizarContador = useCallback(async () => {
    if (!usuario) return;
    try {
      const resposta = await api.notificacoes.listar(false);
      setNaoLidas(resposta.naoLidas);
    } catch {
      // O contador é secundário: uma falha aqui não deve atrapalhar a navegação.
    }
  }, [usuario]);

  useEffect(() => {
    if (!usuario) {
      setNaoLidas(0);
      return;
    }
    void atualizarContador();
    const intervalo = window.setInterval(() => {
      if (document.visibilityState === 'visible') void atualizarContador();
    }, INTERVALO_MS);
    const aoVoltar = () => {
      if (document.visibilityState === 'visible') void atualizarContador();
    };
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      window.clearInterval(intervalo);
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, [usuario, atualizarContador]);

  const valor = useMemo(
    () => ({ naoLidas, atualizarContador, definirNaoLidas: setNaoLidas }),
    [naoLidas, atualizarContador],
  );
  return <ContextoNotificacoes.Provider value={valor}>{children}</ContextoNotificacoes.Provider>;
}

export function useNotificacoes(): ValorNotificacoes {
  const valor = useContext(ContextoNotificacoes);
  if (!valor) throw new Error('useNotificacoes precisa estar dentro de ProvedorNotificacoes');
  return valor;
}

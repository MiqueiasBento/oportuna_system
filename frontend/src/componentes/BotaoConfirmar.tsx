import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  pergunta: string;
  confirmar: string;
  aoConfirmar: () => Promise<unknown> | void;
  variante?: 'perigo' | 'primario' | 'secundario';
  tamanho?: 'pequeno';
  desabilitado?: boolean;
}

/** Ação que pede confirmação na própria linha, sem janela modal. */
export function BotaoConfirmar({ children, pergunta, confirmar, aoConfirmar, variante = 'secundario', tamanho, desabilitado }: Props) {
  const [confirmando, setConfirmando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const refConfirmar = useRef<HTMLButtonElement>(null);
  const refInicial = useRef<HTMLButtonElement>(null);
  const voltarFoco = useRef(false);

  useEffect(() => {
    if (confirmando) refConfirmar.current?.focus();
    else if (voltarFoco.current) {
      voltarFoco.current = false;
      refInicial.current?.focus();
    }
  }, [confirmando]);

  const classeTamanho = tamanho ? ` botao--${tamanho}` : '';

  if (!confirmando) {
    return (
      <button
        ref={refInicial}
        type="button"
        className={`botao botao--${variante === 'perigo' ? 'perigo-contorno' : variante}${classeTamanho}`}
        onClick={() => setConfirmando(true)}
        disabled={desabilitado}
      >
        {children}
      </button>
    );
  }

  async function executar() {
    setOcupado(true);
    try {
      await aoConfirmar();
    } finally {
      setOcupado(false);
      setConfirmando(false);
    }
  }

  return (
    <div className="confirmacao" role="group" aria-label={pergunta}>
      <span className="confirmacao__pergunta">{pergunta}</span>
      <div className="confirmacao__acoes">
        <button
          ref={refConfirmar}
          type="button"
          className={`botao botao--${variante === 'secundario' ? 'primario' : variante}${classeTamanho}`}
          onClick={executar}
          disabled={ocupado}
        >
          {ocupado ? 'Aguarde…' : confirmar}
        </button>
        <button
          type="button"
          className={`botao botao--fantasma${classeTamanho}`}
          onClick={() => {
            voltarFoco.current = true;
            setConfirmando(false);
          }}
          disabled={ocupado}
        >
          Voltar
        </button>
      </div>
    </div>
  );
}

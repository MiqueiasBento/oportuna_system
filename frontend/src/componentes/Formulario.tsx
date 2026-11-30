import { useId, useState } from 'react';
import type { ReactNode } from 'react';

export interface PropsControle {
  id: string;
  'aria-invalid'?: true;
  'aria-describedby'?: string;
  required?: boolean;
}

interface PropsCampo {
  rotulo: ReactNode;
  erro?: string;
  ajuda?: ReactNode;
  obrigatorio?: boolean;
  className?: string;
  children: (props: PropsControle) => ReactNode;
}

/** Rótulo, ajuda e mensagem de erro ligados ao controle por `id` e `aria-describedby`. */
export function Campo({ rotulo, erro, ajuda, obrigatorio, className, children }: PropsCampo) {
  const id = useId();
  const idAjuda = `${id}-ajuda`;
  const idErro = `${id}-erro`;
  const descritores = [ajuda ? idAjuda : null, erro ? idErro : null].filter(Boolean).join(' ');
  return (
    <div className={`campo${erro ? ' campo--erro' : ''}${className ? ` ${className}` : ''}`}>
      <label className="campo__rotulo" htmlFor={id}>
        {rotulo}
        {obrigatorio ? (
          <span className="campo__obrigatorio" aria-hidden="true">
            {' '}*
          </span>
        ) : (
          <span className="campo__opcional"> (opcional)</span>
        )}
      </label>
      {children({
        id,
        required: obrigatorio || undefined,
        'aria-invalid': erro ? true : undefined,
        'aria-describedby': descritores || undefined,
      })}
      {ajuda && (
        <p className="campo__ajuda" id={idAjuda}>
          {ajuda}
        </p>
      )}
      {erro && (
        <p className="campo__mensagem-erro" id={idErro}>
          {erro}
        </p>
      )}
    </div>
  );
}

/** Grupo de opções (caixas ou rádios) com legenda. */
export function Grupo({
  legenda,
  erro,
  ajuda,
  obrigatorio,
  children,
  className,
}: {
  legenda: ReactNode;
  erro?: string;
  ajuda?: ReactNode;
  obrigatorio?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <fieldset
      className={`grupo${erro ? ' grupo--erro' : ''}${className ? ` ${className}` : ''}`}
      aria-describedby={[ajuda ? `${id}-ajuda` : '', erro ? `${id}-erro` : ''].filter(Boolean).join(' ') || undefined}
    >
      <legend className="campo__rotulo">
        {legenda}
        {obrigatorio && (
          <span className="campo__obrigatorio" aria-hidden="true">
            {' '}*
          </span>
        )}
      </legend>
      {ajuda && (
        <p className="campo__ajuda" id={`${id}-ajuda`}>
          {ajuda}
        </p>
      )}
      {children}
      {erro && (
        <p className="campo__mensagem-erro" id={`${id}-erro`}>
          {erro}
        </p>
      )}
    </fieldset>
  );
}

export function CampoSenha({
  valor,
  aoMudar,
  autoComplete,
  ...props
}: PropsControle & { valor: string; aoMudar: (valor: string) => void; autoComplete: string }) {
  const [visivel, setVisivel] = useState(false);
  return (
    <div className="campo-senha">
      <input
        {...props}
        className="entrada"
        type={visivel ? 'text' : 'password'}
        value={valor}
        onChange={(evento) => aoMudar(evento.target.value)}
        autoComplete={autoComplete}
      />
      <button
        type="button"
        className="campo-senha__alternar"
        onClick={() => setVisivel((atual) => !atual)}
        aria-pressed={visivel}
      >
        {visivel ? 'Ocultar' : 'Mostrar'}
      </button>
    </div>
  );
}

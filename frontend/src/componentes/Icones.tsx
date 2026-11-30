import type { SVGProps } from 'react';

type PropsIcone = SVGProps<SVGSVGElement> & { tamanho?: number };

function Icone({ tamanho = 18, children, ...props }: PropsIcone) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export const IconeSino = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </Icone>
);

export const IconeBusca = (p: PropsIcone) => (
  <Icone {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Icone>
);

export const IconeCalendario = (p: PropsIcone) => (
  <Icone {...p}>
    <rect x="3" y="4.5" width="18" height="17" rx="2" />
    <path d="M16 2.5v4M8 2.5v4M3 10h18" />
  </Icone>
);

export const IconeRelogio = (p: PropsIcone) => (
  <Icone {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Icone>
);

export const IconePessoas = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
  </Icone>
);

export const IconeMoeda = (p: PropsIcone) => (
  <Icone {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M15 9.2c-.5-1-1.6-1.7-3-1.7-1.8 0-3 .9-3 2.2 0 3 6 1.6 6 4.6 0 1.3-1.3 2.2-3 2.2-1.5 0-2.7-.7-3.2-1.8M12 6v1.5M12 16.5V18" />
  </Icone>
);

export const IconeLink = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
  </Icone>
);

export const IconeEmail = (p: PropsIcone) => (
  <Icone {...p}>
    <rect x="2.5" y="4.5" width="19" height="15" rx="2" />
    <path d="m3 6 9 7 9-7" />
  </Icone>
);

export const IconeLivro = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="M4 19.5V5a2 2 0 0 1 2-2h14v15H6.5A2.5 2.5 0 0 0 4 20.5 2.5 2.5 0 0 0 6.5 23H20v-5" />
  </Icone>
);

export const IconeMenu = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="M4 6h16M4 12h16M4 18h16" />
  </Icone>
);

export const IconeFechar = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="M18 6 6 18M6 6l12 12" />
  </Icone>
);

export const IconeFiltro = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="M3 5h18M6 12h12M10 19h4" />
  </Icone>
);

export const IconeMais = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="M12 5v14M5 12h14" />
  </Icone>
);

export const IconeVoltar = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="m15 18-6-6 6-6" />
  </Icone>
);

export const IconeSeta = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="m9 18 6-6-6-6" />
  </Icone>
);

export const IconeCheck = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="M20 6 9 17l-5-5" />
  </Icone>
);

export const IconeAlerta = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
    <path d="M12 9v4M12 17h.01" />
  </Icone>
);

export const IconeInfo = (p: PropsIcone) => (
  <Icone {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 16v-4M12 8h.01" />
  </Icone>
);

export const IconeSair = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
  </Icone>
);

export const IconeEditar = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
  </Icone>
);

export const IconeLocal = (p: PropsIcone) => (
  <Icone {...p}>
    <path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6M9 10h.01M15 10h.01" />
  </Icone>
);

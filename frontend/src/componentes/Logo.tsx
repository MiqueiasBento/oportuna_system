import { Link } from 'react-router';

export function IconeMarca({ tamanho = 32 }: { tamanho?: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="14" fill="#0F5573" />
      <circle cx="32" cy="32" r="5" fill="#FFFFFF" />
      <path d="M41.19 24.29 A12 12 0 0 1 41.19 39.71" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M22.81 39.71 A12 12 0 0 1 22.81 24.29" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M48.85 17.86 A22 22 0 0 1 48.85 46.14" fill="none" stroke="#7FD1C7" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M15.15 46.14 A22 22 0 0 1 15.15 17.86" fill="none" stroke="#7FD1C7" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="Oportuna, página inicial">
      <IconeMarca />
      <span className="logo__nome" aria-hidden="true">oportuna</span>
    </Link>
  );
}

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatarMoeda(valor: number): string {
  return moeda.format(valor);
}

export function plural(quantidade: number, singular: string, pluralTexto = `${singular}s`): string {
  return `${quantidade} ${quantidade === 1 ? singular : pluralTexto}`;
}

/** Primeiro nome, para saudações curtas. Ignora títulos como "Prof." e "Profa.". */
export function primeiroNome(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter((parte) => !/^prof[a]?\.?$/i.test(parte));
  return partes[0] ?? nome;
}

export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter((parte) => !/^prof[a]?\.?$/i.test(parte));
  const primeira = partes[0]?.[0] ?? '';
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
  return (primeira + ultima).toUpperCase();
}

/** Completa "lattes.cnpq.br/123" com "https://", já que muita gente cola o link sem o protocolo. */
export function completarUrl(texto: string): string {
  const limpo = texto.trim();
  if (!limpo || /^[a-z][a-z\d+.-]*:/i.test(limpo)) return limpo;
  return /^[^\s/]+\.[^\s/]+/.test(limpo) ? `https://${limpo}` : limpo;
}

export function urlValida(texto: string): boolean {
  try {
    const url = new URL(texto);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Papel que o cadastro vai criar a partir do domínio do e-mail (RN-01 e RN-02). */
export function papelPorEmail(email: string): 'ESTUDANTE' | 'PUBLICADOR' | null {
  const normalizado = email.trim().toLowerCase();
  if (/^[^\s@]+@alu\.ufc\.br$/.test(normalizado)) return 'ESTUDANTE';
  if (/^[^\s@]+@ufc\.br$/.test(normalizado)) return 'PUBLICADOR';
  return null;
}

export function fimDoDiaEmFortaleza(data: string | Date): Date | null {
  const texto = typeof data === 'string' ? data : data?.toISOString()?.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto ?? '')) return null;
  const [ano, mes, dia] = texto.split('-').map(Number);
  const valida = new Date(Date.UTC(ano, mes - 1, dia));
  if (valida.getUTCFullYear() !== ano || valida.getUTCMonth() !== mes - 1 || valida.getUTCDate() !== dia) return null;
  return new Date(`${texto}T23:59:59.999-03:00`);
}

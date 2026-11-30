/** Fuso usado pela API para o prazo (RN-12). */
export const FUSO = 'America/Fortaleza';

const formatoData = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: '2-digit', month: '2-digit', year: 'numeric' });
const formatoDataLonga = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: 'numeric', month: 'long', year: 'numeric' });
const formatoDataHora = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
});
// en-CA formata como AAAA-MM-DD.
const formatoISO = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' });
const relativo = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });

export function formatarData(iso: string | Date): string {
  return formatoData.format(new Date(iso));
}

export function formatarDataLonga(iso: string | Date): string {
  return formatoDataLonga.format(new Date(iso));
}

export function formatarDataHora(iso: string | Date): string {
  return formatoDataHora.format(new Date(iso));
}

/** Dia (AAAA-MM-DD) em Fortaleza. Serve para preencher `<input type="date">` e para comparar dias. */
export function diaEmFortaleza(data: string | Date = new Date()): string {
  return formatoISO.format(new Date(data));
}

export function anoAtual(agora: Date = new Date()): number {
  return Number(diaEmFortaleza(agora).slice(0, 4));
}

function diaParaUTC(dia: string): number {
  const [ano, mes, d] = dia.split('-').map(Number);
  return Date.UTC(ano, mes - 1, d);
}

/** Dias de calendário entre hoje e o dia do prazo, no fuso de Fortaleza. 0 = termina hoje; negativo = já passou. */
export function diasAtePrazo(prazo: string | Date, agora: Date = new Date()): number {
  return Math.round((diaParaUTC(diaEmFortaleza(prazo)) - diaParaUTC(diaEmFortaleza(agora))) / 86_400_000);
}

/** "há 5 minutos", "ontem", "em 3 dias"... */
export function tempoRelativo(iso: string | Date, agora: Date = new Date()): string {
  const segundos = Math.round((new Date(iso).getTime() - agora.getTime()) / 1000);
  const abs = Math.abs(segundos);
  if (abs < 60) return 'agora mesmo';
  if (abs < 3600) return relativo.format(Math.round(segundos / 60), 'minute');
  if (abs < 86_400) return relativo.format(Math.round(segundos / 3600), 'hour');
  const dias = diasAtePrazo(iso, agora);
  if (Math.abs(dias) < 7) return relativo.format(dias, 'day');
  return formatarData(iso);
}

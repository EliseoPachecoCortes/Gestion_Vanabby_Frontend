const FORMATO = new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });

/** 'YYYY-MM-DD' (o Date) -> '19 nov 2026'. */
export function formatearFecha(f: string | Date | null | undefined): string {
  if (!f) return 'No registrada';
  if (f instanceof Date) return FORMATO.format(f);
  const [a, m, d] = f.slice(0, 10).split('-').map(Number);
  return FORMATO.format(new Date(a, m - 1, d));
}

export function aISO(d: Date): string {
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}

/** Fecha ISO de hoy + n días (útil para datos de ejemplo que no caducan con el tiempo). */
export function enDias(n: number): string { const d = new Date(); d.setDate(d.getDate() + n); return aISO(d); }

/** Días enteros desde hoy hasta la fecha (negativo = ya pasó). */
export function diasPara(f: string): number {
  const [a, m, d] = f.slice(0, 10).split('-').map(Number);
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  return Math.round((new Date(a, m - 1, d).getTime() - hoy.getTime()) / 86_400_000);
}

export function normalizarTexto(t: string): string {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/** "14 oct 2026" a partir de `YYYY-MM-DD` (mediodía local para evitar desfases de zona horaria). */
export const formatScanDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });

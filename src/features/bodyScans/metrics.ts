import type { BodyScanValues } from '@/core/domain/types';

/** Etiquetas y unidades de cada métrica del examen (orden de lectura). */
export const scanMetrics = [
  { key: 'weightKg', label: 'Peso', unit: 'kg' },
  { key: 'bodyFatPct', label: 'Grasa corporal', unit: '%' },
  { key: 'muscleMassKg', label: 'Masa muscular', unit: 'kg' },
  { key: 'visceralFat', label: 'Grasa visceral', unit: 'nivel' },
  { key: 'bodyAge', label: 'Edad corporal', unit: 'años' },
] as const satisfies readonly { key: keyof BodyScanValues; label: string; unit: string }[];

export const metricMeta = Object.fromEntries(scanMetrics.map((m) => [m.key, m])) as Record<keyof BodyScanValues, (typeof scanMetrics)[number]>;

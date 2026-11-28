import type { ActivityLevel, BodyMetrics, BodyMetricsInput, Sex } from './types';

// bazinga: los rangos aplican sólo a los campos numéricos; sexo y actividad se validan contra listas permitidas.
type NumericBodyKey = 'weightKg' | 'heightCm' | 'age' | 'targetWeightKg';

/**
 * Rangos válidos de los datos corporales. Única fuente de verdad: los usa el
 * esquema del formulario y el repositorio (equivalente a la validación de la API).
 */
export const BODY_LIMITS = {
  weightKg: { min: 20, max: 400 },
  heightCm: { min: 50, max: 260 },
  /** Edad mínima de uso; confirmar con asesoría legal según el país de operación. */
  age: { min: 14, max: 120 },
  targetWeightKg: { min: 20, max: 400 },
} as const satisfies Record<NumericBodyKey, { min: number; max: number }>;

// bazinga: listas permitidas compartidas por el formulario (zod) y el repositorio/API.
export const SEX_VALUES = ['female', 'male', 'unspecified'] as const satisfies readonly Sex[];
export const ACTIVITY_LEVELS = ['sedentary', 'light', 'moderate', 'high'] as const satisfies readonly ActivityLevel[];

/** `true` si cada valor informado está dentro de su rango o lista permitida. */
export function isValidBodyMetrics(input: BodyMetricsInput): boolean {
  const numericOk = (Object.keys(BODY_LIMITS) as NumericBodyKey[]).every((key) => {
    const value = input[key];
    if (value === null) return true;
    const { min, max } = BODY_LIMITS[key];
    return Number.isFinite(value) && value >= min && value <= max;
  });
  const sexOk = input.sex === null || (SEX_VALUES as readonly string[]).includes(input.sex);
  const activityOk = input.activityLevel === null || (ACTIVITY_LEVELS as readonly string[]).includes(input.activityLevel);
  return numericOk && sexOk && activityOk;
}

/** Índice de masa corporal, o `null` si faltan datos. */
export function bodyMassIndex(metrics: Pick<BodyMetrics, 'weightKg' | 'heightCm'>): number | null {
  if (!metrics.weightKg || !metrics.heightCm) return null;
  const meters = metrics.heightCm / 100;
  return Math.round((metrics.weightKg / (meters * meters)) * 10) / 10;
}

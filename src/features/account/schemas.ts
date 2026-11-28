import { z } from 'zod';

import { ACTIVITY_LEVELS, BODY_LIMITS, SEX_VALUES } from '@/core/domain/bodyMetrics';
import { NUTRITION_TARGET_LIMITS } from '@/core/domain/limits';

/**
 * Campo numérico opcional: vacío = `null` (dato no informado).
 * Acepta coma decimal ("64,5") porque es lo que escribe un teclado en español.
 */
export function measure({ min, max }: { min: number; max: number }, unit: string, integer = false) {
  return z
    .string()
    .trim()
    .transform((raw, ctx) => {
      if (raw === '') return null;
      const value = Number(raw.replace(',', '.'));
      if (!Number.isFinite(value)) {
        ctx.addIssue({ code: 'custom', message: 'Escribe sólo números' });
        return z.NEVER;
      }
      if (integer && !Number.isInteger(value)) {
        ctx.addIssue({ code: 'custom', message: 'Usa un número entero' });
        return z.NEVER;
      }
      if (value < min || value > max) {
        ctx.addIssue({ code: 'custom', message: `Debe estar entre ${min} y ${max} ${unit}` });
        return z.NEVER;
      }
      return Math.round(value * 10) / 10;
    });
}

// bazinga: opción de una lista permitida; vacío = no informado (`null`). Misma lista que valida el repositorio.
const optionalChoice = <T extends string>(values: readonly [T, ...T[]], message: string) =>
  z.union([z.literal(''), z.enum(values, { error: message })]).transform((v) => (v === '' ? null : v));

export const bodyMetricsSchema = z.object({
  weightKg: measure(BODY_LIMITS.weightKg, 'kg'),
  heightCm: measure(BODY_LIMITS.heightCm, 'cm'),
  age: measure(BODY_LIMITS.age, 'años', true),
  targetWeightKg: measure(BODY_LIMITS.targetWeightKg, 'kg'),
  sex: optionalChoice(SEX_VALUES, 'Elige una opción de la lista'),
  activityLevel: optionalChoice(ACTIVITY_LEVELS, 'Elige un nivel de actividad'),
});

const target = (key: keyof typeof NUTRITION_TARGET_LIMITS, unit: string) =>
  measure(NUTRITION_TARGET_LIMITS[key], unit, key === 'kcal').pipe(z.number({ error: 'Este campo es obligatorio' }));

export const nutritionTargetsSchema = z.object({
  kcal: target('kcal', 'kcal'),
  protein: target('protein', 'g'),
  carbs: target('carbs', 'g'),
  fat: target('fat', 'g'),
});

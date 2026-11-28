import { z } from 'zod';

import { FOOD_LIMITS, inRange, NAME_LENGTH } from '@/core/domain/limits';

/** Número obligatorio con coma decimal permitida. */
const amount = (range: { min: number; max: number }, unit: string) =>
  z
    .string()
    .trim()
    .transform((raw, ctx) => {
      const n = Number(raw.replace(',', '.'));
      if (raw === '' || !inRange(n, range)) {
        ctx.addIssue({ code: 'custom', message: `Entre ${String(range.min).replace('.', ',')} y ${range.max} ${unit}` });
        return z.NEVER;
      }
      return Math.round(n * 10) / 10;
    });

export const ingredientEntrySchema = z.object({
  ingredientId: z.string().min(1, { error: 'Elige un ingrediente' }),
  grams: amount(FOOD_LIMITS.grams, 'g'),
});

export const recipeEntrySchema = z.object({
  recipeId: z.string().min(1, { error: 'Elige una receta' }),
  servings: amount(FOOD_LIMITS.servings, 'porciones'),
});

export const customEntrySchema = z.object({
  name: z.string().trim().min(NAME_LENGTH.min, { error: 'Escribe qué comiste' }).max(NAME_LENGTH.max, { error: `Máximo ${NAME_LENGTH.max} caracteres` }),
  kcal: amount(FOOD_LIMITS.kcal, 'kcal'),
  protein: amount(FOOD_LIMITS.macro, 'g'),
  carbs: amount(FOOD_LIMITS.macro, 'g'),
  fat: amount(FOOD_LIMITS.macro, 'g'),
});

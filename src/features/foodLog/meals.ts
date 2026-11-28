import type { MealType } from '@/core/domain/types';
import type { ChipOption } from '@/shared/ui';

export const mealOrder: readonly MealType[] = ['breakfast', 'morning_snack', 'lunch', 'afternoon_snack', 'dinner'];

/** Etiquetas sin ambigüedad para elegir el momento (las dos colaciones se distinguen). */
export const mealOptionLabel: Record<MealType, string> = {
  breakfast: 'Desayuno',
  morning_snack: 'Colación de la mañana',
  lunch: 'Almuerzo',
  afternoon_snack: 'Colación de la tarde / snack',
  dinner: 'Cena',
};

export const mealOptions: readonly ChipOption<MealType>[] = mealOrder.map((value) => ({ value, label: mealOptionLabel[value] }));

/** Momento sugerido según la hora actual. */
export function mealTypeForHour(hour: number): MealType {
  if (hour < 10) return 'breakfast';
  if (hour < 12) return 'morning_snack';
  if (hour < 16) return 'lunch';
  if (hour < 19) return 'afternoon_snack';
  return 'dinner';
}

import { nutrientsOf, sumNutrients } from './nutrition';
import type { Ingredient, SnackSuggestion } from './types';

/**
 * bazinga: sugerencia de snack para reponer la energía de un ejercicio extra.
 * Las combinaciones base viven en el servidor (conoce su catálogo); aquí sólo
 * se escalan sus gramos al gasto, con una regla pura compartida app/API.
 */

/** Bajo este gasto extra no se sugiere snack: no hace falta reponer. */
export const SNACK_THRESHOLD_KCAL = 150;

/** Rango aceptado al pedir sugerencias (el servidor valida igual). */
export const SNACK_KCAL_LIMITS = { min: SNACK_THRESHOLD_KCAL, max: 1500 } as const;

export interface SnackTemplate {
  id: string;
  title: string;
  items: readonly { ingredientId: string; grams: number }[];
}

/** Se escala entre la mitad y el doble de la porción base para que siga siendo un snack razonable. */
const SCALE = { min: 0.5, max: 2 } as const;

const roundTo5 = (grams: number) => Math.max(5, Math.round(grams / 5) * 5);

/** Ajusta la porción de una combinación a las kcal objetivo; `null` si falta algún ingrediente. */
export function scaleSnack(template: SnackTemplate, ingredientsById: ReadonlyMap<string, Ingredient>, targetKcal: number): (SnackSuggestion & { distortion: number }) | null {
  const resolved = template.items.map((item) => ({ item, ingredient: ingredientsById.get(item.ingredientId) }));
  if (resolved.some((r) => !r.ingredient)) return null;
  const baseKcal = sumNutrients(resolved.map((r) => nutrientsOf(r.ingredient!, r.item.grams))).kcal;
  if (baseKcal <= 0) return null;
  const factor = Math.min(SCALE.max, Math.max(SCALE.min, targetKcal / baseKcal));
  const items = resolved.map(({ item, ingredient }) => ({ ingredientId: item.ingredientId, name: ingredient!.name, grams: roundTo5(item.grams * factor) }));
  const nutrients = sumNutrients(items.map((i) => nutrientsOf(ingredientsById.get(i.ingredientId)!, i.grams)));
  return { id: template.id, title: template.title, items, nutrients, distortion: Math.abs(Math.log(factor)) };
}

/** Las combinaciones que menos hay que deformar para llegar al objetivo, primero. */
export function suggestSnacks(templates: readonly SnackTemplate[], ingredientsById: ReadonlyMap<string, Ingredient>, targetKcal: number, limit = 2): SnackSuggestion[] {
  return templates
    .map((t) => scaleSnack(t, ingredientsById, targetKcal))
    .filter((s): s is SnackSuggestion & { distortion: number } => s !== null)
    .sort((a, b) => a.distortion - b.distortion)
    .slice(0, limit)
    .map(({ distortion: _d, ...s }) => s);
}

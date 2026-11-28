import { AppError } from '@/core/domain/errors';
import { isValidFoodInput, MAX_FOOD_ENTRIES_PER_DAY } from '@/core/domain/limits';
import { evaluateRecipe, nutrientsOf, sumNutrients } from '@/core/domain/nutrition';
import type { FoodLogEntry, NutrientTotals } from '@/core/domain/types';
import { weekdayOf } from '@/shared/lib/dates';

import type { FoodLogRepository } from '../contracts';
import { delay, newId, type MockDb, type MockFoodLogEntry, type MockRecipe, type MockUser } from './db';
import type { Guard } from './session';

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

const round1 = (n: number) => Math.round(n * 10) / 10;

export function createMockFoodLogRepository(db: MockDb, guard: Guard): FoodLogRepository {
  /** Nutrientes de una porción de receta, calculados en el servidor. */
  const perServing = (recipe: MockRecipe): NutrientTotals => {
    const n = evaluateRecipe(recipe.ingredients, new Map(db.ingredients.map((i) => [i.id, i])), recipe.servings);
    return { kcal: n.kcal, protein: n.protein, carbs: n.carbs, fat: n.fat };
  };

  /** Recetas que el usuario puede ver: propias, del catálogo o compartidas con él. */
  const readableRecipe = (recipeId: string, user: MockUser) => {
    const recipe = db.recipes.find((r) => r.id === recipeId);
    const shared = db.shares.some((s) => s.toUserId === user.id && s.resourceType === 'recipe' && s.resourceId === recipeId);
    if (!recipe || !(recipe.ownerId === null || recipe.ownerId === user.id || shared)) throw new AppError('validation', 'Esa receta no está disponible.');
    return recipe;
  };

  /** Comidas planificadas marcadas como hechas: cuentan en el día sin duplicar el registro. */
  const menuEntries = (userId: string, date: string): FoodLogEntry[] =>
    db.mealLogs
      .filter((l) => l.userId === userId && l.date === date && l.status === 'done')
      .flatMap((log) => {
        const slot = db.menuSlots.find((s) => s.id === log.slotId && s.ownerId === userId);
        const recipe = slot && db.recipes.find((r) => r.id === slot.recipeId);
        if (!slot || !recipe || slot.weekday !== weekdayOf(new Date(`${date}T12:00:00`))) return [];
        return [{ id: `menu-${slot.id}`, date, mealType: slot.mealType, source: 'menu' as const, label: recipe.title, quantity: '1 porción', removable: false, ...perServing(recipe) }];
      });

  return {
    async day(date) {
      await delay(200);
      const user = await guard.requireClient();
      if (!DATE_KEY.test(date)) throw new AppError('validation', '');
      const own: FoodLogEntry[] = db.foodLogs
        .filter((e) => e.userId === user.id && e.date === date)
        .map(({ userId: _u, ...e }) => ({ ...e, removable: true }));
      const entries = [...menuEntries(user.id, date), ...own];
      return { date, entries, totals: sumNutrients(entries) };
    },

    async add(date, input) {
      await delay(300);
      const user = await guard.requireClient();
      if (!DATE_KEY.test(date) || !isValidFoodInput(input)) throw new AppError('validation', '');
      if (db.foodLogs.filter((e) => e.userId === user.id && e.date === date).length >= MAX_FOOD_ENTRIES_PER_DAY) {
        throw new AppError('rate_limited', `Máximo ${MAX_FOOD_ENTRIES_PER_DAY} registros por día.`);
      }

      let detail: Pick<FoodLogEntry, 'source' | 'label' | 'quantity'> & NutrientTotals;
      switch (input.kind) {
        case 'ingredient': {
          const ingredient = db.ingredients.find((i) => i.id === input.ingredientId && (i.ownerId === null || i.ownerId === user.id));
          if (!ingredient) throw new AppError('validation', 'Ese ingrediente no está disponible.');
          detail = { source: 'ingredient', label: ingredient.name, quantity: `${input.grams} g`, ...nutrientsOf(ingredient, input.grams) };
          break;
        }
        case 'recipe': {
          const recipe = readableRecipe(input.recipeId, user);
          const n = perServing(recipe);
          const s = input.servings;
          detail = {
            source: 'recipe',
            label: recipe.title,
            quantity: `${String(s).replace('.', ',')} ${s === 1 ? 'porción' : 'porciones'}`,
            kcal: Math.round(n.kcal * s),
            protein: round1(n.protein * s),
            carbs: round1(n.carbs * s),
            fat: round1(n.fat * s),
          };
          break;
        }
        case 'custom':
          detail = { source: 'custom', label: input.name.trim(), quantity: 'Registro libre', kcal: Math.round(input.kcal), protein: input.protein, carbs: input.carbs, fat: input.fat };
          break;
      }

      const row: MockFoodLogEntry = { id: newId('fl'), userId: user.id, date, mealType: input.mealType, ...detail };
      db.foodLogs.push(row);
      const { userId: _u, ...entry } = row;
      return { ...entry, removable: true };
    },

    async remove(entryId) {
      await delay();
      const user = await guard.requireClient();
      const index = db.foodLogs.findIndex((e) => e.id === entryId && e.userId === user.id);
      if (index < 0) throw new AppError('not_found', '');
      db.foodLogs.splice(index, 1);
    },
  };
}

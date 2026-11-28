import { evaluateRecipe } from '@/core/domain/nutrition';
import type { MenuSlot, NutrientTotals } from '@/core/domain/types';
import { AppError } from '@/core/domain/errors';
import { minutesOf } from '@/shared/lib/dates';

import type { MenuRepository } from '../contracts';
import { delay, type MockDb, type MockMenuSlot } from './db';
import type { Guard } from './session';

export function createMockMenuRepository(db: MockDb, guard: Guard): MenuRepository {
  // bazinga: el servidor calcula los nutrientes de 1 porción de la receta planificada (el "esperado" del balance).
  const nutrientsOfRecipe = (recipeId: string): NutrientTotals => {
    const recipe = db.recipes.find((r) => r.id === recipeId);
    if (!recipe) return { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    const n = evaluateRecipe(recipe.ingredients, new Map(db.ingredients.map((i) => [i.id, i])), recipe.servings);
    return { kcal: n.kcal, protein: n.protein, carbs: n.carbs, fat: n.fat };
  };

  const toSlot = ({ ownerId: _owner, ...slot }: MockMenuSlot): MenuSlot => ({
    ...slot,
    recipeTitle: db.recipes.find((r) => r.id === slot.recipeId)?.title ?? 'Receta eliminada',
    nutrients: nutrientsOfRecipe(slot.recipeId),
  });

  const byTime = (a: MenuSlot, b: MenuSlot) => a.weekday - b.weekday || minutesOf(a.time) - minutesOf(b.time);

  return {
    async slotsFor(weekday) {
      await delay();
      const user = await guard.requireClient();
      return db.menuSlots.filter((s) => s.ownerId === user.id && s.weekday === weekday).map(toSlot).sort(byTime);
    },

    async weekSlots() {
      await delay();
      const user = await guard.requireClient();
      return db.menuSlots.filter((s) => s.ownerId === user.id).map(toSlot).sort(byTime);
    },

    async logsFor(date) {
      await delay(150);
      const user = await guard.requireClient();
      return db.mealLogs.filter((l) => l.userId === user.id && l.date === date).map(({ userId: _u, ...log }) => log);
    },

    async setMealStatus(slotId, date, status) {
      await delay(150);
      const user = await guard.requireClient();
      // bazinga: sólo comidas propias y estados permitidos (ahora la UI también envía `skipped`).
      if (!db.menuSlots.some((s) => s.id === slotId && s.ownerId === user.id)) throw new AppError('not_found', '');
      if (status !== null && status !== 'done' && status !== 'skipped') throw new AppError('validation', '');
      db.mealLogs = db.mealLogs.filter((l) => !(l.userId === user.id && l.slotId === slotId && l.date === date));
      if (status) db.mealLogs.push({ userId: user.id, slotId, date, status });
    },
  };
}

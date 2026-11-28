import { AppError } from '@/core/domain/errors';
import { isValidExerciseProfile, isValidIngredientValues, isValidName, MAX_PERSONAL_ITEMS } from '@/core/domain/limits';
import type { Exercise, Ingredient } from '@/core/domain/types';

import type { ExerciseInput, IngredientInput, PersonalCatalogRepository } from '../contracts';
import { delay, newId, type MockDb } from './db';
import type { Guard } from './session';

export function createMockPersonalCatalogRepository(db: MockDb, guard: Guard): PersonalCatalogRepository {
  const validIngredient = (input: IngredientInput) =>
    isValidName(input.name) && db.categories.some((c) => c.id === input.categoryId) && isValidIngredientValues(input);

  // bazinga: misma regla de perfil (tipo, MET, músculos permitidos) que el formulario.
  const validExercise = (input: ExerciseInput) => isValidName(input.name) && isValidExerciseProfile(input);

  const ensureQuota = (userId: string) => {
    const owned = db.ingredients.filter((i) => i.ownerId === userId).length + db.exercises.filter((e) => e.ownerId === userId).length;
    if (owned >= MAX_PERSONAL_ITEMS) throw new AppError('rate_limited', `Alcanzaste el máximo de ${MAX_PERSONAL_ITEMS} elementos propios.`);
  };

  /** Sólo el dueño puede tocar su ítem; para cualquier otro, "no existe" (no se revela). */
  const findOwnIngredient = (id: string, userId: string) => {
    const row = db.ingredients.find((i) => i.id === id && i.ownerId === userId);
    if (!row) throw new AppError('not_found', '');
    return row;
  };

  return {
    async createIngredient(input) {
      await delay(300);
      const user = await guard.requireClient();
      if (!validIngredient(input)) throw new AppError('validation', '');
      ensureQuota(user.id);
      const row: Ingredient = { ...input, name: input.name.trim(), id: newId('i'), ownerId: user.id };
      db.ingredients.push(row);
      return { ...row };
    },

    async updateIngredient(id, input) {
      await delay(300);
      const user = await guard.requireClient();
      if (!validIngredient(input)) throw new AppError('validation', '');
      const row = findOwnIngredient(id, user.id);
      Object.assign(row, input, { name: input.name.trim() });
      return { ...row };
    },

    async removeIngredient(id) {
      await delay();
      const user = await guard.requireClient();
      const row = findOwnIngredient(id, user.id);
      const usedIn = db.recipes.filter((r) => r.ownerId === user.id && r.ingredients.some((l) => l.ingredientId === id)).length;
      if (usedIn > 0) throw new AppError('conflict', `Se usa en ${usedIn} ${usedIn === 1 ? 'receta' : 'recetas'}. Quítalo de ellas antes de eliminarlo.`);
      db.ingredients.splice(db.ingredients.indexOf(row), 1);
    },

    async createExercise(input) {
      await delay(300);
      const user = await guard.requireClient();
      if (!validExercise(input)) throw new AppError('validation', '');
      ensureQuota(user.id);
      const row: Exercise = {
        id: newId('e'),
        ownerId: user.id,
        name: input.name.trim(),
        type: input.type,
        met: input.met,
        primaryMuscles: [...input.primaryMuscles],
        secondaryMuscles: [...input.secondaryMuscles],
      };
      db.exercises.push(row);
      return { ...row };
    },

    async removeExercise(id) {
      await delay();
      const user = await guard.requireClient();
      const row = db.exercises.find((e) => e.id === id && e.ownerId === user.id);
      if (!row) throw new AppError('not_found', '');
      const inRoutine = db.routines.some((r) => r.ownerId === user.id && r.exercises.some((e) => e.exerciseId === id));
      const inExtras = db.extraWorkouts.some((w) => w.userId === user.id && w.exerciseId === id);
      if (inRoutine || inExtras) throw new AppError('conflict', 'Este ejercicio está en tu rutina o en tu historial. Quítalo de ahí antes de eliminarlo.');
      db.exercises.splice(db.exercises.indexOf(row), 1);
    },
  };
}

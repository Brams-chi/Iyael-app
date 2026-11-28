import { AppError } from '@/core/domain/errors';
import { isValidExerciseProfile, isValidIngredientValues, isValidName } from '@/core/domain/limits';
import type { Exercise, Ingredient } from '@/core/domain/types';

import type { CatalogRepository, CrudRepository } from '../contracts';
import { delay, newId, type MockDb, type MockUser } from './db';
import type { Guard } from './session';

interface CrudOptions<T> {
  /** Qué filas puede ver quien llama (lectura). Por defecto, todas. */
  visible?: (row: T, user: MockUser) => boolean;
  /** Campos que asigna el servidor al crear (nunca el cliente). */
  defaults?: Partial<T>;
  // bazinga: la API valida lo que escribe el admin (antes sólo validaba el formulario).
  /** Validación del servidor; si falla, `validation`. */
  validate?: (input: Partial<T>) => boolean;
}

/** CRUD genérico sobre una colección: lectura según visibilidad, escritura sólo admin y sólo sobre el catálogo oficial. */
function crud<T extends { id: string }, Input extends object>(
  rows: T[],
  prefix: string,
  guard: Guard,
  sort: (a: T, b: T) => number,
  { visible = () => true, defaults = {}, validate = () => true }: CrudOptions<T> = {}
): CrudRepository<T, Input> {
  const isOfficial = (row: T) => !('ownerId' in row) || (row as { ownerId: unknown }).ownerId === null;

  /** Para escribir, el admin sólo toca el catálogo oficial: los ítems privados de clientes no son suyos. */
  const findOfficial = (id: string) => {
    const row = rows.find((r) => r.id === id && isOfficial(r));
    if (!row) throw new AppError('not_found', '');
    return row;
  };

  return {
    async list() {
      await delay();
      const user = await guard.currentUser();
      return rows.filter((r) => visible(r, user)).sort(sort);
    },
    async get(id) {
      await delay();
      const user = await guard.currentUser();
      const row = rows.find((r) => r.id === id);
      if (!row || !visible(row, user)) throw new AppError('not_found', '');
      return { ...row };
    },
    async create(input) {
      await delay();
      await guard.requireAdmin();
      if (!validate(input as Partial<T>)) throw new AppError('validation', '');
      const row = { ...input, ...defaults, id: newId(prefix) } as unknown as T;
      rows.push(row);
      return row;
    },
    async update(id, input) {
      await delay();
      await guard.requireAdmin();
      if (!validate(input as Partial<T>)) throw new AppError('validation', '');
      const row = findOfficial(id);
      Object.assign(row, input, defaults);
      return { ...row };
    },
    async remove(id) {
      await delay();
      await guard.requireAdmin();
      const row = findOfficial(id);
      rows.splice(rows.indexOf(row), 1);
    },
  };
}

const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name, 'es');

/** El admin ve el catálogo oficial; el cliente, el oficial más lo suyo. */
const officialOrOwn = <T extends { ownerId: string | null }>(row: T, user: MockUser) =>
  row.ownerId === null || (user.role === 'client' && row.ownerId === user.id);

export function createMockCatalogRepository(db: MockDb, guard: Guard): CatalogRepository {
  const validIngredient = (i: Partial<Ingredient>) =>
    isValidName(String(i.name ?? '')) &&
    db.categories.some((c) => c.id === i.categoryId) &&
    isValidIngredientValues({ kcal100: Number(i.kcal100), protein100: Number(i.protein100), carbs100: Number(i.carbs100), fat100: Number(i.fat100) });
  const validExercise = (e: Partial<Exercise>) =>
    isValidName(String(e.name ?? '')) &&
    Array.isArray(e.primaryMuscles) &&
    Array.isArray(e.secondaryMuscles) &&
    isValidExerciseProfile({ type: e.type!, met: e.met ?? null, primaryMuscles: e.primaryMuscles, secondaryMuscles: e.secondaryMuscles });

  return {
    categories: crud(db.categories, 'c', guard, (a, b) => a.order - b.order),
    ingredients: crud(db.ingredients, 'i', guard, byName, { visible: officialOrOwn, defaults: { ownerId: null }, validate: validIngredient }),
    exercises: crud(db.exercises, 'e', guard, byName, { visible: officialOrOwn, defaults: { ownerId: null }, validate: validExercise }),
  };
}

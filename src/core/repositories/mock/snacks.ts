import { AppError } from '@/core/domain/errors';
import { inRange } from '@/core/domain/limits';
import { SNACK_KCAL_LIMITS, suggestSnacks } from '@/core/domain/snacks';

import type { SnackRepository } from '../contracts';
import { delay, type MockDb } from './db';
import type { Guard } from './session';

// bazinga: sugerencias de snack del servidor, sólo con ingredientes del catálogo oficial (nunca privados de otros usuarios).
export function createMockSnackRepository(db: MockDb, guard: Guard): SnackRepository {
  return {
    async suggest(extraKcal) {
      await delay(200);
      await guard.requireClient();
      if (!inRange(extraKcal, SNACK_KCAL_LIMITS)) throw new AppError('validation', '');
      const official = new Map(db.ingredients.filter((i) => i.ownerId === null).map((i) => [i.id, i]));
      return suggestSnacks(db.snackTemplates, official, extraKcal);
    },
  };
}

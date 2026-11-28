import { isValidBodyMetrics } from '@/core/domain/bodyMetrics';
import { AppError } from '@/core/domain/errors';
import { isValidTargets } from '@/core/domain/limits';
import type { BodyMetrics, NutritionTargetsSetting } from '@/core/domain/types';

import type { ProfileRepository } from '../contracts';
import { delay, type MockDb } from './db';
import type { Guard } from './session';

const empty: BodyMetrics = { weightKg: null, heightCm: null, age: null, targetWeightKg: null, sex: null, activityLevel: null, updatedAt: null };

// bazinga: sin configuración guardada, las metas salen del cálculo diario (opción P2-A).
const DEFAULT_SETTING: NutritionTargetsSetting = { source: 'estimated', manual: null };

const copy = (s: NutritionTargetsSetting): NutritionTargetsSetting => ({ source: s.source, manual: s.manual ? { ...s.manual } : null });

export function createMockProfileRepository(db: MockDb, guard: Guard): ProfileRepository {
  return {
    async bodyMetrics() {
      await delay();
      // El dueño se obtiene del token, nunca de un parámetro: no se pueden leer datos ajenos.
      const user = await guard.requireClient();
      return { ...empty, ...db.bodyMetrics[user.id] };
    },

    async updateBodyMetrics(input) {
      await delay(400);
      const user = await guard.requireClient();
      // La API vuelve a validar: el cliente nunca es la única barrera.
      if (!isValidBodyMetrics(input)) throw new AppError('validation', '');
      const next: BodyMetrics = { ...input, updatedAt: new Date().toISOString() };
      db.bodyMetrics[user.id] = next;
      return { ...next };
    },

    async nutritionTargets() {
      await delay(150);
      const user = await guard.requireClient();
      return copy(db.nutritionTargets[user.id] ?? DEFAULT_SETTING);
    },

    async updateNutritionTargets(input) {
      await delay(300);
      const user = await guard.requireClient();
      if (!isValidTargets(input)) throw new AppError('validation', '');
      db.nutritionTargets[user.id] = { source: 'manual', manual: { ...input } };
      return copy(db.nutritionTargets[user.id]!);
    },

    // bazinga: cambia entre metas manuales y cálculo diario; nunca deja activo un origen manual vacío.
    async setTargetsSource(source) {
      await delay(200);
      const user = await guard.requireClient();
      if (source !== 'estimated' && source !== 'manual') throw new AppError('validation', '');
      const current = db.nutritionTargets[user.id] ?? DEFAULT_SETTING;
      if (source === 'manual' && !current.manual) throw new AppError('validation', 'Primero guarda tus metas manuales.');
      db.nutritionTargets[user.id] = { ...current, source };
      return copy(db.nutritionTargets[user.id]!);
    },
  };
}

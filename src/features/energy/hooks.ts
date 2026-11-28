import { useMutation, useQuery } from '@tanstack/react-query';

import { dailyRequirement, missingForRequirement, summarizeWorkout, type DailyRequirement, type WorkoutSummary } from '@/core/domain/energy';
import { DEFAULT_TARGETS } from '@/core/domain/nutrition';
import { SNACK_KCAL_LIMITS, SNACK_THRESHOLD_KCAL } from '@/core/domain/snacks';
import type { BodyMetrics, DateKey, MealType, NutritionTargets, NutritionTargetsSetting, Routine, RoutineExercise, SnackSuggestion, Weekday } from '@/core/domain/types';
import { queryKeys } from '@/core/queryKeys';
import { useRepositories } from '@/core/repositories/RepositoryContext';
import { useBodyMetrics, useNutritionTargets } from '@/features/account/hooks';
import { useAddFood } from '@/features/foodLog/hooks';
import { useExtraWorkouts, useRoutines } from '@/features/training/hooks';

/**
 * bazinga: plan energético de un día (P1): requerimiento según datos personales,
 * actividad cotidiana y entreno planificado, y las metas efectivas (manuales mandan, P2-A).
 */
export interface DayPlan {
  metricsQuery: ReturnType<typeof useBodyMetrics>;
  metrics: BodyMetrics | undefined;
  requirement: DailyRequirement | null;
  /** Datos personales que faltan para estimar (vacío si se puede). */
  missing: string[];
  routine: Routine | undefined;
  plannedExercises: RoutineExercise[];
  plannedSummary: WorkoutSummary;
  /** Metas con las que se leen los índices del día. */
  targets: NutritionTargets;
  targetsOrigin: 'manual' | 'estimated' | 'default';
  setting: NutritionTargetsSetting | undefined;
}

export function useDayPlan(weekday: Weekday): DayPlan {
  const metricsQuery = useBodyMetrics();
  const routines = useRoutines().data;
  const setting = useNutritionTargets().data;
  const metrics = metricsQuery.data;

  const routine = routines?.find((r) => r.weekdays.includes(weekday));
  const plannedExercises = routine?.exercises.filter((e) => e.weekday === weekday) ?? [];
  const plannedSummary = summarizeWorkout(plannedExercises, metrics?.weightKg);
  const requirement = dailyRequirement(metrics, plannedSummary.kcal ?? 0);
  const manual = setting?.source === 'manual' ? setting.manual : null;
  const targets = manual ?? requirement?.targets ?? DEFAULT_TARGETS;
  const targetsOrigin: DayPlan['targetsOrigin'] = manual ? 'manual' : requirement ? 'estimated' : 'default';
  return { metricsQuery, metrics, requirement, missing: missingForRequirement(metrics), routine, plannedExercises, plannedSummary, targets, targetsOrigin, setting };
}

/* ---------- Snack tras ejercicio extra (P2) ---------- */

/** Gasto de los extras del día; `null` si no alcanza el umbral o falta el peso. */
export function useExtraEnergy(date: DateKey) {
  const extras = useExtraWorkouts(date).data ?? [];
  const weightKg = useBodyMetrics().data?.weightKg;
  const kcal = summarizeWorkout(extras, weightKg).kcal;
  // Redondeo a 10 kcal: evita pedir sugerencias distintas por diferencias mínimas.
  const toReplenish = kcal !== null && kcal >= SNACK_THRESHOLD_KCAL ? Math.min(SNACK_KCAL_LIMITS.max, Math.round(kcal / 10) * 10) : null;
  return { kcal, toReplenish, hasExtras: extras.length > 0, hasWeight: !!weightKg };
}

export function useSnackSuggestions(kcal: number | null) {
  const { snacks } = useRepositories();
  return useQuery({
    queryKey: queryKeys.snacks(kcal ?? 0),
    queryFn: () => snacks.suggest(kcal ?? 0),
    enabled: kcal !== null,
  });
}

/** Registra cada ingrediente del snack con id + gramos: los nutrientes los calcula el servidor. */
export function useLogSnack(date: DateKey) {
  const add = useAddFood(date);
  return useMutation({
    mutationFn: async ({ snack, mealType }: { snack: SnackSuggestion; mealType: MealType }) => {
      for (const item of snack.items) {
        await add.mutateAsync({ kind: 'ingredient', mealType, ingredientId: item.ingredientId, grams: item.grams });
      }
    },
  });
}

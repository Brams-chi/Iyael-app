import { KCAL_PER_GRAM } from './nutrition';
import type { ActivityLevel, BodyMetrics, ExerciseProfile, ExerciseType, ExerciseVolume, Intensity, MuscleId, NutrientTotals } from './types';

/**
 * bazinga: cálculo energético del día (requerimiento, gasto por ejercicio y
 * reparto de macros). Funciones puras: mismas entradas, mismo resultado en la
 * app y en la API.
 *
 * Son estimaciones de referencia, no indicaciones médicas. Factores y
 * umbrales deben validarse con un profesional de la salud antes de publicar.
 */

/** Factor de actividad cotidiana sobre el gasto basal, SIN contar entrenos. */
export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  high: 1.725,
};

/** MET por defecto cuando el ejercicio no trae uno propio. */
export const DEFAULT_MET: Record<ExerciseType, number> = { strength: 5, cardio: 7, mobility: 2.5 };

export const INTENSITY_FACTORS: Record<Intensity, number> = { light: 0.8, moderate: 1, vigorous: 1.2 };

/** Proteína diaria sugerida en g por kg de peso, según la actividad cotidiana. */
const PROTEIN_PER_KG: Record<ActivityLevel, number> = { sedentary: 1.2, light: 1.4, moderate: 1.6, high: 1.8 };

/** Fracción de la energía que se sugiere en grasas. */
const FAT_SHARE = 0.275;

/** Segundos estimados por repetición, para ejercicios medidos por repeticiones. */
const SECONDS_PER_REP = 3;

/* ---------- Gasto basal y requerimiento ---------- */

/**
 * Tasa metabólica basal (Mifflin-St Jeor). Sin sexo informado se usa el
 * promedio de ambas fórmulas. `null` si falta peso, estatura o edad.
 */
export function basalKcal(metrics: Pick<BodyMetrics, 'weightKg' | 'heightCm' | 'age' | 'sex'>): number | null {
  const { weightKg, heightCm, age, sex } = metrics;
  if (!weightKg || !heightCm || !age) return null;
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  const offset = sex === 'male' ? 5 : sex === 'female' ? -161 : -78;
  return Math.round(base + offset);
}

export interface DailyRequirement {
  basal: number;
  /** Basal × actividad cotidiana (sin entrenos). */
  lifestyle: number;
  /** Gasto estimado del entreno planificado para ese día. */
  exercise: number;
  /** Energía sugerida para el día y su reparto en gramos. */
  targets: NutrientTotals;
}

/** Datos que faltan para poder estimar el requerimiento (para guiar al usuario). */
export function missingForRequirement(metrics: BodyMetrics | null | undefined): string[] {
  const missing: string[] = [];
  if (!metrics?.weightKg) missing.push('peso');
  if (!metrics?.heightCm) missing.push('estatura');
  if (!metrics?.age) missing.push('edad');
  if (!metrics?.activityLevel) missing.push('actividad física');
  return missing;
}

/**
 * Requerimiento del día: basal × actividad cotidiana + entreno del día.
 * Macros: proteína por kg, grasas ≈ 27,5 % y el resto en carbohidratos.
 */
export function dailyRequirement(metrics: BodyMetrics | null | undefined, exerciseKcal: number): DailyRequirement | null {
  if (!metrics || !metrics.activityLevel || !metrics.weightKg) return null;
  const basal = basalKcal(metrics);
  if (basal === null) return null;
  const lifestyle = Math.round(basal * ACTIVITY_FACTORS[metrics.activityLevel]);
  const exercise = Math.round(Math.max(0, exerciseKcal));
  const kcal = lifestyle + exercise;
  const protein = Math.round(metrics.weightKg * PROTEIN_PER_KG[metrics.activityLevel]);
  const fat = Math.round((kcal * FAT_SHARE) / KCAL_PER_GRAM.fat);
  const carbs = Math.max(0, Math.round((kcal - protein * KCAL_PER_GRAM.protein - fat * KCAL_PER_GRAM.fat) / KCAL_PER_GRAM.carbs));
  return { basal, lifestyle, exercise, targets: { kcal, protein, carbs, fat } };
}

/* ---------- Gasto por ejercicio ---------- */

export interface WorkoutItem extends ExerciseVolume {
  profile: ExerciseProfile;
  restSec?: number;
  intensity?: Intensity;
}

/** Duración estimada: trabajo de cada serie + descansos entre series. */
export function estimateDurationSec(item: Pick<WorkoutItem, 'sets' | 'reps' | 'durationSec' | 'restSec'>): number {
  const perSet = item.reps != null ? item.reps * SECONDS_PER_REP : (item.durationSec ?? 0);
  return item.sets * perSet + Math.max(0, item.sets - 1) * (item.restSec ?? 0);
}

/** kcal = MET × 3,5 × kg / 200 × minutos. `null` sin peso. */
export function exerciseKcal(item: WorkoutItem, weightKg: number | null | undefined): number | null {
  if (!weightKg) return null;
  const met = (item.profile.met ?? DEFAULT_MET[item.profile.type]) * INTENSITY_FACTORS[item.intensity ?? 'moderate'];
  const minutes = estimateDurationSec(item) / 60;
  return Math.round(((met * 3.5 * weightKg) / 200) * minutes);
}

export interface MuscleLoad {
  muscle: MuscleId;
  /** Series en que el músculo trabaja como principal. */
  primarySets: number;
  /** Series en que participa como secundario. */
  secondarySets: number;
}

export interface WorkoutSummary {
  /** `null` cuando falta el peso para estimar. */
  kcal: number | null;
  minutes: number;
  sets: number;
  /** Ordenados por series como principal y luego como secundario. */
  muscles: MuscleLoad[];
}

/** Resumen de un conjunto de ejercicios: gasto, tiempo, series y músculos trabajados. */
export function summarizeWorkout(items: readonly WorkoutItem[], weightKg: number | null | undefined): WorkoutSummary {
  const loads = new Map<MuscleId, MuscleLoad>();
  const load = (muscle: MuscleId) => {
    const current = loads.get(muscle) ?? { muscle, primarySets: 0, secondarySets: 0 };
    loads.set(muscle, current);
    return current;
  };
  let kcal = 0;
  let seconds = 0;
  let sets = 0;
  for (const item of items) {
    kcal += exerciseKcal(item, weightKg) ?? 0;
    seconds += estimateDurationSec(item);
    sets += item.sets;
    item.profile.primaryMuscles.forEach((m) => (load(m).primarySets += item.sets));
    item.profile.secondaryMuscles.forEach((m) => (load(m).secondarySets += item.sets));
  }
  const muscles = [...loads.values()].sort((a, b) => b.primarySets - a.primarySets || b.secondarySets - a.secondarySets);
  return { kcal: weightKg ? Math.round(kcal) : null, minutes: Math.round(seconds / 60), sets, muscles };
}

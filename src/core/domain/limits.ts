import { isMuscleId } from './muscles';
import type {
  BodyScanValues,
  ExerciseProfile,
  ExerciseVolume,
  FoodLogInput,
  Intensity,
  NutrientTotals,
  ScanAttachment,
} from './types';

/**
 * Reglas de validación compartidas por formularios (zod) y repositorios/API.
 * El cliente valida para dar buena experiencia; el servidor vuelve a validar
 * porque el cliente nunca es una barrera de seguridad.
 */

type Range = { min: number; max: number };

export const inRange = (value: number, { min, max }: Range) => Number.isFinite(value) && value >= min && value <= max;
const optionalInRange = (value: number | null | undefined, range: Range) => value == null || inRange(value, range);

/* ---------- Ingredientes ---------- */

export const NAME_LENGTH = { min: 2, max: 60 } as const;

/** Máximo de ingredientes y ejercicios propios por usuario (evita abuso de almacenamiento). */
export const MAX_PERSONAL_ITEMS = 300;

export const INGREDIENT_LIMITS = {
  kcal100: { min: 0, max: 900 },
  macro100: { min: 0, max: 100 },
} as const;

/** Los gramos de macros por 100 g no pueden sumar más de 100 g. */
export function isValidIngredientValues(values: { kcal100: number; protein100: number; carbs100: number; fat100: number }): boolean {
  const { kcal100, protein100, carbs100, fat100 } = values;
  return (
    inRange(kcal100, INGREDIENT_LIMITS.kcal100) &&
    [protein100, carbs100, fat100].every((g) => inRange(g, INGREDIENT_LIMITS.macro100)) &&
    protein100 + carbs100 + fat100 <= 100
  );
}

export const isValidName = (name: string) => {
  const length = name.trim().length;
  return length >= NAME_LENGTH.min && length <= NAME_LENGTH.max;
};

/* ---------- Entrenamiento ---------- */

export const EXERCISE_LIMITS = {
  sets: { min: 1, max: 20 },
  reps: { min: 1, max: 200 },
  durationSec: { min: 5, max: 4 * 60 * 60 },
  restSec: { min: 0, max: 600 },
} as const;

export const NOTE_MAX = 280;

/** Exactamente una forma de medir: repeticiones o duración. */
export function isValidVolume(volume: ExerciseVolume): boolean {
  const byReps = volume.reps != null;
  const byTime = volume.durationSec != null;
  return (
    inRange(volume.sets, EXERCISE_LIMITS.sets) &&
    byReps !== byTime &&
    optionalInRange(volume.reps, EXERCISE_LIMITS.reps) &&
    optionalInRange(volume.durationSec, EXERCISE_LIMITS.durationSec)
  );
}

// bazinga: reglas del perfil energético del ejercicio, compartidas por formularios, catálogo admin, propuestas y ejercicios propios.
export const EXERCISE_TYPES = ['strength', 'cardio', 'mobility'] as const;
export const MET_LIMITS = { min: 1, max: 20 } as const;
export const MAX_MUSCLES_PER_EXERCISE = 6;
export const INTENSITIES = ['light', 'moderate', 'vigorous'] as const satisfies readonly Intensity[];

/** Tipo permitido, MET opcional en rango, al menos un músculo principal y sin repetir músculos. */
export function isValidExerciseProfile(profile: ExerciseProfile): boolean {
  const all = [...profile.primaryMuscles, ...profile.secondaryMuscles];
  return (
    (EXERCISE_TYPES as readonly string[]).includes(profile.type) &&
    (profile.met === null || inRange(profile.met, MET_LIMITS)) &&
    profile.primaryMuscles.length >= 1 &&
    all.length <= MAX_MUSCLES_PER_EXERCISE &&
    all.every(isMuscleId) &&
    new Set(all).size === all.length
  );
}

export const isValidIntensity = (value: unknown): value is Intensity => (INTENSITIES as readonly unknown[]).includes(value);

/* ---------- Registro de alimentación ---------- */

export const FOOD_LIMITS = {
  grams: { min: 1, max: 3000 },
  servings: { min: 0.25, max: 20 },
  kcal: { min: 0, max: 5000 },
  macro: { min: 0, max: 500 },
} as const;

export const NUTRITION_TARGET_LIMITS = {
  kcal: { min: 800, max: 6000 },
  protein: { min: 10, max: 400 },
  carbs: { min: 0, max: 800 },
  fat: { min: 10, max: 300 },
} as const satisfies Record<keyof NutrientTotals, Range>;

/** Máximo de registros por día (evita abuso). */
export const MAX_FOOD_ENTRIES_PER_DAY = 60;

export function isValidFoodInput(input: FoodLogInput): boolean {
  switch (input.kind) {
    case 'ingredient':
      return inRange(input.grams, FOOD_LIMITS.grams);
    case 'recipe':
      return inRange(input.servings, FOOD_LIMITS.servings);
    case 'custom':
      return (
        isValidName(input.name) &&
        inRange(input.kcal, FOOD_LIMITS.kcal) &&
        [input.protein, input.carbs, input.fat].every((g) => inRange(g, FOOD_LIMITS.macro))
      );
  }
}

export const isValidTargets = (targets: NutrientTotals) =>
  (Object.keys(NUTRITION_TARGET_LIMITS) as (keyof NutrientTotals)[]).every((key) => inRange(targets[key], NUTRITION_TARGET_LIMITS[key]));

/* ---------- Composición corporal ---------- */

export const SCAN_LIMITS = {
  weightKg: { min: 20, max: 400 },
  bodyFatPct: { min: 2, max: 75 },
  muscleMassKg: { min: 5, max: 150 },
  visceralFat: { min: 1, max: 30 },
  bodyAge: { min: 10, max: 120 },
} as const satisfies Record<keyof BodyScanValues, Range>;

export function isValidScanValues(values: BodyScanValues): boolean {
  return (
    inRange(values.weightKg, SCAN_LIMITS.weightKg) &&
    optionalInRange(values.bodyFatPct, SCAN_LIMITS.bodyFatPct) &&
    optionalInRange(values.muscleMassKg, SCAN_LIMITS.muscleMassKg) &&
    optionalInRange(values.visceralFat, SCAN_LIMITS.visceralFat) &&
    optionalInRange(values.bodyAge, SCAN_LIMITS.bodyAge)
  );
}

/** Tipos de archivo aceptados para informes InBody (lista permitida, no bloqueada). */
export const ATTACHMENT_MIME_TYPES = ['image/jpeg', 'image/png', 'image/heic', 'image/webp', 'application/pdf'] as const;
export const ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;

export function isValidAttachment(file: Pick<ScanAttachment, 'mimeType' | 'sizeBytes'>): boolean {
  return (ATTACHMENT_MIME_TYPES as readonly string[]).includes(file.mimeType) && file.sizeBytes > 0 && file.sizeBytes <= ATTACHMENT_MAX_BYTES;
}

/* ---------- Denuncias ---------- */

export const REPORT_DETAILS_MAX = 500;
/** Denuncias abiertas simultáneas por usuario. */
export const MAX_OPEN_REPORTS = 10;

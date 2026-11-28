import { z } from 'zod';

import { EXERCISE_TYPES, MAX_MUSCLES_PER_EXERCISE, MET_LIMITS } from '@/core/domain/limits';
import { isMuscleId, muscleList } from '@/core/domain/muscles';
import type { ExerciseType, MuscleId } from '@/core/domain/types';
import type { ChipOption } from '@/shared/ui';

import type { CatalogEntityKey } from './hooks';

/**
 * Definición declarativa de los formularios del catálogo. La usan el CRUD del
 * admin y las propuestas del cliente, así los campos y validaciones viven en
 * un solo lugar (abierto a nuevas entidades sin tocar los formularios).
 */

export type FieldConfig =
  | { key: string; label: string; kind: 'text'; hint?: string }
  | { key: string; label: string; kind: 'number'; hint?: string }
  | { key: string; label: string; kind: 'select'; options: readonly ChipOption<string>[] }
  | { key: string; label: string; kind: 'category' }
  // bazinga: selección múltiple de músculos; `exclude` evita repetir los ya elegidos en la otra lista.
  | { key: string; label: string; kind: 'muscles'; exclude?: string };

export interface EntityConfig {
  key: CatalogEntityKey;
  title: string;
  singular: string;
  fields: readonly FieldConfig[];
  schema: z.ZodType<Record<string, unknown>>;
  /** Cómo se ve una fila en la lista. */
  describe(row: Record<string, unknown>): { title: string; subtitle: string };
}

/** Acepta coma decimal ("4,3") y trata vacío como ausente. */
const numeric = (max: number, label: string) =>
  z.preprocess(
    (v) => (typeof v === 'string' ? (v.trim() === '' ? undefined : v.replace(',', '.').trim()) : v),
    z.coerce
      .number({ error: `Ingresa ${label} como número` })
      .min(0, { error: 'No puede ser negativo' })
      .max(max, { error: `El máximo es ${max}` })
  );

const name = z.string().trim().min(2, { error: 'Escribe al menos 2 caracteres' }).max(60, { error: 'Máximo 60 caracteres' });

// bazinga: MET opcional (vacío = valor por tipo) con el mismo rango que valida el servidor.
const optionalMet = z
  .string()
  .trim()
  .transform((raw, ctx) => {
    if (raw === '') return null;
    const value = Number(raw.replace(',', '.'));
    if (!Number.isFinite(value) || value < MET_LIMITS.min || value > MET_LIMITS.max) {
      ctx.addIssue({ code: 'custom', message: `Usa un MET entre ${MET_LIMITS.min} y ${MET_LIMITS.max}, o déjalo vacío` });
      return z.NEVER;
    }
    return Math.round(value * 10) / 10;
  });

/** Músculos como texto separado por comas en el formulario → lista validada contra la lista permitida. */
const muscles = (required: boolean) =>
  z.string().transform((raw, ctx) => {
    const ids = raw.split(',').map((s) => s.trim()).filter(Boolean);
    if (!ids.every(isMuscleId)) {
      ctx.addIssue({ code: 'custom', message: 'Elige músculos de la lista' });
      return z.NEVER;
    }
    if (required && ids.length === 0) {
      ctx.addIssue({ code: 'custom', message: 'Elige al menos un músculo principal' });
      return z.NEVER;
    }
    return ids as MuscleId[];
  });

const muscleIds = (v: unknown): MuscleId[] => (Array.isArray(v) ? v : String(v ?? '').split(',')).map(String).filter(isMuscleId);

export const exerciseTypeOptions: readonly ChipOption<ExerciseType>[] = [
  { value: 'strength', label: 'Fuerza' },
  { value: 'cardio', label: 'Cardio' },
  { value: 'mobility', label: 'Movilidad' },
];

const typeLabel = (v: unknown) => exerciseTypeOptions.find((o) => o.value === v)?.label ?? '';
const fmt = (v: unknown) => String(v).replace('.', ',');

export const entityConfigs: Record<CatalogEntityKey, EntityConfig> = {
  categories: {
    key: 'categories',
    title: 'Categorías',
    singular: 'categoría',
    fields: [
      { key: 'name', label: 'Nombre', kind: 'text' },
      { key: 'order', label: 'Orden en listas', kind: 'number', hint: '1 aparece primero.' },
    ],
    schema: z.object({ name, order: numeric(99, 'el orden') }),
    describe: (row) => ({ title: String(row.name), subtitle: `Posición ${String(row.order)}` }),
  },
  ingredients: {
    key: 'ingredients',
    title: 'Ingredientes',
    singular: 'ingrediente',
    fields: [
      { key: 'name', label: 'Nombre', kind: 'text' },
      { key: 'categoryId', label: 'Categoría', kind: 'category' },
      { key: 'kcal100', label: 'Kilocalorías por 100 g', kind: 'number' },
      { key: 'protein100', label: 'Proteína (g por 100 g)', kind: 'number' },
      { key: 'carbs100', label: 'Carbohidratos (g por 100 g)', kind: 'number' },
      { key: 'fat100', label: 'Grasa (g por 100 g)', kind: 'number' },
    ],
    schema: z
      .object({
        name,
        categoryId: z.string().min(1, { error: 'Elige una categoría' }),
        kcal100: numeric(900, 'las kilocalorías'),
        protein100: numeric(100, 'la proteína'),
        carbs100: numeric(100, 'los carbohidratos'),
        fat100: numeric(100, 'la grasa'),
      })
      // Misma regla que valida el servidor (`isValidIngredientValues`).
      .refine((v) => v.protein100 + v.carbs100 + v.fat100 <= 100, {
        path: ['fat100'],
        error: 'Proteína, carbohidratos y grasa no pueden sumar más de 100 g por 100 g',
      }),
    describe: (row) => ({
      title: String(row.name),
      subtitle: `${fmt(row.kcal100)} kcal · P ${fmt(row.protein100)} · C ${fmt(row.carbs100)} · G ${fmt(row.fat100)}`,
    }),
  },
  exercises: {
    key: 'exercises',
    title: 'Ejercicios',
    singular: 'ejercicio',
    // bazinga: el ejercicio se describe con tipo, MET y músculos (P3-A) para estimar gasto y músculos trabajados.
    fields: [
      { key: 'name', label: 'Nombre', kind: 'text' },
      { key: 'type', label: 'Tipo', kind: 'select', options: exerciseTypeOptions },
      {
        key: 'met',
        label: 'Intensidad metabólica (MET, opcional)',
        kind: 'number',
        hint: 'Si lo dejas vacío usamos un valor según el tipo: fuerza 5, cardio 7, movilidad 2,5.',
      },
      { key: 'primaryMuscles', label: 'Músculos principales', kind: 'muscles', exclude: 'secondaryMuscles' },
      { key: 'secondaryMuscles', label: 'Músculos secundarios (opcional)', kind: 'muscles', exclude: 'primaryMuscles' },
    ],
    schema: z
      .object({
        name,
        type: z.enum(EXERCISE_TYPES, { error: 'Elige un tipo' }),
        met: optionalMet,
        primaryMuscles: muscles(true),
        secondaryMuscles: muscles(false),
      })
      // Misma regla que valida el servidor (`isValidExerciseProfile`).
      .refine((v) => v.primaryMuscles.length + v.secondaryMuscles.length <= MAX_MUSCLES_PER_EXERCISE, {
        path: ['secondaryMuscles'],
        error: `Elige hasta ${MAX_MUSCLES_PER_EXERCISE} músculos en total`,
      })
      .refine((v) => !v.secondaryMuscles.some((m) => v.primaryMuscles.includes(m)), {
        path: ['secondaryMuscles'],
        error: 'Un músculo no puede ser principal y secundario a la vez',
      }),
    describe: (row) => ({ title: String(row.name), subtitle: `${muscleList(muscleIds(row.primaryMuscles))} · ${typeLabel(row.type)}` }),
  },
};

/** Valores iniciales del formulario (todo como texto, como lo entrega un TextInput). */
export function toFormValues(config: EntityConfig, row?: Record<string, unknown> | null): Record<string, string> {
  return Object.fromEntries(config.fields.map((f) => [f.key, row?.[f.key] == null ? '' : fmt(row[f.key])]));
}

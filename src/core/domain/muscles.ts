import type { MuscleId } from './types';

// bazinga: única fuente de los músculos permitidos y sus nombres; la usan catálogo, propuestas, entreno y validación del repositorio.
export const MUSCLES: readonly { id: MuscleId; label: string }[] = [
  { id: 'chest', label: 'Pecho' },
  { id: 'back', label: 'Espalda' },
  { id: 'shoulders', label: 'Hombros' },
  { id: 'biceps', label: 'Bíceps' },
  { id: 'triceps', label: 'Tríceps' },
  { id: 'core', label: 'Core' },
  { id: 'glutes', label: 'Glúteos' },
  { id: 'quads', label: 'Cuádriceps' },
  { id: 'hamstrings', label: 'Isquiotibiales' },
  { id: 'calves', label: 'Pantorrillas' },
];

const labels = new Map(MUSCLES.map((m) => [m.id, m.label]));

export const isMuscleId = (value: unknown): value is MuscleId => typeof value === 'string' && labels.has(value as MuscleId);

export const muscleLabel = (id: MuscleId): string => labels.get(id) ?? id;

/** "Cuádriceps, Glúteos" a partir de ids. */
export const muscleList = (ids: readonly MuscleId[]): string => ids.map(muscleLabel).join(', ');

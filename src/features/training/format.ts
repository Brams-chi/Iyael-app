import type { ExerciseVolume, Intensity } from '@/core/domain/types';
import type { ChipOption } from '@/shared/ui';

/** "4 × 10", "3 × 45 s" o "30 min", según cómo se mide el ejercicio. */
export function formatVolume(exercise: ExerciseVolume): string {
  if (exercise.reps) return `${exercise.sets} × ${exercise.reps}`;
  const seconds = exercise.durationSec ?? 0;
  const duration = seconds >= 120 ? `${Math.round(seconds / 60)} min` : `${seconds} s`;
  return exercise.sets > 1 ? `${exercise.sets} × ${duration}` : duration;
}

export function formatDeadline(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });
}

// bazinga: formato común de energía estimada; el "≈" recuerda que es una estimación, no una medición.
export const formatKcal = (kcal: number | null): string => (kcal === null ? '— kcal' : `≈ ${kcal} kcal`);

// bazinga: intensidad percibida del ejercicio extra (P3-A), ajusta su gasto estimado.
export const intensityOptions: readonly ChipOption<Intensity>[] = [
  { value: 'light', label: 'Suave' },
  { value: 'moderate', label: 'Moderada' },
  { value: 'vigorous', label: 'Intensa' },
];

export const intensityLabel = (value: Intensity) => intensityOptions.find((o) => o.value === value)?.label ?? '';

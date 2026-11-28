import { z } from 'zod';

import { EXERCISE_LIMITS, inRange, INTENSITIES, NOTE_MAX } from '@/core/domain/limits';
import type { ExerciseVolume } from '@/core/domain/types';

const integer = (range: { min: number; max: number }, message: string) =>
  z
    .string()
    .trim()
    .transform((raw, ctx) => {
      const n = Number(raw);
      if (raw === '' || !Number.isInteger(n) || !inRange(n, range)) {
        ctx.addIssue({ code: 'custom', message });
        return z.NEVER;
      }
      return n;
    });

/**
 * Ejercicio de la rutina o extra. Se mide por repeticiones o por tiempo
 * (en minutos para el usuario, en segundos para el dominio).
 */
export const exerciseEntrySchema = z
  .object({
    exerciseId: z.string().min(1, { error: 'Elige un ejercicio' }),
    measure: z.enum(['reps', 'time']),
    sets: integer(EXERCISE_LIMITS.sets, `Series entre ${EXERCISE_LIMITS.sets.min} y ${EXERCISE_LIMITS.sets.max}`),
    reps: z.string().trim(),
    minutes: z.string().trim(),
    restSec: integer(EXERCISE_LIMITS.restSec, `Descanso entre ${EXERCISE_LIMITS.restSec.min} y ${EXERCISE_LIMITS.restSec.max} segundos`),
    note: z.string().trim().max(NOTE_MAX, { error: `Máximo ${NOTE_MAX} caracteres` }),
    // bazinga: intensidad del extra desde la misma lista permitida que valida el repositorio.
    intensity: z.enum(INTENSITIES, { error: 'Elige una intensidad' }),
  })
  .transform((v, ctx) => {
    let volume: ExerciseVolume;
    if (v.measure === 'reps') {
      const reps = Number(v.reps);
      if (v.reps === '' || !Number.isInteger(reps) || !inRange(reps, EXERCISE_LIMITS.reps)) {
        ctx.addIssue({ code: 'custom', path: ['reps'], message: `Repeticiones entre ${EXERCISE_LIMITS.reps.min} y ${EXERCISE_LIMITS.reps.max}` });
        return z.NEVER;
      }
      volume = { sets: v.sets, reps };
    } else {
      const durationSec = Math.round(Number(v.minutes.replace(',', '.')) * 60);
      if (v.minutes === '' || !inRange(durationSec, EXERCISE_LIMITS.durationSec)) {
        ctx.addIssue({ code: 'custom', path: ['minutes'], message: 'Duración entre 0,1 y 240 minutos' });
        return z.NEVER;
      }
      volume = { sets: v.sets, durationSec };
    }
    return { exerciseId: v.exerciseId, restSec: v.restSec, note: v.note, intensity: v.intensity, ...volume };
  });

export type ExerciseEntry = z.output<typeof exerciseEntrySchema>;

export const routineNameSchema = z.object({
  name: z.string().trim().min(2, { error: 'Escribe al menos 2 caracteres' }).max(60, { error: 'Máximo 60 caracteres' }),
});

import { z } from 'zod';

import { NOTE_MAX, SCAN_LIMITS } from '@/core/domain/limits';
import { measure } from '@/features/account/schemas';
import { toDateKey } from '@/shared/lib/dates';

export const bodyScanSchema = z.object({
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'Usa el formato AAAA-MM-DD' })
    .refine((d) => !Number.isNaN(new Date(`${d}T12:00:00`).getTime()), { error: 'Fecha no válida' })
    .refine((d) => d >= '2000-01-01' && d <= toDateKey(new Date()), { error: 'La fecha no puede ser futura' }),
  weightKg: measure(SCAN_LIMITS.weightKg, 'kg').pipe(z.number({ error: 'El peso es obligatorio' })),
  bodyFatPct: measure(SCAN_LIMITS.bodyFatPct, '%'),
  muscleMassKg: measure(SCAN_LIMITS.muscleMassKg, 'kg'),
  visceralFat: measure(SCAN_LIMITS.visceralFat, 'de nivel', true),
  bodyAge: measure(SCAN_LIMITS.bodyAge, 'años', true),
  note: z.string().trim().max(NOTE_MAX, { error: `Máximo ${NOTE_MAX} caracteres` }),
});

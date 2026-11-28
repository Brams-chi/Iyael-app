import { z } from 'zod';

/** Preferencias de recordatorios. Opt-in: todo parte desactivado. */
export const reminderSettingsSchema = z.object({
  meals: z.boolean(),
  mealLeadMinutes: z.union([z.literal(0), z.literal(10), z.literal(30)]),
  workout: z.boolean(),
  workoutTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
});

export type ReminderSettings = z.infer<typeof reminderSettingsSchema>;

export const defaultReminderSettings: ReminderSettings = { meals: false, mealLeadMinutes: 0, workout: false, workoutTime: '18:00' };

/** Por usuario: si otra persona inicia sesión en el mismo teléfono, no hereda la configuración. */
export const reminderSettingsKey = (userId: string) => `lunchy.reminders.${userId.replace(/[^A-Za-z0-9_-]/g, '')}`;

/** Lo leído del almacenamiento se valida; si no es válido se usan los valores por defecto. */
export function parseReminderSettings(raw: string | null): ReminderSettings {
  if (!raw) return defaultReminderSettings;
  try {
    const parsed = reminderSettingsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : defaultReminderSettings;
  } catch {
    return defaultReminderSettings;
  }
}

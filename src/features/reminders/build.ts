import type { MenuSlot, Routine, Weekday } from '@/core/domain/types';
import type { Reminder } from '@/core/notifications/contracts';
import { minutesOf } from '@/shared/lib/dates';
import { mealTypeLabel } from '@/features/menus/mealTypes';

import type { ReminderSettings } from './settings';

const DAY_MINUTES = 24 * 60;

/** Resta minutos a un horario semanal, pasando al día anterior si cruza la medianoche. */
function shift(weekday: Weekday, time: string, minusMinutes: number) {
  let total = minutesOf(time) - minusMinutes;
  let day = weekday as number;
  if (total < 0) {
    total += DAY_MINUTES;
    day = day === 1 ? 7 : day - 1;
  }
  return { weekday: day as Weekday, hour: Math.floor(total / 60), minute: total % 60 };
}

/**
 * Función pura: de menú + rutina + preferencias a recordatorios semanales.
 * Los textos son genéricos a propósito (se ven en la pantalla bloqueada).
 */
export function buildReminders(slots: readonly MenuSlot[], routines: readonly Routine[], settings: ReminderSettings): Reminder[] {
  const reminders: Reminder[] = [];

  if (settings.meals) {
    for (const slot of slots.filter((s) => s.reminder)) {
      const meal = mealTypeLabel[slot.mealType].toLowerCase();
      reminders.push({
        id: `meal-${slot.id}`,
        title: settings.mealLeadMinutes ? `En ${settings.mealLeadMinutes} min: ${meal}` : `Es hora de tu ${meal}`,
        body: slot.recipeTitle,
        ...shift(slot.weekday, slot.time, settings.mealLeadMinutes),
      });
    }
  }

  if (settings.workout) {
    const days = new Set(routines.flatMap((r) => r.weekdays));
    for (const day of days) {
      reminders.push({ id: `workout-${day}`, title: 'Hoy toca entrenar', body: 'Tu rutina te espera. ¡Cada sesión cuenta!', ...shift(day, settings.workoutTime, 0) });
    }
  }

  return reminders;
}

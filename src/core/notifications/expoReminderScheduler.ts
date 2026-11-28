import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { Platform } from 'react-native';

import type { PermissionStatus, Reminder, ReminderScheduler } from './contracts';

const CHANNEL_ID = 'reminders';
/** iOS permite 64 notificaciones locales programadas; se deja margen. */
const MAX_SCHEDULED = 60;

// Con la app abierta, el recordatorio se muestra igual (sin sonido ni badge).
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Expo usa 1 = domingo; el dominio usa ISO (1 = lunes). */
const toExpoWeekday = (isoWeekday: number) => (isoWeekday % 7) + 1;

/** Ejecuta las operaciones en orden: evita que un `cancelAll` tardío borre lo recién programado. */
let queue: Promise<unknown> = Promise.resolve();
function serial<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

/** Android 13+ sólo muestra el diálogo de permiso si existe al menos un canal. */
async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Recordatorios de comidas y entrenamiento',
    importance: AndroidImportance.DEFAULT,
  });
}

function toStatus(response: Notifications.NotificationPermissionsStatus): PermissionStatus {
  const provisional = response.ios?.status === IosAuthorizationStatus.PROVISIONAL;
  const state = response.granted || provisional ? 'granted' : response.status === 'denied' ? 'denied' : 'undetermined';
  return { state, canAskAgain: response.canAskAgain };
}

export const expoReminderScheduler: ReminderScheduler = {
  async permission() {
    return toStatus(await Notifications.getPermissionsAsync());
  },

  async requestPermission() {
    await ensureChannel();
    return toStatus(await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } }));
  },

  replaceAll(reminders: readonly Reminder[]) {
    return serial(async () => {
      await Notifications.cancelAllScheduledNotificationsAsync();
      if (reminders.length === 0) return;
      await ensureChannel();
      for (const reminder of reminders.slice(0, MAX_SCHEDULED)) {
        await Notifications.scheduleNotificationAsync({
          identifier: reminder.id,
          content: { title: reminder.title, body: reminder.body },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
            weekday: toExpoWeekday(reminder.weekday),
            hour: reminder.hour,
            minute: reminder.minute,
            channelId: CHANNEL_ID,
          },
        });
      }
    });
  },

  cancelAll() {
    return serial(() => Notifications.cancelAllScheduledNotificationsAsync());
  },
};

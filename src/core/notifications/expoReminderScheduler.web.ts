import type { ReminderScheduler } from './contracts';

/** En web no hay notificaciones locales programables: la interfaz lo informa. */
export const expoReminderScheduler: ReminderScheduler = {
  permission: async () => ({ state: 'unsupported', canAskAgain: false }),
  requestPermission: async () => ({ state: 'unsupported', canAskAgain: false }),
  replaceAll: async () => undefined,
  cancelAll: async () => undefined,
};

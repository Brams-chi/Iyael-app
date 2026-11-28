import type { Weekday } from '@/core/domain/types';

export type NotificationPermission = 'granted' | 'denied' | 'undetermined' | 'unsupported';

export interface PermissionStatus {
  state: NotificationPermission;
  /** `false` cuando el sistema ya no mostrará el diálogo: hay que ir a Ajustes. */
  canAskAgain: boolean;
}

/** Recordatorio semanal local (no viaja a ningún servidor). */
export interface Reminder {
  id: string;
  title: string;
  /** Visible en la pantalla bloqueada: nunca incluir datos de salud ni personales. */
  body: string;
  /** Lunes = 1 … Domingo = 7 (ISO), como en el dominio. */
  weekday: Weekday;
  hour: number;
  minute: number;
}

/** Programador de notificaciones locales. Se inyecta en la raíz; en web no hace nada. */
export interface ReminderScheduler {
  permission(): Promise<PermissionStatus>;
  requestPermission(): Promise<PermissionStatus>;
  /** Reemplaza todos los recordatorios programados por estos. */
  replaceAll(reminders: readonly Reminder[]): Promise<void>;
  cancelAll(): Promise<void>;
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { useReminderScheduler } from '@/core/notifications/ReminderContext';
import { localPreferences } from '@/core/storage/localPreferences';
import { useCurrentUser } from '@/features/auth/AuthContext';
import { useWeekSlots } from '@/features/menus/hooks';
import { useRoutines } from '@/features/training/hooks';

import { buildReminders } from './build';
import { parseReminderSettings, reminderSettingsKey, type ReminderSettings } from './settings';

const keys = {
  settings: (userId: string) => ['reminders', 'settings', userId] as const,
  permission: ['reminders', 'permission'] as const,
};

export function useReminderSettings() {
  const user = useCurrentUser();
  return useQuery({
    queryKey: keys.settings(user.id),
    queryFn: async () => parseReminderSettings(await localPreferences.read(reminderSettingsKey(user.id))),
    staleTime: Infinity,
  });
}

export function useSaveReminderSettings() {
  const user = useCurrentUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (settings: ReminderSettings) => {
      await localPreferences.write(reminderSettingsKey(user.id), JSON.stringify(settings));
      return settings;
    },
    onSuccess: (settings) => queryClient.setQueryData(keys.settings(user.id), settings),
  });
}

/** Estado del permiso; se vuelve a leer al regresar a la app (p. ej. desde Ajustes). */
export function useNotificationPermission() {
  const scheduler = useReminderScheduler();
  const query = useQuery({ queryKey: keys.permission, queryFn: () => scheduler.permission() });
  const { refetch } = query;
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => state === 'active' && void refetch());
    return () => sub.remove();
  }, [refetch]);
  return query;
}

export function useRequestNotificationPermission() {
  const scheduler = useReminderScheduler();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => scheduler.requestPermission(),
    onSuccess: (status) => queryClient.setQueryData(keys.permission, status),
  });
}

/**
 * Mantiene los recordatorios del dispositivo alineados con menú, rutina y
 * preferencias. Al salir del área de cliente (cerrar sesión) los cancela todos:
 * no quedan avisos de una cuenta que ya no está en el teléfono.
 */
export function useReminderSync() {
  const scheduler = useReminderScheduler();
  const settings = useReminderSettings().data;
  const permission = useNotificationPermission().data;
  const slots = useWeekSlots().data;
  const routines = useRoutines().data;
  const applied = useRef<string | null>(null);

  useEffect(() => {
    if (!settings || !permission || !slots || !routines) return;
    const reminders = permission.state === 'granted' ? buildReminders(slots, routines, settings) : [];
    const signature = JSON.stringify(reminders);
    if (signature === applied.current) return;
    applied.current = signature;
    void scheduler.replaceAll(reminders).catch(() => {
      applied.current = null; // Se reintenta en el próximo cambio.
    });
  }, [scheduler, settings, permission, slots, routines]);

  useEffect(
    () => () => {
      applied.current = null;
      void scheduler.cancelAll();
    },
    [scheduler]
  );
}

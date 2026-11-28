import { Linking, View } from 'react-native';

import type { PermissionStatus } from '@/core/notifications/contracts';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Button, Card, ChipGroup, QueryState, SwitchRow } from '@/shared/ui';

import { useNotificationPermission, useReminderSettings, useRequestNotificationPermission, useSaveReminderSettings } from '../hooks';
import type { ReminderSettings } from '../settings';

const leadOptions = [
  { value: '0', label: 'A la hora' },
  { value: '10', label: '10 min antes' },
  { value: '30', label: '30 min antes' },
] as const;

const workoutTimes = ['07:00', '12:00', '18:00', '20:00'].map((t) => ({ value: t, label: t }));

/** Explica el estado del permiso del sistema y cómo resolverlo. */
function PermissionNotice({ status, onRequest, requesting }: { status: PermissionStatus; onRequest: () => void; requesting: boolean }) {
  if (status.state === 'granted') return null;
  if (status.state === 'unsupported') {
    return (
      <Card>
        <AppText variant="subheading">No disponible en la web</AppText>
        <AppText tone="muted">Los recordatorios funcionan en la app de iOS y Android.</AppText>
      </Card>
    );
  }
  const blocked = status.state === 'denied' && !status.canAskAgain;
  return (
    <Card highlighted>
      <AppText variant="subheading">{blocked ? 'Las notificaciones están desactivadas' : 'Permite las notificaciones'}</AppText>
      <AppText tone="muted">
        {blocked
          ? 'Para recibir recordatorios, actívalas para Lunchy en los ajustes de tu teléfono.'
          : 'Sólo te avisaremos de tus comidas y entrenamientos. Puedes desactivarlo cuando quieras.'}
      </AppText>
      <View style={{ alignItems: 'flex-start' }}>
        {blocked ? (
          <Button label="Abrir ajustes" variant="secondary" compact onPress={() => void Linking.openSettings()} />
        ) : (
          <Button label="Permitir notificaciones" compact loading={requesting} onPress={onRequest} />
        )}
      </View>
    </Card>
  );
}

export function ReminderSettingsView() {
  const { spacing } = useTheme();
  const settings = useReminderSettings();
  const permission = useNotificationPermission();
  const request = useRequestNotificationPermission();
  const save = useSaveReminderSettings();

  return (
    <QueryState query={permission}>
      {(status) => (
        <QueryState query={settings}>
          {(current) => {
            const unsupported = status.state === 'unsupported';
            /** Al activar algo sin permiso, se pide en ese momento (contexto claro para el usuario). */
            const update = (patch: Partial<ReminderSettings>) => {
              const next = { ...current, ...patch };
              save.mutate(next);
              const enabling = (patch.meals ?? patch.workout) === true;
              if (enabling && status.state === 'undetermined') request.mutate();
            };
            return (
              <View style={{ gap: spacing.lg }}>
                <PermissionNotice status={status} onRequest={() => request.mutate()} requesting={request.isPending} />
                <Card>
                  <SwitchRow
                    label="Comidas"
                    description="Avisos para las comidas de tu menú que tienen recordatorio."
                    value={current.meals}
                    onChange={(meals) => update({ meals })}
                    disabled={unsupported}
                  />
                  {current.meals ? (
                    <ChipGroup
                      options={leadOptions}
                      value={String(current.mealLeadMinutes) as '0' | '10' | '30'}
                      onChange={(v) => v && update({ mealLeadMinutes: Number(v) as ReminderSettings['mealLeadMinutes'] })}
                      accessibilityLabel="Anticipación del aviso"
                    />
                  ) : null}
                </Card>
                <Card>
                  <SwitchRow
                    label="Entrenamiento"
                    description="Un aviso los días de tu rutina semanal."
                    value={current.workout}
                    onChange={(workout) => update({ workout })}
                    disabled={unsupported}
                  />
                  {current.workout ? (
                    <ChipGroup options={workoutTimes} value={current.workoutTime} onChange={(v) => v && update({ workoutTime: v })} accessibilityLabel="Hora del aviso de entrenamiento" />
                  ) : null}
                </Card>
                <AppText variant="caption" tone="muted">
                  Los avisos se generan en tu teléfono y no muestran datos de salud en la pantalla bloqueada. Al cerrar sesión se eliminan.
                </AppText>
              </View>
            );
          }}
        </QueryState>
      )}
    </QueryState>
  );
}

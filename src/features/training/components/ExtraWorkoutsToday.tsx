import { useState } from 'react';
import { View } from 'react-native';

import { exerciseKcal } from '@/core/domain/energy';
import { errorMessage } from '@/core/domain/errors';
import { useBodyMetrics } from '@/features/account/hooks';
import { toDateKey } from '@/shared/lib/dates';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Button, Card, IconButton, ListItem, QueryState, SectionHeader } from '@/shared/ui';

import { formatKcal, formatVolume, intensityLabel } from '../format';
import { useExtraWorkouts, useRemoveExtraWorkout } from '../hooks';
import { WorkoutSummaryCard } from './WorkoutSummaryCard';

/** Ejercicios adicionales a la pauta registrados hoy. */
export function ExtraWorkoutsToday({ onAdd }: { onAdd: () => void }) {
  const { spacing } = useTheme();
  const [date] = useState(() => toDateKey(new Date()));
  const extras = useExtraWorkouts(date);
  const remove = useRemoveExtraWorkout();
  const weightKg = useBodyMetrics().data?.weightKg ?? null;
  const [error, setError] = useState<string | null>(null);

  return (
    <View style={{ gap: spacing.md }}>
      <SectionHeader title="Ejercicio extra de hoy" action={{ label: 'Agregar', onPress: onAdd }} />
      <QueryState query={extras}>
        {(list) =>
          list.length === 0 ? (
            <Card>
              <AppText tone="muted">¿Hiciste algo más que tu rutina? Regístralo para ver todo tu esfuerzo del día.</AppText>
              <View style={{ alignItems: 'flex-start' }}>
                <Button label="Registrar ejercicio extra" icon="add" variant="secondary" compact onPress={onAdd} />
              </View>
            </Card>
          ) : (
            <View style={{ gap: spacing.md }}>
              {/* bazinga: el gasto de los extras se muestra igual que el de la rutina (P3) y alimenta la sugerencia de snack (P2). */}
              <WorkoutSummaryCard title="Esfuerzo extra de hoy" items={list} weightKg={weightKg} />
            <Card>
              {list.map((extra, index) => (
                <ListItem
                  key={extra.id}
                  title={extra.exerciseName}
                  subtitle={[intensityLabel(extra.intensity), weightKg ? formatKcal(exerciseKcal(extra, weightKg)) : null, extra.note || null].filter(Boolean).join(' · ')}
                  divider={index < list.length - 1}
                  right={
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                      <AppText tone="muted">{formatVolume(extra)}</AppText>
                      <IconButton
                        icon="close"
                        accessibilityLabel={`Quitar ${extra.exerciseName}`}
                        onPress={() => remove.mutate(extra.id, { onError: (e) => setError(errorMessage(e)) })}
                      />
                    </View>
                  }
                />
              ))}
            </Card>
            </View>
          )
        }
      </QueryState>
      {error ? (
        <AppText tone="danger" accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

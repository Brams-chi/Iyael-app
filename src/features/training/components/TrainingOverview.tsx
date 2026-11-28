import { useState } from 'react';
import { View } from 'react-native';

import { errorMessage } from '@/core/domain/errors';
import type { Routine, Weekday } from '@/core/domain/types';
import { useBodyMetrics } from '@/features/account/hooks';
import { toDateKey, weekdayOf } from '@/shared/lib/dates';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, ChipGroup, EmptyState, QueryState } from '@/shared/ui';

import { useCreateRoutine, useExerciseTracking, useRemoveRoutineExercise, useRoutines } from '../hooks';
import { CompleteDayButton } from './CompleteDayButton';
import { RoutineWeek } from './RoutineWeek';

interface TrainingOverviewProps {
  onAddExercise: (routineId: string, day: Weekday) => void;
}

/** Pauta semanal fija del usuario, editable por día. */
export function TrainingOverview({ onAddExercise }: TrainingOverviewProps) {
  const { spacing } = useTheme();
  const routines = useRoutines();
  const create = useCreateRoutine();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <QueryState query={routines}>
      {(list) => {
        if (list.length === 0) {
          return (
            <View style={{ gap: spacing.sm }}>
              <EmptyState
                title="Arma tu rutina semanal"
                message="Elige qué ejercicios harás cada día. Podrás ajustarla cuando quieras."
                action={{ label: 'Crear mi rutina', onPress: () => create.mutate('Mi rutina', { onError: (e) => setError(errorMessage(e)) }) }}
              />
              {error ? <AppText tone="danger">{error}</AppText> : null}
            </View>
          );
        }
        const routine = list.find((r) => r.id === selectedId) ?? list[0]!;
        return (
          <View style={{ gap: spacing.lg }}>
            {list.length > 1 ? (
              <ChipGroup
                options={list.map((r) => ({ value: r.id, label: r.name }))}
                value={routine.id}
                onChange={(v) => v && setSelectedId(v)}
                scrollable
                accessibilityLabel="Elegir rutina"
              />
            ) : (
              <AppText variant="heading">{routine.name}</AppText>
            )}
            <OwnRoutine key={routine.id} routine={routine} onAddExercise={onAddExercise} />
          </View>
        );
      }}
    </QueryState>
  );
}

/** bazinga: componente propio para poder usar hooks de seguimiento y peso (no se llaman dentro del render de QueryState). */
function OwnRoutine({ routine, onAddExercise }: { routine: Routine; onAddExercise: TrainingOverviewProps['onAddExercise'] }) {
  const { spacing } = useTheme();
  const remove = useRemoveRoutineExercise();
  const weightKg = useBodyMetrics().data?.weightKg ?? null;
  const [now] = useState(() => new Date());
  const todayExercises = routine.exercises.filter((e) => e.weekday === weekdayOf(now));
  const tracking = useExerciseTracking(routine, toDateKey(now), todayExercises);
  const [error, setError] = useState<string | null>(null);

  return (
    <View style={{ gap: spacing.lg }}>
      {error ? (
        <AppText tone="danger" accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}
      <RoutineWeek
        routine={routine}
        weightKg={weightKg}
        todayTracking={tracking}
        editing={{
          onAdd: (day) => onAddExercise(routine.id, day),
          onRemove: (exercise) => {
            setError(null);
            remove.mutate({ routineId: routine.id, id: exercise.id }, { onError: (e) => setError(errorMessage(e)) });
          },
        }}
        renderDayAction={(_day, isToday) => (isToday ? <CompleteDayButton tracking={tracking} /> : null)}
      />
    </View>
  );
}

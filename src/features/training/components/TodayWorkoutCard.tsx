import { useState } from 'react';

import { useBodyMetrics } from '@/features/account/hooks';
import { toDateKey, weekdayOf } from '@/shared/lib/dates';
import { AppText, Button, Card } from '@/shared/ui';

import { useExerciseTracking, useRoutines } from '../hooks';
import { CompleteDayButton } from './CompleteDayButton';
import { DayExerciseList } from './DayExerciseList';

/**
 * bazinga: entreno de hoy en la pestaña Hoy con confirmación por ejercicio (P5-A),
 * para que el balance compare lo planeado con lo realmente hecho.
 */
export function TodayWorkoutCard({ onOpen }: { onOpen: () => void }) {
  const routines = useRoutines();
  const weightKg = useBodyMetrics().data?.weightKg ?? null;
  const [now] = useState(() => new Date());
  const today = weekdayOf(now);
  const routine = routines.data?.find((r) => r.weekdays.includes(today));
  const exercises = routine?.exercises.filter((e) => e.weekday === today) ?? [];
  const tracking = useExerciseTracking(routine, toDateKey(now), exercises);

  if (routines.isPending) return null;

  return (
    <Card>
      <AppText variant="subheading">{routine ? routine.name : 'Hoy descansas'}</AppText>
      {routine ? (
        <>
          <DayExerciseList exercises={exercises} tracking={tracking} weightKg={weightKg} />
          <CompleteDayButton tracking={tracking} />
        </>
      ) : (
        <AppText variant="caption" tone="muted">
          No hay entrenamiento planificado para hoy.
        </AppText>
      )}
      <Button label="Ver mi entreno" variant="ghost" compact onPress={onOpen} />
    </Card>
  );
}

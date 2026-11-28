import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { errorMessage } from '@/core/domain/errors';
import type { Weekday } from '@/core/domain/types';
import { ExerciseEntryForm } from '@/features/training/components/ExerciseEntryForm';
import { useAddRoutineExercise } from '@/features/training/hooks';
import { weekdayLabel, weekdayOf } from '@/shared/lib/dates';
import { Screen } from '@/shared/ui';

/** Parámetro de URL no confiable: sólo se acepta un día 1–7. */
const parseWeekday = (raw?: string): Weekday => {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 7 ? (n as Weekday) : weekdayOf(new Date());
};

export default function RoutineExerciseScreen() {
  const params = useLocalSearchParams<{ routineId: string; weekday?: string }>();
  const weekday = parseWeekday(params.weekday);
  const add = useAddRoutineExercise();
  const [error, setError] = useState<string>();

  return (
    <Screen>
      <Stack.Screen options={{ title: `Agregar al ${weekdayLabel(weekday, 'long').toLowerCase()}` }} />
      <ExerciseEntryForm
        mode="routine"
        submitLabel="Agregar a mi rutina"
        saving={add.isPending}
        error={error}
        onCreateExercise={(name) => router.push({ pathname: '/exercise-editor', params: { name } })}
        // bazinga: la pauta no guarda nota ni intensidad (sólo los extras).
        onSubmit={({ note: _note, intensity: _intensity, ...entry }) =>
          add.mutate(
            { routineId: params.routineId, input: { ...entry, weekday } },
            { onSuccess: () => router.back(), onError: (e) => setError(errorMessage(e)) }
          )
        }
      />
    </Screen>
  );
}

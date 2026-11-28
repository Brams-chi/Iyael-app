import { router } from 'expo-router';
import { useState } from 'react';

import { errorMessage } from '@/core/domain/errors';
import { ExerciseEntryForm } from '@/features/training/components/ExerciseEntryForm';
import { useAddExtraWorkout } from '@/features/training/hooks';
import { toDateKey } from '@/shared/lib/dates';
import { AppText, Screen } from '@/shared/ui';

/** Ejercicio adicional a la pauta, registrado para hoy. */
export default function ExtraWorkoutScreen() {
  const add = useAddExtraWorkout();
  const [error, setError] = useState<string>();

  return (
    <Screen>
      <AppText tone="muted">Registra actividad fuera de tu rutina semanal: una clase, una caminata larga o un entrenamiento adicional.</AppText>
      <ExerciseEntryForm
        mode="extra"
        submitLabel="Registrar ejercicio"
        saving={add.isPending}
        error={error}
        onCreateExercise={(name) => router.push({ pathname: '/exercise-editor', params: { name } })}
        onSubmit={({ restSec: _rest, ...entry }) =>
          add.mutate({ ...entry, date: toDateKey(new Date()) }, { onSuccess: () => router.back(), onError: (e) => setError(errorMessage(e)) })
        }
      />
    </Screen>
  );
}

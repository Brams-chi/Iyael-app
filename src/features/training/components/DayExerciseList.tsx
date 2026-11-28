import { View } from 'react-native';

import { estimateDurationSec, exerciseKcal } from '@/core/domain/energy';
import type { RoutineExercise } from '@/core/domain/types';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, CheckToggle, EmptyState, IconButton, ListItem } from '@/shared/ui';

import { formatKcal, formatVolume } from '../format';
import type { ExerciseTracking } from '../hooks';

interface DayExerciseListProps {
  exercises: readonly RoutineExercise[];
  /** Sólo en la rutina propia: permite quitar ejercicios. */
  onRemove?: (exercise: RoutineExercise) => void;
  // bazinga: con seguimiento (día actual) cada ejercicio se confirma como hecho; con peso se muestra su gasto estimado.
  tracking?: Pick<ExerciseTracking, 'isDone' | 'toggle'>;
  weightKg?: number | null;
}

/** Texto breve del ejercicio: gasto estimado, minutos y descanso. */
function detailsOf(exercise: RoutineExercise, weightKg: number | null | undefined) {
  const minutes = Math.max(1, Math.round(estimateDurationSec(exercise) / 60));
  const parts = [weightKg ? formatKcal(exerciseKcal(exercise, weightKg)) : null, `${minutes} min`, exercise.restSec ? `descanso ${exercise.restSec} s` : null];
  return parts.filter(Boolean).join(' · ');
}

export function DayExerciseList({ exercises, onRemove, tracking, weightKg }: DayExerciseListProps) {
  const { spacing } = useTheme();
  if (exercises.length === 0) {
    return <EmptyState title="Día de descanso" message="Recuperar también es parte del plan." />;
  }
  return (
    <View>
      {exercises.map((exercise, index) => {
        const done = tracking?.isDone(exercise.id) ?? false;
        return (
          <ListItem
            key={exercise.id}
            title={exercise.exerciseName}
            subtitle={detailsOf(exercise, weightKg)}
            divider={index < exercises.length - 1}
            left={
              tracking ? (
                <CheckToggle
                  checked={done}
                  accessibilityLabel={`${exercise.exerciseName}, ${formatVolume(exercise)}`}
                  accessibilityHint={done ? 'Desmarcar como hecho' : 'Marcar como hecho'}
                  onPress={() => tracking.toggle(exercise.id)}
                />
              ) : undefined
            }
            right={
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                <AppText tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
                  {formatVolume(exercise)}
                </AppText>
                {onRemove ? <IconButton icon="close" accessibilityLabel={`Quitar ${exercise.exerciseName}`} onPress={() => onRemove(exercise)} /> : null}
              </View>
            }
          />
        );
      })}
    </View>
  );
}

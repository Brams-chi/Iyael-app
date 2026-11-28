import { router } from 'expo-router';

import { ExtraSnackCard } from '@/features/energy/components/ExtraSnackCard';
import { ExtraWorkoutsToday } from '@/features/training/components/ExtraWorkoutsToday';
import { TrainingOverview } from '@/features/training/components/TrainingOverview';
import { Screen } from '@/shared/ui';

export default function TrainingScreen() {
  return (
    <Screen>
      <TrainingOverview
        onAddExercise={(routineId, day) => router.push({ pathname: '/routine-exercise', params: { routineId, weekday: String(day) } })}
      />
      <ExtraWorkoutsToday onAdd={() => router.push('/extra-workout')} />
      {/* bazinga: tras un extra, sugerencia de snack para reponer energía (P2). */}
      <ExtraSnackCard />
    </Screen>
  );
}

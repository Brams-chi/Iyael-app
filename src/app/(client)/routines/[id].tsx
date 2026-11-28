import { Stack, useLocalSearchParams } from 'expo-router';

import { useCurrentUser } from '@/features/auth/AuthContext';
import { ReportButton } from '@/features/reports/components/ReportButton';
import { RoutineWeek } from '@/features/training/components/RoutineWeek';
import { useRoutine } from '@/features/training/hooks';
import { QueryState, Screen } from '@/shared/ui';

/** Rutina en modo lectura (p. ej. compartida por una conexión). */
export default function RoutineDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const routine = useRoutine(id);
  const user = useCurrentUser();

  return (
    <Screen>
      <Stack.Screen options={{ title: routine.data?.name ?? 'Rutina' }} />
      <QueryState query={routine}>
        {(data) => (
          <>
            <RoutineWeek routine={data} />
            {data.ownerId !== user.id ? <ReportButton targetType="routine" targetId={data.id} /> : null}
          </>
        )}
      </QueryState>
    </Screen>
  );
}

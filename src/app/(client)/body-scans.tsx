import { router, Stack } from 'expo-router';

import { useBodyMetrics } from '@/features/account/hooks';
import { ScanHistory } from '@/features/bodyScans/components/ScanHistory';
import { ScanProgress } from '@/features/bodyScans/components/ScanProgress';
import { useBodyScans } from '@/features/bodyScans/hooks';
import { IconButton, QueryState, Screen, SectionHeader } from '@/shared/ui';

export default function BodyScansScreen() {
  const scans = useBodyScans();
  const metrics = useBodyMetrics().data ?? null;
  const add = () => router.push('/new-body-scan');

  return (
    <Screen>
      <Stack.Screen options={{ headerRight: () => <IconButton icon="add" filled accessibilityLabel="Agregar examen" onPress={add} /> }} />
      <QueryState
        query={scans}
        isEmpty={(list) => list.length === 0}
        empty={{
          title: 'Registra tu primer examen InBody',
          message: 'Guarda el informe y sus valores clave para ver cómo avanzas hacia tus objetivos.',
          action: { label: 'Agregar examen', onPress: add },
        }}>
        {(list) => (
          <>
            <ScanProgress scans={list} metrics={metrics} />
            <SectionHeader title="Historial" />
            <ScanHistory scans={list} />
          </>
        )}
      </QueryState>
    </Screen>
  );
}

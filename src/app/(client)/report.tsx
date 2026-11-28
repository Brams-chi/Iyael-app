import { router, useLocalSearchParams } from 'expo-router';

import { ReportForm } from '@/features/reports/components/ReportForm';
import { parseReportTarget } from '@/features/reports/meta';
import { EmptyState, Screen } from '@/shared/ui';

export default function ReportScreen() {
  const params = useLocalSearchParams<{ type?: string; id?: string }>();
  // Parámetros de URL no confiables: el servidor además verifica que el contenido sea visible para quien denuncia.
  const type = parseReportTarget(params.type);
  const id = typeof params.id === 'string' && params.id.length <= 64 ? params.id : null;

  return (
    <Screen>
      {type && id ? (
        <ReportForm targetType={type} targetId={id} onDone={() => router.back()} />
      ) : (
        <EmptyState title="No podemos abrir esta denuncia" message="El enlace no es válido." action={{ label: 'Volver', onPress: () => router.back() }} />
      )}
    </Screen>
  );
}

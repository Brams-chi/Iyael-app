import { router } from 'expo-router';
import { View } from 'react-native';

import type { ReportTargetType } from '@/core/domain/types';
import { Button } from '@/shared/ui';

/** Acceso discreto a denunciar contenido ajeno. */
export function ReportButton({ targetType, targetId }: { targetType: ReportTargetType; targetId: string }) {
  return (
    <View style={{ alignItems: 'flex-end' }}>
      <Button
        label="Denunciar contenido"
        icon="flag"
        variant="ghost"
        compact
        onPress={() => router.push({ pathname: '/report', params: { type: targetType, id: targetId } })}
      />
    </View>
  );
}

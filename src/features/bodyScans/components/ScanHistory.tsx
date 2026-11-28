import { useState } from 'react';
import { View } from 'react-native';

import { errorMessage } from '@/core/domain/errors';
import type { BodyScan } from '@/core/domain/types';
import { formatDecimal } from '@/shared/lib/numbers';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Card, ConfirmAction, Icon } from '@/shared/ui';

import { formatScanDate } from '../format';
import { useRemoveBodyScan } from '../hooks';
import { scanMetrics } from '../metrics';

/** Registro de exámenes, del más reciente al más antiguo. */
export function ScanHistory({ scans }: { scans: readonly BodyScan[] }) {
  const { spacing } = useTheme();
  const remove = useRemoveBodyScan();
  const [error, setError] = useState<string | null>(null);

  return (
    <View style={{ gap: spacing.md }}>
      {error ? (
        <AppText tone="danger" accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}
      {scans.map((scan) => (
        <Card key={scan.id}>
          <AppText variant="subheading">{formatScanDate(scan.date)}</AppText>
          <AppText tone="muted">
            {scanMetrics
              .filter((m) => scan[m.key] != null)
              .map((m) => `${m.label} ${formatDecimal(scan[m.key] as number)} ${m.unit}`)
              .join(' · ')}
          </AppText>
          {scan.note ? <AppText variant="caption">{scan.note}</AppText> : null}
          {scan.attachment ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
              <Icon name="attach" size={16} color="textMuted" />
              <AppText variant="caption" tone="muted" numberOfLines={1} style={{ flex: 1 }}>
                {scan.attachment.name}
              </AppText>
            </View>
          ) : null}
          <View style={{ alignItems: 'flex-end' }}>
            <ConfirmAction
              label="Eliminar"
              question="Se borrará este examen y su archivo."
              confirmLabel="Eliminar"
              loading={remove.isPending && remove.variables === scan.id}
              onConfirm={() => remove.mutate(scan.id, { onError: (e) => setError(errorMessage(e)) })}
            />
          </View>
        </Card>
      ))}
    </View>
  );
}

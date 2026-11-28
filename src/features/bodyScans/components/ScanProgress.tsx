import { View } from 'react-native';

import { assessScans, compareScans, type ScanChange } from '@/core/domain/health';
import type { BodyMetrics, BodyScan } from '@/core/domain/types';
import { HealthInsights } from '@/features/health/components/HealthInsights';
import { formatDecimal } from '@/shared/lib/numbers';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Card, Icon } from '@/shared/ui';

import { formatScanDate } from '../format';
import { metricMeta, scanMetrics } from '../metrics';

const directionLook = {
  better: { icon: 'trendUp', tone: 'accent', word: 'mejoró' },
  worse: { icon: 'trendDown', tone: 'care', word: 'retrocedió' },
  same: { icon: 'trendFlat', tone: 'muted', word: 'sin cambio' },
} as const;

function ChangeRow({ change }: { change: ScanChange }) {
  const { spacing } = useTheme();
  const meta = metricMeta[change.key];
  const look = directionLook[change.direction];
  const sign = change.delta > 0 ? '+' : '';
  return (
    <View
      accessible
      accessibilityLabel={`${meta.label}: ${formatDecimal(change.from)} a ${formatDecimal(change.to)} ${meta.unit}, ${look.word}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <Icon name={look.icon} size={18} color={look.tone === 'muted' ? 'textMuted' : look.tone} />
      <AppText style={{ flex: 1 }}>{meta.label}</AppText>
      <AppText tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
        {formatDecimal(change.from)} → {formatDecimal(change.to)} {meta.unit}
      </AppText>
      <AppText tone={look.tone} style={{ fontVariant: ['tabular-nums'], minWidth: 48, textAlign: 'right' }}>
        {sign}
        {formatDecimal(change.delta)}
      </AppText>
    </View>
  );
}

/** Mini gráfico de barras de una métrica a lo largo de los exámenes (más antiguo → más reciente). */
function Trend({ values, label }: { values: number[]; label: string }) {
  const { colors, radius, spacing } = useTheme();
  const min = Math.min(...values);
  const max = Math.max(...values);
  const height = 32;
  return (
    <View accessibilityLabel={`Evolución de ${label}: ${values.map(formatDecimal).join(', ')}`} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs, height }}>
      {values.map((v, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            height: max === min ? height / 2 : 6 + ((v - min) / (max - min)) * (height - 6),
            borderRadius: radius.sm,
            backgroundColor: i === values.length - 1 ? colors.accent : colors.borderStrong,
          }}
        />
      ))}
    </View>
  );
}

/** Último examen, cambios frente al anterior y al primero, y mensajes de acompañamiento. */
export function ScanProgress({ scans, metrics }: { scans: readonly BodyScan[]; metrics: BodyMetrics | null }) {
  const { spacing } = useTheme();
  const chronological = [...scans].sort((a, b) => a.date.localeCompare(b.date));
  const latest = chronological.at(-1)!;
  const previous = chronological.at(-2);
  const first = chronological[0]!;
  const target = metrics?.targetWeightKg ?? null;

  return (
    <View style={{ gap: spacing.lg }}>
      <HealthInsights insights={assessScans(scans, metrics)} />
      {previous ? (
        <Card>
          <AppText variant="subheading">Desde tu examen anterior</AppText>
          <AppText variant="caption" tone="muted">
            {formatScanDate(previous.date)} → {formatScanDate(latest.date)}
            {target ? ` · peso objetivo ${formatDecimal(target)} kg` : ' · define tu peso objetivo en Datos personales'}
          </AppText>
          {compareScans(previous, latest, target).map((change) => (
            <ChangeRow key={change.key} change={change} />
          ))}
        </Card>
      ) : (
        <Card>
          <AppText variant="subheading">Tu punto de partida</AppText>
          <AppText tone="muted">Con tu próximo examen verás aquí tus avances y retrocesos.</AppText>
        </Card>
      )}
      {chronological.length > 2 ? (
        <Card>
          <AppText variant="subheading">Desde tu primer examen</AppText>
          <AppText variant="caption" tone="muted">
            {formatScanDate(first.date)} → {formatScanDate(latest.date)} · {chronological.length} exámenes
          </AppText>
          {compareScans(first, latest, target).map((change) => (
            <ChangeRow key={change.key} change={change} />
          ))}
        </Card>
      ) : null}
      {chronological.length > 1 ? (
        <Card>
          <AppText variant="subheading">Evolución</AppText>
          {scanMetrics.map((metric) => {
            const values = chronological.map((s) => s[metric.key]).filter((v): v is number => v != null);
            if (values.length < 2) return null;
            return (
              <View key={metric.key} style={{ gap: spacing.xs }}>
                <AppText variant="caption" tone="muted">
                  {metric.label} ({metric.unit})
                </AppText>
                <Trend values={values} label={metric.label} />
              </View>
            );
          })}
        </Card>
      ) : null}
    </View>
  );
}

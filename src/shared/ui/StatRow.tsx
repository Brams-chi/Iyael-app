import { View } from 'react-native';

import { useTheme } from '@/shared/theme/ThemeProvider';

import { AppText, type TextTone } from './AppText';

export interface Stat {
  label: string;
  value: string;
  tone?: TextTone;
}

/** bazinga: fila de indicadores breves (valor grande + etiqueta) para resúmenes de energía y entreno. */
export function StatRow({ stats }: { stats: readonly Stat[] }) {
  const { spacing } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg }}>
      {stats.map((stat) => (
        <View key={stat.label} accessible accessibilityLabel={`${stat.label}: ${stat.value}`} style={{ minWidth: 72, gap: 2 }}>
          <AppText variant="heading" tone={stat.tone ?? 'default'} style={{ fontVariant: ['tabular-nums'] }}>
            {stat.value}
          </AppText>
          <AppText variant="caption" tone="muted">
            {stat.label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

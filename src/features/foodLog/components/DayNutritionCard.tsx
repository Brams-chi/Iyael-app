import { View } from 'react-native';

import { splitOf } from '@/core/domain/nutrition';
import type { NutrientTotals, NutritionTargets } from '@/core/domain/types';
import { MacroBar } from '@/features/nutrition/components/MacroBar';
import { formatDecimal } from '@/shared/lib/numbers';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Card, ProgressBar } from '@/shared/ui';

const macros = [
  { key: 'protein', label: 'Proteína', tone: 'protein' },
  { key: 'carbs', label: 'Carbohidratos', tone: 'carbs' },
  { key: 'fat', label: 'Grasas', tone: 'fat' },
] as const;

const pct = (value: number, target: number) => (target > 0 ? Math.round((value / target) * 100) : 0);

/** Índices del día: consumo frente a las metas y reparto de energía por macro. */
export function DayNutritionCard({ totals, targets }: { totals: NutrientTotals; targets: NutritionTargets }) {
  const { spacing } = useTheme();
  const remaining = targets.kcal - totals.kcal;

  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <AppText variant="heading" style={{ fontVariant: ['tabular-nums'] }}>
          {totals.kcal} kcal
        </AppText>
        <AppText variant="caption" tone="muted">
          {remaining >= 0 ? `Quedan ${remaining} de ${targets.kcal}` : `${-remaining} sobre tu meta de ${targets.kcal}`}
        </AppText>
      </View>
      <ProgressBar value={totals.kcal / targets.kcal} accessibilityLabel={`Energía: ${pct(totals.kcal, targets.kcal)} % de la meta diaria`} />
      <View style={{ gap: spacing.md, marginTop: spacing.sm }}>
        {macros.map((macro) => (
          <View key={macro.key} style={{ gap: spacing.xs }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <AppText variant="caption" tone={macro.tone} style={{ fontWeight: '600' }}>
                {macro.label}
              </AppText>
              <AppText variant="caption" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
                {formatDecimal(totals[macro.key])} / {formatDecimal(targets[macro.key])} g · {pct(totals[macro.key], targets[macro.key])} %
              </AppText>
            </View>
            <ProgressBar
              value={totals[macro.key] / targets[macro.key]}
              color={macro.tone}
              accessibilityLabel={`${macro.label}: ${pct(totals[macro.key], targets[macro.key])} % de la meta`}
            />
          </View>
        ))}
      </View>
      {totals.kcal > 0 ? (
        <View style={{ gap: spacing.xs, marginTop: spacing.sm }}>
          <AppText variant="caption" tone="muted">
            Reparto de tu energía
          </AppText>
          <MacroBar split={splitOf(totals)} />
        </View>
      ) : null}
    </Card>
  );
}

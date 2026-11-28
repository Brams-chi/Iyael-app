import { View } from 'react-native';

import { summarizeWorkout, type WorkoutItem } from '@/core/domain/energy';
import { muscleLabel } from '@/core/domain/muscles';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Card, Chip, StatRow } from '@/shared/ui';

interface WorkoutSummaryCardProps {
  title: string;
  items: readonly WorkoutItem[];
  weightKg: number | null | undefined;
}

/**
 * bazinga: resumen energético de un entreno (P3): kcal estimadas, minutos, series
 * y músculos trabajados (principales destacados, secundarios aparte).
 */
export function WorkoutSummaryCard({ title, items, weightKg }: WorkoutSummaryCardProps) {
  const { spacing } = useTheme();
  if (items.length === 0) return null;
  const summary = summarizeWorkout(items, weightKg);
  const primary = summary.muscles.filter((m) => m.primarySets > 0);
  const secondary = summary.muscles.filter((m) => m.primarySets === 0);

  return (
    <Card>
      <AppText variant="subheading" accessibilityRole="header">
        {title}
      </AppText>
      <StatRow
        stats={[
          { label: 'kcal estimadas', value: summary.kcal === null ? '—' : `≈ ${summary.kcal}`, tone: 'accent' },
          { label: 'minutos', value: String(summary.minutes) },
          { label: 'series', value: String(summary.sets) },
        ]}
      />
      {summary.kcal === null ? (
        <AppText variant="caption" tone="muted">
          Agrega tu peso en Datos personales para estimar las calorías.
        </AppText>
      ) : null}
      {primary.length > 0 ? (
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" tone="muted">
            Músculos principales
          </AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {primary.map((m) => (
              <Chip key={m.muscle} label={`${muscleLabel(m.muscle)} · ${m.primarySets} series`} selected />
            ))}
          </View>
        </View>
      ) : null}
      {secondary.length > 0 ? (
        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" tone="muted">
            También trabajan
          </AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {secondary.map((m) => (
              <Chip key={m.muscle} label={muscleLabel(m.muscle)} />
            ))}
          </View>
        </View>
      ) : null}
      <AppText variant="caption" tone="muted">
        Estimación de referencia según tu peso, el tipo de ejercicio y su duración aproximada.
      </AppText>
    </Card>
  );
}

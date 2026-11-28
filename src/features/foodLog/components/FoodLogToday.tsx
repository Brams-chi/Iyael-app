import { useState } from 'react';
import { View } from 'react-native';

import { errorMessage } from '@/core/domain/errors';
import { assessDay } from '@/core/domain/health';
import { useDayPlan } from '@/features/energy/hooks';
import { HealthInsights } from '@/features/health/components/HealthInsights';
import { toDateKey, weekdayOf } from '@/shared/lib/dates';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Button, QueryState, SectionHeader } from '@/shared/ui';

import { useFoodDay, useRemoveFood } from '../hooks';
import { DayNutritionCard } from './DayNutritionCard';
import { FoodEntryList } from './FoodEntryList';

/** Desde esta hora se evalúa también lo que faltó comer en el día. */
const CLOSING_HOUR = 21;

interface FoodLogTodayProps {
  onAdd: () => void;
}

/** Índices nutricionales del día, mensajes de acompañamiento y lo registrado. */
export function FoodLogToday({ onAdd }: FoodLogTodayProps) {
  const { spacing } = useTheme();
  const [now] = useState(() => new Date());
  const date = toDateKey(now);
  const day = useFoodDay(date);
  // bazinga: metas efectivas del día: manuales si existen; si no, el cálculo según datos y entreno de hoy (P2-A).
  const { targets } = useDayPlan(weekdayOf(now));
  const remove = useRemoveFood(date);
  const [error, setError] = useState<string | null>(null);

  return (
    <View style={{ gap: spacing.md }}>
      <SectionHeader title="Nutrición de hoy" action={{ label: 'Registrar', onPress: onAdd }} />
      <QueryState query={day}>
        {({ entries, totals }) => (
          <View style={{ gap: spacing.md }}>
            <DayNutritionCard totals={totals} targets={targets} />
            <HealthInsights insights={assessDay({ totals, targets, entries: entries.length, closing: now.getHours() >= CLOSING_HOUR })} />
            {entries.length === 0 ? (
              <AppText tone="muted">Registra lo que comes, incluidos snacks y bebidas, para ver tus índices del día.</AppText>
            ) : (
              <FoodEntryList entries={entries} onRemove={(entry) => remove.mutate(entry.id, { onError: (e) => setError(errorMessage(e)) })} />
            )}
            {error ? (
              <AppText tone="danger" accessibilityRole="alert">
                {error}
              </AppText>
            ) : null}
            <Button label="Registrar alimento" icon="add" variant="secondary" onPress={onAdd} block />
          </View>
        )}
      </QueryState>
    </View>
  );
}

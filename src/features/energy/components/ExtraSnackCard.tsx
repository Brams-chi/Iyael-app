import { useState } from 'react';
import { View } from 'react-native';

import { errorMessage } from '@/core/domain/errors';
import type { MealType } from '@/core/domain/types';
import { formatDecimal } from '@/shared/lib/numbers';
import { toDateKey } from '@/shared/lib/dates';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Button, Card, Icon, QueryState } from '@/shared/ui';

import { useExtraEnergy, useLogSnack, useSnackSuggestions } from '../hooks';

/** Momento del registro: colación de la mañana o de la tarde, según la hora. */
const snackMealType = (hour: number): MealType => (hour < 12 ? 'morning_snack' : 'afternoon_snack');

/**
 * bazinga: tras un ejercicio extra que gasta ≥ 150 kcal (P2-A), sugiere snacks
 * con carbohidrato y proteína escalados a ese gasto, con registro en un toque.
 */
export function ExtraSnackCard() {
  const { spacing } = useTheme();
  const [now] = useState(() => new Date());
  const date = toDateKey(now);
  const energy = useExtraEnergy(date);
  const suggestions = useSnackSuggestions(energy.toReplenish);
  const logSnack = useLogSnack(date);
  const [logged, setLogged] = useState<string | null>(null);

  if (energy.toReplenish === null) return null;

  return (
    <Card>
      <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
        <Icon name="food" size={20} color="accent" />
        <AppText variant="subheading" accessibilityRole="header" style={{ flex: 1 }}>
          Repón tu energía extra
        </AppText>
      </View>
      <AppText tone="muted">
        {`Tu ejercicio extra gastó ≈ ${energy.kcal} kcal. Si tienes hambre, un snack con carbohidratos y proteína te ayuda a recuperarte:`}
      </AppText>
      <QueryState query={suggestions} isEmpty={(list) => list.length === 0} empty={{ title: 'Sin sugerencias por ahora', message: 'Puedes registrar tu snack desde Registrar alimento.' }}>
        {(list) => (
          <View style={{ gap: spacing.md }}>
            {list.map((snack) => (
              <View key={snack.id} style={{ gap: spacing.xs }}>
                <AppText style={{ fontWeight: '600' }}>{snack.title}</AppText>
                <AppText variant="caption" tone="muted">
                  {snack.items.map((i) => `${i.name} ${i.grams} g`).join(' · ')}
                </AppText>
                <AppText variant="caption" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
                  {`≈ ${snack.nutrients.kcal} kcal · P ${formatDecimal(snack.nutrients.protein)} g · C ${formatDecimal(snack.nutrients.carbs)} g · G ${formatDecimal(snack.nutrients.fat)} g`}
                </AppText>
                {logged === snack.id ? (
                  <AppText tone="accent" accessibilityLiveRegion="polite">
                    Snack registrado en tu día.
                  </AppText>
                ) : (
                  <View style={{ alignItems: 'flex-start' }}>
                    <Button
                      label="Registrar este snack"
                      icon="add"
                      variant="secondary"
                      compact
                      loading={logSnack.isPending && logSnack.variables?.snack.id === snack.id}
                      disabled={logSnack.isPending}
                      onPress={() => logSnack.mutate({ snack, mealType: snackMealType(new Date().getHours()) }, { onSuccess: () => setLogged(snack.id) })}
                    />
                  </View>
                )}
              </View>
            ))}
            {logSnack.error ? (
              <AppText tone="danger" accessibilityRole="alert">
                {errorMessage(logSnack.error)}
              </AppText>
            ) : null}
          </View>
        )}
      </QueryState>
      <AppText variant="caption" tone="muted">
        Sugerencia de referencia; escucha tu hambre y ajusta la porción a tu plan.
      </AppText>
    </Card>
  );
}

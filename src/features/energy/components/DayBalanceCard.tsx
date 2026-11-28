import { useState } from 'react';
import { View } from 'react-native';

import { summarizeWorkout } from '@/core/domain/energy';
import { assessBalance } from '@/core/domain/health';
import { sumNutrients } from '@/core/domain/nutrition';
import { useFoodDay } from '@/features/foodLog/hooks';
import { HealthInsights } from '@/features/health/components/HealthInsights';
import { useDaySlots } from '@/features/menus/hooks';
import { useExerciseLogs, useExtraWorkouts } from '@/features/training/hooks';
import { toDateKey, weekdayOf } from '@/shared/lib/dates';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Button, Card, QueryState } from '@/shared/ui';

import { useDayPlan } from '../hooks';

/** Desde esta hora el balance ya es representativo y se muestran mensajes. */
const CLOSING_HOUR = 21;

const kcal = (n: number | null) => (n === null ? '—' : `${n.toLocaleString('es')}`);
const signed = (n: number | null) => (n === null ? '—' : `${n > 0 ? '+' : ''}${n.toLocaleString('es')}`);

/**
 * bazinga: balance del día en Hoy (P4/P6-A): ingesta frente a gasto total
 * (basal × actividad + ejercicio), comparando lo pauteado con lo confirmado.
 */
export function DayBalanceCard({ onCompleteData }: { onCompleteData: () => void }) {
  const [now] = useState(() => new Date());
  const date = toDateKey(now);
  const weekday = weekdayOf(now);
  const plan = useDayPlan(weekday);
  const slots = useDaySlots(weekday).data ?? [];
  const food = useFoodDay(date);
  const logs = useExerciseLogs(date).data ?? [];
  const extras = useExtraWorkouts(date).data ?? [];
  const { spacing, colors } = useTheme();

  return (
    <QueryState query={food}>
      {(day) => {
        const weight = plan.metrics?.weightKg;
        const lifestyle = plan.requirement?.lifestyle ?? null;
        const doneIds = new Set(logs.map((l) => l.routineExerciseId));
        const doneExercises = plan.plannedExercises.filter((e) => doneIds.has(e.id));
        const exerciseDone = (summarizeWorkout(doneExercises, weight).kcal ?? 0) + (summarizeWorkout(extras, weight).kcal ?? 0);

        const intake = { plan: sumNutrients(slots.map((s) => s.nutrients)).kcal, real: day.totals.kcal };
        const burn = {
          plan: lifestyle === null ? null : lifestyle + (plan.plannedSummary.kcal ?? 0),
          real: lifestyle === null ? null : lifestyle + exerciseDone,
        };
        const balance = {
          plan: burn.plan === null ? null : intake.plan - burn.plan,
          real: burn.real === null ? null : intake.real - burn.real,
        };

        const rows = [
          { label: 'Comida (kcal)', plan: kcal(intake.plan), real: kcal(intake.real) },
          { label: 'Gasto (kcal)', plan: kcal(burn.plan), real: kcal(burn.real) },
          { label: 'Balance', plan: signed(balance.plan), real: signed(balance.real) },
        ];

        return (
          <View style={{ gap: spacing.md }}>
            <Card>
              <AppText variant="subheading" accessibilityRole="header">
                Balance de energía
              </AppText>
              <View accessibilityRole="summary" style={{ gap: spacing.xs }}>
                <View style={{ flexDirection: 'row' }}>
                  <AppText variant="caption" tone="muted" style={{ flex: 1.4 }} />
                  <AppText variant="caption" tone="muted" style={{ flex: 1, textAlign: 'right' }}>
                    Pauteado
                  </AppText>
                  <AppText variant="caption" tone="muted" style={{ flex: 1, textAlign: 'right' }}>
                    Real
                  </AppText>
                </View>
                {rows.map((row, i) => (
                  <View
                    key={row.label}
                    accessible
                    accessibilityLabel={`${row.label}: pauteado ${row.plan}, real ${row.real}`}
                    style={{
                      flexDirection: 'row',
                      paddingVertical: spacing.xs,
                      borderTopWidth: i === rows.length - 1 ? 1 : 0,
                      borderTopColor: colors.border,
                    }}>
                    <AppText style={{ flex: 1.4, fontWeight: i === rows.length - 1 ? '600' : '400' }}>{row.label}</AppText>
                    <AppText tone="muted" style={{ flex: 1, textAlign: 'right', fontVariant: ['tabular-nums'] }}>
                      {row.plan}
                    </AppText>
                    <AppText style={{ flex: 1, textAlign: 'right', fontVariant: ['tabular-nums'], fontWeight: '600' }}>{row.real}</AppText>
                  </View>
                ))}
              </View>
              {lifestyle === null ? (
                <>
                  <AppText variant="caption" tone="muted">{`Para estimar tu gasto nos falta: ${plan.missing.join(', ')}.`}</AppText>
                  <Button label="Completar mis datos" variant="ghost" compact onPress={onCompleteData} />
                </>
              ) : (
                <AppText variant="caption" tone="muted">
                  El gasto incluye tu energía basal y cotidiana del día completo más el ejercicio confirmado. Real = comidas marcadas y registradas, y ejercicios
                  confirmados.
                </AppText>
              )}
            </Card>
            <HealthInsights
              insights={
                burn.real === null
                  ? []
                  : assessBalance({
                      intakeKcal: intake.real,
                      burnKcal: burn.real,
                      plannedExercises: plan.plannedExercises.length,
                      doneExercises: doneExercises.length,
                      closing: now.getHours() >= CLOSING_HOUR,
                    })
              }
            />
          </View>
        );
      }}
    </QueryState>
  );
}

import { View } from 'react-native';

import { errorMessage } from '@/core/domain/errors';
import { sumNutrients } from '@/core/domain/nutrition';
import type { Weekday } from '@/core/domain/types';
import { useSetTargetsSource } from '@/features/account/hooks';
import { useWeekSlots } from '@/features/menus/hooks';
import { weekdayLabel, weekdayOf } from '@/shared/lib/dates';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Button, Card, ProgressBar, QueryState, StatRow } from '@/shared/ui';

import { useDayPlan } from '../hooks';

interface DailyRequirementCardProps {
  weekday: Weekday;
  onCompleteData: () => void;
}

const thousands = (n: number) => n.toLocaleString('es');

/**
 * bazinga: requerimiento diario en Menús (P1): kcal y macros según peso,
 * estatura, edad, sexo, actividad cotidiana y el entreno planificado de ese día.
 */
export function DailyRequirementCard({ weekday, onCompleteData }: DailyRequirementCardProps) {
  const plan = useDayPlan(weekday);
  return <QueryState query={plan.metricsQuery}>{() => <Body weekday={weekday} plan={plan} onCompleteData={onCompleteData} />}</QueryState>;
}

function Body({ weekday, plan, onCompleteData }: DailyRequirementCardProps & { plan: ReturnType<typeof useDayPlan> }) {
  const { spacing } = useTheme();
  const setSource = useSetTargetsSource();
  const slots = useWeekSlots().data ?? [];
  const menu = sumNutrients(slots.filter((s) => s.weekday === weekday).map((s) => s.nutrients));
  const dayName = weekday === weekdayOf(new Date()) ? 'hoy' : `el ${weekdayLabel(weekday, 'long').toLowerCase()}`;
  const { requirement } = plan;

  if (!requirement) {
    return (
      <Card>
        <AppText variant="subheading" accessibilityRole="header">
          Calcula cuánto necesitas comer
        </AppText>
        <AppText tone="muted">{`Para estimar tu energía y macros diarios nos falta: ${plan.missing.join(', ')}.`}</AppText>
        <Button label="Completar mis datos" variant="secondary" onPress={onCompleteData} block />
      </Card>
    );
  }

  const { targets } = requirement;
  const usingManual = plan.targetsOrigin === 'manual';

  return (
    <Card>
      <AppText variant="subheading" accessibilityRole="header">
        {`Tu requerimiento para ${dayName}`}
      </AppText>
      <AppText variant="title" tone="accent" style={{ fontVariant: ['tabular-nums'] }}>
        {`${thousands(targets.kcal)} kcal`}
      </AppText>
      <StatRow
        stats={[
          { label: 'proteína', value: `${targets.protein} g`, tone: 'protein' },
          { label: 'carbohidratos', value: `${targets.carbs} g`, tone: 'carbs' },
          { label: 'grasas', value: `${targets.fat} g`, tone: 'fat' },
        ]}
      />
      <AppText variant="caption" tone="muted">
        {`Basal ${thousands(requirement.basal)} · actividad cotidiana +${thousands(requirement.lifestyle - requirement.basal)} · entreno +${thousands(requirement.exercise)} kcal`}
      </AppText>

      {menu.kcal > 0 ? (
        <View style={{ gap: spacing.xs, marginTop: spacing.sm }}>
          <AppText variant="caption" tone="muted">
            {`Tu menú planificado aporta ≈ ${thousands(menu.kcal)} kcal (${Math.round((menu.kcal / targets.kcal) * 100)} %)`}
          </AppText>
          <ProgressBar value={menu.kcal / targets.kcal} accessibilityLabel={`El menú cubre el ${Math.round((menu.kcal / targets.kcal) * 100)} % del requerimiento`} />
        </View>
      ) : null}

      {usingManual ? (
        <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
          <AppText variant="caption" tone="muted">
            {`Hoy tus índices usan tus metas manuales (${thousands(plan.targets.kcal)} kcal).`}
          </AppText>
          <Button
            label="Usar el cálculo como mis metas"
            variant="secondary"
            compact
            loading={setSource.isPending}
            onPress={() => setSource.mutate('estimated')}
          />
          {setSource.error ? (
            <AppText tone="danger" accessibilityRole="alert">
              {errorMessage(setSource.error)}
            </AppText>
          ) : null}
        </View>
      ) : (
        <AppText variant="caption" tone="accent">
          Estas son tus metas del día: se ajustan solas según tu entreno.
        </AppText>
      )}
      <AppText variant="caption" tone="muted">
        Estimación de referencia (fórmula Mifflin-St Jeor); no reemplaza la indicación de un profesional de la salud.
      </AppText>
    </Card>
  );
}

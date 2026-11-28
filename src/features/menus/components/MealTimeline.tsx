import { Pressable, View } from 'react-native';

import type { MealLogStatus, MenuSlot } from '@/core/domain/types';
import { minutesOf } from '@/shared/lib/dates';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { minTouchSize } from '@/shared/theme/tokens';
import { AppText, Button, CheckToggle, Icon } from '@/shared/ui';

import { mealTypeLabel } from '../mealTypes';

interface MealTimelineProps {
  slots: readonly MenuSlot[];
  onOpenRecipe: (recipeId: string) => void;
  /** Con seguimiento (pestaña Hoy): estado por comida y acciones de confirmación. */
  tracking?: {
    statusFor: (slotId: string) => MealLogStatus | undefined;
    nextSlotId?: string;
    onToggle: (slotId: string) => void;
    // bazinga: confirmar también lo que NO se comió, para que el balance pauteado vs. real sea fiel (P5-A).
    onSetStatus: (slotId: string, status: MealLogStatus | null) => void;
    onAteSomethingElse: (slot: MenuSlot) => void;
    minutesNow: number;
  };
}

/** Comidas del día en orden horario. Reutilizada en Hoy (con seguimiento) y en Menús (sólo lectura). */
export function MealTimeline({ slots, onOpenRecipe, tracking }: MealTimelineProps) {
  const { colors, spacing } = useTheme();

  return (
    <View>
      {slots.map((slot, index) => {
        const status = tracking?.statusFor(slot.id);
        const done = status === 'done';
        const skipped = status === 'skipped';
        const isNext = tracking?.nextSlotId === slot.id;
        // Sólo se pregunta por las comidas que ya tocaban (o la próxima), para no saturar la pantalla.
        const due = !!tracking && !status && (isNext || minutesOf(slot.time) <= tracking.minutesNow);
        const last = index === slots.length - 1;

        return (
          <View key={slot.id} style={{ flexDirection: 'row', gap: spacing.md }}>
            <AppText variant="caption" tone="muted" style={{ width: 44, paddingTop: spacing.md, fontVariant: ['tabular-nums'] }}>
              {slot.time}
            </AppText>

            {/* Riel: el punto marca el estado, la línea une el día. */}
            <View style={{ alignItems: 'center', width: minTouchSize }}>
              {tracking ? (
                <CheckToggle
                  checked={done}
                  highlighted={isNext}
                  accessibilityLabel={`${mealTypeLabel[slot.mealType]} de las ${slot.time}: ${slot.recipeTitle}`}
                  accessibilityHint={done ? 'Desmarcar como comida' : 'Marcar como comida'}
                  onPress={() => tracking.onToggle(slot.id)}
                />
              ) : (
                <View style={{ height: minTouchSize, justifyContent: 'center' }}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.borderStrong }} />
                </View>
              )}
              {!last ? <View style={{ flex: 1, width: 2, backgroundColor: colors.border, minHeight: spacing.sm }} /> : null}
            </View>

            <View style={{ flex: 1, paddingBottom: spacing.lg }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Ver receta ${slot.recipeTitle}`}
                onPress={() => onOpenRecipe(slot.recipeId)}
                style={({ pressed }) => ({ paddingVertical: spacing.sm, opacity: pressed ? 0.7 : 1 })}>
                <AppText variant="caption" tone={isNext ? 'accent' : 'muted'} style={{ fontWeight: '600' }}>
                  {mealTypeLabel[slot.mealType]}
                  {isNext ? ' · próxima' : ''}
                  {` · ≈ ${slot.nutrients.kcal} kcal`}
                </AppText>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                  <AppText style={{ flex: 1, textDecorationLine: done || skipped ? 'line-through' : 'none' }} tone={done || skipped ? 'muted' : 'default'}>
                    {slot.recipeTitle}
                  </AppText>
                  {slot.reminder ? <Icon name="bell" size={14} color="textMuted" /> : null}
                </View>
              </Pressable>

              {tracking && skipped ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <AppText variant="caption" tone="muted">
                    No la comiste
                  </AppText>
                  <Button label="Deshacer" variant="ghost" compact onPress={() => tracking.onSetStatus(slot.id, null)} />
                </View>
              ) : null}
              {tracking && due ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                  <Button label="No la comí" variant="ghost" compact onPress={() => tracking.onSetStatus(slot.id, 'skipped')} />
                  <Button label="Comí otra cosa" variant="ghost" compact onPress={() => tracking.onAteSomethingElse(slot)} />
                </View>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

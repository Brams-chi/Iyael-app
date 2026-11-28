import type { MealType } from '@/core/domain/types';
import { QueryState } from '@/shared/ui';

import { useToday } from '../TodayContext';
import { MealTimeline } from './MealTimeline';

interface TodayMealsProps {
  onOpenRecipe: (recipeId: string) => void;
  /** bazinga: "Comí otra cosa" marca la comida como omitida y abre el registro para ese momento del día. */
  onLogInstead: (mealType: MealType) => void;
}

/** Conecta la línea de tiempo con el estado del día. */
export function TodayMeals({ onOpenRecipe, onLogInstead }: TodayMealsProps) {
  const { slotsQuery, statusFor, toggle, setStatus, nextSlot, minutesNow } = useToday();
  return (
    <QueryState
      query={slotsQuery}
      isEmpty={(slots) => slots.length === 0}
      empty={{ title: 'Sin comidas para hoy', message: 'Planifica tu día desde la pestaña Menús.' }}>
      {(slots) => (
        <MealTimeline
          slots={slots}
          onOpenRecipe={onOpenRecipe}
          tracking={{
            statusFor,
            onToggle: toggle,
            onSetStatus: setStatus,
            onAteSomethingElse: (slot) => {
              setStatus(slot.id, 'skipped');
              onLogInstead(slot.mealType);
            },
            nextSlotId: nextSlot?.id,
            minutesNow,
          }}
        />
      )}
    </QueryState>
  );
}

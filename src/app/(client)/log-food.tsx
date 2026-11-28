import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import type { MealType } from '@/core/domain/types';
import { AddFoodForm } from '@/features/foodLog/components/AddFoodForm';
import { mealOrder } from '@/features/foodLog/meals';
import { toDateKey } from '@/shared/lib/dates';
import { Screen } from '@/shared/ui';

// bazinga: parámetro de URL no confiable ("Comí otra cosa"): sólo se acepta un momento de la lista permitida.
const parseMealType = (raw?: string): MealType | undefined => mealOrder.find((m) => m === raw);

export default function LogFoodScreen() {
  const { mealType } = useLocalSearchParams<{ mealType?: string }>();
  const [date] = useState(() => toDateKey(new Date()));
  return (
    <Screen>
      <AddFoodForm
        date={date}
        initialMealType={parseMealType(mealType)}
        onDone={() => router.back()}
        onCreateIngredient={(name) => router.push({ pathname: '/ingredient-editor', params: { name } })}
      />
    </Screen>
  );
}

import { router } from 'expo-router';

import { DayBalanceCard } from '@/features/energy/components/DayBalanceCard';
import { ExtraSnackCard } from '@/features/energy/components/ExtraSnackCard';
import { FoodLogToday } from '@/features/foodLog/components/FoodLogToday';
import { DayProgress } from '@/features/menus/components/DayProgress';
import { TodayMeals } from '@/features/menus/components/TodayMeals';
import { TodayProvider } from '@/features/menus/TodayContext';
import { TodayWorkoutCard } from '@/features/training/components/TodayWorkoutCard';
import { formatLongDate } from '@/shared/lib/dates';
import { AppText, Screen, SectionHeader } from '@/shared/ui';

export default function TodayScreen() {
  const date = formatLongDate(new Date());
  return (
    <TodayProvider>
      <Screen>
        <AppText tone="muted" style={{ textTransform: 'capitalize' }}>
          {date}
        </AppText>
        <DayProgress />
        {/* bazinga: balance pauteado vs. real de comida y gasto (P4), arriba para verlo de un vistazo. */}
        <DayBalanceCard onCompleteData={() => router.push('/personal-data')} />
        <SectionHeader title="Comidas" />
        <TodayMeals
          onOpenRecipe={(id) => router.push(`/recipes/${id}`)}
          onLogInstead={(mealType) => router.push({ pathname: '/log-food', params: { mealType } })}
        />
        <FoodLogToday onAdd={() => router.push('/log-food')} />
        <SectionHeader title="Entreno de hoy" />
        <TodayWorkoutCard onOpen={() => router.navigate('/training')} />
        {/* bazinga: snack sugerido si hubo ejercicio extra (P2). */}
        <ExtraSnackCard />
      </Screen>
    </TodayProvider>
  );
}

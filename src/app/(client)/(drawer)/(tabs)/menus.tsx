import { router } from 'expo-router';

import { DailyRequirementCard } from '@/features/energy/components/DailyRequirementCard';
import { WeekMenu } from '@/features/menus/components/WeekMenu';
import { Screen } from '@/shared/ui';

export default function MenusScreen() {
  return (
    <Screen>
      <WeekMenu
        onOpenRecipe={(id) => router.push(`/recipes/${id}`)}
        // bazinga: requerimiento diario (kcal y macros) del día elegido en la franja semanal (P1).
        renderDayHeader={(day) => <DailyRequirementCard weekday={day} onCompleteData={() => router.push('/personal-data')} />}
      />
    </Screen>
  );
}

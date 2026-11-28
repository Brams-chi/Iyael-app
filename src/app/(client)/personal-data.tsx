import { BodyInsights } from '@/features/account/components/BodyInsights';
import { BodyMetricsForm } from '@/features/account/components/BodyMetricsForm';
import { NutritionTargetsForm } from '@/features/account/components/NutritionTargetsForm';
import { Screen } from '@/shared/ui';

export default function PersonalDataScreen() {
  return (
    <Screen>
      <BodyInsights />
      <BodyMetricsForm />
      <NutritionTargetsForm />
    </Screen>
  );
}

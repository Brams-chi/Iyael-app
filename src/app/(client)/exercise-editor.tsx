import { router, useLocalSearchParams } from 'expo-router';

import { OwnItemForm } from '@/features/catalog/components/OwnItemForm';
import { Screen } from '@/shared/ui';

export default function ExerciseEditorScreen() {
  const { name } = useLocalSearchParams<{ name?: string }>();
  return (
    <Screen>
      <OwnItemForm kind="exercises" initialName={name} onSaved={() => router.back()} />
    </Screen>
  );
}

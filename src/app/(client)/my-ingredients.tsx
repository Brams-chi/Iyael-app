import { router, Stack } from 'expo-router';

import { OwnIngredientList } from '@/features/catalog/components/OwnIngredientList';
import { IconButton, Screen } from '@/shared/ui';

export default function MyIngredientsScreen() {
  const create = () => router.push('/ingredient-editor');
  return (
    <Screen>
      <Stack.Screen options={{ headerRight: () => <IconButton icon="add" filled accessibilityLabel="Crear ingrediente" onPress={create} /> }} />
      <OwnIngredientList onCreate={create} onEdit={(ingredient) => router.push({ pathname: '/ingredient-editor', params: { id: ingredient.id } })} />
    </Screen>
  );
}

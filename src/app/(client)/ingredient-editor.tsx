import { router, Stack, useLocalSearchParams } from 'expo-router';

import { useCurrentUser } from '@/features/auth/AuthContext';
import { OwnItemForm } from '@/features/catalog/components/OwnItemForm';
import { useIngredients } from '@/features/catalog/hooks';
import { QueryState, Screen } from '@/shared/ui';

export default function IngredientEditorScreen() {
  const { id, name } = useLocalSearchParams<{ id?: string; name?: string }>();
  const user = useCurrentUser();
  const ingredients = useIngredients();

  return (
    <Screen>
      <Stack.Screen options={{ title: id ? 'Editar ingrediente' : 'Nuevo ingrediente' }} />
      <QueryState query={ingredients}>
        {(all) => {
          // Sólo se editan ingredientes propios; un id ajeno o inexistente abre el formulario vacío.
          const initial = id ? all.find((i) => i.id === id && i.ownerId === user.id) : undefined;
          return <OwnItemForm kind="ingredients" initial={initial} initialName={name} onSaved={() => router.back()} />;
        }}
      </QueryState>
    </Screen>
  );
}

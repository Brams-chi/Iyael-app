import { useState } from 'react';
import { View } from 'react-native';

import { errorMessage } from '@/core/domain/errors';
import type { Ingredient } from '@/core/domain/types';
import { useCurrentUser } from '@/features/auth/AuthContext';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Card, ConfirmAction, EmptyState, ListItem, QueryState } from '@/shared/ui';

import { entityConfigs } from '../fields';
import { useIngredients, useRemoveOwnIngredient } from '../hooks';

interface OwnIngredientListProps {
  onEdit: (ingredient: Ingredient) => void;
  onCreate: () => void;
}

/** Ingredientes privados del cliente, con edición y borrado. */
export function OwnIngredientList({ onEdit, onCreate }: OwnIngredientListProps) {
  const { spacing } = useTheme();
  const user = useCurrentUser();
  const ingredients = useIngredients();
  const remove = useRemoveOwnIngredient();
  const [error, setError] = useState<string | null>(null);

  return (
    <QueryState query={ingredients}>
      {(all) => {
        const own = all.filter((i) => i.ownerId === user.id);
        if (own.length === 0) {
          return (
            <EmptyState
              title="Aún no creas ingredientes"
              message="Agrega los que no encuentres en el catálogo, como un producto de tu marca favorita."
              action={{ label: 'Crear ingrediente', onPress: onCreate }}
            />
          );
        }
        return (
          <View style={{ gap: spacing.md }}>
            {error ? (
              <AppText tone="danger" accessibilityRole="alert">
                {error}
              </AppText>
            ) : null}
            {own.map((ingredient) => {
              const { title, subtitle } = entityConfigs.ingredients.describe(ingredient as unknown as Record<string, unknown>);
              return (
                <Card key={ingredient.id}>
                  <ListItem title={title} subtitle={subtitle} onPress={() => onEdit(ingredient)} divider={false} />
                  <View style={{ alignItems: 'flex-end' }}>
                    <ConfirmAction
                      label="Eliminar"
                      question={`¿Eliminar "${ingredient.name}"?`}
                      confirmLabel="Eliminar"
                      loading={remove.isPending && remove.variables === ingredient.id}
                      onConfirm={() => {
                        setError(null);
                        remove.mutate(ingredient.id, { onError: (e) => setError(errorMessage(e)) });
                      }}
                    />
                  </View>
                </Card>
              );
            })}
          </View>
        );
      }}
    </QueryState>
  );
}

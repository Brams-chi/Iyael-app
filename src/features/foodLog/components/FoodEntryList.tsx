import { View } from 'react-native';

import type { FoodLogEntry, MealType } from '@/core/domain/types';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Card, IconButton, ListItem } from '@/shared/ui';

import { mealOrder, mealOptionLabel } from '../meals';

interface FoodEntryListProps {
  entries: readonly FoodLogEntry[];
  onRemove: (entry: FoodLogEntry) => void;
}

/** Lo consumido hoy, agrupado por momento del día. */
export function FoodEntryList({ entries, onRemove }: FoodEntryListProps) {
  const { spacing } = useTheme();
  const groups = mealOrder
    .map((mealType) => ({ mealType, items: entries.filter((e) => e.mealType === mealType) }))
    .filter((g): g is { mealType: MealType; items: FoodLogEntry[] } => g.items.length > 0);

  return (
    <View style={{ gap: spacing.md }}>
      {groups.map((group) => (
        <Card key={group.mealType}>
          <AppText variant="label" tone="muted" accessibilityRole="header">
            {mealOptionLabel[group.mealType]}
          </AppText>
          {group.items.map((entry, index) => (
            <ListItem
              key={entry.id}
              title={entry.label}
              subtitle={`${entry.quantity} · ${entry.kcal} kcal · P ${entry.protein} · C ${entry.carbs} · G ${entry.fat}${entry.source === 'menu' ? ' · desde tu menú' : ''}`}
              divider={index < group.items.length - 1}
              right={
                entry.removable ? <IconButton icon="close" accessibilityLabel={`Quitar ${entry.label}`} onPress={() => onRemove(entry)} /> : null
              }
            />
          ))}
        </Card>
      ))}
    </View>
  );
}

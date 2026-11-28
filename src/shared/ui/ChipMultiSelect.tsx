import { View } from 'react-native';

import { useTheme } from '@/shared/theme/ThemeProvider';

import { Chip } from './Chip';
import type { ChipOption } from './ChipGroup';

interface ChipMultiSelectProps<T extends string> {
  options: readonly ChipOption<T>[];
  value: readonly T[];
  onChange: (value: T[]) => void;
  /** Opciones visibles pero no elegibles (p. ej. ya usadas en otra lista). */
  disabled?: readonly T[];
  accessibilityLabel: string;
}

/** bazinga: selección múltiple con chips (p. ej. músculos de un ejercicio); complementa a `ChipGroup`, que es de selección única. */
export function ChipMultiSelect<T extends string>({ options, value, onChange, disabled = [], accessibilityLabel }: ChipMultiSelectProps<T>) {
  const { spacing } = useTheme();
  const selected = new Set(value);
  const blocked = new Set(disabled);

  return (
    <View accessibilityLabel={accessibilityLabel} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
      {options.map((option) => {
        const isSelected = selected.has(option.value);
        const isBlocked = blocked.has(option.value) && !isSelected;
        return (
          <Chip
            key={option.value}
            label={option.label}
            selected={isSelected}
            onPress={isBlocked ? undefined : () => onChange(isSelected ? value.filter((v) => v !== option.value) : [...value, option.value])}
          />
        );
      })}
    </View>
  );
}

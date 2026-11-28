import { Pressable, View } from 'react-native';

import { useTheme } from '@/shared/theme/ThemeProvider';
import { minTouchSize } from '@/shared/theme/tokens';

import { Icon } from './Icon';

interface CheckToggleProps {
  checked: boolean;
  /** Resalta el elemento que toca ahora (p. ej. la próxima comida). */
  highlighted?: boolean;
  accessibilityLabel: string;
  accessibilityHint?: string;
  onPress: () => void;
}

/**
 * bazinga: check circular de confirmación ("ya lo hice"), compartido por comidas y ejercicios
 * para que confirmar se vea y se sienta igual en toda la app.
 */
export function CheckToggle({ checked, highlighted = false, accessibilityLabel, accessibilityHint, onPress }: CheckToggleProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={{ width: minTouchSize, height: minTouchSize, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: 12,
          borderWidth: 2,
          alignItems: 'center',
          justifyContent: 'center',
          borderColor: checked || highlighted ? colors.accent : colors.borderStrong,
          backgroundColor: checked ? colors.accent : highlighted ? colors.accentSoft : 'transparent',
        }}>
        {checked ? <Icon name="check" size={14} color="onAccent" /> : null}
      </View>
    </Pressable>
  );
}

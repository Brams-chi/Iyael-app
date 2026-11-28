import { View } from 'react-native';

import { useTheme } from '@/shared/theme/ThemeProvider';
import type { ColorTokens } from '@/shared/theme/tokens';

interface ProgressBarProps {
  /** Valor entre 0 y 1. */
  value: number;
  accessibilityLabel: string;
  /** Token de color del relleno (p. ej. el de cada macro). */
  color?: keyof ColorTokens;
}

export function ProgressBar({ value, accessibilityLabel, color = 'accent' }: ProgressBarProps) {
  const { colors, radius } = useTheme();
  const clamped = Math.max(0, Math.min(1, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={{ height: 8, borderRadius: radius.pill, backgroundColor: colors.border, overflow: 'hidden' }}>
      <View style={{ width: `${clamped * 100}%`, height: '100%', backgroundColor: colors[color], borderRadius: radius.pill }} />
    </View>
  );
}

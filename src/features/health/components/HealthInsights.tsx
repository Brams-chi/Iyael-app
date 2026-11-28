import { View } from 'react-native';

import type { HealthInsight } from '@/core/domain/health';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { AppText, Icon } from '@/shared/ui';

/**
 * Mensajes de acompañamiento. `positive` refuerza lo logrado; `care` invita al
 * autocuidado con un color cálido (nunca el rojo de error: no es una falla).
 */
export function HealthInsights({ insights }: { insights: readonly HealthInsight[] }) {
  const { colors, radius, spacing } = useTheme();
  if (insights.length === 0) return null;

  return (
    <View style={{ gap: spacing.sm }} accessibilityLabel="Mensajes sobre tu salud">
      {insights.map((insight) => {
        const positive = insight.tone === 'positive';
        return (
          <View
            key={insight.id}
            accessible
            accessibilityLabel={`${insight.title}. ${insight.message}`}
            style={{
              flexDirection: 'row',
              gap: spacing.md,
              padding: spacing.md,
              borderRadius: radius.md,
              backgroundColor: positive ? colors.accentSoft : colors.careSoft,
            }}>
            <Icon name={positive ? 'check' : 'heart'} size={20} color={positive ? 'accent' : 'care'} />
            <View style={{ flex: 1, gap: spacing.xs }}>
              <AppText variant="subheading" tone={positive ? 'accent' : 'care'}>
                {insight.title}
              </AppText>
              <AppText>{insight.message}</AppText>
            </View>
          </View>
        );
      })}
      <AppText variant="caption" tone="muted">
        Referencias generales; no reemplazan la evaluación de un profesional de la salud.
      </AppText>
    </View>
  );
}

import { errorMessage } from '@/core/domain/errors';
import { AppText, Button } from '@/shared/ui';

import type { ExerciseTracking } from '../hooks';

/** bazinga: "completar todo" del día (P5-A); reemplaza la marca de rutina completa por confirmaciones por ejercicio. */
export function CompleteDayButton({ tracking }: { tracking: ExerciseTracking }) {
  const allDone = tracking.total > 0 && tracking.done === tracking.total;
  return (
    <>
      <AppText variant="caption" tone={allDone ? 'accent' : 'muted'} accessibilityLiveRegion="polite" style={{ fontVariant: ['tabular-nums'] }}>
        {allDone ? '¡Entreno completo!' : `${tracking.done} de ${tracking.total} ejercicios hechos`}
      </AppText>
      <Button
        label={allDone ? 'Entreno completado · deshacer' : 'Marcar todo como hecho'}
        icon={allDone ? 'check' : undefined}
        variant={allDone ? 'secondary' : 'primary'}
        loading={tracking.pending}
        onPress={tracking.toggleAll}
        block
      />
      {tracking.error ? (
        <AppText tone="danger" accessibilityRole="alert">
          {errorMessage(tracking.error)}
        </AppText>
      ) : null}
    </>
  );
}

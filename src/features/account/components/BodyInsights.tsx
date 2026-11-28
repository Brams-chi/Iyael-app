import { assessBodyMetrics } from '@/core/domain/health';
import { HealthInsights } from '@/features/health/components/HealthInsights';

import { useBodyMetrics } from '../hooks';

/** Lectura del IMC con mensaje de acompañamiento (se actualiza al guardar los datos). */
export function BodyInsights() {
  const { data } = useBodyMetrics();
  return data ? <HealthInsights insights={assessBodyMetrics(data)} /> : null;
}

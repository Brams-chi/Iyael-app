import { createContext, use, type PropsWithChildren } from 'react';

import type { ReminderScheduler } from './contracts';

const ReminderContext = createContext<ReminderScheduler | null>(null);

/** Inversión de dependencias: la raíz decide la implementación (Expo, web o tests). */
export function ReminderSchedulerProvider({ scheduler, children }: PropsWithChildren<{ scheduler: ReminderScheduler }>) {
  return <ReminderContext.Provider value={scheduler}>{children}</ReminderContext.Provider>;
}

export function useReminderScheduler(): ReminderScheduler {
  const scheduler = use(ReminderContext);
  if (!scheduler) throw new Error('useReminderScheduler debe usarse dentro de <ReminderSchedulerProvider>');
  return scheduler;
}

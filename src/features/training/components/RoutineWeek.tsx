import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import type { Routine, RoutineExercise, Weekday } from '@/core/domain/types';
import { weekdayLabel, weekdayOf } from '@/shared/lib/dates';
import { useTheme } from '@/shared/theme/ThemeProvider';
import { Button, SectionHeader, WeekStrip } from '@/shared/ui';

import type { ExerciseTracking } from '../hooks';
import { DayExerciseList } from './DayExerciseList';
import { RoutineGoals } from './RoutineGoals';
import { WorkoutSummaryCard } from './WorkoutSummaryCard';

interface RoutineWeekProps {
  routine: Routine;
  /** Acción para el día elegido (p. ej. completar todo). Recibe el día seleccionado. */
  renderDayAction?: (day: Weekday, isToday: boolean) => ReactNode;
  /** Edición de la pauta: sólo se pasa para la rutina propia (las compartidas son de lectura). */
  editing?: {
    onAdd: (day: Weekday) => void;
    onRemove: (exercise: RoutineExercise) => void;
  };
  // bazinga: seguimiento sólo aplica al día actual; el peso permite estimar el gasto del día elegido (P3).
  todayTracking?: Pick<ExerciseTracking, 'isDone' | 'toggle'>;
  weightKg?: number | null;
}

/** Objetivos, semana, resumen energético y ejercicios del día. Sirve para rutinas propias y compartidas. */
export function RoutineWeek({ routine, renderDayAction, editing, todayTracking, weightKg }: RoutineWeekProps) {
  const { spacing } = useTheme();
  const today = weekdayOf(new Date());
  const [day, setDay] = useState<Weekday>(routine.weekdays.includes(today) || editing ? today : (routine.weekdays[0] ?? today));
  const exercises = routine.exercises.filter((e) => e.weekday === day);
  const isToday = day === today;

  return (
    <View style={{ gap: spacing.lg }}>
      <RoutineGoals goals={routine.goals} />
      <WeekStrip selected={day} onSelect={setDay} activeDays={routine.weekdays} today={today} />
      <SectionHeader title={`${weekdayLabel(day, 'long')} · ${exercises.length} ejercicios`} />
      <WorkoutSummaryCard title={isToday ? 'Tu entreno de hoy' : `Entreno del ${weekdayLabel(day, 'long').toLowerCase()}`} items={exercises} weightKg={weightKg} />
      <DayExerciseList exercises={exercises} onRemove={editing?.onRemove} tracking={isToday ? todayTracking : undefined} weightKg={weightKg} />
      {editing ? <Button label={`Agregar ejercicio al ${weekdayLabel(day, 'long').toLowerCase()}`} icon="add" variant="secondary" onPress={() => editing.onAdd(day)} block /> : null}
      {exercises.length > 0 ? renderDayAction?.(day, isToday) : null}
    </View>
  );
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { DateKey, ExerciseLog, ExtraWorkoutInput, Routine, RoutineExercise, RoutineExerciseInput } from '@/core/domain/types';
import { queryKeys } from '@/core/queryKeys';
import { useRepositories } from '@/core/repositories/RepositoryContext';

export function useRoutines() {
  const { routines } = useRepositories();
  return useQuery({ queryKey: queryKeys.routines.list, queryFn: () => routines.list() });
}

export function useRoutine(id: string) {
  const { routines } = useRepositories();
  return useQuery({ queryKey: queryKeys.routines.detail(id), queryFn: () => routines.get(id) });
}

export function useExerciseLogs(date: DateKey) {
  const { routines } = useRepositories();
  return useQuery({ queryKey: queryKeys.routines.logs(date), queryFn: () => routines.logsFor(date) });
}

// bazinga: confirma uno o varios ejercicios con actualización optimista; el check responde al instante y se revierte si falla.
export function useSetExercisesDone(date: DateKey) {
  const { routines } = useRepositories();
  const queryClient = useQueryClient();
  const key = queryKeys.routines.logs(date);
  return useMutation({
    mutationFn: ({ routineId, ids, done }: { routineId: string; ids: string[]; done: boolean }) => routines.setExercisesDone(routineId, date, ids, done),
    onMutate: async ({ ids, done }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ExerciseLog[]>(key);
      const changed = new Set(ids);
      queryClient.setQueryData<ExerciseLog[]>(key, (logs = []) => [
        ...logs.filter((l) => !changed.has(l.routineExerciseId)),
        ...(done ? ids.map((routineExerciseId) => ({ routineExerciseId, date })) : []),
      ]);
      return { previous };
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(key, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

export interface ExerciseTracking {
  isDone: (routineExerciseId: string) => boolean;
  toggle: (routineExerciseId: string) => void;
  /** Marca todos (o desmarca todos si ya estaban hechos). */
  toggleAll: () => void;
  done: number;
  total: number;
  pending: boolean;
  error: unknown;
}

/** Seguimiento del día para los ejercicios de la rutina propia que tocan hoy. */
export function useExerciseTracking(routine: Routine | undefined, date: DateKey, exercises: readonly RoutineExercise[]): ExerciseTracking {
  const logs = useExerciseLogs(date);
  const setDone = useSetExercisesDone(date);
  const doneIds = new Set((logs.data ?? []).map((l) => l.routineExerciseId));
  const ids = exercises.map((e) => e.id);
  const done = ids.filter((id) => doneIds.has(id)).length;
  const mutate = (list: string[], value: boolean) => routine && list.length > 0 && setDone.mutate({ routineId: routine.id, ids: list, done: value });
  return {
    isDone: (id) => doneIds.has(id),
    toggle: (id) => mutate([id], !doneIds.has(id)),
    toggleAll: () => (done === ids.length ? mutate(ids, false) : mutate(ids.filter((id) => !doneIds.has(id)), true)),
    done,
    total: ids.length,
    pending: logs.isPending,
    error: setDone.error,
  };
}

/* ---------- Edición de la pauta semanal y ejercicios extra ---------- */

/** Toda edición de la rutina refresca la lista y el detalle (también los recordatorios dependen de ella). */
function useRoutineMutation<V, R>(fn: (vars: V) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.routines.all }) });
}

export function useCreateRoutine() {
  const { routines } = useRepositories();
  return useRoutineMutation((name: string) => routines.create(name));
}

export function useAddRoutineExercise() {
  const { routines } = useRepositories();
  return useRoutineMutation(({ routineId, input }: { routineId: string; input: RoutineExerciseInput }) => routines.addExercise(routineId, input));
}

export function useRemoveRoutineExercise() {
  const { routines } = useRepositories();
  return useRoutineMutation(({ routineId, id }: { routineId: string; id: string }) => routines.removeExercise(routineId, id));
}

export function useExtraWorkouts(date: DateKey) {
  const { routines } = useRepositories();
  return useQuery({ queryKey: queryKeys.routines.extras(date), queryFn: () => routines.extrasFor(date) });
}

export function useAddExtraWorkout() {
  const { routines } = useRepositories();
  return useRoutineMutation((input: ExtraWorkoutInput) => routines.addExtra(input));
}

export function useRemoveExtraWorkout() {
  const { routines } = useRepositories();
  return useRoutineMutation((id: string) => routines.removeExtra(id));
}

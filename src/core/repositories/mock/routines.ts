import { AppError } from '@/core/domain/errors';
import { EXERCISE_LIMITS, inRange, isValidIntensity, isValidName, isValidVolume, NOTE_MAX } from '@/core/domain/limits';
import type { ExerciseProfile, ExerciseVolume, Routine, Weekday } from '@/core/domain/types';
import { toDateKey, weekdayOf } from '@/shared/lib/dates';

import type { RoutineRepository } from '../contracts';
import { delay, newId, type MockDb, type MockExtraWorkout, type MockRoutine, type MockUser } from './db';
import type { Guard } from './session';

/** Máximo de ejercicios por día de la pauta y de extras por día (evita abuso). */
const MAX_PER_DAY = 25;

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** Normaliza el volumen: sólo se guarda la forma de medir elegida. */
const volumeOf = ({ sets, reps, durationSec }: ExerciseVolume): ExerciseVolume =>
  reps != null ? { sets, reps } : { sets, durationSec };

// bazinga: perfil neutro si el ejercicio fue eliminado del catálogo; la rutina se sigue viendo sin romper los cálculos.
const UNKNOWN_PROFILE: ExerciseProfile = { type: 'strength', met: null, primaryMuscles: [], secondaryMuscles: [] };

export function createMockRoutineRepository(db: MockDb, guard: Guard): RoutineRepository {
  /** Ejercicio que el usuario puede usar: oficial o propio. */
  const usableExercise = (exerciseId: string, user: MockUser) => {
    const exercise = db.exercises.find((e) => e.id === exerciseId && (e.ownerId === null || e.ownerId === user.id));
    if (!exercise) throw new AppError('validation', 'Ese ejercicio no está disponible.');
    return exercise;
  };

  // bazinga: el servidor resuelve sólo el perfil (tipo, MET y músculos) para estimar gasto, sin exponer el resto del ejercicio.
  const profileOf = (exerciseId: string): ExerciseProfile => {
    const e = db.exercises.find((x) => x.id === exerciseId);
    return e ? { type: e.type, met: e.met, primaryMuscles: [...e.primaryMuscles], secondaryMuscles: [...e.secondaryMuscles] } : UNKNOWN_PROFILE;
  };

  const toRoutine = (routine: MockRoutine): Routine => ({
    ...routine,
    weekdays: [...routine.weekdays],
    exercises: routine.exercises.map((e) => ({ ...e, profile: profileOf(e.exerciseId) })),
  });

  const toExtra = ({ userId: _u, ...w }: MockExtraWorkout) => ({ ...w, profile: profileOf(w.exerciseId) });

  /** Sólo el dueño modifica su rutina; las compartidas son de lectura. */
  const findOwn = (routineId: string, user: MockUser) => {
    const routine = db.routines.find((r) => r.id === routineId && r.ownerId === user.id);
    if (!routine) throw new AppError('not_found', '');
    return routine;
  };

  const syncWeekdays = (routine: MockRoutine) => {
    routine.weekdays = [...new Set(routine.exercises.map((e) => e.weekday))].sort((a, b) => a - b) as Weekday[];
  };

  return {
    async list() {
      await delay();
      const user = await guard.requireClient();
      return db.routines.filter((r) => r.ownerId === user.id).map(toRoutine);
    },

    async get(id) {
      await delay();
      const user = await guard.requireClient();
      const routine = db.routines.find((r) => r.id === id);
      const sharedWithMe = db.shares.some((s) => s.toUserId === user.id && s.resourceType === 'routine' && s.resourceId === id);
      if (!routine || (routine.ownerId !== user.id && !sharedWithMe)) throw new AppError('not_found', '');
      return toRoutine(routine);
    },

    async logsFor(date) {
      await delay(150);
      const user = await guard.requireClient();
      if (!DATE_KEY.test(date)) throw new AppError('validation', '');
      return db.exerciseLogs.filter((l) => l.userId === user.id && l.date === date).map(({ userId: _u, ...log }) => log);
    },

    // bazinga: confirmación por ejercicio. Sólo ejercicios de la rutina propia que tocan ese día; ni fechas futuras ni ids ajenos.
    async setExercisesDone(routineId, date, routineExerciseIds, done) {
      await delay(150);
      const user = await guard.requireClient();
      const routine = findOwn(routineId, user);
      if (!DATE_KEY.test(date) || date > toDateKey(new Date()) || routineExerciseIds.length === 0 || routineExerciseIds.length > MAX_PER_DAY) {
        throw new AppError('validation', '');
      }
      const weekday = weekdayOf(new Date(`${date}T12:00:00`));
      const allowed = new Set(routine.exercises.filter((e) => e.weekday === weekday).map((e) => e.id));
      if (!routineExerciseIds.every((id) => allowed.has(id))) throw new AppError('validation', '');
      const ids = new Set(routineExerciseIds);
      db.exerciseLogs = db.exerciseLogs.filter((l) => !(l.userId === user.id && l.date === date && ids.has(l.routineExerciseId)));
      if (done) ids.forEach((routineExerciseId) => db.exerciseLogs.push({ userId: user.id, routineExerciseId, date }));
    },

    async create(name) {
      await delay(300);
      const user = await guard.requireClient();
      if (!isValidName(name)) throw new AppError('validation', '');
      if (db.routines.some((r) => r.ownerId === user.id)) throw new AppError('conflict', 'Ya tienes una rutina semanal.');
      const routine: MockRoutine = { id: newId('rt'), ownerId: user.id, name: name.trim(), weekdays: [], exercises: [], goals: [] };
      db.routines.push(routine);
      return toRoutine(routine);
    },

    async addExercise(routineId, input) {
      await delay(300);
      const user = await guard.requireClient();
      const routine = findOwn(routineId, user);
      if (!isValidVolume(input) || !inRange(input.restSec, EXERCISE_LIMITS.restSec) || input.weekday < 1 || input.weekday > 7) {
        throw new AppError('validation', '');
      }
      if (routine.exercises.filter((e) => e.weekday === input.weekday).length >= MAX_PER_DAY) {
        throw new AppError('rate_limited', `Máximo ${MAX_PER_DAY} ejercicios por día.`);
      }
      const exercise = usableExercise(input.exerciseId, user);
      routine.exercises.push({
        id: newId('rx'),
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        weekday: input.weekday,
        restSec: input.restSec,
        ...volumeOf(input),
      });
      syncWeekdays(routine);
      return toRoutine(routine);
    },

    async removeExercise(routineId, routineExerciseId) {
      await delay();
      const user = await guard.requireClient();
      const routine = findOwn(routineId, user);
      const index = routine.exercises.findIndex((e) => e.id === routineExerciseId);
      if (index < 0) throw new AppError('not_found', '');
      routine.exercises.splice(index, 1);
      // bazinga: sin ejercicio no hay confirmaciones que conservar (evita filas huérfanas).
      db.exerciseLogs = db.exerciseLogs.filter((l) => !(l.userId === user.id && l.routineExerciseId === routineExerciseId));
      syncWeekdays(routine);
      return toRoutine(routine);
    },

    async extrasFor(date) {
      await delay(150);
      const user = await guard.requireClient();
      return db.extraWorkouts
        .filter((w) => w.userId === user.id && w.date === date)
        .map(toExtra)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },

    async addExtra(input) {
      await delay(300);
      const user = await guard.requireClient();
      // bazinga: la intensidad se valida contra la lista permitida, igual que en el formulario.
      if (!isValidVolume(input) || !isValidIntensity(input.intensity) || input.note.length > NOTE_MAX || !DATE_KEY.test(input.date)) {
        throw new AppError('validation', '');
      }
      if (db.extraWorkouts.filter((w) => w.userId === user.id && w.date === input.date).length >= MAX_PER_DAY) {
        throw new AppError('rate_limited', `Máximo ${MAX_PER_DAY} ejercicios extra por día.`);
      }
      const exercise = usableExercise(input.exerciseId, user);
      const row: MockExtraWorkout = {
        id: newId('xw'),
        userId: user.id,
        date: input.date,
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        intensity: input.intensity,
        note: input.note.trim(),
        createdAt: new Date().toISOString(),
        ...volumeOf(input),
      };
      db.extraWorkouts.push(row);
      return toExtra(row);
    },

    async removeExtra(id) {
      await delay();
      const user = await guard.requireClient();
      const index = db.extraWorkouts.findIndex((w) => w.id === id && w.userId === user.id);
      if (index < 0) throw new AppError('not_found', '');
      db.extraWorkouts.splice(index, 1);
    },
  };
}

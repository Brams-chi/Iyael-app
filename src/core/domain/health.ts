import { bodyMassIndex } from './bodyMetrics';
import { KCAL_PER_GRAM } from './nutrition';
import type { BodyMetrics, BodyScan, BodyScanValues, NutrientTotals, NutritionTargets } from './types';

/**
 * Lectura de índices de salud con mensajes de acompañamiento.
 *
 * - `positive`: índice en rango saludable → mensaje de aliento para mantener el camino.
 * - `care`: índice fuera de rango → mensaje empático centrado en el autocuidado,
 *   sin culpa ni alarma, y sugiriendo apoyo profesional cuando corresponde.
 *
 * Son referencias generales, no diagnósticos. Umbrales a validar con un
 * profesional de la salud antes de publicar. Cada regla es independiente
 * (patrón estrategia): agregar una es sumar un elemento a su lista.
 */

export type InsightTone = 'positive' | 'care';

export interface HealthInsight {
  id: string;
  tone: InsightTone;
  title: string;
  message: string;
}

const PROFESSIONAL = 'Si tienes dudas, un profesional de la salud puede acompañarte en el proceso.';

/* ---------- Día de alimentación ---------- */

export interface DayContext {
  totals: NutrientTotals;
  targets: NutritionTargets;
  entries: number;
  /** `true` cuando el día ya terminó o está por terminar: recién ahí se evalúa lo que faltó. */
  closing: boolean;
}

type DayRule = (ctx: DayContext) => HealthInsight | null;

const shareOfKcal = (grams: number, factor: number, kcal: number) => (kcal > 0 ? (grams * factor) / kcal : 0);

export const dayRules: readonly DayRule[] = [
  ({ totals, targets }) => {
    const ratio = totals.kcal / targets.kcal;
    if (ratio > 1.2) {
      return {
        id: 'kcal-high',
        tone: 'care',
        title: 'Hoy superaste tu meta de energía',
        message: 'Un día no define tu proceso. Escucha tu hambre, hidrátate y retoma tu plan en la próxima comida: cuidarte es un hábito, no una meta perfecta.',
      };
    }
    if (ratio >= 0.9) {
      return {
        id: 'kcal-balanced',
        tone: 'positive',
        title: 'Energía en equilibrio',
        message: '¡Muy bien! Estás cerca de tu meta diaria. Mantener este equilibrio es una gran forma de cuidar tu cuerpo.',
      };
    }
    return null;
  },
  ({ totals, targets, closing }) => {
    if (!closing || totals.kcal / targets.kcal >= 0.6) return null;
    return {
      id: 'kcal-low',
      tone: 'care',
      title: 'Hoy comiste bastante menos de lo planeado',
      message: `Tu cuerpo necesita energía para recuperarse y rendir. Intenta no saltarte comidas; nutrirte bien también es cuidarte. ${PROFESSIONAL}`,
    };
  },
  ({ totals, targets }) =>
    totals.protein >= targets.protein * 0.9
      ? {
          id: 'protein-ok',
          tone: 'positive',
          title: 'Proteína al día',
          message: 'Cubriste tu meta de proteína: tus músculos lo agradecen. ¡Sigue así!',
        }
      : null,
  ({ totals, targets }) => {
    if (totals.kcal < targets.kcal * 0.4) return null;
    return shareOfKcal(totals.fat, KCAL_PER_GRAM.fat, totals.kcal) > 0.4
      ? {
          id: 'fat-high',
          tone: 'care',
          title: 'Las grasas dominaron el día',
          message: 'Más del 40 % de tu energía vino de grasas. Prueba sumar verduras, frutas o legumbres en la próxima comida; pequeños cambios suman mucho.',
        }
      : null;
  },
  ({ totals, targets }) => {
    if (totals.kcal < targets.kcal * 0.4) return null;
    return shareOfKcal(totals.carbs, KCAL_PER_GRAM.carbs, totals.kcal) > 0.65
      ? {
          id: 'carbs-high',
          tone: 'care',
          title: 'Mucho carbohidrato hoy',
          message: 'Equilibrar con algo de proteína y verduras te ayudará a mantener la energía estable. Vas aprendiendo, y eso ya es avanzar.',
        }
      : null;
  },
];

export function assessDay(ctx: DayContext): HealthInsight[] {
  if (ctx.entries === 0) return [];
  return dayRules.map((rule) => rule(ctx)).filter((i): i is HealthInsight => i !== null);
}

/* ---------- Balance energético del día ---------- */

// bazinga: mensajes del balance ingesta vs. gasto; tono `care` (nunca `danger`) y sólo al cierre del día, cuando el balance ya es representativo.
export interface BalanceContext {
  intakeKcal: number;
  burnKcal: number;
  plannedExercises: number;
  doneExercises: number;
  closing: boolean;
}

type BalanceRule = (ctx: BalanceContext) => HealthInsight | null;

export const balanceRules: readonly BalanceRule[] = [
  ({ plannedExercises, doneExercises }) =>
    plannedExercises > 0 && doneExercises >= plannedExercises
      ? { id: 'workout-done', tone: 'positive', title: 'Entreno cumplido', message: '¡Hiciste todo lo que planeaste hoy! Recuerda hidratarte y darle a tu cuerpo el descanso que se ganó.' }
      : null,
  ({ intakeKcal, burnKcal, closing }) => {
    if (!closing || burnKcal <= 0) return null;
    const net = intakeKcal - burnKcal;
    if (Math.abs(net) <= burnKcal * 0.1) {
      return { id: 'balance-even', tone: 'positive', title: 'Balance en equilibrio', message: 'Lo que comiste estuvo muy cerca de lo que gastaste. ¡Así se cuida la energía del cuerpo!' };
    }
    if (net < -500) {
      return {
        id: 'balance-deficit',
        tone: 'care',
        title: 'Hoy gastaste bastante más de lo que comiste',
        message: `Tu cuerpo necesita energía para recuperarse. Una comida nutritiva antes de dormir puede ayudarte. ${PROFESSIONAL}`,
      };
    }
    if (net > 500) {
      return {
        id: 'balance-surplus',
        tone: 'care',
        title: 'Hoy comiste más energía de la que gastaste',
        message: 'Es parte de la vida y un día no define tu proceso. Mañana puedes retomar tu plan con calma.',
      };
    }
    return null;
  },
];

export function assessBalance(ctx: BalanceContext): HealthInsight[] {
  return balanceRules.map((rule) => rule(ctx)).filter((i): i is HealthInsight => i !== null);
}

/* ---------- Datos corporales ---------- */

export function assessBodyMetrics(metrics: BodyMetrics): HealthInsight[] {
  const bmi = bodyMassIndex(metrics);
  if (bmi === null) return [];
  const note = 'El IMC es una referencia general: no distingue músculo de grasa.';
  if (bmi < 18.5) {
    return [{ id: 'bmi-low', tone: 'care', title: `IMC ${bmi}: bajo el rango de referencia`, message: `${note} Alimentarte bien y con regularidad es una forma de quererte. ${PROFESSIONAL}` }];
  }
  if (bmi < 25) {
    return [{ id: 'bmi-ok', tone: 'positive', title: `IMC ${bmi}: en rango saludable`, message: `${note} ¡Vas muy bien! Sigue cuidando tu alimentación y tu movimiento diario.` }];
  }
  return [
    {
      id: 'bmi-high',
      tone: 'care',
      title: `IMC ${bmi}: sobre el rango de referencia`,
      message: `${note} Cada decisión saludable cuenta y tu constancia es lo que más importa. ${PROFESSIONAL}`,
    },
  ];
}

/* ---------- Composición corporal ---------- */

type ScanKey = keyof BodyScanValues;
export type ChangeDirection = 'better' | 'worse' | 'same';

export interface ScanChange {
  key: ScanKey;
  from: number;
  to: number;
  delta: number;
  direction: ChangeDirection;
}

/** Sentido deseable de cada métrica; el peso depende del objetivo del usuario. */
function preferredSign(key: ScanKey, from: number, targetWeightKg: number | null): -1 | 1 | 0 {
  switch (key) {
    case 'muscleMassKg':
      return 1;
    case 'bodyFatPct':
    case 'visceralFat':
    case 'bodyAge':
      return -1;
    case 'weightKg':
      if (targetWeightKg === null) return 0;
      return targetWeightKg > from ? 1 : targetWeightKg < from ? -1 : 0;
  }
}

const SCAN_KEYS: readonly ScanKey[] = ['weightKg', 'bodyFatPct', 'muscleMassKg', 'visceralFat', 'bodyAge'];
const round1 = (n: number) => Math.round(n * 10) / 10;

/** Compara dos exámenes métrica por métrica (sólo las presentes en ambos). */
export function compareScans(previous: BodyScanValues, current: BodyScanValues, targetWeightKg: number | null): ScanChange[] {
  return SCAN_KEYS.flatMap((key) => {
    const from = previous[key];
    const to = current[key];
    if (from == null || to == null) return [];
    const delta = round1(to - from);
    const sign = preferredSign(key, from, targetWeightKg);
    const direction: ChangeDirection = delta === 0 || sign === 0 ? 'same' : Math.sign(delta) === sign ? 'better' : 'worse';
    return [{ key, from, to, delta, direction }];
  });
}

/** Mensajes sobre el último examen y su evolución respecto del anterior. */
export function assessScans(scans: readonly BodyScan[], metrics: BodyMetrics | null): HealthInsight[] {
  const sorted = [...scans].sort((a, b) => a.date.localeCompare(b.date));
  const latest = sorted.at(-1);
  if (!latest) return [];
  const insights: HealthInsight[] = [];
  const previous = sorted.at(-2);

  if (previous) {
    const changes = compareScans(previous, latest, metrics?.targetWeightKg ?? null);
    const better = changes.filter((c) => c.direction === 'better').length;
    const worse = changes.filter((c) => c.direction === 'worse').length;
    if (better > 0 && better >= worse) {
      insights.push({
        id: 'scan-progress',
        tone: 'positive',
        title: 'Tu esfuerzo se nota',
        message: `Mejoraste en ${better} ${better === 1 ? 'indicador' : 'indicadores'} desde tu último examen. ¡Sigue en esta ruta, lo estás haciendo muy bien!`,
      });
    } else if (worse > 0) {
      insights.push({
        id: 'scan-setback',
        tone: 'care',
        title: 'Un retroceso también es información',
        message: 'Algunos indicadores no avanzaron esta vez. El progreso no es lineal: revisa tu descanso, alimentación y constancia, y sé amable contigo. Cada día es una nueva oportunidad.',
      });
    }
  }

  if (latest.bodyAge != null && metrics?.age != null) {
    insights.push(
      latest.bodyAge <= metrics.age
        ? { id: 'body-age-ok', tone: 'positive', title: `Edad corporal ${latest.bodyAge} años`, message: `Está en o bajo tu edad real (${metrics.age}). ¡Excelente señal de que tus hábitos te están cuidando!` }
        : {
            id: 'body-age-high',
            tone: 'care',
            title: `Edad corporal ${latest.bodyAge} años`,
            message: `Está sobre tu edad real (${metrics.age}). Con actividad física y buena alimentación suele mejorar: tu cuerpo responde cuando lo cuidas.`,
          }
    );
  }

  if (latest.visceralFat != null) {
    insights.push(
      latest.visceralFat <= 9
        ? { id: 'visceral-ok', tone: 'positive', title: 'Grasa visceral en rango', message: 'Tu nivel de grasa visceral está en el rango saludable. ¡Mantén tus buenos hábitos!' }
        : { id: 'visceral-high', tone: 'care', title: 'Grasa visceral elevada', message: `Es un indicador importante para tu salud. Moverte a diario y priorizar alimentos frescos ayuda mucho. ${PROFESSIONAL}` }
    );
  }

  return insights;
}

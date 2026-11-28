/**
 * Entidades del dominio. Son el contrato compartido entre la UI, los
 * repositorios simulados y, más adelante, la API REST.
 */

export type Role = 'admin' | 'client';

/** Lunes = 1 … Domingo = 7. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** Fecha local `YYYY-MM-DD`. */
export type DateKey = string;

export interface UserSummary {
  id: string;
  displayName: string;
}

export interface User extends UserSummary {
  email: string;
  role: Role;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthSession {
  user: User;
  tokens: AuthTokens;
}

/* ---------- Datos personales ---------- */

// bazinga: sexo y actividad cotidiana habilitan el cálculo del gasto basal (Mifflin-St Jeor) del requerimiento diario.
/** Sexo usado sólo para la fórmula energética; `unspecified` = prefiere no decirlo (se usa un promedio). */
export type Sex = 'female' | 'male' | 'unspecified';

/** Actividad cotidiana SIN contar los entrenos (esos se suman aparte, calculados por día). */
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'high';

/**
 * Datos corporales del usuario. Son datos sensibles (salud): todos son
 * opcionales (`null` = no informado) y sólo los ve su dueño.
 */
export interface BodyMetrics {
  weightKg: number | null;
  heightCm: number | null;
  /** Edad en años; se pide la edad y no la fecha de nacimiento para minimizar datos. */
  age: number | null;
  /** Peso que el usuario se propone alcanzar; guía la lectura de su progreso. */
  targetWeightKg: number | null;
  sex: Sex | null;
  activityLevel: ActivityLevel | null;
  /** ISO 8601 de la última actualización; `null` si nunca se registraron. */
  updatedAt: string | null;
}

export type BodyMetricsInput = Omit<BodyMetrics, 'updatedAt'>;

/* ---------- Catálogo ---------- */

export interface FoodCategory {
  id: string;
  name: string;
  order: number;
}

export interface Ingredient {
  id: string;
  /** `null` = catálogo oficial; si no, ingrediente privado de ese usuario (sin moderación, sólo lo ve él). */
  ownerId: string | null;
  name: string;
  categoryId: string;
  /** Valores por cada 100 g. */
  kcal100: number;
  protein100: number;
  carbs100: number;
  fat100: number;
}

export type ExerciseType = 'strength' | 'cardio' | 'mobility';

// bazinga: lista cerrada de músculos (en vez de texto libre) para poder sumar y mostrar los músculos trabajados.
export type MuscleId = 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps' | 'core' | 'glutes' | 'quads' | 'hamstrings' | 'calves';

/** Lo que se necesita de un ejercicio para estimar su gasto energético y los músculos que trabaja. */
export interface ExerciseProfile {
  type: ExerciseType;
  /** Equivalente metabólico; `null` = se usa el valor por defecto de su tipo. */
  met: number | null;
  primaryMuscles: MuscleId[];
  secondaryMuscles: MuscleId[];
}

export interface Exercise extends ExerciseProfile {
  id: string;
  /** `null` = catálogo oficial; si no, ejercicio privado de ese usuario. */
  ownerId: string | null;
  name: string;
}

/* ---------- Recetas y nutrición ---------- */

export type GoalId = 'low_carb' | 'high_carb' | 'high_protein' | 'low_protein' | 'low_fat' | 'high_fat';

export interface MacroSplit {
  /** Fracción de kcal (0–1) aportada por cada macro. */
  protein: number;
  carbs: number;
  fat: number;
}

export interface RecipeNutrition {
  /** Por porción. */
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  split: MacroSplit;
  goals: GoalId[];
}

export interface RecipeIngredientLine {
  ingredientId: string;
  grams: number;
}

export interface Recipe {
  id: string;
  /** `null` = receta oficial del catálogo (creada por un admin). */
  ownerId: string | null;
  authorName: string;
  title: string;
  description: string;
  servings: number;
  prepMinutes: number;
  ingredients: RecipeIngredientLine[];
  steps: string[];
  nutrition: RecipeNutrition;
  /**
   * Nombre de cada ingrediente usado, resuelto por el servidor. Permite mostrar
   * recetas compartidas aunque usen ingredientes privados de su autor.
   */
  ingredientNames: Record<string, string>;
  updatedAt: string;
}

export type RecipeInput = Pick<Recipe, 'title' | 'description' | 'servings' | 'prepMinutes' | 'ingredients' | 'steps'>;

export type RecipeScope = 'mine' | 'catalog' | 'shared';

/* ---------- Menús y avance ---------- */

export type MealType = 'breakfast' | 'morning_snack' | 'lunch' | 'afternoon_snack' | 'dinner';

export interface MenuSlot {
  id: string;
  weekday: Weekday;
  mealType: MealType;
  /** `HH:mm` */
  time: string;
  recipeId: string;
  recipeTitle: string;
  reminder: boolean;
  // bazinga: nutrientes de 1 porción calculados por el servidor, para el "esperado" del balance diario.
  nutrients: NutrientTotals;
}

export type MealLogStatus = 'done' | 'skipped';

export interface MealLog {
  slotId: string;
  date: DateKey;
  status: MealLogStatus;
}

/* ---------- Entrenamiento ---------- */

export interface RoutineExercise {
  id: string;
  exerciseId: string;
  exerciseName: string;
  // bazinga: perfil resuelto por el servidor (como `ingredientNames`): permite estimar kcal y músculos aunque el ejercicio sea privado de otro.
  profile: ExerciseProfile;
  weekday: Weekday;
  sets: number;
  reps?: number;
  durationSec?: number;
  restSec: number;
}

export interface RoutineGoal {
  id: string;
  description: string;
  deadline?: DateKey;
}

export interface Routine {
  id: string;
  ownerId: string;
  name: string;
  weekdays: Weekday[];
  exercises: RoutineExercise[];
  goals: RoutineGoal[];
}

// bazinga: confirmación por ejercicio (antes era por rutina completa) para comparar lo planeado con lo hecho.
/** Ejercicio de la pauta confirmado como hecho en una fecha. */
export interface ExerciseLog {
  routineExerciseId: string;
  date: DateKey;
}

/** Volumen de un ejercicio: por repeticiones o por duración (uno de los dos). */
export interface ExerciseVolume {
  sets: number;
  reps?: number;
  durationSec?: number;
}

export interface RoutineExerciseInput extends ExerciseVolume {
  exerciseId: string;
  weekday: Weekday;
  restSec: number;
}

// bazinga: la intensidad ajusta el gasto estimado del ejercicio extra (y con ello el snack sugerido).
export type Intensity = 'light' | 'moderate' | 'vigorous';

/** Ejercicio fuera de la pauta semanal, registrado para un día puntual. */
export interface ExtraWorkout extends ExerciseVolume {
  id: string;
  date: DateKey;
  exerciseId: string;
  exerciseName: string;
  profile: ExerciseProfile;
  intensity: Intensity;
  note: string;
  createdAt: string;
}

export type ExtraWorkoutInput = Omit<ExtraWorkout, 'id' | 'exerciseName' | 'profile' | 'createdAt'>;

/* ---------- Registro diario de alimentación ---------- */

export interface NutrientTotals {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

/** Metas diarias que el usuario define (referenciales, no indicación médica). */
export type NutritionTargets = NutrientTotals;

// bazinga: distingue metas manuales del cálculo diario; si el usuario fijó metas manuales (p. ej. de su nutricionista), mandan esas.
export type TargetsSource = 'estimated' | 'manual';

export interface NutritionTargetsSetting {
  source: TargetsSource;
  /** Últimas metas manuales guardadas; se conservan aunque se vuelva al cálculo. */
  manual: NutritionTargets | null;
}

/**
 * Alimento consumido. Los nutrientes se guardan como foto del momento: si después
 * cambia el ingrediente o la receta, el registro histórico no se altera.
 * `menu` = comida planificada marcada como hecha (se gestiona desde el menú).
 */
export interface FoodLogEntry extends NutrientTotals {
  id: string;
  date: DateKey;
  mealType: MealType;
  source: 'ingredient' | 'recipe' | 'custom' | 'menu';
  label: string;
  /** Texto de cantidad, p. ej. "150 g" o "1 porción". */
  quantity: string;
  removable: boolean;
}

export type FoodLogInput =
  | { kind: 'ingredient'; mealType: MealType; ingredientId: string; grams: number }
  | { kind: 'recipe'; mealType: MealType; recipeId: string; servings: number }
  | ({ kind: 'custom'; mealType: MealType; name: string } & NutrientTotals);

// bazinga: snack sugerido tras un ejercicio extra; se registra enviando sólo id + gramos (el servidor recalcula).
export interface SnackSuggestion {
  id: string;
  title: string;
  items: { ingredientId: string; name: string; grams: number }[];
  nutrients: NutrientTotals;
}

export interface FoodDay {
  date: DateKey;
  entries: FoodLogEntry[];
  totals: NutrientTotals;
}

/* ---------- Composición corporal (InBody) ---------- */

export interface ScanAttachment {
  name: string;
  mimeType: string;
  sizeBytes: number;
  /** URI local del archivo. Con la API, se reemplaza por una URL firmada y temporal. */
  uri: string;
}

/** Valores clave de un examen de composición corporal; sólo el peso es obligatorio. */
export interface BodyScanValues {
  weightKg: number;
  bodyFatPct: number | null;
  muscleMassKg: number | null;
  /** Nivel de grasa visceral (escala InBody: 1–9 rango normal). */
  visceralFat: number | null;
  /** Edad corporal (edad metabólica) informada por el equipo. */
  bodyAge: number | null;
}

export interface BodyScan extends BodyScanValues {
  id: string;
  date: DateKey;
  note: string;
  attachment: ScanAttachment | null;
  createdAt: string;
}

export type BodyScanInput = Omit<BodyScan, 'id' | 'createdAt'>;

/* ---------- Denuncias ---------- */

export type ReportTargetType = 'recipe' | 'routine';
export type ReportReason = 'offensive' | 'spam' | 'misleading_health' | 'other';
export type ReportStatus = 'open' | 'dismissed' | 'actioned';

export interface Report {
  id: string;
  reporter: UserSummary;
  /** Autor del contenido denunciado. */
  owner: UserSummary;
  targetType: ReportTargetType;
  targetId: string;
  targetTitle: string;
  reason: ReportReason;
  details: string;
  status: ReportStatus;
  resolutionNote?: string;
  createdAt: string;
}

export interface ReportInput {
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  details: string;
}

/* ---------- Social ---------- */

export type ConnectionStatus = 'pending' | 'accepted';

export interface Connection {
  id: string;
  other: UserSummary;
  status: ConnectionStatus;
  /** `incoming`: me invitaron; `outgoing`: invité yo. */
  direction: 'incoming' | 'outgoing';
}

export type ShareableType = 'recipe' | 'routine';

export interface SharedItem {
  id: string;
  from: UserSummary;
  resourceType: ShareableType;
  resourceId: string;
  title: string;
  createdAt: string;
}

/* ---------- Propuestas ---------- */

export type ProposalType = 'ingredient' | 'exercise';
// bazinga: los ejercicios propuestos llevan listas de músculos, por eso el payload admite arreglos de texto.
export type ProposalPayload = Record<string, string | number | string[]>;
export type ProposalStatus = 'pending' | 'approved' | 'rejected';

export interface Proposal {
  id: string;
  author: UserSummary;
  type: ProposalType;
  /** Campos propuestos, con la misma forma que el formulario del catálogo. */
  payload: ProposalPayload;
  status: ProposalStatus;
  reviewNote?: string;
  createdAt: string;
}

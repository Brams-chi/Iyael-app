import type {
  AuthSession,
  AuthTokens,
  BodyMetrics,
  BodyMetricsInput,
  BodyScan,
  BodyScanInput,
  Connection,
  ConnectionStatus,
  DateKey,
  Exercise,
  ExerciseLog,
  ExtraWorkout,
  ExtraWorkoutInput,
  FoodCategory,
  FoodDay,
  FoodLogEntry,
  FoodLogInput,
  Ingredient,
  MealLog,
  MealLogStatus,
  MenuSlot,
  NutritionTargets,
  NutritionTargetsSetting,
  Proposal,
  ProposalPayload,
  ProposalStatus,
  ProposalType,
  Recipe,
  RecipeInput,
  RecipeScope,
  Report,
  ReportInput,
  ReportStatus,
  Routine,
  RoutineExerciseInput,
  ShareableType,
  SharedItem,
  SnackSuggestion,
  TargetsSource,
  User,
  Weekday,
} from '@/core/domain/types';

/**
 * Contratos de datos. Las pantallas dependen de estas interfaces, nunca de
 * una implementación concreta (mock o HTTP). Todas lanzan `AppError`.
 */

export interface Readable<T> {
  list(): Promise<T[]>;
  get(id: string): Promise<T>;
}

export interface Writable<T, Input> {
  create(input: Input): Promise<T>;
  update(id: string, input: Input): Promise<T>;
  remove(id: string): Promise<void>;
}

export type CrudRepository<T, Input> = Readable<T> & Writable<T, Input>;

export interface SignUpInput {
  displayName: string;
  email: string;
  password: string;
}

export interface AuthRepository {
  signIn(email: string, password: string): Promise<AuthSession>;
  signUp(input: SignUpInput): Promise<AuthSession>;
  me(accessToken: string): Promise<User>;
  refresh(refreshToken: string): Promise<AuthTokens>;
  signOut(refreshToken: string): Promise<void>;
  /** Siempre resuelve, exista o no la cuenta, para no revelar correos registrados. */
  requestPasswordReset(email: string): Promise<void>;
}

export type CategoryInput = Omit<FoodCategory, 'id'>;
/** El dueño nunca viaja en el input: el servidor lo asigna (catálogo para admin, propio para cliente). */
export type IngredientInput = Omit<Ingredient, 'id' | 'ownerId'>;
export type ExerciseInput = Omit<Exercise, 'id' | 'ownerId'>;

export interface CatalogRepository {
  categories: CrudRepository<FoodCategory, CategoryInput>;
  ingredients: CrudRepository<Ingredient, IngredientInput>;
  exercises: CrudRepository<Exercise, ExerciseInput>;
}

/**
 * Ingredientes y ejercicios privados del cliente. No pasan por moderación porque
 * sólo los ve su dueño (y quien reciba una copia de una receta suya).
 */
export interface PersonalCatalogRepository {
  createIngredient(input: IngredientInput): Promise<Ingredient>;
  updateIngredient(id: string, input: IngredientInput): Promise<Ingredient>;
  /** Falla con `conflict` si alguna receta propia lo usa. */
  removeIngredient(id: string): Promise<void>;
  createExercise(input: ExerciseInput): Promise<Exercise>;
  /** Falla con `conflict` si la rutina o un registro extra lo usan. */
  removeExercise(id: string): Promise<void>;
}

export interface RecipeRepository {
  list(scope: RecipeScope): Promise<Recipe[]>;
  get(id: string): Promise<Recipe>;
  /** Crea en el espacio del usuario, o en el catálogo si quien llama es admin. */
  create(input: RecipeInput): Promise<Recipe>;
  update(id: string, input: RecipeInput): Promise<Recipe>;
  remove(id: string): Promise<void>;
}

export interface MenuRepository {
  slotsFor(weekday: Weekday): Promise<MenuSlot[]>;
  weekSlots(): Promise<MenuSlot[]>;
  logsFor(date: DateKey): Promise<MealLog[]>;
  /** `null` borra el registro (desmarcar). */
  setMealStatus(slotId: string, date: DateKey, status: MealLogStatus | null): Promise<void>;
}

export interface RoutineRepository {
  list(): Promise<Routine[]>;
  get(id: string): Promise<Routine>;
  /** Ejercicios de la pauta confirmados ese día. */
  logsFor(date: DateKey): Promise<ExerciseLog[]>;
  // bazinga: confirma uno o varios ejercicios (uno a uno o "completar todo"); sólo de la rutina propia y del día de la semana de esa fecha.
  setExercisesDone(routineId: string, date: DateKey, routineExerciseIds: string[], done: boolean): Promise<void>;
  /** Crea la pauta semanal propia (un cliente tiene una rutina activa). */
  create(name: string): Promise<Routine>;
  addExercise(routineId: string, input: RoutineExerciseInput): Promise<Routine>;
  removeExercise(routineId: string, routineExerciseId: string): Promise<Routine>;
  /** Ejercicios adicionales a la pauta, por día. */
  extrasFor(date: DateKey): Promise<ExtraWorkout[]>;
  addExtra(input: ExtraWorkoutInput): Promise<ExtraWorkout>;
  removeExtra(id: string): Promise<void>;
}

/** Registro diario de alimentación del usuario autenticado. */
export interface FoodLogRepository {
  /** Incluye las comidas del menú marcadas como hechas ese día. */
  day(date: DateKey): Promise<FoodDay>;
  /** El servidor calcula los nutrientes de ingredientes y recetas: el cliente no los envía. */
  add(date: DateKey, input: FoodLogInput): Promise<FoodLogEntry>;
  remove(entryId: string): Promise<void>;
}

// bazinga: el servidor conoce su catálogo, por eso arma las combinaciones; el cliente sólo envía el gasto a reponer.
/** Snacks sugeridos para reponer la energía de un ejercicio extra. */
export interface SnackRepository {
  /** Falla con `validation` fuera de `SNACK_KCAL_LIMITS`. */
  suggest(extraKcal: number): Promise<SnackSuggestion[]>;
}

/** Exámenes de composición corporal (InBody) del usuario autenticado. */
export interface BodyScanRepository {
  list(): Promise<BodyScan[]>;
  create(input: BodyScanInput): Promise<BodyScan>;
  remove(id: string): Promise<void>;
}

export interface ReportResolution {
  /** `remove_content` deja de distribuir el contenido (se retiran sus compartidos). */
  action: 'dismiss' | 'remove_content';
  note: string;
}

export interface ReportRepository {
  /** Cliente: sólo puede denunciar contenido ajeno que realmente puede ver. */
  create(input: ReportInput): Promise<void>;
  /** Sólo admin. */
  list(status: ReportStatus): Promise<Report[]>;
  resolve(id: string, resolution: ReportResolution): Promise<void>;
}

export interface SocialRepository {
  inviteCode(): Promise<string>;
  regenerateInviteCode(): Promise<string>;
  sendInvitation(code: string): Promise<Connection>;
  connections(status: ConnectionStatus): Promise<Connection[]>;
  accept(connectionId: string): Promise<void>;
  reject(connectionId: string): Promise<void>;
  /** Elimina la conexión y retira lo compartido entre ambos. Las copias guardadas se conservan. */
  remove(connectionId: string): Promise<void>;
  sharedWithMe(): Promise<SharedItem[]>;
  share(resourceType: ShareableType, resourceId: string, connectionIds: string[]): Promise<void>;
  /** Copia una receta compartida al espacio propio y devuelve el id de la copia. */
  saveCopy(sharedItemId: string): Promise<string>;
}

export interface ProposalInput {
  type: ProposalType;
  payload: ProposalPayload;
}

export interface ProposalRepository {
  create(input: ProposalInput): Promise<Proposal>;
  mine(): Promise<Proposal[]>;
  /** Sólo admin. */
  list(status: ProposalStatus): Promise<Proposal[]>;
  approve(id: string, payload: ProposalPayload): Promise<void>;
  reject(id: string, note: string): Promise<void>;
}

/** Datos del propio usuario autenticado. Nunca recibe un id: el servidor lo toma del token. */
export interface ProfileRepository {
  bodyMetrics(): Promise<BodyMetrics>;
  updateBodyMetrics(input: BodyMetricsInput): Promise<BodyMetrics>;
  // bazinga: las metas indican su origen (manual o cálculo diario) para que las manuales manden sobre la estimación.
  nutritionTargets(): Promise<NutritionTargetsSetting>;
  /** Guarda metas manuales y las deja como origen activo. */
  updateNutritionTargets(input: NutritionTargets): Promise<NutritionTargetsSetting>;
  /** Cambia el origen activo; `manual` falla con `validation` si nunca se guardaron metas manuales. */
  setTargetsSource(source: TargetsSource): Promise<NutritionTargetsSetting>;
}

export interface Repositories {
  auth: AuthRepository;
  profile: ProfileRepository;
  catalog: CatalogRepository;
  personalCatalog: PersonalCatalogRepository;
  foodLog: FoodLogRepository;
  snacks: SnackRepository;
  bodyScans: BodyScanRepository;
  reports: ReportRepository;
  recipes: RecipeRepository;
  menus: MenuRepository;
  routines: RoutineRepository;
  social: SocialRepository;
  proposals: ProposalRepository;
}

/** Fuente del token de acceso; la implementan el almacenamiento seguro y los tests. */
export interface AccessTokenProvider {
  getAccessToken(): Promise<string | null>;
}

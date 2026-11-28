<!-- bazinga: documento de referencia del sistema (arquitectura, tipos, contratos y API propuesta) para acordar el alcance de cada funcionalidad antes de construir la API. -->

# Lunchy — Documentación técnica y de alcance

> **Brams Tech** · App móvil (iOS, Android y web) para planificar alimentación y entrenamiento.
> Estado del documento: refleja el código de `src/` a la fecha **2026-11-27**.
> Fuente de verdad: [src/core/domain/types.ts](../src/core/domain/types.ts) y [src/core/repositories/contracts.ts](../src/core/repositories/contracts.ts). Si este documento y el código difieren, manda el código; actualizar este archivo en el mismo cambio.

## Índice

1. [Resumen y fase actual](#1-resumen-y-fase-actual)
2. [Instalación y ejecución](#2-instalación-y-ejecución)
3. [Arquitectura](#3-arquitectura)
4. [Navegación y pantallas](#4-navegación-y-pantallas)
5. [Seguridad transversal](#5-seguridad-transversal)
6. [Modelo de datos (types)](#6-modelo-de-datos-types)
7. [Errores](#7-errores)
8. [Límites y validaciones compartidas](#8-límites-y-validaciones-compartidas)
9. [Convenciones de la API REST (propuesta)](#9-convenciones-de-la-api-rest-propuesta)
10. [Funcionalidades: alcance, contrato y request/response](#10-funcionalidades-alcance-contrato-y-requestresponse)
11. [Cálculos de dominio (sin servicio)](#11-cálculos-de-dominio-sin-servicio)
12. [Caché (React Query): claves e invalidaciones](#12-caché-react-query-claves-e-invalidaciones)
13. [Brechas de alcance y decisiones pendientes](#13-brechas-de-alcance-y-decisiones-pendientes)

---

## 1. Resumen y fase actual

| Aspecto | Detalle |
|---|---|
| Plataformas | iOS, Android, web (un solo código, Expo) |
| Roles | `client` (usuario final) y `admin` (equipo que mantiene el catálogo y modera) |
| Fase | **Front con repositorios simulados** (`mock/`, base de datos en memoria que se reinicia al recargar) |
| Siguiente fase | API REST. Se conecta reemplazando `createMockRepositories()` por `createHttpRepositories()` en [src/app/_layout.tsx](../src/app/_layout.tsx). **Ninguna pantalla cambia.** |
| Idioma | Interfaz, mensajes y comentarios en español |

### Funcionalidades por rol

| Módulo | Cliente | Admin |
|---|---|---|
| Autenticación (ingreso, registro, recuperar contraseña) | ✔ | ✔ (sólo ingreso) |
| Hoy (balance, comidas, registro, entreno, snack) | ✔ | — |
| Recetas (propias, catálogo, compartidas) | ✔ CRUD propias | ✔ CRUD catálogo oficial |
| Menú semanal y avance diario | ✔ (lectura + confirmar) | — |
| Registro de alimentación | ✔ | — |
| Entrenamiento (pauta semanal, confirmación, extras) | ✔ | — |
| Datos personales, metas, IMC | ✔ | — |
| Análisis InBody | ✔ | — |
| Ingredientes / ejercicios propios | ✔ | — |
| Catálogo oficial (categorías, ingredientes, ejercicios) | lectura | ✔ CRUD |
| Comunidad (conexiones, compartir, copiar) | ✔ | — |
| Propuestas al catálogo | ✔ crear / ver las suyas | ✔ aprobar / rechazar |
| Denuncias | ✔ crear | ✔ moderar |
| Recordatorios (notificaciones locales) | ✔ | — |
| Información pública (FAQ, privacidad, términos, quiénes somos) | ✔ | ✔ (también sin sesión) |
| Tema claro / oscuro / sistema | ✔ | ✔ |

---

## 2. Instalación y ejecución

### Requisitos

- Node.js LTS y npm (el proyecto usa `package-lock.json`).
- Expo Go o un development build para probar en dispositivo; navegador para web.
- Para builds de tienda: cuenta de Expo y `npx eas-cli@latest`.

### Stack (versiones de [package.json](../package.json))

| Paquete | Versión | Uso |
|---|---|---|
| `expo` | ~58.0 | SDK base |
| `expo-router` | ~58.0 | Navegación por archivos, rutas tipadas (`experiments.typedRoutes`) |
| `react` / `react-native` | 19.3 / 0.88 | UI |
| `react-native-web` | ~0.21 | Soporte web |
| `@tanstack/react-query` | ^5.107 | Caché y estado de servidor |
| `zod` | ^4.6 | Esquemas de formularios |
| `expo-secure-store` | ~58.0 | Tokens (Keychain / Keystore) |
| `expo-notifications` | ~58.1 | Recordatorios locales |
| `expo-document-picker` | ~58.0 | Adjuntos InBody |
| `expo-symbols` | ~58.0 | Íconos SF Symbols (iOS) |
| `typescript` | ~6.0 | Tipado estricto |

### Comandos

```bash
npm install                 # instalar dependencias
npx expo start              # servidor de desarrollo (i = iOS, a = Android, w = web)
npx tsc --noEmit            # verificación de tipos
npx expo lint               # lint
npx expo-doctor             # diagnóstico de dependencias/configuración
npx expo install <paquete>  # SIEMPRE para agregar dependencias (versiones compatibles con el SDK)
```

### Credenciales de demostración (sólo mock, sólo `__DEV__`)

Contraseña común: definida en `DEMO_PASSWORD` ([src/core/repositories/mock/db.ts](../src/core/repositories/mock/db.ts)).

| Correo | Rol | Uso |
|---|---|---|
| `cliente@lunchy.app` | client | Usuario principal de pruebas |
| `admin@lunchy.app` | admin | Catálogo y moderación |
| `camila@`, `diego@`, `vale@`, `mateo@lunchy.app` | client | Conexiones y contenido compartido |

### Configuración relevante ([app.json](../app.json))

- `scheme: "lunchy"` (deep links), `userInterfaceStyle: "automatic"`.
- Plugins: `expo-router`, `expo-splash-screen`, `expo-secure-store`, `expo-notifications`.
- `web.output: "server"`: **pendiente** — el HTML exportado no monta la app; revisar antes de publicar web.
- `ios/` y `android/` se generan (CNG): nunca editarlos a mano.

### Conectar la API (siguiente fase)

1. Implementar `createHttpRepositories(tokens: AccessTokenProvider): Repositories` en `src/core/repositories/http/`, cumpliendo **exactamente** los contratos de la sección 10.
2. Reemplazar en [src/app/_layout.tsx](../src/app/_layout.tsx): `const repositories = createHttpRepositories(tokenStore);`
3. Mapear respuestas HTTP → `AppError` (sección 7) y refrescar el token ante `401` (sección 5).

---

## 3. Arquitectura

### Capas y dependencias

```
src/
  app/        Rutas (Expo Router). Pantallas delgadas: componen features.
  core/       Dominio y datos. No importa de features/ ni de shared/ui.
    domain/       Tipos, AppError y reglas puras (nutrición, energía, salud, límites).
    repositories/ contracts.ts (interfaces) + mock/ (implementación simulada).
    storage/      Tokens (secure store) y preferencias locales.
    notifications/ Programador de recordatorios locales (contrato + Expo/web).
    queryKeys.ts  Claves de caché centralizadas.
  features/   Un módulo por funcionalidad: components/, hooks.ts, schemas.ts.
  shared/     Reutilizable sin dominio: ui/ (design system), theme/, hooks/, lib/.
```

```mermaid
flowchart LR
  subgraph app["app/ (rutas)"]
    S[Pantallas]
  end
  subgraph features["features/"]
    C[Componentes]
    H["hooks.ts (React Query)"]
    Z["schemas.ts (zod)"]
  end
  subgraph core["core/"]
    D["domain/ (tipos, reglas puras, límites)"]
    R["repositories/contracts.ts"]
    M["mock/ (hoy)"]
    HT["http/ (próximo)"]
    ST["storage/ (tokens, preferencias)"]
  end
  subgraph shared["shared/"]
    UI["ui/ + theme/"]
  end
  S --> C --> H --> R
  C --> UI
  Z --> D
  H --> D
  M -. implementa .-> R
  HT -. implementa .-> R
  M --> D
  HT --> API[(API REST)]
```

Dependencias permitidas: `app → features → core/shared`. Una feature no importa componentes internos de otra, sólo hooks/contextos públicos.

### Árbol de proveedores (inyección de dependencias en la raíz)

```
SafeAreaProvider
└─ ThemeProvider(storage = themePreferenceStore)
   └─ QueryClientProvider (staleTime 30 s; no reintenta unauthorized/forbidden/not_found)
      └─ RepositoryProvider(repositories = createMockRepositories(tokenStore))
         └─ ReminderSchedulerProvider(scheduler = expoReminderScheduler)
            └─ AuthProvider
               ├─ SplashController
               └─ RootNavigator (Stack con guardas por rol)
```

### Flujo de una operación

```mermaid
sequenceDiagram
  participant P as Pantalla/Componente
  participant F as useForm + zod
  participant H as Hook (features/*/hooks.ts)
  participant RQ as React Query
  participant R as Repositorio (contrato)
  participant G as Guard / Middleware API
  P->>F: valores como texto
  F-->>P: errores en español o datos tipados
  P->>H: mutate(input)
  H->>RQ: useMutation
  RQ->>R: método del contrato
  R->>G: token → usuario y rol
  G-->>R: ok / AppError(unauthorized|forbidden)
  R->>R: valida otra vez (limits.ts), aplica cuotas
  R-->>RQ: entidad o AppError
  RQ-->>H: setQueryData o invalidateQueries(prefijo)
  H-->>P: estado (QueryState: carga / error / vacío)
```

### Principios (SOLID) aplicados

| Principio | Dónde se ve |
|---|---|
| Responsabilidad única | Pantallas componen; hooks orquestan React Query; repositorios acceden a datos; `domain/` calcula. Auth separa estado y acciones. |
| Abierto/cerrado | Registro de íconos (`Icon.tsx`), secciones del menú (`sections.ts`), páginas informativas (`content.ts`), reglas de salud y objetivos de receta como listas de reglas. |
| Sustitución | Mock y HTTP cumplen el mismo contrato y lanzan el mismo `AppError.code`. |
| Segregación de interfaces | Contratos pequeños por dominio; `useAuthState` vs `useAuthActions`, `useTheme` vs `useThemePreference`. |
| Inversión de dependencias | Pantallas → `useRepositories()` → contrato; las implementaciones se inyectan sólo en la raíz. |

---

## 4. Navegación y pantallas

Raíz: `Stack` con `Stack.Protected` por estado/rol (sólo experiencia de usuario; la autorización real está en la API).

```
/ (raíz)
├─ (auth)            guard: sin sesión
│   ├─ sign-in
│   ├─ sign-up
│   └─ forgot-password
├─ (client)          guard: role = client
│   ├─ (drawer) → (tabs)
│   │   ├─ index        Hoy
│   │   ├─ recipes      Recetas
│   │   ├─ menus        Menús
│   │   ├─ training     Entreno
│   │   └─ community    Comunidad
│   ├─ recipes/[id]           detalle de receta
│   ├─ recipe-editor          modal (4 pasos)
│   ├─ routines/[id]          detalle de rutina (propia o compartida)
│   ├─ routine-exercise       modal: agregar ejercicio a la pauta
│   ├─ extra-workout          modal: ejercicio extra del día
│   ├─ exercise-editor        modal: ejercicio propio
│   ├─ log-food               modal: registrar alimento (?mealType)
│   ├─ profile · proposals · propose (modal)
│   ├─ personal-data          datos corporales, metas, IMC
│   ├─ body-scans · new-body-scan (modal)
│   ├─ my-ingredients · ingredient-editor (modal)
│   ├─ reminders
│   └─ report                 modal: denunciar contenido
├─ admin             guard: role = admin
│   ├─ (drawer) → (tabs)
│   │   ├─ index        Recetas del catálogo
│   │   ├─ ingredients
│   │   ├─ exercises
│   │   ├─ proposals
│   │   └─ reports      Denuncias
│   ├─ [entity]/[id]          editor genérico (categories | ingredients | exercises)
│   ├─ recipe-editor          modal
│   └─ profile
└─ info/[page]       público: faq | about | privacy | terms (validado contra lista permitida)
```

Menú lateral (`features/menu/sections.ts`): datos del usuario, “Mi cuenta” por rol, “Información”, selector de tema y cerrar sesión (con `ConfirmAction`).

---

## 5. Seguridad transversal

### Sesión y tokens

```mermaid
sequenceDiagram
  participant App
  participant TS as tokenStore
  participant API
  Note over App: Abrir la app
  App->>TS: getAccessToken()
  alt sin token
    App->>App: signedOut
  else con token
    App->>API: GET /auth/me
    alt 401
      App->>TS: getRefreshToken()
      App->>API: POST /auth/refresh
      API-->>App: AuthTokens
      App->>TS: save(tokens)
      App->>API: GET /auth/me
    end
    API-->>App: User → signedIn
  end
  Note over App: Cualquier consulta con 401 → endSession()
  Note over App: Cerrar sesión → POST /auth/sign-out (best-effort) → tokenStore.clear() → queryClient.clear() → cancelar notificaciones
```

| Regla | Implementación |
|---|---|
| Almacenamiento de tokens | Nativo: `expo-secure-store` con `WHEN_UNLOCKED_THIS_DEVICE_ONLY`. Web: sólo memoria (se pierde al recargar). Nunca `localStorage`/AsyncStorage/logs. |
| Preferencias no sensibles | `localPreferences` (tema, recordatorios por usuario). En web usa `localStorage`; los valores leídos se validan. |
| Dueño desde el token | Los contratos de “mis datos” nunca reciben `userId` (evita IDOR). |
| Guard | Cada método del repositorio llama `guard.currentUser()`, `requireClient()` o `requireAdmin()`. La API debe replicarlo como middleware. |
| No revelar información | Mismo error para correo inexistente o clave incorrecta; `requestPasswordReset` siempre resuelve; código de invitación inválido y propio dan el mismo `not_found`; recursos ajenos responden `not_found`. |
| Doble validación | zod en el formulario + mismas funciones de `limits.ts` / `bodyMetrics.ts` en repositorio/API. |
| Datos de salud | Opcionales, minimizados (edad, no fecha de nacimiento), sólo para su dueño, nunca compartidos, borrables. |
| Contraseñas | Mín. 8 caracteres con letras y números; la API guardará hashes argon2. |

---

## 6. Modelo de datos (types)

Convenciones: `DateKey` = fecha local `YYYY-MM-DD`; `Weekday` = 1 (lunes) … 7 (domingo); fechas-hora en ISO 8601; `null` = no informado; macros en gramos; energía en kcal.

### 6.1 Usuarios y sesión

| Tipo | Campo | Tipo | Notas |
|---|---|---|---|
| `UserSummary` | `id` | string | |
| | `displayName` | string | 2–40 caracteres |
| `User` (extiende `UserSummary`) | `email` | string | normalizado a minúsculas |
| | `role` | `'admin' \| 'client'` | |
| `AuthTokens` | `accessToken`, `refreshToken` | string | |
| `AuthSession` | `user`, `tokens` | `User`, `AuthTokens` | |

### 6.2 Datos personales y metas

| Tipo | Campo | Tipo | Rango / valores |
|---|---|---|---|
| `BodyMetrics` | `weightKg` | number \| null | 20–400 |
| | `heightCm` | number \| null | 50–260 |
| | `age` | number \| null | 14–120 (entero) |
| | `targetWeightKg` | number \| null | 20–400 |
| | `sex` | `'female' \| 'male' \| 'unspecified'` \| null | sólo para la fórmula energética |
| | `activityLevel` | `'sedentary' \| 'light' \| 'moderate' \| 'high'` \| null | actividad cotidiana sin entrenos |
| | `updatedAt` | string \| null | lo asigna el servidor |
| `BodyMetricsInput` | = `BodyMetrics` sin `updatedAt` | | |
| `NutrientTotals` / `NutritionTargets` | `kcal`, `protein`, `carbs`, `fat` | number | metas: kcal 800–6000, proteína 10–400, carbos 0–800, grasa 10–300 |
| `NutritionTargetsSetting` | `source` | `'estimated' \| 'manual'` | por defecto `estimated` |
| | `manual` | `NutritionTargets` \| null | se conservan aunque se vuelva al cálculo |

### 6.3 Catálogo

| Tipo | Campo | Tipo | Notas |
|---|---|---|---|
| `FoodCategory` | `id`, `name`, `order` | string, string, number | |
| `Ingredient` | `id` | string | |
| | `ownerId` | string \| null | `null` = catálogo oficial; si no, privado del cliente |
| | `name` | string | 2–60 |
| | `categoryId` | string | debe existir |
| | `kcal100` | number | 0–900, por 100 g |
| | `protein100`, `carbs100`, `fat100` | number | 0–100 c/u y suma ≤ 100 |
| `ExerciseProfile` | `type` | `'strength' \| 'cardio' \| 'mobility'` | |
| | `met` | number \| null | 1–20; `null` = por defecto del tipo (5 / 7 / 2,5) |
| | `primaryMuscles` | `MuscleId[]` | ≥ 1 |
| | `secondaryMuscles` | `MuscleId[]` | total ≤ 6, sin repetir |
| `Exercise` (extiende `ExerciseProfile`) | `id`, `ownerId`, `name` | | `ownerId` igual que en ingredientes |
| `MuscleId` | | `chest, back, shoulders, biceps, triceps, core, glutes, quads, hamstrings, calves` | lista cerrada (`muscles.ts`) |

### 6.4 Recetas

| Tipo | Campo | Tipo | Notas |
|---|---|---|---|
| `RecipeIngredientLine` | `ingredientId`, `grams` | string, number | gramos 1–5000 (formulario) |
| `Recipe` | `id` | string | |
| | `ownerId` | string \| null | `null` = catálogo oficial (admin) |
| | `authorName` | string | resuelto por el servidor (“Lunchy” si oficial) |
| | `title` | string | 3–80 |
| | `description` | string | ≤ 500 |
| | `servings` | number | entero 1–20 |
| | `prepMinutes` | number | entero 1–600 |
| | `ingredients` | `RecipeIngredientLine[]` | ≥ 1 |
| | `steps` | string[] | ≥ 1, cada uno ≤ 500 |
| | `nutrition` | `RecipeNutrition` | **calculado por el servidor** |
| | `ingredientNames` | `Record<id, nombre>` | sólo los ingredientes usados |
| | `updatedAt` | string | |
| `RecipeNutrition` | `kcal, protein, carbs, fat` | number | por porción |
| | `split` | `MacroSplit` {protein, carbs, fat} | fracción 0–1 de kcal |
| | `goals` | `GoalId[]` | `low_carb, high_carb, high_protein, low_protein, low_fat, high_fat` |
| `RecipeInput` | `title, description, servings, prepMinutes, ingredients, steps` | | |
| `RecipeScope` | | `'mine' \| 'catalog' \| 'shared'` | |

### 6.5 Menú semanal

| Tipo | Campo | Tipo | Notas |
|---|---|---|---|
| `MealType` | | `breakfast, morning_snack, lunch, afternoon_snack, dinner` | |
| `MenuSlot` | `id`, `weekday`, `mealType` | | |
| | `time` | string `HH:mm` | |
| | `recipeId`, `recipeTitle` | string | título resuelto por el servidor |
| | `reminder` | boolean | si genera recordatorio |
| | `nutrients` | `NutrientTotals` | 1 porción, calculado por el servidor |
| `MealLog` | `slotId`, `date`, `status` | | `status`: `'done' \| 'skipped'` |

### 6.6 Entrenamiento

| Tipo | Campo | Tipo | Notas |
|---|---|---|---|
| `ExerciseVolume` | `sets` | number | 1–20 |
| | `reps?` | number | 1–200 — **exactamente uno** de `reps` o `durationSec` |
| | `durationSec?` | number | 5–14 400 |
| `RoutineExercise` (extiende volumen) | `id`, `exerciseId`, `exerciseName` | | |
| | `profile` | `ExerciseProfile` | resuelto por el servidor al leer |
| | `weekday` | `Weekday` | |
| | `restSec` | number | 0–600 |
| `RoutineGoal` | `id`, `description`, `deadline?` | | sólo lectura hoy |
| `Routine` | `id`, `ownerId`, `name` | | un cliente tiene **una** rutina |
| | `weekdays` | `Weekday[]` | derivado de los ejercicios |
| | `exercises`, `goals` | | |
| `RoutineExerciseInput` | volumen + `exerciseId`, `weekday`, `restSec` | | |
| `ExerciseLog` | `routineExerciseId`, `date` | | confirmación por ejercicio |
| `Intensity` | | `'light' \| 'moderate' \| 'vigorous'` | factor 0,8 / 1 / 1,2 |
| `ExtraWorkout` (extiende volumen) | `id`, `date`, `exerciseId`, `exerciseName`, `profile`, `intensity`, `note` (≤ 280), `createdAt` | | |
| `ExtraWorkoutInput` | = `ExtraWorkout` sin `id, exerciseName, profile, createdAt` | | |

### 6.7 Registro de alimentación y snacks

| Tipo | Campo | Tipo | Notas |
|---|---|---|---|
| `FoodLogEntry` (extiende `NutrientTotals`) | `id`, `date`, `mealType` | | |
| | `source` | `'ingredient' \| 'recipe' \| 'custom' \| 'menu'` | `menu` = comida planificada marcada como hecha |
| | `label`, `quantity` | string | p. ej. “150 g”, “1,5 porciones” |
| | `removable` | boolean | `false` para entradas `menu` (se gestionan desde el menú) |
| `FoodLogInput` (unión discriminada por `kind`) | `ingredient`: `mealType, ingredientId, grams` | | gramos 1–3000 |
| | `recipe`: `mealType, recipeId, servings` | | porciones 0,25–20 |
| | `custom`: `mealType, name, kcal, protein, carbs, fat` | | kcal 0–5000, macros 0–500 |
| `FoodDay` | `date`, `entries`, `totals` | | |
| `SnackSuggestion` | `id`, `title`, `items[] {ingredientId, name, grams}`, `nutrients` | | |

### 6.8 Composición corporal (InBody)

| Tipo | Campo | Tipo | Rango |
|---|---|---|---|
| `BodyScanValues` | `weightKg` | number | 20–400 (**obligatorio**) |
| | `bodyFatPct` | number \| null | 2–75 |
| | `muscleMassKg` | number \| null | 5–150 |
| | `visceralFat` | number \| null | 1–30 (entero) |
| | `bodyAge` | number \| null | 10–120 (entero) |
| `ScanAttachment` | `name`, `mimeType`, `sizeBytes`, `uri` | | jpeg/png/heic/webp/pdf, ≤ 10 MB |
| `BodyScan` (extiende valores) | `id`, `date` (2000-01-01 … hoy), `note` (≤ 280), `attachment`, `createdAt` | | |
| `BodyScanInput` | = `BodyScan` sin `id`, `createdAt` | | |

### 6.9 Social, propuestas y denuncias

| Tipo | Campo | Tipo | Notas |
|---|---|---|---|
| `Connection` | `id`, `other: UserSummary` | | |
| | `status` | `'pending' \| 'accepted'` | |
| | `direction` | `'incoming' \| 'outgoing'` | relativo a quien consulta |
| `SharedItem` | `id`, `from`, `resourceType` (`recipe \| routine`), `resourceId`, `title`, `createdAt` | | |
| `Proposal` | `id`, `author`, `type` (`ingredient \| exercise`) | | |
| | `payload` | `Record<string, string \| number \| string[]>` | misma forma que el formulario del catálogo |
| | `status` | `pending \| approved \| rejected` | |
| | `reviewNote?`, `createdAt` | | |
| `Report` | `id`, `reporter`, `owner`, `targetType` (`recipe \| routine`), `targetId`, `targetTitle` | | `reporter` sólo para admin |
| | `reason` | `offensive \| spam \| misleading_health \| other` | |
| | `details` | string ≤ 500 | |
| | `status` | `open \| dismissed \| actioned` | |
| | `resolutionNote?`, `createdAt` | | |
| `ReportInput` | `targetType`, `targetId`, `reason`, `details` | | |

### 6.10 Relaciones (vista de persistencia sugerida para la API)

```mermaid
erDiagram
  USER ||--o| BODY_METRICS : tiene
  USER ||--o| NUTRITION_TARGETS : configura
  USER ||--o{ INGREDIENT : "posee (privados)"
  USER ||--o{ EXERCISE : "posee (privados)"
  USER ||--o{ RECIPE : crea
  FOOD_CATEGORY ||--o{ INGREDIENT : agrupa
  RECIPE ||--|{ RECIPE_LINE : contiene
  INGREDIENT ||--o{ RECIPE_LINE : "se usa en"
  USER ||--o{ MENU_SLOT : planifica
  RECIPE ||--o{ MENU_SLOT : "asignada a"
  MENU_SLOT ||--o{ MEAL_LOG : "se confirma"
  USER ||--o| ROUTINE : tiene
  ROUTINE ||--o{ ROUTINE_EXERCISE : contiene
  EXERCISE ||--o{ ROUTINE_EXERCISE : referencia
  ROUTINE_EXERCISE ||--o{ EXERCISE_LOG : "se confirma"
  USER ||--o{ EXTRA_WORKOUT : registra
  USER ||--o{ FOOD_LOG_ENTRY : registra
  USER ||--o{ BODY_SCAN : registra
  USER ||--o{ CONNECTION : "invita / recibe"
  USER ||--o{ SHARE : "comparte / recibe"
  USER ||--o{ PROPOSAL : propone
  USER ||--o{ REPORT : denuncia
```

Campos sólo de servidor (no viajan al cliente): `passwordHash`, `inviteCode` (sólo a su dueño), `userId` en tablas de registros, `reporterId` (no visible para el autor denunciado).

---

## 7. Errores

Todo repositorio (mock o HTTP) lanza `AppError(code, message)`. `message` es opcional y siempre apto para el usuario; si viene vacío se usa el mensaje por defecto. `errorMessage()` nunca muestra detalles técnicos.

| `code` | HTTP sugerido | Mensaje por defecto | ¿Reintenta React Query? |
|---|---|---|---|
| `invalid_credentials` | 401 (en `/auth/sign-in`) | Correo o contraseña incorrectos. | sí (mutación: no aplica) |
| `email_taken` | 409 (en `/auth/sign-up`) | Ya existe una cuenta con ese correo… | — |
| `unauthorized` | 401 | Tu sesión expiró… → **cierra sesión** | no |
| `forbidden` | 403 | No tienes permiso… | no |
| `not_found` | 404 | No encontramos lo que buscas… | no |
| `conflict` | 409 | Esta acción ya se realizó. | hasta 2 |
| `validation` | 400 / 422 | Revisa los datos ingresados. | hasta 2 |
| `rate_limited` | 429 | Demasiados intentos… | hasta 2 |
| `network` | sin respuesta / timeout | Sin conexión… | hasta 2 |
| `unknown` | 5xx u otro | Algo salió mal… | hasta 2 |

---

## 8. Límites y validaciones compartidas

Única fuente: [src/core/domain/limits.ts](../src/core/domain/limits.ts) y [src/core/domain/bodyMetrics.ts](../src/core/domain/bodyMetrics.ts). Los esquemas zod y los repositorios usan las mismas funciones.

| Regla | Valor | Error al exceder |
|---|---|---|
| Nombre (ingrediente, ejercicio, rutina, registro libre) | 2–60 caracteres | `validation` |
| Ingredientes + ejercicios propios por usuario | 300 | `rate_limited` |
| Propuestas pendientes por usuario | 5 | `rate_limited` |
| Registros de alimentación por día | 60 | `rate_limited` |
| Ejercicios por día en la pauta / extras por día | 25 / 25 | `rate_limited` |
| Exámenes InBody por usuario | 200 | `rate_limited` |
| Denuncias abiertas por usuario | 10 | `rate_limited` |
| Nota (extra, InBody) | ≤ 280 | `validation` |
| Detalle de denuncia | ≤ 500 | `validation` |
| Nota de resolución de denuncia | ≥ 5 caracteres | `validation` |
| Adjunto InBody | jpeg, png, heic, webp, pdf; 1 B – 10 MB | `validation` |
| Snack: gasto a reponer | 150–1500 kcal | `validation` |
| Fechas | `YYYY-MM-DD`; confirmaciones de entreno y InBody no futuras | `validation` |

---

## 9. Convenciones de la API REST (propuesta)

> **Propuesta a validar con el equipo backend.** Se deriva 1:1 de los contratos; los nombres de rutas pueden cambiar sin tocar pantallas, pero **los tipos de request/response y los códigos de error no**.

- Base: `https://api.<dominio>/v1` — sólo HTTPS.
- Autenticación: `Authorization: Bearer <accessToken>` en todo excepto `sign-in`, `sign-up`, `refresh`, `password-reset`.
- Formato: `Content-Type: application/json; charset=utf-8`. Fechas `YYYY-MM-DD`; fechas-hora ISO 8601 UTC.
- Prefijo `/me/...` = recursos del usuario autenticado (el dueño sale del token). Prefijo `/admin/...` = sólo rol admin.
- Respuestas exitosas sin cuerpo: `204 No Content`.
- Errores, siempre con este cuerpo:

```json
{ "error": { "code": "validation", "message": "La receta incluye un ingrediente que no está disponible." } }
```

- El cliente HTTP debe: ante `401` intentar **una vez** `POST /auth/refresh` y repetir; si falla, lanzar `unauthorized` (la app cierra sesión).

---

## 10. Funcionalidades: alcance, contrato y request/response

Para cada módulo: **alcance** (qué hace y qué no), **componentes** (pantalla → feature → hook), **contrato**, **endpoints** con request/response y **reglas/errores**.

### 10.1 Autenticación — `AuthRepository`

**Alcance:** ingreso, registro (siempre crea rol `client`), restaurar sesión, refrescar token, cerrar sesión, solicitar recuperación de contraseña. **Fuera de alcance hoy:** completar el cambio de contraseña (link del correo), verificación de correo, eliminación de cuenta, inicio con terceros.

**Componentes:** `(auth)/sign-in|sign-up|forgot-password` → `features/auth/components/*Form` → `AuthContext` (`useAuthActions`, `useAuthState`, `useCurrentUser`). Esquemas: `signInSchema`, `signUpSchema`, `passwordResetSchema`.

| Método | Endpoint | Request | Response | Errores |
|---|---|---|---|---|
| `signIn(email, password)` | `POST /auth/sign-in` | `{ "email": "cliente@lunchy.app", "password": "••••••••" }` | `200 AuthSession` | `invalid_credentials`, `rate_limited` |
| `signUp(input)` | `POST /auth/sign-up` | `{ "displayName": "Ana Torres", "email": "ana@correo.com", "password": "••••••••" }` | `201 AuthSession` | `email_taken`, `validation` |
| `me(accessToken)` | `GET /auth/me` (token en header) | — | `200 User` | `unauthorized` |
| `refresh(refreshToken)` | `POST /auth/refresh` | `{ "refreshToken": "…" }` | `200 AuthTokens` | `unauthorized` |
| `signOut(refreshToken)` | `POST /auth/sign-out` | `{ "refreshToken": "…" }` | `204` | (se ignora: best-effort) |
| `requestPasswordReset(email)` | `POST /auth/password-reset` | `{ "email": "…" }` | `202` **siempre** | — |

```json
// 200 AuthSession
{
  "user": { "id": "u-client", "email": "cliente@lunchy.app", "displayName": "Ana Torres", "role": "client" },
  "tokens": { "accessToken": "eyJ…", "refreshToken": "eyJ…" }
}
```

Reglas: correo normalizado (trim + minúsculas); contraseña ≥ 8 con letras y números (validar también en API); mismo error si el correo no existe o la clave falla; el refresh token debe ser revocable en servidor.

### 10.2 Datos personales y metas — `ProfileRepository` (sólo cliente)

**Alcance:** ver/editar peso, estatura, edad, peso objetivo, sexo y actividad; IMC y mensajes de salud (calculados en cliente); metas diarias manuales o estimadas. **Fuera de alcance hoy:** historial de peso (se cubre con InBody), exportar/borrar todos los datos de una vez.

**Componentes:** `(client)/personal-data` → `BodyMetricsForm`, `NutritionTargetsForm`, `BodyInsights`, `HealthInsights` → `useBodyMetrics`, `useUpdateBodyMetrics`, `useNutritionTargets`, `useUpdateNutritionTargets`, `useSetTargetsSource`.

| Método | Endpoint | Request | Response | Errores |
|---|---|---|---|---|
| `bodyMetrics()` | `GET /me/body-metrics` | — | `200 BodyMetrics` (todo `null` si nunca se registró) | `unauthorized`, `forbidden` |
| `updateBodyMetrics(input)` | `PUT /me/body-metrics` | `BodyMetricsInput` | `200 BodyMetrics` | `validation` |
| `nutritionTargets()` | `GET /me/nutrition-targets` | — | `200 NutritionTargetsSetting` | |
| `updateNutritionTargets(input)` | `PUT /me/nutrition-targets` | `NutritionTargets` | `200` setting con `source: "manual"` | `validation` |
| `setTargetsSource(source)` | `PUT /me/nutrition-targets/source` | `{ "source": "estimated" }` | `200 NutritionTargetsSetting` | `validation` (manual sin metas guardadas) |

```json
// PUT /me/body-metrics
{ "weightKg": 64.5, "heightCm": 165, "age": 32, "targetWeightKg": 60, "sex": "female", "activityLevel": "light" }
// 200
{ "weightKg": 64.5, "heightCm": 165, "age": 32, "targetWeightKg": 60, "sex": "female", "activityLevel": "light", "updatedAt": "2026-11-27T13:04:00Z" }

// GET /me/nutrition-targets → 200
{ "source": "manual", "manual": { "kcal": 1900, "protein": 110, "carbs": 210, "fat": 60 } }
```

Para borrar un dato se envía `null` en ese campo. Nunca se comparten con conexiones ni con el admin.

### 10.3 Catálogo oficial — `CatalogRepository` (lectura: todos; escritura: admin)

**Alcance:** CRUD de categorías, ingredientes y ejercicios oficiales (`ownerId: null`). El cliente lee el oficial **más lo suyo**; el admin sólo ve y edita el oficial. **Fuera de alcance hoy:** búsqueda/paginación en servidor, importación masiva.

**Componentes:** admin `(tabs)/ingredients|exercises`, `[entity]/[id]` → `EntityList`, `EntityForm`, `EntityFields` (definición declarativa en `features/catalog/fields.ts`) → `useEntityList`, `useEntity`, `useSaveEntity`, `useDeleteEntity`. Cliente: `useCategories`, `useIngredients`, `useExercises`, `IngredientPicker`, `ExercisePicker`.

Mismo patrón para `categories`, `ingredients` y `exercises` (`CrudRepository<T, Input>`):

| Método | Endpoint | Request | Response | Errores |
|---|---|---|---|---|
| `list()` | `GET /catalog/{entity}` | — | `200 T[]` (orden: categorías por `order`, resto por nombre) | `unauthorized` |
| `get(id)` | `GET /catalog/{entity}/{id}` | — | `200 T` | `not_found` (también si no es visible) |
| `create(input)` | `POST /catalog/{entity}` | `CategoryInput \| IngredientInput \| ExerciseInput` | `201 T` (`ownerId: null`) | `forbidden`, `validation` |
| `update(id, input)` | `PUT /catalog/{entity}/{id}` | ídem | `200 T` | `forbidden`, `not_found` (si es privado de un cliente), `validation` |
| `remove(id)` | `DELETE /catalog/{entity}/{id}` | — | `204` | `forbidden`, `not_found` |

```json
// POST /catalog/ingredients  (IngredientInput: nunca incluye ownerId)
{ "name": "Avena", "categoryId": "c-cereales", "kcal100": 389, "protein100": 16.9, "carbs100": 66.3, "fat100": 6.9 }

// POST /catalog/exercises  (ExerciseInput)
{ "name": "Sentadilla", "type": "strength", "met": 5, "primaryMuscles": ["quads", "glutes"], "secondaryMuscles": ["hamstrings", "core"] }

// CategoryInput
{ "name": "Cereales", "order": 3 }
```

### 10.4 Ingredientes y ejercicios propios — `PersonalCatalogRepository` (cliente)

**Alcance:** el cliente crea/edita/borra ingredientes propios y crea/borra ejercicios propios, sin moderación (sólo él los ve). **Fuera de alcance hoy:** editar un ejercicio propio (no existe `updateExercise`).

**Componentes:** `my-ingredients`, `ingredient-editor`, `exercise-editor` → `OwnIngredientList`, `OwnItemForm` → `useSaveOwnIngredient`, `useRemoveOwnIngredient`, `useCreateOwnExercise`, `useRemoveOwnExercise`.

| Método | Endpoint | Request | Response | Errores |
|---|---|---|---|---|
| `createIngredient(input)` | `POST /me/ingredients` | `IngredientInput` | `201 Ingredient` (`ownerId` = usuario) | `validation`, `rate_limited` (300) |
| `updateIngredient(id, input)` | `PUT /me/ingredients/{id}` | `IngredientInput` | `200 Ingredient` | `not_found` (ajeno), `validation` |
| `removeIngredient(id)` | `DELETE /me/ingredients/{id}` | — | `204` | `not_found`, `conflict` (“Se usa en N recetas…”) |
| `createExercise(input)` | `POST /me/exercises` | `ExerciseInput` | `201 Exercise` | `validation`, `rate_limited` |
| `removeExercise(id)` | `DELETE /me/exercises/{id}` | — | `204` | `not_found`, `conflict` (en rutina o historial de extras) |

### 10.5 Recetas — `RecipeRepository`

**Alcance:** listar por ámbito (`mine`, `catalog`, `shared`), ver detalle con nutrición calculada por el servidor y objetivos (`goals`), crear/editar en 4 pasos (Datos, Ingredientes, Pasos, Presentación), eliminar. El admin crea en el catálogo oficial. Una receta sólo usa ingredientes oficiales o propios de su dueño. **Fuera de alcance hoy:** imágenes, búsqueda/filtros en servidor, favoritos.

**Componentes:** `(tabs)/recipes`, `recipes/[id]`, `recipe-editor` (cliente y admin) → `RecipeBrowser`, `RecipeCard`, `RecipeDetail`, `RecipeEditorContext` + pasos → `useRecipes(scope)`, `useRecipe(id)`, `useSaveRecipe`, `useDeleteRecipe`. Esquemas: `recipeStepSchemas`.

| Método | Endpoint | Request | Response | Errores |
|---|---|---|---|---|
| `list(scope)` | `GET /recipes?scope=mine\|catalog\|shared` | — | `200 Recipe[]` (orden por título) | `unauthorized` |
| `get(id)` | `GET /recipes/{id}` | — | `200 Recipe` | `not_found` (si no es propia, oficial ni compartida) |
| `create(input)` | `POST /recipes` | `RecipeInput` | `201 Recipe` | `validation` (ingrediente no disponible) |
| `update(id, input)` | `PUT /recipes/{id}` | `RecipeInput` | `200 Recipe` | `not_found`, `forbidden` (ajena; admin sólo oficiales), `validation` |
| `remove(id)` | `DELETE /recipes/{id}` | — | `204` (retira también sus compartidos) | `not_found`, `forbidden` |

```json
// POST /recipes
{
  "title": "Bowl de avena y plátano",
  "description": "Desayuno rápido y saciante.",
  "servings": 2,
  "prepMinutes": 10,
  "ingredients": [ { "ingredientId": "i-avena", "grams": 80 }, { "ingredientId": "i-platano", "grams": 120 } ],
  "steps": ["Cocer la avena con agua.", "Agregar el plátano en rodajas."]
}
// 201 Recipe
{
  "id": "r-123", "ownerId": "u-client", "authorName": "Ana Torres",
  "title": "Bowl de avena y plátano", "description": "Desayuno rápido y saciante.",
  "servings": 2, "prepMinutes": 10,
  "ingredients": [ { "ingredientId": "i-avena", "grams": 80 }, { "ingredientId": "i-platano", "grams": 120 } ],
  "steps": ["Cocer la avena con agua.", "Agregar el plátano en rodajas."],
  "nutrition": { "kcal": 217, "protein": 7.4, "carbs": 40.2, "fat": 3.0,
                 "split": { "protein": 0.14, "carbs": 0.74, "fat": 0.12 }, "goals": ["high_carb", "low_fat"] },
  "ingredientNames": { "i-avena": "Avena", "i-platano": "Plátano" },
  "updatedAt": "2026-11-27T13:10:00Z"
}
```

Nutrición: factores de Atwater (proteína 4, carbos 4, grasa 9 kcal/g) sobre los gramos de cada línea, dividido por porciones (`evaluateRecipe`, función pura compartida app/API).

### 10.6 Menú semanal y avance — `MenuRepository` (cliente)

**Alcance:** ver los tiempos de comida de un día o de la semana (con receta, hora y nutrientes de 1 porción) y marcar cada comida del día como **hecha**, **“No la comí”** (`skipped`) o desmarcar; “Comí otra cosa” abre el registro de alimentos con ese `mealType`. Las comidas hechas suman al registro del día como entradas `menu`. **Fuera de alcance hoy:** **crear/editar/eliminar tiempos de comida del menú** (no hay contrato; los slots vienen sembrados en el mock) — ver sección 13.

**Componentes:** `(tabs)/menus` → `WeekMenu`, `DailyRequirementCard`; `(tabs)/index` → `TodayProvider`, `DayProgress`, `TodayMeals`, `MealTimeline` → `useDaySlots`, `useWeekSlots`, `useMealLogs`, `useSetMealStatus` (actualización optimista).

| Método | Endpoint | Request | Response | Errores |
|---|---|---|---|---|
| `slotsFor(weekday)` | `GET /me/menu/slots?weekday=3` | — | `200 MenuSlot[]` (orden por hora) | `forbidden` (admin) |
| `weekSlots()` | `GET /me/menu/slots` | — | `200 MenuSlot[]` (orden día, hora) | |
| `logsFor(date)` | `GET /me/menu/logs?date=2026-11-27` | — | `200 MealLog[]` | |
| `setMealStatus(slotId, date, status)` | `PUT /me/menu/logs/{slotId}/{date}` | `{ "status": "done" \| "skipped" \| null }` | `204` (`null` borra) | `not_found` (slot ajeno), `validation` |

```json
// MenuSlot
{ "id": "ms-1", "weekday": 4, "mealType": "lunch", "time": "13:30", "recipeId": "r-10",
  "recipeTitle": "Ensalada de quinoa", "reminder": true,
  "nutrients": { "kcal": 480, "protein": 18, "carbs": 62, "fat": 16 } }
```

### 10.7 Registro de alimentación — `FoodLogRepository` (cliente)

**Alcance:** ver el día (entradas + totales, incluyendo comidas del menú marcadas como hechas), agregar por ingrediente (gramos), por receta (porciones) o libre (nutrientes manuales), y eliminar entradas propias. **El servidor calcula los nutrientes** (salvo entrada libre) y los guarda como foto del momento. Índices frente a las metas efectivas y mensajes de salud se calculan en el cliente (`assessDay`).

**Componentes:** `log-food` → `AddFoodForm`; `(tabs)/index` → `FoodLogToday`, `DayNutritionCard`, `FoodEntryList`, `GoalBadges`, `HealthInsights` → `useFoodDay`, `useAddFood`, `useRemoveFood`. Esquemas: `ingredientEntrySchema`, `recipeEntrySchema`, `customEntrySchema`.

| Método | Endpoint | Request | Response | Errores |
|---|---|---|---|---|
| `day(date)` | `GET /me/food-log/{date}` | — | `200 FoodDay` | `validation` (fecha) |
| `add(date, input)` | `POST /me/food-log/{date}/entries` | `FoodLogInput` | `201 FoodLogEntry` | `validation`, `rate_limited` (60/día) |
| `remove(entryId)` | `DELETE /me/food-log/entries/{entryId}` | — | `204` | `not_found` |

```json
// Variantes de FoodLogInput
{ "kind": "ingredient", "mealType": "breakfast", "ingredientId": "i-avena", "grams": 60 }
{ "kind": "recipe", "mealType": "lunch", "recipeId": "r-10", "servings": 1.5 }
{ "kind": "custom", "mealType": "afternoon_snack", "name": "Barra de cereal", "kcal": 120, "protein": 2, "carbs": 20, "fat": 3.5 }

// 200 FoodDay
{
  "date": "2026-11-27",
  "entries": [
    { "id": "menu-ms-1", "date": "2026-11-27", "mealType": "lunch", "source": "menu", "label": "Ensalada de quinoa",
      "quantity": "1 porción", "removable": false, "kcal": 480, "protein": 18, "carbs": 62, "fat": 16 },
    { "id": "fl-9", "date": "2026-11-27", "mealType": "breakfast", "source": "ingredient", "label": "Avena",
      "quantity": "60 g", "removable": true, "kcal": 233, "protein": 10.1, "carbs": 39.8, "fat": 4.1 }
  ],
  "totals": { "kcal": 713, "protein": 28.1, "carbs": 101.8, "fat": 20.1 }
}
```

Reglas: el ingrediente debe ser oficial o propio; la receta, propia, oficial o compartida con el usuario; las entradas `menu` no se eliminan desde aquí.

### 10.8 Snack sugerido — `SnackRepository` (cliente)

**Alcance:** si el gasto de los ejercicios **extra** del día es ≥ 150 kcal, se piden hasta 2 combinaciones del catálogo oficial escaladas al gasto (entre 0,5× y 2× la porción base, gramos redondeados a 5). Registrarlo envía cada ítem como `FoodLogInput` de tipo `ingredient` (el servidor recalcula). **Pendiente conocido:** no descuenta snacks ya registrados después del extra.

**Componentes:** `ExtraSnackCard` → `useExtraEnergy`, `useSnackSuggestions`, `useLogSnack`.

| Método | Endpoint | Request | Response | Errores |
|---|---|---|---|---|
| `suggest(extraKcal)` | `GET /me/snack-suggestions?kcal=320` | — | `200 SnackSuggestion[]` | `validation` (fuera de 150–1500) |

```json
[ { "id": "snk-yogur-fruta", "title": "Yogur con fruta",
    "items": [ { "ingredientId": "i-yogur", "name": "Yogur natural", "grams": 200 }, { "ingredientId": "i-platano", "name": "Plátano", "grams": 120 } ],
    "nutrients": { "kcal": 230, "protein": 8.6, "carbs": 36.1, "fat": 6.6 } } ]
```

### 10.9 Entrenamiento — `RoutineRepository` (cliente)

**Alcance:** una pauta semanal propia (crear con nombre), agregar/quitar ejercicios por día con series y repeticiones **o** duración, y descanso; confirmar ejercicios hechos por fecha (uno a uno o “completar todo”); registrar ejercicios extra del día con intensidad; ver rutinas compartidas (sólo lectura). Resumen por día (kcal, minutos, series, músculos) calculado en el cliente (`summarizeWorkout`). **Fuera de alcance hoy:** editar un ejercicio ya agregado (se quita y se agrega), renombrar/eliminar la rutina, **crear/editar metas de rutina** (`goals` sólo se muestran), copiar una rutina compartida.

**Componentes:** `(tabs)/training`, `routines/[id]`, `routine-exercise`, `extra-workout` → `TrainingOverview`, `RoutineWeek`, `DayExerciseList`, `ExerciseEntryForm`, `ExtraWorkoutsToday`, `WorkoutSummaryCard`, `TodayWorkoutCard`, `CompleteDayButton` → `useRoutines`, `useRoutine`, `useExerciseLogs`, `useSetExercisesDone` (optimista), `useExerciseTracking`, `useCreateRoutine`, `useAddRoutineExercise`, `useRemoveRoutineExercise`, `useExtraWorkouts`, `useAddExtraWorkout`, `useRemoveExtraWorkout`.

| Método | Endpoint | Request | Response | Errores |
|---|---|---|---|---|
| `list()` | `GET /me/routines` | — | `200 Routine[]` (0 o 1) | `forbidden` (admin) |
| `get(id)` | `GET /routines/{id}` | — | `200 Routine` | `not_found` (ni propia ni compartida) |
| `create(name)` | `POST /me/routines` | `{ "name": "Fuerza 3 días" }` | `201 Routine` | `validation`, `conflict` (ya tiene una) |
| `addExercise(routineId, input)` | `POST /me/routines/{id}/exercises` | `RoutineExerciseInput` | `200 Routine` | `not_found`, `validation`, `rate_limited` (25/día) |
| `removeExercise(routineId, rxId)` | `DELETE /me/routines/{id}/exercises/{rxId}` | — | `200 Routine` (borra sus confirmaciones) | `not_found` |
| `logsFor(date)` | `GET /me/exercise-logs?date=2026-11-27` | — | `200 ExerciseLog[]` | `validation` |
| `setExercisesDone(routineId, date, ids, done)` | `PUT /me/routines/{id}/logs/{date}` | `{ "routineExerciseIds": ["rx-1","rx-2"], "done": true }` | `204` | `validation` (fecha futura, ids de otro día, 0 o > 25 ids), `not_found` |
| `extrasFor(date)` | `GET /me/extra-workouts?date=2026-11-27` | — | `200 ExtraWorkout[]` | |
| `addExtra(input)` | `POST /me/extra-workouts` | `ExtraWorkoutInput` | `201 ExtraWorkout` | `validation`, `rate_limited` |
| `removeExtra(id)` | `DELETE /me/extra-workouts/{id}` | — | `204` | `not_found` |

```json
// POST /me/routines/{id}/exercises  (por repeticiones)
{ "exerciseId": "e-sentadilla", "weekday": 1, "sets": 4, "reps": 10, "restSec": 90 }
// (por tiempo)
{ "exerciseId": "e-plancha", "weekday": 1, "sets": 3, "durationSec": 45, "restSec": 30 }

// POST /me/extra-workouts
{ "date": "2026-11-27", "exerciseId": "e-trote", "sets": 1, "durationSec": 1800, "intensity": "moderate", "note": "Trote en el parque" }
// 201
{ "id": "xw-4", "date": "2026-11-27", "exerciseId": "e-trote", "exerciseName": "Trote", "sets": 1, "durationSec": 1800,
  "profile": { "type": "cardio", "met": 7, "primaryMuscles": ["quads", "calves"], "secondaryMuscles": ["glutes"] },
  "intensity": "moderate", "note": "Trote en el parque", "createdAt": "2026-11-27T19:02:00Z" }
```

Reglas: el servidor normaliza el volumen (guarda sólo `reps` **o** `durationSec`); `weekdays` se recalcula desde los ejercicios; `profile` se resuelve al leer (refleja cambios del catálogo; si el ejercicio se borró, perfil neutro).

### 10.10 Análisis InBody — `BodyScanRepository` (cliente)

**Alcance:** registrar exámenes de composición corporal (sólo peso obligatorio) con nota y adjunto opcional (imagen o PDF ≤ 10 MB), ver historial, cambios vs. anterior y vs. primero, evolución y mensajes de salud (`compareScans`, `assessScans` en cliente), eliminar. **Fuera de alcance hoy:** lectura automática del informe (OCR/IA, requiere backend), editar un examen.

**Componentes:** `body-scans`, `new-body-scan` → `ScanForm`, `ScanHistory`, `ScanProgress`, `pickScanFile` → `useBodyScans`, `useCreateBodyScan`, `useRemoveBodyScan`. Esquema: `bodyScanSchema`.

| Método | Endpoint | Request | Response | Errores |
|---|---|---|---|---|
| `list()` | `GET /me/body-scans` | — | `200 BodyScan[]` (más reciente primero) | |
| `create(input)` | `POST /me/body-scans` | `BodyScanInput` (ver adjunto abajo) | `201 BodyScan` | `validation`, `rate_limited` (200) |
| `remove(id)` | `DELETE /me/body-scans/{id}` | — | `204` (borra también el archivo) | `not_found` |

```json
// POST /me/body-scans
{ "date": "2026-11-20", "weightKg": 64.2, "bodyFatPct": 27.5, "muscleMassKg": 25.1, "visceralFat": 6, "bodyAge": 30,
  "note": "Control mensual", "attachment": { "name": "inbody-nov.pdf", "mimeType": "application/pdf", "sizeBytes": 482113, "uri": "<ver nota>" } }
```

**Adjunto con la API (decisión pendiente):** hoy `uri` es local. Propuesta recomendada: dos pasos — `POST /me/body-scans/attachments` (`{ name, mimeType, sizeBytes }` → `{ uploadUrl, attachmentId }` firmada y de corta duración), subir el archivo y luego crear el examen con `attachmentId`; al leer, `attachment.uri` es una URL firmada temporal. Almacenamiento privado y cifrado. Alternativa: `multipart/form-data` en un solo `POST` (más simple, peor para archivos grandes y reintentos).

### 10.11 Comunidad — `SocialRepository` (cliente)

**Alcance:** código de invitación propio (ver y regenerar), invitar por código, aceptar/rechazar invitaciones, listar conexiones, eliminar conexión (retira lo compartido entre ambos; se conservan copias guardadas), compartir recetas o rutinas **propias** con conexiones **aceptadas**, ver lo compartido conmigo y guardar una copia de una receta (duplica los ingredientes privados del autor para quien copia). **Fuera de alcance hoy:** dejar de compartir un ítem puntual, copiar rutinas, búsqueda de usuarios (sólo por código, a propósito).

**Componentes:** `(tabs)/community` → `CommunityView`, `InviteCodeCard`, `InviteCodeForm`, `ConnectionRow`, `SharedItemCard`, `ShareSheet` → `useInviteCode`, `useRegenerateInviteCode`, `useConnections`, `useSharedWithMe`, `useSendInvitation`, `useRespondInvitation`, `useRemoveConnection`, `useShare`, `useSaveCopy`.

| Método | Endpoint | Request | Response | Errores |
|---|---|---|---|---|
| `inviteCode()` | `GET /me/invite-code` | — | `200 { "code": "LUN-7K2Q-M9" }` | |
| `regenerateInviteCode()` | `POST /me/invite-code` | — | `200 { "code": "…" }` | |
| `sendInvitation(code)` | `POST /connections` | `{ "code": "LUN-C4M1-LA" }` | `201 Connection` | `not_found` (inválido o propio, mismo mensaje), `conflict` |
| `connections(status)` | `GET /connections?status=pending\|accepted` | — | `200 Connection[]` | |
| `accept(id)` | `POST /connections/{id}/accept` | — | `204` | `not_found`, `forbidden` (no es el invitado o no está pendiente) |
| `reject(id)` | `POST /connections/{id}/reject` | — | `204` | ídem |
| `remove(id)` | `DELETE /connections/{id}` | — | `204` | `not_found` |
| `sharedWithMe()` | `GET /shared-with-me` | — | `200 SharedItem[]` (más reciente primero) | |
| `share(type, id, connectionIds)` | `POST /shares` | `{ "resourceType": "recipe", "resourceId": "r-123", "connectionIds": ["cn-1","cn-2"] }` | `204` (ignora duplicados) | `forbidden` (no es propio / conexión no aceptada) |
| `saveCopy(sharedItemId)` | `POST /shared-with-me/{id}/copy` | — | `201 { "recipeId": "r-456" }` | `not_found` (no es receta o no es para mí) |

```json
// Connection
{ "id": "cn-1", "other": { "id": "u-camila", "displayName": "Camila Rojas" }, "status": "pending", "direction": "incoming" }
// SharedItem
{ "id": "sh-7", "from": { "id": "u-diego", "displayName": "Diego Muñoz" }, "resourceType": "routine", "resourceId": "rt-3",
  "title": "Full body principiante", "createdAt": "2026-11-25T10:00:00Z" }
```

Nunca se comparten datos de salud. El contrato TS devuelve `string` en `inviteCode`/`saveCopy`; el cliente HTTP desenvuelve `code`/`recipeId`.

### 10.12 Propuestas al catálogo — `ProposalRepository`

**Alcance:** el cliente propone ingredientes o ejercicios con el mismo formulario del catálogo y ve el estado de los suyos; el admin revisa pendientes, puede **editar** los datos y aprobar (crea el registro oficial con lo editado) o rechazar con nota. **Fuera de alcance hoy:** proponer recetas o categorías, retirar una propuesta.

**Componentes:** cliente `propose`, `proposals`, `profile` → `ProposalForm`, `MyProposalList`; admin `(tabs)/proposals` → `ProposalReviewQueue`, `ProposalReviewCard` → `useMyProposals`, `useProposals(status)`, `useCreateProposal`, `useReviewProposal`.

| Método | Endpoint | Request | Response | Errores |
|---|---|---|---|---|
| `create(input)` | `POST /proposals` | `ProposalInput` | `201 Proposal` | `validation`, `rate_limited` (5 pendientes) |
| `mine()` | `GET /me/proposals` | — | `200 Proposal[]` | |
| `list(status)` | `GET /admin/proposals?status=pending` | — | `200 Proposal[]` (más antigua primero) | `forbidden` |
| `approve(id, payload)` | `POST /admin/proposals/{id}/approve` | `{ "payload": { … } }` | `204` | `not_found`, `conflict` (ya revisada), `validation` |
| `reject(id, note)` | `POST /admin/proposals/{id}/reject` | `{ "note": "Ya existe en el catálogo." }` | `204` | `not_found`, `conflict` |

```json
// POST /proposals (ingrediente)
{ "type": "ingredient", "payload": { "name": "Quinoa cocida", "categoryId": "c-cereales", "kcal100": 120, "protein100": 4.4, "carbs100": 21.3, "fat100": 1.9 } }
// POST /proposals (ejercicio)
{ "type": "exercise", "payload": { "name": "Remo con banda", "type": "strength", "met": "", "primaryMuscles": ["back"], "secondaryMuscles": ["biceps"] } }
```

El servidor convierte el `payload` (texto/números) a la forma del catálogo y lo valida antes de guardar y al aprobar.

### 10.13 Denuncias — `ReportRepository`

**Alcance:** el cliente denuncia recetas o rutinas **ajenas que le compartieron** (motivo + detalle); el admin lista por estado y resuelve: `dismiss` (descartar) o `remove_content` (retira todos los compartidos del recurso y cierra las demás denuncias abiertas sobre lo mismo). El autor no ve quién denunció. **Fuera de alcance hoy:** notificar al denunciante/autor, sanciones a cuentas, ver el contenido completo denunciado desde el panel admin (ver sección 13).

**Componentes:** cliente `report` → `ReportButton`, `ReportForm`; admin `(tabs)/reports` → `ReportQueue`, `ReportReviewCard` → `useCreateReport`, `useReports(status)`, `useResolveReport`.

| Método | Endpoint | Request | Response | Errores |
|---|---|---|---|---|
| `create(input)` | `POST /reports` | `ReportInput` | `201` (sin cuerpo útil) | `not_found` (no visible o propio), `conflict` (duplicado abierto), `rate_limited` (10), `validation` |
| `list(status)` | `GET /admin/reports?status=open\|dismissed\|actioned` | — | `200 Report[]` | `forbidden` |
| `resolve(id, resolution)` | `POST /admin/reports/{id}/resolution` | `{ "action": "remove_content", "note": "Información de salud engañosa." }` | `204` | `not_found`, `conflict` (ya resuelta), `validation` (nota < 5) |

```json
// POST /reports
{ "targetType": "recipe", "targetId": "r-77", "reason": "misleading_health", "details": "Promete bajar 5 kg en una semana." }
```

### 10.14 Recordatorios (local, sin servicio) — `ReminderScheduler`

**Alcance:** notificaciones **locales** y opt-in (todo parte apagado): comidas del menú con `reminder: true` (a la hora o 10/30 min antes) y entreno en los días de la rutina a una hora elegida. El permiso se pide al activar una opción; si está bloqueado, se ofrece ir a Ajustes. Textos genéricos (se ven en la pantalla bloqueada). Configuración por usuario en el dispositivo; se cancelan todas al cerrar sesión. En web no hace nada. **Fuera de alcance hoy:** push remotas (requieren development build y backend).

**Componentes:** `reminders` → `ReminderSettingsView` → `useReminderSettings`, `useSaveReminderSettings`, `useNotificationPermission`, `useRequestNotificationPermission`, `useReminderSync` (función pura `buildReminders`).

Contrato (`core/notifications/contracts.ts`): `permission()`, `requestPermission()`, `replaceAll(reminders)`, `cancelAll()`.

```json
// Preferencias guardadas en lunchy.reminders.<userId> (validadas con zod al leer)
{ "meals": true, "mealLeadMinutes": 10, "workout": true, "workoutTime": "18:00" }
```

### 10.15 Información pública y tema (local, sin servicio)

- **Info** (`info/[page]`): `faq`, `about`, `privacy`, `terms` definidos en `features/info/content.ts`; el parámetro de ruta se valida contra la lista (`getInfoPage`). Textos legales en **borrador** (requieren revisión legal Ley 19.628 / 21.719).
- **Tema**: `system | light | dark` en `ThemeProvider`, persistido con `themePreferenceStore` (validado al leer) y aplicado a controles nativos con `Appearance.setColorScheme`.

---

## 11. Cálculos de dominio (sin servicio)

Funciones puras en `core/domain/` que se ejecutan en el cliente; la API debe usar **las mismas** cuando calcule del lado del servidor. Factores **pendientes de validación profesional**.

| Cálculo | Archivo | Fórmula / regla |
|---|---|---|
| Nutrición de receta | `nutrition.ts` → `evaluateRecipe` | Atwater 4/4/9; por porción; `goals` por % de kcal (low_carb < 26 %, high_carb ≥ 55 %, high_protein ≥ 25 %, low_protein < 10 %, low_fat ≤ 20 %, high_fat ≥ 40 %) |
| Nutrientes de un ingrediente | `nutrition.ts` → `nutrientsOf` | valor100 × gramos / 100 |
| Metas por defecto | `nutrition.ts` → `DEFAULT_TARGETS` | 2000 kcal, 100 g P, 250 g C, 65 g G |
| Gasto basal | `energy.ts` → `basalKcal` | Mifflin-St Jeor: 10·kg + 6,25·cm − 5·edad + (5 hombre / −161 mujer / −78 sin especificar) |
| Requerimiento del día | `energy.ts` → `dailyRequirement` | basal × actividad (1,2 / 1,375 / 1,55 / 1,725) + kcal del entreno planificado; proteína g/kg (1,2–1,8), grasas 27,5 %, resto carbohidratos |
| Gasto de un ejercicio | `energy.ts` → `exerciseKcal` | MET × intensidad × 3,5 × kg / 200 × minutos; duración = series × (reps × 3 s o duración) + descansos |
| Metas efectivas | `features/energy/hooks.ts` → `useDayPlan` | manuales si `source = manual`; si no, requerimiento del día; si faltan datos, `DEFAULT_TARGETS` |
| IMC | `bodyMetrics.ts` → `bodyMassIndex` | kg / m², 1 decimal |
| Mensajes de salud | `health.ts` | `assessDay`, `assessBalance`, `assessBodyMetrics`, `assessScans`: tono `positive` o `care` (nunca `danger`) |
| Snacks | `snacks.ts` → `suggestSnacks` | umbral 150 kcal; escala 0,5×–2×; menor distorsión primero; máx. 2 |

---

## 12. Caché (React Query): claves e invalidaciones

Claves sólo desde [src/core/queryKeys.ts](../src/core/queryKeys.ts). `staleTime` 30 s. Cerrar sesión ejecuta `queryClient.clear()`.

| Mutación | Efecto en caché |
|---|---|
| Datos corporales / metas / origen de metas | `setQueryData(profile.bodyMetrics \| profile.targets)` con la respuesta |
| Agregar / quitar alimento | invalida `foodLog.day(date)` |
| Marcar comida | optimista en `menus.logs(date)`; al terminar invalida `menus.logs(date)` y `foodLog.day(date)` |
| Confirmar ejercicios | optimista en `routines.logs(date)`; invalida `routines.logs(date)` |
| Rutina, ejercicios de pauta, extras | invalida `routines.all` |
| Guardar / eliminar receta | invalida `recipes.all` y `menus.all` |
| Ingrediente propio | invalida `catalog.ingredients` (+ `recipes.all` al guardar) |
| Ejercicio propio | invalida `catalog.exercises` |
| CRUD admin de catálogo | invalida la clave de la entidad |
| Crear / revisar propuesta | invalida `proposals.all` (+ `['catalog']` al revisar) |
| Resolver denuncia | invalida `reports.all` y `social.all` |
| Cualquier acción social | invalida `social.all` y `recipes.all` |
| Regenerar código | `setQueryData(social.inviteCode)` |
| Examen InBody | invalida `bodyScans` |

---

## 13. Brechas de alcance y decisiones pendientes

### Detectadas al documentar (requieren decisión)

| # | Brecha | Impacto | Propuesta recomendada |
|---|---|---|---|
| B1 | **No existe contrato para crear/editar/eliminar tiempos del menú semanal** (`MenuRepository` sólo lee y confirma). | El usuario no puede planificar su menú desde la app; hoy sólo funciona con datos sembrados. | Agregar `createSlot(input)`, `updateSlot(id, input)`, `removeSlot(id)` con `MenuSlotInput = { weekday, mealType, time, recipeId, reminder }`, receta legible por el usuario y cuota por día. |
| B2 | **Metas de rutina (`goals`) sólo de lectura.** | Se muestran pero no se pueden crear. | `addGoal` / `removeGoal` en `RoutineRepository`, o quitar `goals` del alcance v1. |
| B3 | **`recipes.create/update` no revalida título, porciones, minutos, pasos ni descripción** en el repositorio (sólo los ingredientes). | Incumple “validar dos veces”; la API podría guardar datos fuera de rango. | Mover los rangos de `recipeStepSchemas` a `limits.ts` (`RECIPE_LIMITS`) y validarlos en repositorio/API; agregar cuota de recetas propias. |
| B4 | **Categorías del catálogo sin validación de servidor** (`crud` de categorías no tiene `validate`). | El admin podría guardar nombres vacíos u `order` inválido. | `validate` con `isValidName` y `order` entero ≥ 0. |
| B5 | **El admin no puede leer el contenido denunciado** (`recipes.get` / `routines.get` no permiten admin sobre contenido de clientes). | Modera sólo con el título y el detalle de la denuncia. | Endpoint `GET /admin/reports/{id}/target` que devuelva el contenido sólo mientras haya una denuncia abierta. |
| B6 | **Adjunto InBody con la API** (subida firmada vs. multipart). | Seguridad y costo de almacenamiento. | Subida en dos pasos con URL firmada (sección 10.10). |
| B7 | **No hay edición de ejercicio propio** ni edición de un ejercicio dentro de la pauta. | El usuario debe borrar y volver a crear. | Confirmar si entra en v1 (`updateExercise`, `updateRoutineExercise`). |

### Pendientes ya conocidos (de CLAUDE.md)

- Implementar `createHttpRepositories()` (HTTPS, refresh de token, mapeo de errores HTTP → `AppError`).
- Textos legales en borrador; definir canal de contacto oficial.
- Eliminación de cuenta y exportación de datos desde la app (derechos del titular).
- Validar con un profesional los factores de `energy.ts` y los umbrales de `health.ts`.
- El snack sugerido no descuenta snacks registrados después del extra.
- InBody: lectura automática (OCR/IA) requiere backend.
- Web: `web.output: "server"` no monta la app en el HTML exportado.
- Push remotas requieren development build.
- Eliminar el directorio raíz `app/` de plantilla (no se usa; `src/app` tiene prioridad).

@AGENTS.md

# Lunchy — lineamientos del proyecto

App móvil (iOS, Android y web) de **Brams Tech** para planificar alimentación y entrenamiento: recetas con cálculo nutricional, menú semanal con avance diario, rutinas, comunidad (compartir con conexiones) y propuestas al catálogo. Expo SDK 58 + Expo Router (typed routes), React 19, TypeScript estricto, TanStack Query y zod. Interfaz y comentarios en **español**.

**Fase actual: front con repositorios simulados.** La API REST llegará después y debe poder conectarse sin tocar pantallas: sólo se reemplaza `createMockRepositories()` por `createHttpRepositories()` en [src/app/_layout.tsx](src/app/_layout.tsx).

Prioridades en cada cambio, en este orden: **seguridad → corrección → accesibilidad/diseño → simplicidad**.

<!-- bazinga: lineamientos permanentes para pedidos de mejora, para no tener que repetirlos en cada solicitud. -->
## Steerings: cómo abordar solicitudes de mejora

Aplican a todo pedido de mejora o funcionalidad nueva (listas de puntos, cambios de comportamiento):

1. **Analizar antes de tocar.** Por cada punto, revisar lo que existe hoy (tipos, contratos, mock, hooks, pantallas) y lo que se pide. Entregar un análisis con tres partes: **qué existe**, **qué se va a corregir/agregar** y **por qué** (impacto en seguridad, datos, UX).
2. **No cambiar sin certeza.** Si un punto es ambiguo o implica una decisión de producto (fórmulas, datos sensibles nuevos, cambios de contrato), preguntar primero **con ejemplos concretos y propuestas** (opción recomendada + alternativas y sus costos) para que se pueda decidir rápido. Sólo implementar lo que esté claro o ya decidido.
3. **Marcar cada cambio** con un comentario de propósito que incluya la palabra clave `bazinga`, en el lenguaje del archivo (`// bazinga: …`, `{/* bazinga: … */}`, `<!-- bazinga: … -->`). El comentario explica *para qué* es el cambio, no *qué* hace la línea. Revisión expedita con `grep -rn bazinga src`.
4. Al terminar, resumir los cambios por punto (archivos tocados) y las decisiones pendientes.

## Arquitectura

```
src/
  app/        Rutas (Expo Router). Pantallas delgadas: componen features, sin lógica de negocio.
  core/       Dominio y datos. No importa de features/ ni de shared/ui.
    domain/       Tipos, errores (AppError) y reglas puras (nutrición, límites).
    repositories/ contracts.ts (interfaces) + mock/ (implementación simulada).
    storage/      Persistencia local (tokens, preferencias).
    queryKeys.ts  Claves de caché centralizadas.
  features/   Un módulo por funcionalidad: components/, hooks.ts, schemas.ts, tipos propios.
  shared/     Reutilizable y sin dominio: ui/ (design system), theme/, hooks/, lib/.
```

Dependencias permitidas: `app → features → core/shared`. Una feature no importa componentes internos de otra salvo hooks/contexts públicos (p. ej. `features/auth/AuthContext`).

### Principios SOLID aplicados (mantenerlos)

- **S — Responsabilidad única:** pantallas componen; hooks (`features/*/hooks.ts`) orquestan React Query; repositorios acceden a datos; `domain/` calcula. Estado y acciones de auth van en contextos separados.
- **O — Abierto/cerrado:** extender con datos, no con `if`s. Ejemplos: registro de íconos en `shared/ui/Icon.tsx`, secciones del menú lateral en `features/menu/sections.ts`, páginas informativas en `features/info/content.ts` con un renderizador por tipo.
- **L — Sustitución:** toda implementación de un contrato (mock, HTTP, test) se comporta igual: mismos tipos y siempre lanza `AppError` con el `code` correcto.
- **I — Segregación de interfaces:** contratos pequeños por dominio (`Readable`, `Writable`, `AuthRepository`, `ProfileRepository`…). Los contextos exponen sólo lo que el consumidor necesita (`useTheme` vs `useThemePreference`, `useAuthState` vs `useAuthActions`).
- **D — Inversión de dependencias:** las pantallas dependen de `contracts.ts` vía `useRepositories()`, nunca de `mock/`. Las dependencias concretas (repositorios, `tokenStore`, `themePreferenceStore`) se inyectan sólo en el layout raíz.

## Seguridad (obligatorio)

- **La autorización real está en la API.** `Stack.Protected` por rol es sólo experiencia de usuario. Los repositorios mock replican el middleware con `guard.requireClient()/requireAdmin()`; todo método nuevo debe llamar al guard.
- **El dueño sale del token, nunca de un parámetro.** Los contratos de "mis datos" no reciben `userId` (ver `ProfileRepository`). Evita IDOR.
- **Tokens:** sólo en `expo-secure-store` con `WHEN_UNLOCKED_THIS_DEVICE_ONLY`. En web, sólo en memoria. **Nunca** tokens ni datos personales en `localStorage`/AsyncStorage/logs. `localStorage` sólo para preferencias de interfaz no sensibles (tema).
- **Cerrar sesión** revoca en servidor (best-effort), borra tokens y ejecuta `queryClient.clear()` para no dejar datos en caché. Cualquier respuesta `unauthorized` termina la sesión automáticamente.
- **No revelar información:** mismo error para correo inexistente o contraseña incorrecta; `requestPasswordReset` siempre resuelve. `errorMessage()` nunca muestra detalles técnicos.
- **Validar dos veces:** esquemas zod en el formulario y validación de nuevo en el repositorio/API (p. ej. `BODY_LIMITS`). El cliente nunca es la única barrera.
- **Entradas no confiables:** parámetros de ruta/deep links se validan contra listas permitidas (ver `getInfoPage`). Valores leídos de almacenamiento se validan antes de usarse.
- **Datos sensibles (salud: peso, estatura, edad):** opcionales, minimizados (edad en vez de fecha de nacimiento), visibles sólo para su dueño, con opción de borrarlos, nunca compartidos con conexiones.
- **Límites de abuso:** cuotas por usuario responden `rate_limited` (propuestas pendientes, ítems propios, registros por día, denuncias abiertas). Viven en `core/domain/limits.ts`.
- **Reglas compartidas:** rangos y validaciones en `core/domain/limits.ts` / `bodyMetrics.ts`; los esquemas zod y los repositorios usan las mismas funciones.
- **Contenido privado sin moderación:** ingredientes y ejercicios con `ownerId` de un cliente sólo los ve su dueño. El admin sólo edita el catálogo oficial (`ownerId: null`). Al copiar una receta compartida, sus ingredientes privados se duplican para quien copia. `Recipe.ingredientNames` expone sólo los nombres usados por esa receta.
- **Nutrientes calculados en el servidor:** el registro de alimentos sólo envía id + cantidad; los macros los calcula el repositorio/API (salvo la entrada libre). Se guardan como foto del momento.
- **Denuncias:** sólo sobre contenido ajeno que el usuario realmente puede ver; sin duplicados abiertos; el autor no ve quién denunció. `remove_content` retira todos los compartidos del recurso.
- **Adjuntos (InBody):** lista permitida de tipos (imágenes y PDF) y máximo 10 MB, validados al elegir y en el repositorio. Con la API: almacenamiento privado cifrado y URLs firmadas de corta duración.
- **Notificaciones:** locales y opt-in (todo parte apagado); el permiso se pide al activar una opción, con salida a Ajustes si está bloqueado. Los textos no incluyen datos de salud (se ven en la pantalla bloqueada). Se cancelan todas al cerrar sesión. Configuración por usuario en el dispositivo.
- **Contraseñas:** mínimo 8 caracteres con letras y números; la API guardará hashes argon2. Las credenciales demo sólo se muestran bajo `__DEV__`.
- Errores de permisos (`unauthorized`, `forbidden`, `not_found`) no se reintentan en React Query.
- No agregar dependencias sin revisar que sean mantenidas y compatibles con el SDK (`npx expo install`).

## Diseño y UX

- **Única fuente visual:** `shared/theme/tokens.ts` (colores claro/oscuro, `spacing`, `radius`, `typography`). Prohibido hardcodear colores, tamaños o espaciados; usar `useTheme()`.
- El color comunica significado: `accent` = acción/cumplido, `danger` = destructivo o error, `care` = acompañamiento (cálido); `protein`/`carbs`/`fat` reservados para macros.
- **Mensajes de salud** (`core/domain/health.ts`, una regla por índice): índice bueno → `positive` con aliento para seguir; índice fuera de rango → `care` empático, centrado en el autocuidado, sin culpa ni alarma, sugiriendo apoyo profesional cuando corresponde. Nunca usar `danger` para esto. Se muestran con `HealthInsights`, que incluye el aviso de que son referencias y no diagnósticos.
- **Tema:** preferencia `system | light | dark` en `ThemeProvider`, persistida en el dispositivo y aplicada también a controles nativos (`Appearance.setColorScheme`). Todo componente debe verse bien en ambos modos.
- **Componentes base** en `shared/ui` (`Screen`, `Card`, `Button`, `TextField`, `ListItem`, `ChipGroup`, `QueryState`, `EmptyState`, `ConfirmAction`…). Reutilizar antes de crear; si se crea uno nuevo, exportarlo en `shared/ui/index.ts`.
- **Accesibilidad:** objetivos táctiles ≥ `minTouchSize` (44); `accessibilityRole`/`accessibilityLabel` en todo elemento interactivo (`IconButton` lo exige); `accessibilityRole="header"` en títulos de sección; errores con `accessibilityLiveRegion`.
- **Estados de datos** con `QueryState` (carga, error con reintento, vacío con acción). Ninguna pantalla queda en blanco.
- **Acciones destructivas** con `ConfirmAction` (funciona igual en iOS, Android y web; no usar `Alert`).
- Íconos sólo desde el registro de `Icon.tsx` (SF Symbols en iOS, Material Symbols en Android/web).
- Textos breves, en español neutro, explicando qué pasó y cómo resolverlo.

## Navegación

- Raíz: `Stack` con guardas por rol → `(auth)`, `(client)`, `admin`, y `info/[page]` público (políticas, quiénes somos, FAQ; accesible con o sin sesión).
- Cada rol: `Stack` → `(drawer)` (menú lateral `AppDrawer`) → `(tabs)`. Las pantallas de detalle, perfil, datos personales y modales se apilan sobre el drawer.
- Menú lateral (`features/menu`): datos del usuario, secciones del rol, Información (FAQ, Quiénes somos — Brams Tech, Privacidad, Términos), selector de tema y cerrar sesión con confirmación. Para agregar una opción, editar `sections.ts`.
- Rutas tipadas: para rutas dinámicas usar la forma objeto o helpers tipados (`infoHref('faq')`).

## Funcionalidades del cliente

<!-- bazinga: funcionalidades de energía (requerimiento, gasto, balance, snack y confirmaciones). -->
- **Hoy:** balance de energía pauteado vs. real (`DayBalanceCard`), menú del día con confirmación por comida (hecha / "No la comí" / "Comí otra cosa"), registro de alimentación con índices frente a las metas efectivas y mensajes de salud, entreno de hoy con confirmación por ejercicio y snack sugerido tras ejercicio extra.
- **Menús:** requerimiento diario del día elegido (`DailyRequirementCard`): kcal y macros según datos personales, actividad cotidiana y entreno planificado.
- **Entreno:** pauta semanal fija editable por día + ejercicios extra (`ExtraWorkout`, con intensidad). Resumen por día: kcal estimadas, minutos, series y músculos trabajados.
- **Energía (`core/domain/energy.ts`):** TMB Mifflin-St Jeor × actividad cotidiana + entreno (MET × 3,5 × kg / 200 × min). Metas efectivas: manuales si `source = 'manual'`; si no, el cálculo del día; si faltan datos, `DEFAULT_TARGETS`. Ejercicios con `met` opcional (por defecto según tipo) y músculos de la lista cerrada `core/domain/muscles.ts`.
- **Menú lateral → Mi cuenta:** perfil, datos personales (peso, estatura, edad, peso objetivo, metas diarias, IMC), Análisis InBody (historial, cambios vs. anterior y vs. primero, evolución), Mis ingredientes, Recordatorios.
- **Denunciar:** en recetas y rutinas compartidas por otra persona. El admin modera en la pestaña Denuncias.

## Convenciones de datos

- Contratos en `core/repositories/contracts.ts`; tipos en `core/domain/types.ts`. Cambiar un contrato implica actualizar mock y, después, HTTP.
- Claves de caché sólo desde `queryKeys`; invalidar por prefijo (`queryKeys.x.all`). Tras una mutación usar la respuesta del servidor (`setQueryData`) o invalidar.
- Formularios con `useForm(schema, valores)`: valores como texto, el esquema zod los convierte y valida. Mensajes de error en español y accionables.
- Reglas de negocio vigentes: receta con `ownerId: null` = catálogo oficial (admin); al eliminar una conexión se retira lo compartido pero se conservan las copias guardadas; aprobar una propuesta crea el registro en el catálogo con los datos editados por el admin.

## Antes de dar una tarea por terminada

1. `npx tsc --noEmit` y `npx expo lint` sin errores.
2. Revisar modo claro y oscuro, y que funcione en web además de móvil.
3. Todo dato nuevo del usuario: ¿está protegido por el guard?, ¿se valida en ambos lados?, ¿se limpia al cerrar sesión?
4. Sin código muerto, sin colores/espaciados hardcodeados, sin `console.log` con datos de usuario.

## Pendientes conocidos

- Implementar `createHttpRepositories()` (HTTPS, refresh de token, mapeo de errores HTTP → `AppError`).
- Textos legales (`features/info/content.ts`) son borrador: requieren revisión legal (Ley 19.628 / 21.719) y un canal de contacto oficial antes de publicar.
- Eliminación de cuenta y exportación de datos desde la app (derechos del titular).
- Validar con un profesional los factores de `core/domain/energy.ts` (actividad, proteína por kg, % de grasa, MET por defecto, 3 s por repetición) y las reglas de balance de `health.ts`.
- La sugerencia de snack no descuenta snacks ya registrados después del extra.
- Umbrales de `core/domain/health.ts` deben validarse con un profesional de la salud antes de publicar.
- InBody: la lectura automática de valores desde la imagen/PDF (OCR/IA) requiere backend; hoy el usuario los digita.
- Web: con `web.output: "server"` el HTML exportado no incluye el script de la app (no monta). Revisar la configuración web antes de publicarla.
- Push remotas requieren development build (Expo Go en Android sólo soporta notificaciones locales).
- El directorio raíz `app/` (sólo `index.tsx` de plantilla) no se usa: `src/app` tiene prioridad. Eliminarlo para evitar confusión.

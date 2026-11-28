import { Stack } from 'expo-router';

import { useReminderSync } from '@/features/reminders/hooks';

export default function ClientLayout() {
  // Recordatorios locales alineados con menú y rutina; se cancelan al cerrar sesión.
  useReminderSync();

  return (
    <Stack screenOptions={{ headerShadowVisible: false, headerBackTitle: 'Volver' }}>
      <Stack.Screen name="(drawer)" options={{ headerShown: false }} />
      <Stack.Screen name="recipes/[id]" options={{ title: '' }} />
      <Stack.Screen name="recipe-editor" options={{ presentation: 'modal', title: 'Receta' }} />
      <Stack.Screen name="routines/[id]" options={{ title: 'Rutina' }} />
      <Stack.Screen name="profile" options={{ title: 'Perfil' }} />
      <Stack.Screen name="personal-data" options={{ title: 'Datos personales' }} />
      <Stack.Screen name="propose" options={{ presentation: 'modal', title: 'Proponer al catálogo' }} />
      <Stack.Screen name="proposals" options={{ title: 'Mis propuestas' }} />
      <Stack.Screen name="my-ingredients" options={{ title: 'Mis ingredientes' }} />
      <Stack.Screen name="ingredient-editor" options={{ presentation: 'modal', title: 'Ingrediente' }} />
      <Stack.Screen name="exercise-editor" options={{ presentation: 'modal', title: 'Nuevo ejercicio' }} />
      <Stack.Screen name="routine-exercise" options={{ presentation: 'modal', title: 'Agregar ejercicio' }} />
      <Stack.Screen name="extra-workout" options={{ presentation: 'modal', title: 'Ejercicio extra' }} />
      <Stack.Screen name="log-food" options={{ presentation: 'modal', title: 'Registrar alimento' }} />
      <Stack.Screen name="reminders" options={{ title: 'Recordatorios' }} />
      <Stack.Screen name="body-scans" options={{ title: 'Análisis InBody' }} />
      <Stack.Screen name="new-body-scan" options={{ presentation: 'modal', title: 'Nuevo examen' }} />
      <Stack.Screen name="report" options={{ presentation: 'modal', title: 'Denunciar contenido' }} />
    </Stack>
  );
}

import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const isNative = Platform.OS === 'ios' || Platform.OS === 'android';

/**
 * Preferencias de interfaz NO sensibles (tema, recordatorios). En nativo reutiliza
 * SecureStore para no sumar dependencias; en web usa localStorage, permitido sólo
 * para este tipo de datos (nunca tokens ni datos personales o de salud).
 * Quien lee debe validar el valor: el almacenamiento no es confiable.
 */
export const localPreferences = {
  async read(key: string): Promise<string | null> {
    if (isNative) return SecureStore.getItemAsync(key);
    try {
      return globalThis.localStorage?.getItem(key) ?? null;
    } catch {
      return null; // Navegación privada o almacenamiento bloqueado.
    }
  },

  async write(key: string, value: string): Promise<void> {
    if (isNative) {
      await SecureStore.setItemAsync(key, value);
      return;
    }
    try {
      globalThis.localStorage?.setItem(key, value);
    } catch {
      // Sin almacenamiento la preferencia dura hasta recargar; no es un error para el usuario.
    }
  },
};

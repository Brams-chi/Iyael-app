import { isThemePreference, type ThemePreferenceStorage } from '@/shared/theme/ThemeProvider';

import { localPreferences } from './localPreferences';

const KEY = 'lunchy.theme_preference';

/** Preferencia de tema; el valor leído se valida contra la lista permitida. */
export const themePreferenceStore: ThemePreferenceStorage = {
  async load() {
    const raw = await localPreferences.read(KEY);
    return isThemePreference(raw) ? raw : null;
  },
  save: (preference) => localPreferences.write(KEY, preference),
};

export type UiLanguage = 'en' | 'ar';

export interface OneUfyPreferences {
  favorites: string[];
  recent: string[];
  language: UiLanguage;
  compact: boolean;
  animations: boolean;
}

const KEY = 'oneufy_preferences';
const defaults: OneUfyPreferences = { favorites: [], recent: [], language: 'en', compact: false, animations: true };

export function loadPreferences(): OneUfyPreferences {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<OneUfyPreferences>;
    return {
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites.filter((value): value is string => typeof value === 'string') : [],
      recent: Array.isArray(parsed.recent) ? parsed.recent.filter((value): value is string => typeof value === 'string').slice(0, 8) : [],
      language: parsed.language === 'ar' ? 'ar' : 'en',
      compact: parsed.compact === true,
      animations: parsed.animations !== false,
    };
  } catch { return { ...defaults }; }
}

export function savePreferences(preferences: OneUfyPreferences): void {
  try { localStorage.setItem(KEY, JSON.stringify(preferences)); } catch { /* Storage is optional. */ }
}

export function touchRecent(recent: string[], id: string): string[] {
  return [id, ...recent.filter((value) => value !== id)].slice(0, 8);
}

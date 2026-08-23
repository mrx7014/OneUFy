export type ThemeMode = 'light' | 'dark' | 'auto';

export interface ThemeSettings {
  mode: ThemeMode;
  darkStart: string;
  lightStart: string;
}

const STORAGE_KEY = 'oneufy_theme_settings';
const defaults: ThemeSettings = { mode: 'dark', darkStart: '19:00', lightStart: '07:00' };

export function loadThemeSettings(): ThemeSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...defaults };
    const parsed = JSON.parse(raw) as Partial<ThemeSettings>;
    return {
      mode: parsed.mode === 'light' || parsed.mode === 'auto' || parsed.mode === 'dark' ? parsed.mode : defaults.mode,
      darkStart: /^([01]\d|2[0-3]):[0-5]\d$/.test(parsed.darkStart || '') ? parsed.darkStart! : defaults.darkStart,
      lightStart: /^([01]\d|2[0-3]):[0-5]\d$/.test(parsed.lightStart || '') ? parsed.lightStart! : defaults.lightStart,
    };
  } catch { return { ...defaults }; }
}

export function saveThemeSettings(settings: ThemeSettings): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch { /* Ignore storage errors. */ }
}

function minutes(time: string): number {
  const [hours, mins] = time.split(':').map(Number);
  return hours * 60 + mins;
}

export function resolveTheme(settings: ThemeSettings, date = new Date()): 'light' | 'dark' {
  if (settings.mode !== 'auto') return settings.mode;
  const now = date.getHours() * 60 + date.getMinutes();
  const dark = minutes(settings.darkStart);
  const light = minutes(settings.lightStart);
  if (dark === light) return 'dark';
  if (dark > light) return now >= dark || now < light ? 'dark' : 'light';
  return now >= dark && now < light ? 'dark' : 'light';
}

export function describeTheme(settings: ThemeSettings): string {
  if (settings.mode === 'dark') return 'Always dark';
  if (settings.mode === 'light') return 'Always light';
  return `Dark ${settings.darkStart} · Light ${settings.lightStart}`;
}

export function startThemeScheduler(onThemeChange: () => void): () => void {
  const timer = window.setInterval(onThemeChange, 30_000);
  return () => window.clearInterval(timer);
}

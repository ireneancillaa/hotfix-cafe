import type { CareerStats, FpsCap, GameSettings, Language, RunSaveState, ThemeMode } from '../types/game';

const SETTINGS_KEY = 'hotfix_cafe_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  language: 'en',
  theme: 'system',
  masterVolume: 0.7,
  sfxMuted: false,
  musicVolume: 0.18,
  musicMuted: false,
  showFps: false,
  fpsCap: 60,
  screenShake: true,
  baristaName: 'Barista',
};

export const DEFAULT_STATS: CareerStats = {
  shiftsPlayed: 0,
  totalBugsSquashed: 0,
  bestScore: 0,
  highestDayCleared: 0,
  victories: 0,
};

export function createNewRunState(): RunSaveState {
  return {
    day: 1,
    tips: 0,
    totalScore: 0,
    selectedBrewId: 'double_espresso',
    upgradeLevels: {
      espresso_machine: 0,
      counter_shield: 0,
      neon_sign: 0,
      turbo_grinder: 0,
    },
  };
}

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function isLanguage(value: unknown): value is Language {
  return value === 'en' || value === 'id';
}

function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'system' || value === 'dark' || value === 'light';
}

function isFpsCap(value: unknown): value is FpsCap {
  return value === 30 || value === 60 || value === 0;
}

export function loadSettings(): GameSettings {
  const raw = safeGet(SETTINGS_KEY);
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      language: isLanguage(parsed.language) ? parsed.language : DEFAULT_SETTINGS.language,
      theme: isThemeMode(parsed.theme) ? parsed.theme : DEFAULT_SETTINGS.theme,
      masterVolume:
        typeof parsed.masterVolume === 'number' && parsed.masterVolume >= 0 && parsed.masterVolume <= 1
          ? parsed.masterVolume
          : DEFAULT_SETTINGS.masterVolume,
      sfxMuted: typeof parsed.sfxMuted === 'boolean' ? parsed.sfxMuted : DEFAULT_SETTINGS.sfxMuted,
      musicVolume:
        typeof parsed.musicVolume === 'number' && parsed.musicVolume >= 0 && parsed.musicVolume <= 1
          ? parsed.musicVolume
          : DEFAULT_SETTINGS.musicVolume,
      musicMuted:
        typeof parsed.musicMuted === 'boolean' ? parsed.musicMuted : DEFAULT_SETTINGS.musicMuted,
      showFps: typeof parsed.showFps === 'boolean' ? parsed.showFps : DEFAULT_SETTINGS.showFps,
      fpsCap: isFpsCap(parsed.fpsCap) ? parsed.fpsCap : DEFAULT_SETTINGS.fpsCap,
      screenShake:
        typeof parsed.screenShake === 'boolean' ? parsed.screenShake : DEFAULT_SETTINGS.screenShake,
      baristaName:
        typeof parsed.baristaName === 'string' && parsed.baristaName.trim().length > 0
          ? parsed.baristaName.slice(0, 20)
          : DEFAULT_SETTINGS.baristaName,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  safeSet(SETTINGS_KEY, JSON.stringify(settings));
}

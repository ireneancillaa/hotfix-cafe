import type { CareerStats, FpsCap, GameSettings, Language, RunSaveState } from '../types/game';

const SETTINGS_KEY = 'hotfix_cafe_settings_v1';
const STATS_KEY = 'hotfix_cafe_stats_v1';
const RUN_KEY = 'hotfix_cafe_run_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  language: 'en',
  masterVolume: 0.7,
  sfxMuted: false,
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
    // Ignore quota or private-mode errors gracefully
  }
}

function safeRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

function isLanguage(value: unknown): value is Language {
  return value === 'en' || value === 'id';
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
      masterVolume:
        typeof parsed.masterVolume === 'number' && parsed.masterVolume >= 0 && parsed.masterVolume <= 1
          ? parsed.masterVolume
          : DEFAULT_SETTINGS.masterVolume,
      sfxMuted: typeof parsed.sfxMuted === 'boolean' ? parsed.sfxMuted : DEFAULT_SETTINGS.sfxMuted,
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

export function loadCareerStats(): CareerStats {
  const raw = safeGet(STATS_KEY);
  if (!raw) return { ...DEFAULT_STATS };
  try {
    const parsed = JSON.parse(raw) as Partial<CareerStats>;
    return {
      shiftsPlayed: typeof parsed.shiftsPlayed === 'number' ? parsed.shiftsPlayed : 0,
      totalBugsSquashed: typeof parsed.totalBugsSquashed === 'number' ? parsed.totalBugsSquashed : 0,
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      highestDayCleared: typeof parsed.highestDayCleared === 'number' ? parsed.highestDayCleared : 0,
      victories: typeof parsed.victories === 'number' ? parsed.victories : 0,
    };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function saveCareerStats(stats: CareerStats): void {
  safeSet(STATS_KEY, JSON.stringify(stats));
}

export function loadRunState(): RunSaveState | null {
  const raw = safeGet(RUN_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<RunSaveState>;
    if (typeof parsed.day !== 'number' || parsed.day < 1 || parsed.day > 5) {
      return null;
    }
    const base = createNewRunState();
    return {
      day: parsed.day,
      tips: typeof parsed.tips === 'number' ? parsed.tips : 0,
      totalScore: typeof parsed.totalScore === 'number' ? parsed.totalScore : 0,
      selectedBrewId: parsed.selectedBrewId ?? base.selectedBrewId,
      upgradeLevels: {
        espresso_machine: parsed.upgradeLevels?.espresso_machine ?? 0,
        counter_shield: parsed.upgradeLevels?.counter_shield ?? 0,
        neon_sign: parsed.upgradeLevels?.neon_sign ?? 0,
        turbo_grinder: parsed.upgradeLevels?.turbo_grinder ?? 0,
      },
    };
  } catch {
    return null;
  }
}

export function saveRunState(run: RunSaveState): void {
  safeSet(RUN_KEY, JSON.stringify(run));
}

export function clearRunState(): void {
  safeRemove(RUN_KEY);
}

export function resetAllGameProgress(): void {
  safeRemove(RUN_KEY);
  safeRemove(STATS_KEY);
}

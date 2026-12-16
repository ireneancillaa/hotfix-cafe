export type Language = 'en' | 'id';

export type ThemeMode = 'system' | 'dark' | 'light';

export type ResolvedTheme = 'dark' | 'light';

export type FpsCap = 30 | 60 | 0; // 0 = Unlimited

export type GamePhase =
  | 'TITLE'
  | 'COZY_CAFE'
  | 'DEPLOY_ARENA'
  | 'DAY_SUMMARY'
  | 'VICTORY'
  | 'GAME_OVER';

export interface AuthUser {
  username: string;
  createdAt: string;
}

export interface GameSettings {
  language: Language;
  theme: ThemeMode;
  masterVolume: number; // 0..1
  sfxMuted: boolean;
  musicVolume: number; // 0..1
  musicMuted: boolean;
  showFps: boolean;
  fpsCap: FpsCap;
  screenShake: boolean;
  baristaName: string;
}

export interface CareerStats {
  shiftsPlayed: number;
  totalBugsSquashed: number;
  bestScore: number;
  highestDayCleared: number;
  victories: number;
}

export type DinerUpgradeId = 'espresso_machine' | 'counter_shield' | 'neon_sign' | 'turbo_grinder';

export interface RunSaveState {
  day: number; // 1..5
  tips: number;
  totalScore: number;
  selectedBrewId: BrewId;
  upgradeLevels: Record<DinerUpgradeId, number>;
}

export type BrewId = 'double_espresso' | 'matcha_fizz' | 'caramel_latte' | 'nitro_cold_brew';

export interface BrewBuff {
  fireRateMult: number;
  moveSpeedMult: number;
  dashCooldownMult: number;
  maxHpBonus: number;
  hpRegenPerSec: number;
  xpGainMult: number;
  hotfixChargeMult: number;
}

export interface CoffeeBrew {
  id: BrewId;
  costTips: number;
  accentHex: string;
  buff: BrewBuff;
}

export interface DinerUpgradeDef {
  id: DinerUpgradeId;
  maxLevel: number;
  baseCost: number;
  costStep: number;
}

export interface DayOrder {
  day: number;
  customerName: string;
  durationSec: number;
  rewardTips: number;
  spawnRateMult: number;
  enemyHpMult: number;
  hotfixChargeRate: number; // per-day multiplier for Hotfix Meter gain (lower = slower)
  isBossDay: boolean;
}

export type ArenaUpgradeId =
  | 'bean_blaster_power'
  | 'bean_blaster_multishot'
  | 'steam_orbit'
  | 'foam_pulse'
  | 'frother_beam'
  | 'rapid_pour'
  | 'extra_cup_hp'
  | 'magnet_tray';

export interface ArenaUpgradeCard {
  id: ArenaUpgradeId;
  codeTag: string;
  accent: 'amber' | 'teal' | 'coral';
  maxRank: number;
}

export type QteKey = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export interface QteState {
  active: boolean;
  sequence: QteKey[];
  currentIndex: number;
  timeLeftSec: number;
  totalTimeSec: number;
}

export interface ArenaHudSnapshot {
  hp: number;
  maxHp: number;
  xp: number;
  xpToNext: number;
  level: number;
  elapsedSec: number;
  durationSec: number;
  score: number;
  tipsEarned: number;
  bugsSquashed: number;
  hotfixesLanded: number;
  hotfixCharge: number; // 0..100
  dashReadyRatio: number; // 0..1
  fps: number;
  bossHp: number;
  bossMaxHp: number;
  bossActive: boolean;
  rushStreak: number; // 0..5
  rushTimerRatio: number; // 0..1
  ordersServed: number;
  bellActive: boolean;
  bellProgress: number; // 0..100
  qte: QteState;
}

export interface ShiftResult {
  day: number;
  won: boolean;
  isFinalVictory: boolean;
  scoreEarned: number;
  tipsEarned: number;
  orderBonusTips: number;
  bugsSquashed: number;
  hotfixesLanded: number;
  levelReached: number;
}

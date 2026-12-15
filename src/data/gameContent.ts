import type {
  ArenaUpgradeCard,
  BrewId,
  CoffeeBrew,
  DayOrder,
  DinerUpgradeDef,
  DinerUpgradeId,
} from '../types/game';

export const COFFEE_BREWS: CoffeeBrew[] = [
  {
    id: 'double_espresso',
    costTips: 0,
    accentHex: '#F5B73B',
    buff: {
      fireRateMult: 1.25,
      moveSpeedMult: 1.0,
      dashCooldownMult: 1.0,
      maxHpBonus: 0,
      hpRegenPerSec: 0,
      xpGainMult: 1.0,
      hotfixChargeMult: 1.0,
    },
  },
  {
    id: 'matcha_fizz',
    costTips: 15,
    accentHex: '#2EC4B6',
    buff: {
      fireRateMult: 1.05,
      moveSpeedMult: 1.2,
      dashCooldownMult: 0.72,
      maxHpBonus: 0,
      hpRegenPerSec: 0,
      xpGainMult: 1.0,
      hotfixChargeMult: 1.0,
    },
  },
  {
    id: 'caramel_latte',
    costTips: 20,
    accentHex: '#F25F5C',
    buff: {
      fireRateMult: 1.0,
      moveSpeedMult: 1.0,
      dashCooldownMult: 1.0,
      maxHpBonus: 35,
      hpRegenPerSec: 1.4,
      xpGainMult: 1.0,
      hotfixChargeMult: 1.0,
    },
  },
  {
    id: 'nitro_cold_brew',
    costTips: 25,
    accentHex: '#F8F4E6',
    buff: {
      fireRateMult: 1.08,
      moveSpeedMult: 1.05,
      dashCooldownMult: 0.9,
      maxHpBonus: 0,
      hpRegenPerSec: 0,
      xpGainMult: 1.3,
      hotfixChargeMult: 1.35,
    },
  },
];

export function getBrewById(id: BrewId): CoffeeBrew {
  return COFFEE_BREWS.find((b) => b.id === id) ?? COFFEE_BREWS[0];
}

export const DINER_UPGRADES: DinerUpgradeDef[] = [
  { id: 'espresso_machine', maxLevel: 5, baseCost: 25, costStep: 20 },
  { id: 'counter_shield', maxLevel: 5, baseCost: 20, costStep: 18 },
  { id: 'neon_sign', maxLevel: 4, baseCost: 30, costStep: 25 },
  { id: 'turbo_grinder', maxLevel: 4, baseCost: 20, costStep: 18 },
];

export function getDinerUpgradeCost(def: DinerUpgradeDef, currentLevel: number): number {
  return def.baseCost + currentLevel * def.costStep;
}

export function getDinerUpgradeDef(id: DinerUpgradeId): DinerUpgradeDef {
  return DINER_UPGRADES.find((u) => u.id === id) ?? DINER_UPGRADES[0];
}

export const DAY_ORDERS: DayOrder[] = [
  {
    day: 1,
    customerName: 'Maya (Pastry Shop Owner)',
    durationSec: 60,
    rewardTips: 35,
    spawnRateMult: 1.0,
    enemyHpMult: 1.0,
    hotfixChargeRate: 0.38,
    isBossDay: false,
  },
  {
    day: 2,
    customerName: 'Raka (Pancake Cart)',
    durationSec: 70,
    rewardTips: 50,
    spawnRateMult: 1.22,
    enemyHpMult: 1.25,
    hotfixChargeRate: 0.32,
    isBossDay: false,
  },
  {
    day: 3,
    customerName: 'Tessa (Night Courier)',
    durationSec: 75,
    rewardTips: 65,
    spawnRateMult: 1.42,
    enemyHpMult: 1.5,
    hotfixChargeRate: 0.27,
    isBossDay: false,
  },
  {
    day: 4,
    customerName: 'Kenji (Food Vlogger)',
    durationSec: 80,
    rewardTips: 85,
    spawnRateMult: 1.65,
    enemyHpMult: 1.8,
    hotfixChargeRate: 0.23,
    isBossDay: false,
  },
  {
    day: 5,
    customerName: 'The Whole Neighborhood',
    durationSec: 90,
    rewardTips: 150,
    spawnRateMult: 1.55,
    enemyHpMult: 2.0,
    hotfixChargeRate: 0.2,
    isBossDay: true,
  },
];

export function getDayOrder(day: number): DayOrder {
  const clamped = Math.max(1, Math.min(5, day));
  return DAY_ORDERS[clamped - 1];
}

export const ARENA_UPGRADE_CARDS: ArenaUpgradeCard[] = [
  { id: 'bean_blaster_power', codeTag: 'shot.power++', accent: 'amber', maxRank: 5 },
  { id: 'bean_blaster_multishot', codeTag: 'for(shot x2)', accent: 'amber', maxRank: 4 },
  { id: 'steam_orbit', codeTag: 'catch(orbit)', accent: 'teal', maxRank: 4 },
  { id: 'foam_pulse', codeTag: 'gc.sweep()', accent: 'teal', maxRank: 4 },
  { id: 'frother_beam', codeTag: 'regex.beam()', accent: 'coral', maxRank: 4 },
  { id: 'rapid_pour', codeTag: 'async.fast()', accent: 'amber', maxRank: 4 },
  { id: 'extra_cup_hp', codeTag: 'hp.refill()', accent: 'coral', maxRank: 5 },
  { id: 'magnet_tray', codeTag: 'tray.pull()', accent: 'teal', maxRank: 4 },
];

import { TruckStats, UpgradeId, UpgradeLevels } from './types';

export interface UpgradeSpec {
  id: UpgradeId;
  name: string;
  shortTag: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  statLabel: string;
}

export const UPGRADE_TIER_COSTS = [100, 180, 280, 420, 600] as const;
export const UPGRADE_TIER_REQUIRED_LEVEL = [1, 2, 3, 5, 7] as const;

export const UPGRADE_SPECS: UpgradeSpec[] = [
  {
    id: 'blade',
    name: 'Wide V-Plow',
    shortTag: 'SWEEP',
    description: 'Makes your front plow wider to clear more at once.',
    maxLevel: 5,
    baseCost: 100,
    costStep: 1,
    statLabel: 'Plow Width',
  },
  {
    id: 'engine',
    name: 'Turbo Diesel',
    shortTag: 'SPEED',
    description: 'Makes your truck faster and stronger up hills.',
    maxLevel: 5,
    baseCost: 100,
    costStep: 1,
    statLabel: 'Top Speed',
  },
  {
    id: 'tires',
    name: 'Studded Drift Tires',
    shortTag: 'DRIFT',
    description: 'Better grip on ice & smoother drifting turns.',
    maxLevel: 5,
    baseCost: 100,
    costStep: 1,
    statLabel: 'Drift Control',
  },
  {
    id: 'boost',
    name: 'Heated Salt Tank',
    shortTag: 'BOOST',
    description: 'Faster nitro boost recharge and +8% level reward coins.',
    maxLevel: 5,
    baseCost: 100,
    costStep: 1,
    statLabel: 'Boost & Bonus',
  },
];

export const DEFAULT_UPGRADES: UpgradeLevels = {
  blade: 0,
  engine: 0,
  tires: 0,
  boost: 0,
};

export function getUpgradeCost(id: UpgradeId, currentLevel: number): number {
  const spec = UPGRADE_SPECS.find((u) => u.id === id);
  if (!spec) return 9999;
  if (currentLevel >= spec.maxLevel) return Infinity;
  const idx = Math.max(0, Math.min(UPGRADE_TIER_COSTS.length - 1, currentLevel));
  return UPGRADE_TIER_COSTS[idx];
}

export function getUpgradeRequiredLevel(currentLevel: number): number {
  if (currentLevel >= UPGRADE_TIER_REQUIRED_LEVEL.length) return 99;
  const idx = Math.max(0, currentLevel);
  return UPGRADE_TIER_REQUIRED_LEVEL[idx];
}

export function canBuyUpgrade(
  coins: number,
  id: UpgradeId,
  levels: UpgradeLevels,
  highestUnlockedLevel = 8,
): boolean {
  const spec = UPGRADE_SPECS.find((u) => u.id === id);
  if (!spec) return false;
  const lvl = levels[id] ?? 0;
  if (lvl >= spec.maxLevel) return false;
  if (highestUnlockedLevel < getUpgradeRequiredLevel(lvl)) return false;
  return coins >= getUpgradeCost(id, lvl);
}

export function applyUpgradePurchase(
  coins: number,
  levels: UpgradeLevels,
  id: UpgradeId,
  highestUnlockedLevel = 8,
): { success: boolean; coins: number; levels: UpgradeLevels } {
  if (!canBuyUpgrade(coins, id, levels, highestUnlockedLevel)) {
    return { success: false, coins, levels };
  }
  const cost = getUpgradeCost(id, levels[id]);
  return {
    success: true,
    coins: coins - cost,
    levels: {
      ...levels,
      [id]: levels[id] + 1,
    },
  };
}

export function computeTruckStats(levels: UpgradeLevels): TruckStats {
  const blade = levels.blade ?? 0;
  const engine = levels.engine ?? 0;
  const tires = levels.tires ?? 0;
  const boost = levels.boost ?? 0;

  return {
    bladeRadius: 2.3 + blade * 0.54,
    bladeVisualWidth: 3.1 + blade * 0.6,
    maxSpeed: 15.0 + engine * 2.35,
    accel: 24.0 + engine * 4.2,
    turnRate: 2.65 + tires * 0.28,
    driftGrip: 2.4 + tires * 0.4,
    boostPower: 1.38 + boost * 0.07,
    boostDrainRate: Math.max(18, 30 - boost * 2.5),
    boostRegenRate: 14 + boost * 4.8,
    coinBonusMult: 1 + boost * 0.08,
  };
}

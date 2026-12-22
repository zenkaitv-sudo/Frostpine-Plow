import { ComboState, PickupItem, SnowCell, TruckStats } from './types';

export function createInitialComboState(): ComboState {
  return {
    multiplier: 1,
    points: 0,
    streakCount: 0,
    timer: 0,
    maxTimer: 2.6,
    isDriftCombo: false,
    lastBankedPoints: 0,
    bankFlashTimer: 0,
  };
}

export interface SweepResult {
  newlyCleared: SnowCell[];
  deepClearedCount: number;
  coinsEarned: number;
  scoreEarned: number;
}

export function sweepSnowCells(
  cells: SnowCell[],
  bladeX: number,
  bladeZ: number,
  bladeRadius: number,
  isDrifting: boolean,
  combo: ComboState,
  stats: TruckStats,
  levelCoinMult = 1.0,
): SweepResult {
  const newlyCleared: SnowCell[] = [];
  let deepClearedCount = 0;

  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    if (cell.cleared) continue;

    const dx = cell.x - bladeX;
    const dz = cell.z - bladeZ;
    const hitR = bladeRadius + cell.radius * 0.55;
    if (dx * dx + dz * dz <= hitR * hitR) {
      cell.cleared = true;
      cell.clearAnim = 0.001;
      newlyCleared.push(cell);
      if (cell.isDeep) {
        deepClearedCount++;
      }
    }
  }

  if (newlyCleared.length === 0) {
    return {
      newlyCleared,
      deepClearedCount: 0,
      coinsEarned: 0,
      scoreEarned: 0,
    };
  }

  // Update combo state from cleared snow
  combo.streakCount += newlyCleared.length;
  combo.timer = combo.maxTimer;
  if (isDrifting) {
    combo.isDriftCombo = true;
  }

  // Multiplier escalates with streak and drifting
  const driftBonus = combo.isDriftCombo ? 1 : 0;
  const rawMult = 1 + Math.floor(combo.streakCount / 6) + driftBonus;
  combo.multiplier = Math.max(1, Math.min(5, rawMult));

  const basePoints = newlyCleared.length * 10 + deepClearedCount * 20;
  const scoreEarned = Math.round(basePoints * combo.multiplier);
  combo.points += scoreEarned;

  // Snow sweeping earns Score & Progress; Coins are earned level-wise upon completing stages
  const coinsEarned = 0;

  return {
    newlyCleared,
    deepClearedCount,
    coinsEarned,
    scoreEarned,
  };
}

export const LEVEL_BASE_COIN_REWARDS = [120, 190, 280, 400, 540, 720, 940, 1250] as const;

export interface LevelRewardInput {
  levelId: number;
  clearedPct: number;
  targetPct: number;
  timeRemaining: number;
  previousStars: number;
  rivalEnabled: boolean;
  beatRival: boolean;
  coinBonusMult?: number;
}

export interface LevelRewardResult {
  stars: 1 | 2 | 3;
  coinsEarned: number;
  isFirstClear: boolean;
}

export function computeLevelCompletionReward(input: LevelRewardInput): LevelRewardResult {
  const idx = Math.max(0, Math.min(LEVEL_BASE_COIN_REWARDS.length - 1, input.levelId - 1));
  const base = LEVEL_BASE_COIN_REWARDS[idx];
  const bonusMult = input.coinBonusMult ?? 1.0;

  const stars: 1 | 2 | 3 =
    input.timeRemaining >= 42 || input.clearedPct >= input.targetPct + 12
      ? 3
      : input.timeRemaining >= 18 || input.clearedPct >= input.targetPct + 5
        ? 2
        : 1;

  const starMult = (s: number) => (s >= 3 ? 1.3 : s >= 2 ? 1.0 : 0.8);
  const isFirstClear = input.previousStars <= 0;

  let rawCoins = 0;
  if (isFirstClear) {
    rawCoins = Math.round(base * starMult(stars));
    if (input.rivalEnabled && input.beatRival) {
      rawCoins += 40;
    }
  } else {
    const starDeltaMult = Math.max(0, starMult(stars) - starMult(input.previousStars));
    const starUpgradeBonus = Math.round(base * starDeltaMult);
    const replayBonus = Math.round(base * 0.16);
    rawCoins = starUpgradeBonus + replayBonus + (input.rivalEnabled && input.beatRival ? 15 : 0);
  }

  return {
    stars,
    coinsEarned: Math.max(10, Math.round(rawCoins * bonusMult)),
    isFirstClear,
  };
}

export interface PickupSweepResult {
  collected: PickupItem[];
  bonusCoins: number;
  bonusScore: number;
  triggeredFrenzy: boolean;
}

export function sweepPickups(
  pickups: PickupItem[],
  truckX: number,
  truckZ: number,
  pickupRadius = 2.4,
): PickupSweepResult {
  const collected: PickupItem[] = [];
  let bonusCoins = 0;
  let bonusScore = 0;
  let triggeredFrenzy = false;

  for (let i = 0; i < pickups.length; i++) {
    const p = pickups[i];
    if (p.collected) continue;
    const dx = p.x - truckX;
    const dz = p.z - truckZ;
    if (dx * dx + dz * dz <= pickupRadius * pickupRadius) {
      p.collected = true;
      collected.push(p);
      if (p.kind === 'cocoa') {
        bonusCoins += 3;
        bonusScore += 150;
        triggeredFrenzy = true;
      } else {
        bonusCoins += 5;
        bonusScore += 200;
      }
    }
  }

  return { collected, bonusCoins, bonusScore, triggeredFrenzy };
}

export interface ComboTickResult {
  bankedPoints: number;
}

export function tickComboState(
  combo: ComboState,
  isDrifting: boolean,
  dt: number,
): ComboTickResult {
  let bankedPoints = 0;

  if (combo.bankFlashTimer > 0) {
    combo.bankFlashTimer = Math.max(0, combo.bankFlashTimer - dt);
  }

  if (combo.streakCount > 0) {
    // Drifting slows combo timer decay slightly so players can chain turns
    const decayRate = isDrifting ? 0.55 : 1.0;
    combo.timer -= dt * decayRate;

    if (combo.timer <= 0) {
      bankedPoints = combo.points;
      combo.lastBankedPoints = bankedPoints;
      combo.bankFlashTimer = 1.6;
      combo.multiplier = 1;
      combo.points = 0;
      combo.streakCount = 0;
      combo.timer = 0;
      combo.isDriftCombo = false;
    }
  }

  return { bankedPoints };
}

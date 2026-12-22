import {
  findNearestTown,
  getOpenWorldTown,
  OPEN_WORLD_TOWNS,
  OpenWorldRegion,
  WORLD_ROAD_LINKS,
} from './openWorld';
import { TownLayoutConfig } from './townLayout';
import {
  CargoKind,
  DitchRescueSite,
  NoticeContract,
  NoticeContractStop,
  RegionPerksState,
  TrailerState,
  WeatherId,
} from './types';

// Real seconds per in-game day: 1440 s = 24 min, so the clock moves one in-game minute per second.
export const DAY_CYCLE_SECONDS = 1440;
export const DEFAULT_DAY_TIME_NORM = 0.34;
export const TRAILER_UNLOCK_COST = 90;
export const FUEL_REFILL_BASE_COST = 15;
export const CAFE_WARMUP_COST = 10;
export const WINCH_MAX_RANGE_M = 12.0;
export const WINCH_SNAP_RANGE_M = 14.5;

export const ALL_OPEN_WORLD_REGIONS: OpenWorldRegion[] = [
  'Alpine Valley',
  'Coastal Bay',
  'Orchard & Riverlands',
  'Sunstone Canyon',
  'Northern Peaks',
];

export interface DayNightLightingState {
  dayTimeNorm: number;
  clockLabel: string;
  dayPhaseLabel: 'Dawn' | 'Day' | 'Dusk' | 'Night';
  isNightShift: boolean;
  nightBonusMult: number;
  headlightsOn: boolean;
  sunAngleRad: number;
  sunElevationY: number;
  sunIntensityMult: number;
  hemiIntensityMult: number;
  envIntensityMult: number;
  lampGlowMult: number;
  skyMixColor: number;
  skyMixWeight: number;
  sunMixColor: number;
  sunMixWeight: number;
  hemiSkyMixColor: number;
  hemiSkyMixWeight: number;
}

export function normalizeDayTime(norm: number): number {
  const wrapped = norm % 1;
  return wrapped < 0 ? wrapped + 1 : wrapped;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(1e-6, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function lerpHexColor(hexA: number, hexB: number, t: number): number {
  const u = clamp01(t);
  const rA = (hexA >> 16) & 0xff;
  const gA = (hexA >> 8) & 0xff;
  const bA = hexA & 0xff;
  const rB = (hexB >> 16) & 0xff;
  const gB = (hexB >> 8) & 0xff;
  const bB = hexB & 0xff;
  const r = Math.round(rA + (rB - rA) * u);
  const g = Math.round(gA + (gB - gA) * u);
  const b = Math.round(bA + (bB - bA) * u);
  return (r << 16) | (g << 8) | b;
}

export function formatDayClock(dayTimeNorm: number): string {
  const norm = normalizeDayTime(dayTimeNorm);
  // Shown in 5-minute steps so the HUD clock ticks calmly instead of flickering every second
  // (the tiny epsilon keeps exact times like 7/24 from rounding down to 6:55).
  const totalMinutes = (Math.floor((norm * 24 * 60 + 1e-6) / 5) * 5) % (24 * 60);
  const h24 = Math.floor(totalMinutes / 60) % 24;
  const mins = totalMinutes % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const ampm = h24 < 12 ? 'AM' : 'PM';
  return `${h12}:${String(mins).padStart(2, '0')} ${ampm}`;
}

export function getDayNightLighting(
  dayTimeNorm: number,
  weather: WeatherId,
  manualHeadlights: boolean | null,
): DayNightLightingState {
  const norm = normalizeDayTime(dayTimeNorm);
  const clockLabel = formatDayClock(norm);

  let dayPhaseLabel: 'Dawn' | 'Day' | 'Dusk' | 'Night' = 'Day';
  if (norm < 0.18 || norm >= 0.86) {
    dayPhaseLabel = 'Night';
  } else if (norm < 0.36) {
    dayPhaseLabel = 'Dawn';
  } else if (norm >= 0.64) {
    dayPhaseLabel = 'Dusk';
  }

  const isNightShift = norm >= 0.75 || norm < 0.23;
  const nightBonusMult = isNightShift ? 1.35 : 1.0;

  // Continuous S-curve daylight: zero jumps across Dawn -> Day -> Dusk -> Night
  let daylight = 1.0;
  if (norm >= 0.86 || norm < 0.18) {
    daylight = 0.0;
  } else if (norm >= 0.18 && norm < 0.36) {
    daylight = smoothstep(0.18, 0.36, norm);
  } else if (norm >= 0.64 && norm < 0.86) {
    daylight = 1.0 - smoothstep(0.64, 0.86, norm);
  }

  // C1-smooth golden-hour / dawn warmth bell curve (zero slope at night & day boundaries)
  let twilightWarmth = 0;
  if (norm >= 0.18 && norm < 0.36) {
    const u = (norm - 0.18) / 0.18;
    twilightWarmth = 0.5 - 0.5 * Math.cos(2 * Math.PI * u);
  } else if (norm >= 0.64 && norm < 0.86) {
    const u = (norm - 0.64) / 0.22;
    twilightWarmth = 0.5 - 0.5 * Math.cos(2 * Math.PI * u);
  }

  const nightStrength = 1.0 - daylight;
  const lampGlowMult = clamp01(Math.max(smoothstep(0.08, 0.85, nightStrength), twilightWarmth * 0.58));

  const sunAngleRad = (norm - 0.25) * Math.PI * 2;
  const sunElevationY = 14 + daylight * 36;

  // Continuous RGB palette morph: Moonlit Indigo -> Golden/Rose Twilight -> Weather Daylight (no hard threshold switches)
  const skyMixColor = lerpHexColor(0x101c34, 0xc87a58, twilightWarmth * 0.88);
  const skyMixWeight = clamp01(Math.max(nightStrength * 0.86, twilightWarmth * 0.45));
  const sunMixColor = lerpHexColor(0x8bb6f2, 0xff9b54, twilightWarmth);
  const sunMixWeight = clamp01(Math.max(nightStrength * 0.78, twilightWarmth * 0.62));
  const hemiSkyMixColor = lerpHexColor(0x263f66, 0xf2a679, twilightWarmth * 0.92);
  const hemiSkyMixWeight = clamp01(Math.max(nightStrength * 0.82, twilightWarmth * 0.44));

  const sunIntensityMult = 0.42 + daylight * 0.58;
  const hemiIntensityMult = 0.46 + daylight * 0.54;
  const envIntensityMult = 0.26 + daylight * 0.74;

  const autoHeadlights =
    norm >= 0.72 ||
    norm < 0.24 ||
    weather === 'aurora' ||
    weather === 'blizzard';
  const headlightsOn = manualHeadlights !== null ? manualHeadlights : autoHeadlights;

  return {
    dayTimeNorm: norm,
    clockLabel,
    dayPhaseLabel,
    isNightShift,
    nightBonusMult,
    headlightsOn,
    sunAngleRad,
    sunElevationY,
    sunIntensityMult,
    hemiIntensityMult,
    envIntensityMult,
    lampGlowMult,
    skyMixColor,
    skyMixWeight,
    sunMixColor,
    sunMixWeight,
    hemiSkyMixColor,
    hemiSkyMixWeight,
  };
}

export function createDefaultRegionTrust(): Record<OpenWorldRegion, number> {
  return {
    'Alpine Valley': 20,
    'Coastal Bay': 20,
    'Orchard & Riverlands': 20,
    'Sunstone Canyon': 20,
    'Northern Peaks': 20,
  };
}

export function getRegionPerks(
  regionName: OpenWorldRegion | string,
  trustRaw: number,
  chainsEquipped: boolean,
): RegionPerksState {
  const trust = Math.max(0, Math.min(100, Math.round(trustRaw)));
  const snowChainsUnlocked = trust >= 45;
  return {
    regionName,
    trust,
    discountPct: trust >= 25 ? 15 : 0,
    freeCafeWarmup: trust >= 25,
    fogLampsUnlocked: trust >= 45,
    snowChainsUnlocked,
    chainsEquipped: snowChainsUnlocked && chainsEquipped,
    heatedCabUnlocked: trust >= 65,
    roadCaptainUnlocked: trust >= 85,
  };
}

export interface FuelWarmthStepInput {
  fuelPct: number;
  warmthPct: number;
  throttle: number;
  speed: number;
  isBoosting: boolean;
  inGarageZone: boolean;
  driving: boolean;
  isWinterWeather: boolean;
  heatedCabUnlocked: boolean;
  dt: number;
}

export interface FuelWarmthStepResult {
  fuelPct: number;
  warmthPct: number;
  fuelSpeedMult: number;
  sprintSpeedMult: number;
  lowFuelWarning: boolean;
  coldWarning: boolean;
}

export function stepFuelAndWarmth(input: FuelWarmthStepInput): FuelWarmthStepResult {
  let fuel = input.fuelPct;
  let warmth = input.warmthPct;

  if (input.inGarageZone && input.driving) {
    fuel = Math.min(100, fuel + 35 * input.dt);
  } else if (input.driving && (Math.abs(input.throttle) > 0.08 || input.speed > 0.6)) {
    const speedFactor = Math.min(1, input.speed / 22);
    const boostBurn = input.isBoosting ? 0.55 : 0;
    const burnRate = 0.32 + speedFactor * 0.45 + boostBurn;
    fuel = Math.max(0, fuel - burnRate * input.dt);
  }

  if (input.driving) {
    const cabWarmRate = input.heatedCabUnlocked ? 16.0 : 8.5;
    warmth = Math.min(100, warmth + cabWarmRate * input.dt);
  } else {
    const baseChill = input.isWinterWeather ? 2.85 : 0.42;
    const chillRate = input.heatedCabUnlocked ? baseChill * 0.5 : baseChill;
    warmth = Math.max(0, warmth - chillRate * input.dt);
  }

  return {
    fuelPct: fuel,
    warmthPct: warmth,
    fuelSpeedMult: fuel <= 0 ? 0 : 1.0,
    sprintSpeedMult: warmth < 20 ? 0.68 : 1.0,
    lowFuelWarning: fuel < 22,
    coldWarning: warmth < 25,
  };
}

export interface CafeWarmupOutcome {
  warmed: boolean;
  cost: number;
  coins: number;
  warmthPct: number;
  stamina: number;
  reason: string | null;
}

export function applyCafeWarmup(
  warmthPct: number,
  stamina: number,
  coins: number,
  freeCafeWarmup: boolean,
): CafeWarmupOutcome {
  const cost = freeCafeWarmup ? 0 : CAFE_WARMUP_COST;
  if (coins < cost) {
    return {
      warmed: false,
      cost,
      coins,
      warmthPct,
      stamina,
      reason: `Need ${cost} Coins for cocoa & hearth meal (or hit 25% Region Trust for free!)`,
    };
  }
  return {
    warmed: true,
    cost,
    coins: coins - cost,
    warmthPct: Math.min(100, warmthPct + 40),
    stamina: Math.min(100, stamina + 45),
    reason: null,
  };
}

export function getGarageRefuelCost(fuelPct: number, discountPct: number): number {
  const missingRatio = Math.max(0, Math.min(1, (100 - fuelPct) / 100));
  if (missingRatio <= 0.02) return 0;
  const raw = Math.max(3, Math.round(missingRatio * FUEL_REFILL_BASE_COST));
  return Math.max(1, Math.round(raw * (1 - discountPct / 100)));
}

export const FUEL_CAN_GARAGE_COST = 10;
export const FUEL_CAN_SHOP_COST = 15;
export const FUEL_CAN_REFILL_AMOUNT = 55;
export const SHOP_MEAL_COST = 8;
export const MORNING_WAKE_NORM = 7 / 24;

export interface PlayerVitalsStepInput {
  hungerPct: number;
  energyPct: number;
  isMoving: boolean;
  isSprinting: boolean;
  driving: boolean;
  dt: number;
}

export interface PlayerVitalsStepResult {
  hungerPct: number;
  energyPct: number;
  hungryWarning: boolean;
  tiredWarning: boolean;
}

export function stepPlayerVitals(input: PlayerVitalsStepInput): PlayerVitalsStepResult {
  const dt = Math.max(0, Math.min(0.1, input.dt));
  const hungerDrain = input.driving ? 0.16 : input.isSprinting ? 0.34 : input.isMoving ? 0.22 : 0.1;
  const energyDrain = input.driving ? 0.12 : input.isSprinting ? 0.38 : input.isMoving ? 0.18 : 0.07;
  const hungerPct = Math.max(0, Math.min(100, input.hungerPct - hungerDrain * dt));
  const energyPct = Math.max(0, Math.min(100, input.energyPct - energyDrain * dt));
  return {
    hungerPct,
    energyPct,
    hungryWarning: hungerPct < 25,
    tiredWarning: energyPct < 22,
  };
}

export interface EatActionOutcome {
  ate: boolean;
  coins: number;
  hungerPct: number;
  energyPct: number;
  warmthPct: number;
  reason: string | null;
}

export function applyEatAction(input: {
  hungerPct: number;
  energyPct: number;
  warmthPct: number;
  coins: number;
  cost: number;
}): EatActionOutcome {
  const cost = Math.max(0, Math.round(input.cost));
  if (input.coins < cost) {
    return {
      ate: false,
      coins: input.coins,
      hungerPct: input.hungerPct,
      energyPct: input.energyPct,
      warmthPct: input.warmthPct,
      reason: `Need ${cost} coins for a hot meal (eat free at My Home).`,
    };
  }
  return {
    ate: true,
    coins: input.coins - cost,
    hungerPct: Math.min(100, input.hungerPct + 55),
    energyPct: Math.min(100, input.energyPct + 22),
    warmthPct: Math.min(100, input.warmthPct + 35),
    reason: null,
  };
}

export interface SleepActionOutcome {
  energyPct: number;
  hungerPct: number;
  warmthPct: number;
  dayTimeNorm: number;
}

export function applySleepAction(input: {
  energyPct: number;
  hungerPct: number;
  warmthPct: number;
  dayTimeNorm: number;
  fullSleep?: boolean;
}): SleepActionOutcome {
  const fullSleep = input.fullSleep ?? true;
  if (fullSleep) {
    return {
      energyPct: 100,
      hungerPct: Math.max(20, input.hungerPct - 12),
      warmthPct: 100,
      dayTimeNorm: MORNING_WAKE_NORM,
    };
  }
  return {
    energyPct: Math.min(100, input.energyPct + 38),
    hungerPct: Math.max(15, input.hungerPct - 4),
    warmthPct: Math.min(100, input.warmthPct + 25),
    dayTimeNorm: normalizeDayTime(input.dayTimeNorm + 0.08),
  };
}

export interface FuelCanCollectOutcome {
  collected: boolean;
  hasFuelCan: boolean;
  coins: number;
  costPaid: number;
  emergencyFree: boolean;
  reason: string | null;
}

export function applyFuelCanCollect(input: {
  hasFuelCan: boolean;
  coins: number;
  cost: number;
  allowEmergencyFree: boolean;
}): FuelCanCollectOutcome {
  if (input.hasFuelCan) {
    return {
      collected: false,
      hasFuelCan: true,
      coins: input.coins,
      costPaid: 0,
      emergencyFree: false,
      reason: 'Already carrying a full fuel can. Walk back to your truck!',
    };
  }
  const cost = Math.max(0, Math.round(input.cost));
  if (input.coins >= cost) {
    return {
      collected: true,
      hasFuelCan: true,
      coins: input.coins - cost,
      costPaid: cost,
      emergencyFree: false,
      reason: null,
    };
  }
  if (input.allowEmergencyFree) {
    return {
      collected: true,
      hasFuelCan: true,
      coins: input.coins,
      costPaid: 0,
      emergencyFree: true,
      reason: null,
    };
  }
  return {
    collected: false,
    hasFuelCan: false,
    coins: input.coins,
    costPaid: 0,
    emergencyFree: false,
    reason: `Need ${cost} coins (visit any Garage for a free reserve can).`,
  };
}

export interface RefuelTruckFromCanOutcome {
  refueled: boolean;
  hasFuelCan: boolean;
  fuelPct: number;
  addedPct: number;
}

export function applyRefuelTruckFromCan(input: {
  hasFuelCan: boolean;
  fuelPct: number;
  refillAmount?: number;
}): RefuelTruckFromCanOutcome {
  if (!input.hasFuelCan) {
    return {
      refueled: false,
      hasFuelCan: false,
      fuelPct: input.fuelPct,
      addedPct: 0,
    };
  }
  const amount = input.refillAmount ?? FUEL_CAN_REFILL_AMOUNT;
  const nextFuel = Math.min(100, input.fuelPct + amount);
  return {
    refueled: true,
    hasFuelCan: false,
    fuelPct: nextFuel,
    addedPct: Math.round(nextFuel - input.fuelPct),
  };
}

export function findClearNoticeBoardSpot(layout: TownLayoutConfig): {
  x: number;
  z: number;
  facing: number;
} {
  let minRX = Infinity;
  let maxRX = -Infinity;
  let minRZ = Infinity;
  let maxRZ = -Infinity;
  for (const [x0, x1, z0, z1] of layout.roadSegments) {
    if (x0 < minRX) minRX = x0;
    if (x1 > maxRX) maxRX = x1;
    if (z0 < minRZ) minRZ = z0;
    if (z1 > maxRZ) maxRZ = z1;
  }
  const cx = Number.isFinite(minRX) ? (minRX + maxRX) * 0.5 : layout.landmark.x;
  const cz = Number.isFinite(minRZ) ? (minRZ + maxRZ) * 0.5 : layout.landmark.z;

  const isClear = (px: number, pz: number): boolean => {
    for (const [x0, x1, z0, z1] of layout.roadSegments) {
      if (px >= x0 - 1.5 && px <= x1 + 1.5 && pz >= z0 - 1.5 && pz <= z1 + 1.5) {
        return false;
      }
    }
    for (const b of layout.buildings) {
      if (
        Math.abs(px - b.x) <= b.w * 0.5 + 1.7 &&
        Math.abs(pz - b.z) <= b.d * 0.5 + 1.7
      ) {
        return false;
      }
    }
    if (Math.hypot(px - layout.landmark.x, pz - layout.landmark.z) < 4.5) return false;
    if (Math.hypot(px - layout.garageZone.x, pz - layout.garageZone.z) < 5.0) return false;
    if (Math.hypot(px - layout.spawnPoint.x, pz - layout.spawnPoint.z) < 4.2) return false;
    if (
      Math.hypot(px - layout.shortcutZone.x, pz - layout.shortcutZone.z) <
      layout.shortcutZone.radius + 2.4
    ) {
      return false;
    }
    if (layout.waterStrip) {
      if (
        Math.abs(px - layout.waterStrip.x) <= layout.waterStrip.w * 0.5 + 2.6 &&
        Math.abs(pz - layout.waterStrip.z) <= layout.waterStrip.d * 0.5 + 2.6
      ) {
        return false;
      }
    }
    for (const [bx, bz] of layout.bellSpots) {
      if (Math.hypot(px - bx, pz - bz) < 2.6) return false;
    }
    for (const prop of layout.props) {
      if (Math.hypot(px - prop.x, pz - prop.z) < 2.4) return false;
    }
    for (const v of layout.villagers) {
      if (Math.hypot(px - v.x, pz - v.z) < 2.4) return false;
    }
    return true;
  };

  for (const radius of [6.5, 9, 11.5, 14, 17, 20.5, 24]) {
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2 + 0.28;
      const px = Number((cx + Math.cos(ang) * radius).toFixed(2));
      const pz = Number((cz + Math.sin(ang) * radius).toFixed(2));
      if (isClear(px, pz)) {
        const facing = Math.atan2(cx - px, cz - pz);
        return { x: px, z: pz, facing };
      }
    }
  }

  return {
    x: Number((cx - 12).toFixed(2)),
    z: Number((cz + 12).toFixed(2)),
    facing: Math.PI * 0.25,
  };
}

export interface BazaarStallPlacement {
  x: number;
  z: number;
  facing: number;
  variant: 'dhaba' | 'tapri' | 'thela' | 'textile';
}

/**
 * Finds clear sidewalk spots along town streets for non-repeating Indian bazaar stalls
 * (Dhaba, Chai Tapri, Flower Thela, Textile Shop) strictly outside roads and buildings.
 */
export function findClearBazaarSpots(
  layout: TownLayoutConfig,
  noticeBoardPos: { x: number; z: number },
  maxStalls = 3,
): BazaarStallPlacement[] {
  const placed: BazaarStallPlacement[] = [];
  const variants: Array<'dhaba' | 'tapri' | 'thela' | 'textile'> = [
    'dhaba',
    'tapri',
    'thela',
    'textile',
  ];

  const isSpotClear = (px: number, pz: number): boolean => {
    for (const [x0, x1, z0, z1] of layout.roadSegments) {
      if (px >= x0 - 1.9 && px <= x1 + 1.9 && pz >= z0 - 1.9 && pz <= z1 + 1.9) {
        return false;
      }
    }
    for (const b of layout.buildings) {
      if (Math.abs(px - b.x) <= b.w * 0.5 + 2.2 && Math.abs(pz - b.z) <= b.d * 0.5 + 2.2) {
        return false;
      }
    }
    if (Math.hypot(px - layout.landmark.x, pz - layout.landmark.z) < 5.0) return false;
    if (Math.hypot(px - layout.garageZone.x, pz - layout.garageZone.z) < 5.2) return false;
    if (Math.hypot(px - layout.spawnPoint.x, pz - layout.spawnPoint.z) < 5.0) return false;
    if (Math.hypot(px - noticeBoardPos.x, pz - noticeBoardPos.z) < 3.6) return false;
    if (
      Math.hypot(px - layout.shortcutZone.x, pz - layout.shortcutZone.z) <
      layout.shortcutZone.radius + 2.8
    ) {
      return false;
    }
    if (layout.waterStrip) {
      if (
        Math.abs(px - layout.waterStrip.x) <= layout.waterStrip.w * 0.5 + 2.8 &&
        Math.abs(pz - layout.waterStrip.z) <= layout.waterStrip.d * 0.5 + 2.8
      ) {
        return false;
      }
    }
    for (const [bx, bz] of layout.bellSpots) {
      if (Math.hypot(px - bx, pz - bz) < 2.8) return false;
    }
    for (const prop of layout.props) {
      if (Math.hypot(px - prop.x, pz - prop.z) < 2.6) return false;
    }
    for (const v of layout.villagers) {
      if (Math.hypot(px - v.x, pz - v.z) < 2.6) return false;
    }
    for (const prev of placed) {
      if (Math.hypot(px - prev.x, pz - prev.z) < 8.0) return false;
    }
    return true;
  };

  // Sample sidewalk spots hugging the primary street edges
  for (const [x0, x1, z0, z1] of layout.roadSegments) {
    const segLenX = x1 - x0;
    const segLenZ = z1 - z0;
    const isNS = segLenZ >= segLenX;
    const midX = (x0 + x1) * 0.5;
    const midZ = (z0 + z1) * 0.5;
    const candidates: Array<{ x: number; z: number; facing: number }> = isNS
      ? [
          { x: x0 - 2.35, z: midZ - Math.min(8, segLenZ * 0.22), facing: Math.PI / 2 },
          { x: x1 + 2.35, z: midZ + Math.min(8, segLenZ * 0.22), facing: -Math.PI / 2 },
          { x: x0 - 2.35, z: midZ + Math.min(10, segLenZ * 0.28), facing: Math.PI / 2 },
        ]
      : [
          { x: midX - Math.min(8, segLenX * 0.22), z: z0 - 2.35, facing: 0 },
          { x: midX + Math.min(8, segLenX * 0.22), z: z1 + 2.35, facing: Math.PI },
          { x: midX + Math.min(10, segLenX * 0.28), z: z0 - 2.35, facing: 0 },
        ];

    for (const cand of candidates) {
      if (placed.length >= maxStalls) return placed;
      const rx = Number(cand.x.toFixed(2));
      const rz = Number(cand.z.toFixed(2));
      if (isSpotClear(rx, rz)) {
        placed.push({
          x: rx,
          z: rz,
          facing: cand.facing,
          variant: variants[(placed.length + layout.id) % variants.length],
        });
      }
    }
  }

  return placed;
}

export interface StreetVehiclePlacement {
  x: number;
  z: number;
  facing: number;
  kind: 'auto' | 'cycle' | 'scooter';
}

/**
 * Finds clear kerbside parking spots along town streets for non-repeating Indian street vehicles
 * (decorated Auto-Rickshaw, classic Indian Bicycle, retro Scooter) clear of roads, buildings & stalls.
 */
export function findClearStreetVehicleSpots(
  layout: TownLayoutConfig,
  noticeBoardPos: { x: number; z: number },
  stalls: BazaarStallPlacement[],
  maxVehicles = 3,
): StreetVehiclePlacement[] {
  const placed: StreetVehiclePlacement[] = [];
  const kinds: Array<'auto' | 'cycle' | 'scooter'> = ['auto', 'cycle', 'scooter'];

  const isSpotClear = (px: number, pz: number): boolean => {
    for (const [x0, x1, z0, z1] of layout.roadSegments) {
      if (px >= x0 - 1.45 && px <= x1 + 1.45 && pz >= z0 - 1.45 && pz <= z1 + 1.45) {
        return false;
      }
    }
    for (const b of layout.buildings) {
      if (Math.abs(px - b.x) <= b.w * 0.5 + 1.8 && Math.abs(pz - b.z) <= b.d * 0.5 + 1.8) {
        return false;
      }
    }
    if (Math.hypot(px - layout.landmark.x, pz - layout.landmark.z) < 4.5) return false;
    if (Math.hypot(px - layout.garageZone.x, pz - layout.garageZone.z) < 5.0) return false;
    if (Math.hypot(px - layout.spawnPoint.x, pz - layout.spawnPoint.z) < 4.5) return false;
    if (Math.hypot(px - noticeBoardPos.x, pz - noticeBoardPos.z) < 3.0) return false;
    if (
      Math.hypot(px - layout.shortcutZone.x, pz - layout.shortcutZone.z) <
      layout.shortcutZone.radius + 2.2
    ) {
      return false;
    }
    if (layout.waterStrip) {
      if (
        Math.abs(px - layout.waterStrip.x) <= layout.waterStrip.w * 0.5 + 2.4 &&
        Math.abs(pz - layout.waterStrip.z) <= layout.waterStrip.d * 0.5 + 2.4
      ) {
        return false;
      }
    }
    for (const [bx, bz] of layout.bellSpots) {
      if (Math.hypot(px - bx, pz - bz) < 2.4) return false;
    }
    for (const prop of layout.props) {
      if (Math.hypot(px - prop.x, pz - prop.z) < 2.2) return false;
    }
    for (const v of layout.villagers) {
      if (Math.hypot(px - v.x, pz - v.z) < 2.4) return false;
    }
    for (const st of stalls) {
      if (Math.hypot(px - st.x, pz - st.z) < 3.4) return false;
    }
    for (const prev of placed) {
      if (Math.hypot(px - prev.x, pz - prev.z) < 6.5) return false;
    }
    return true;
  };

  for (const [x0, x1, z0, z1] of layout.roadSegments) {
    const segLenX = x1 - x0;
    const segLenZ = z1 - z0;
    const isNS = segLenZ >= segLenX;
    const midX = (x0 + x1) * 0.5;
    const midZ = (z0 + z1) * 0.5;
    const candidates: Array<{ x: number; z: number; facing: number }> = isNS
      ? [
          { x: x1 + 1.95, z: midZ - Math.min(11, segLenZ * 0.28), facing: 0 },
          { x: x0 - 1.95, z: midZ + Math.min(11, segLenZ * 0.28), facing: Math.PI },
          { x: x1 + 1.95, z: midZ + 2.5, facing: 0.15 },
        ]
      : [
          { x: midX - Math.min(11, segLenX * 0.28), z: z1 + 1.95, facing: Math.PI / 2 },
          { x: midX + Math.min(11, segLenX * 0.28), z: z0 - 1.95, facing: -Math.PI / 2 },
          { x: midX - 2.5, z: z1 + 1.95, facing: Math.PI / 2 - 0.15 },
        ];

    for (const cand of candidates) {
      if (placed.length >= maxVehicles) return placed;
      const rx = Number(cand.x.toFixed(2));
      const rz = Number(cand.z.toFixed(2));
      if (isSpotClear(rx, rz)) {
        placed.push({
          x: rx,
          z: rz,
          facing: cand.facing,
          kind: kinds[(placed.length + layout.id) % kinds.length],
        });
      }
    }
  }

  return placed;
}

export function findLampBuntingPairs(
  props: Array<{ x: number; z: number; kind: string }>,
): Array<{ ax: number; az: number; bx: number; bz: number }> {
  const lamps = props.filter((p) => p.kind === 'lamp');
  const used = new Set<number>();
  const pairs: Array<{ ax: number; az: number; bx: number; bz: number }> = [];

  for (let i = 0; i < lamps.length; i++) {
    if (used.has(i)) continue;
    for (let j = i + 1; j < lamps.length; j++) {
      if (used.has(j)) continue;
      const a = lamps[i];
      const b = lamps[j];
      const dist = Math.hypot(a.x - b.x, a.z - b.z);
      const sameZ = Math.abs(a.z - b.z) < 2.5;
      const sameX = Math.abs(a.x - b.x) < 2.5;
      if (dist >= 9 && dist <= 16 && (sameZ || sameX)) {
        used.add(i);
        used.add(j);
        pairs.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z });
        break;
      }
    }
  }
  return pairs;
}

const DITCH_VEHICLE_COLORS = [
  0xe67e22,
  0x2563eb,
  0x16a34a,
  0xdc2626,
  0x9333ea,
  0x0891b2,
  0xca8a04,
  0xe11d48,
];

export function buildHighwayDitchRescues(): DitchRescueSite[] {
  const highwayLinks = WORLD_ROAD_LINKS.filter((l) => l.kind === 'highway');
  const step = Math.max(1, Math.floor(highwayLinks.length / 8));
  const picked = highwayLinks.filter((_, i) => i % step === 0).slice(0, 8);
  const sites: DitchRescueSite[] = [];

  picked.forEach((link, idx) => {
    const midIdx = Math.floor(link.points.length / 2);
    const pA = link.points[Math.max(0, midIdx - 1)];
    const pB = link.points[Math.min(link.points.length - 1, midIdx)];
    const roadX = (pA.x + pB.x) * 0.5;
    const roadZ = (pA.z + pB.z) * 0.5;
    const dx = pB.x - pA.x;
    const dz = pB.z - pA.z;
    const len = Math.max(1, Math.hypot(dx, dz));
    const nx = -dz / len;
    const nz = dx / len;
    const side = idx % 2 === 0 ? 1 : -1;
    const x = Number((roadX + nx * 7.8 * side).toFixed(1));
    const z = Number((roadZ + nz * 7.8 * side).toFixed(1));

    const fromTown = getOpenWorldTown(link.fromTownId);
    const toTown = getOpenWorldTown(link.toTownId);
    const nearest = findNearestTown(roadX, roadZ).town;

    sites.push({
      id: `ditch-${link.id}`,
      title: `${fromTown.name.split(' ')[0]}–${toTown.name.split(' ')[0]} Pass`,
      region: nearest.region,
      x,
      z,
      roadX: Number(roadX.toFixed(1)),
      roadZ: Number(roadZ.toFixed(1)),
      facing: Math.atan2(dx, dz) + side * 0.55,
      vehicleColor: DITCH_VEHICLE_COLORS[idx % DITCH_VEHICLE_COLORS.length],
      pullProgressPct: 0,
      rescued: false,
      rewardCoins: 42 + (idx % 4) * 6,
    });
  });

  return sites;
}

export function generateNoticeContractsForTown(
  townId: number,
  regionTrust: number,
  completedCount: number,
  ditchRescues: DitchRescueSite[],
): NoticeContract[] {
  const origin = getOpenWorldTown(townId);
  const cargoPool: CargoKind[] = ['groceries', 'firewood', 'parcel'];

  // Sort neighboring towns by medium highway/gravel proximity for crisp 2-stop routes
  const neighbors = OPEN_WORLD_TOWNS.filter((t) => t.id !== origin.id)
    .map((t) => ({
      town: t,
      dist: Math.hypot(t.worldX - origin.worldX, t.worldZ - origin.worldZ),
    }))
    .sort((a, b) => a.dist - b.dist);

  const stopTownA = neighbors[0]?.town ?? getOpenWorldTown((townId % 20) + 1);
  const stopTownB = neighbors[2]?.town ?? neighbors[1]?.town ?? stopTownA;
  const cargoKind = cargoPool[(townId + completedCount) % cargoPool.length];
  const trustBonus = Math.round(regionTrust * 0.2);

  const freightStops: NoticeContractStop[] = [
    {
      townId: stopTownA.id,
      townName: stopTownA.name,
      x: stopTownA.worldX,
      z: stopTownA.worldZ + 12,
      label: `Stop 1: Deliver ${cargoKind} to ${stopTownA.name}`,
      done: false,
    },
    {
      townId: stopTownB.id,
      townName: stopTownB.name,
      x: stopTownB.worldX,
      z: stopTownB.worldZ + 12,
      label: `Stop 2: Final drop in ${stopTownB.name}`,
      done: false,
    },
  ];

  const multiFreight: NoticeContract = {
    id: `nb-freight-${townId}-${completedCount}`,
    kind: 'multi_freight',
    originTownId: origin.id,
    originTownName: origin.name,
    title: `${origin.region} Multi-Drop Run`,
    summary: `Haul ${cargoKind} across ${stopTownA.name} & ${stopTownB.name} before the storm clock runs down.`,
    stops: freightStops,
    currentStopIdx: 0,
    snowRequired: 0,
    snowDone: 0,
    rescueSiteId: null,
    timeLimitSec: 175,
    timeRemainingSec: 175,
    rewardCoins: 68 + trustBonus + Math.min(30, completedCount * 3),
    trustReward: 10,
    cargoKind,
  };

  const stormPlow: NoticeContract = {
    id: `nb-plow-${townId}-${completedCount}`,
    kind: 'storm_plow',
    originTownId: origin.id,
    originTownName: origin.name,
    title: `${origin.name} Storm Emergency`,
    summary: `Attach your Front Cleaner [T] and clear 18 heavy drifts around ${origin.name} streets.`,
    stops: [
      {
        townId: origin.id,
        townName: origin.name,
        x: origin.worldX,
        z: origin.worldZ + 10,
        label: `Clear 18 Snow Drifts in ${origin.name}`,
        done: false,
      },
    ],
    currentStopIdx: 0,
    snowRequired: 18,
    snowDone: 0,
    rescueSiteId: null,
    timeLimitSec: 95,
    timeRemainingSec: 95,
    rewardCoins: 54 + Math.round(trustBonus * 0.8),
    trustReward: 8,
    cargoKind: null,
  };

  const unrescued = ditchRescues
    .filter((s) => !s.rescued)
    .sort(
      (a, b) =>
        Math.hypot(a.x - origin.worldX, a.z - origin.worldZ) -
        Math.hypot(b.x - origin.worldX, b.z - origin.worldZ),
    );
  const rescueTarget =
    unrescued[0] ??
    ditchRescues.slice().sort(
      (a, b) =>
        Math.hypot(a.x - origin.worldX, a.z - origin.worldZ) -
        Math.hypot(b.x - origin.worldX, b.z - origin.worldZ),
    )[0];

  const ditchContract: NoticeContract = {
    id: `nb-rescue-${townId}-${rescueTarget ? rescueTarget.id : 'road'}-${completedCount}`,
    kind: 'ditch_rescue',
    originTownId: origin.id,
    originTownName: origin.name,
    title: `Winch Tow: ${rescueTarget ? rescueTarget.title : 'Highway Pass'}`,
    summary: rescueTarget
      ? `Drive to the stranded sedan in ${rescueTarget.title}, hook your tow strap [U] within 12m, and haul it onto the road.`
      : `Clear road hazards along ${origin.region} highway.`,
    stops: rescueTarget
      ? [
          {
            townId: origin.id,
            townName: rescueTarget.title,
            x: rescueTarget.x,
            z: rescueTarget.z,
            label: `Tow stranded car back onto ${rescueTarget.title}`,
            done: false,
          },
        ]
      : [],
    currentStopIdx: 0,
    snowRequired: 0,
    snowDone: 0,
    rescueSiteId: rescueTarget?.id ?? null,
    timeLimitSec: 145,
    timeRemainingSec: 145,
    rewardCoins: (rescueTarget?.rewardCoins ?? 46) + 24 + Math.round(trustBonus * 0.7),
    trustReward: 12,
    cargoKind: null,
  };

  return [multiFreight, stormPlow, ditchContract];
}

export function stepTrailerKinematics(
  trailer: TrailerState,
  truckX: number,
  truckZ: number,
  truckHeading: number,
  truckSpeed: number,
  dt: number,
): void {
  if (!trailer.hitched) return;

  const hitchOffset = 2.05;
  const tongueLength = 2.45;
  const hitchX = truckX - Math.sin(truckHeading) * hitchOffset;
  const hitchZ = truckZ - Math.cos(truckHeading) * hitchOffset;

  const dx = hitchX - trailer.x;
  const dz = hitchZ - trailer.z;
  const dist = Math.hypot(dx, dz);

  if (dist > 0.05) {
    let targetHeading = Math.atan2(dx, dz);
    const maxAngle = (72 * Math.PI) / 180;
    const diff = Math.atan2(
      Math.sin(targetHeading - truckHeading),
      Math.cos(targetHeading - truckHeading),
    );
    const clampedDiff = Math.max(-maxAngle, Math.min(maxAngle, diff));
    targetHeading = truckHeading + clampedDiff;

    const blend = Math.min(1, dt * (6.5 + Math.abs(truckSpeed) * 0.4));
    const delta = Math.atan2(
      Math.sin(targetHeading - trailer.heading),
      Math.cos(targetHeading - trailer.heading),
    );
    trailer.heading += delta * blend;
  }

  trailer.x = hitchX - Math.sin(trailer.heading) * tongueLength;
  trailer.z = hitchZ - Math.cos(trailer.heading) * tongueLength;
  trailer.wheelSpin += (truckSpeed / 0.36) * dt;
}

export interface WinchPullResult {
  snapped: boolean;
  completed: boolean;
  distanceM: number;
  pulling: boolean;
}

export function stepWinchPull(
  site: DitchRescueSite,
  truckX: number,
  truckZ: number,
  truckHeading: number,
  truckSpeed: number,
  dt: number,
): WinchPullResult {
  const dx = truckX - site.x;
  const dz = truckZ - site.z;
  const distanceM = Math.hypot(dx, dz);

  if (site.rescued) {
    return { snapped: false, completed: false, distanceM, pulling: false };
  }

  if (distanceM > WINCH_SNAP_RANGE_M) {
    return { snapped: true, completed: false, distanceM, pulling: false };
  }

  const pulling = truckSpeed > 1.25 && distanceM >= 3.2;
  if (!pulling) {
    return { snapped: false, completed: false, distanceM, pulling: false };
  }

  // Reward pulling smoothly away from the ditch toward the road centerline
  const fx = Math.sin(truckHeading);
  const fz = Math.cos(truckHeading);
  const awayDot = Math.abs((dx / Math.max(0.1, distanceM)) * fx + (dz / Math.max(0.1, distanceM)) * fz);
  const tensionFactor = 0.55 + awayDot * 0.65;
  const pullSpeedFactor = Math.min(1.6, truckSpeed / 8.5);
  const progressGain = 26 * tensionFactor * pullSpeedFactor * dt;

  const prevPct = site.pullProgressPct;
  site.pullProgressPct = Math.min(100, prevPct + progressGain);
  const frac = site.pullProgressPct / 100;
  site.x = site.x + (site.roadX - site.x) * Math.min(1, progressGain / Math.max(1, 100 - prevPct));
  site.z = site.z + (site.roadZ - site.z) * Math.min(1, progressGain / Math.max(1, 100 - prevPct));
  if (frac >= 0.995) {
    site.x = site.roadX;
    site.z = site.roadZ;
    site.pullProgressPct = 100;
    site.rescued = true;
    return { snapped: false, completed: true, distanceM, pulling: true };
  }

  return { snapped: false, completed: false, distanceM, pulling: true };
}

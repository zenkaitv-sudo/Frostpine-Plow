import { LandmarkKind, SeasonId, WeatherId } from './types';

export interface LevelSpec {
  id: number;
  name: string;
  subtitle: string;
  chapter: number;
  seasonTag: string;
  landmark: LandmarkKind;
  weather: WeatherId;
  durationSec: number;
  targetPct: number;
  snowSpacing: number;
  deepChance: number;
  pickupCount: number;
  coinMult: number;
  hasSnowSqualls: boolean;
  mapX: number; // 0..100 percentage on Regional Town Map
  mapY: number; // 0..100 percentage on Regional Town Map
  accentHex: string;
}

export interface LevelChapter {
  id: number;
  title: string;
  seasonTag: string;
  startLevel: number;
  endLevel: number;
}

export interface WeatherSpec {
  id: WeatherId;
  label: string;
  season: SeasonId;
  debrisLabel: string;
  hazardLabel: string;
  isWinterScene: boolean;
  skyColor: number;
  fogDensity: number;
  keyColor: number;
  keyIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  envIntensity: number;
  groundColor: number;
  peakCapColor: number;
  hazardColor: number;
  hazardRoughness: number;
  hazardMetalness: number;
  hazardGrip: number;
  debrisPalette: [number, number, number, number];
  treePalette: [number, number, number, number];
  windX: number;
  windZ: number;
  flakeSpeedMult: number;
  nightGlow: number;
}

export const WEATHERS: Record<WeatherId, WeatherSpec> = {
  winter: {
    id: 'winter',
    label: 'Winter Sun',
    season: 'winter',
    debrisLabel: 'Snow',
    hazardLabel: 'Ice Patch',
    isWinterScene: true,
    skyColor: 0xcfe2f2,
    fogDensity: 0.0058,
    keyColor: 0xffcf99,
    keyIntensity: 2.0,
    hemiSky: 0xa7cef2,
    hemiGround: 0x45586e,
    hemiIntensity: 0.85,
    envIntensity: 1.0,
    groundColor: 0xe6eff7,
    peakCapColor: 0xf0f6fb,
    hazardColor: 0x9bd7f5,
    hazardRoughness: 0.14,
    hazardMetalness: 0.18,
    hazardGrip: 1.15,
    debrisPalette: [0xffffff, 0xf2f7fc, 0xe4effa, 0xd4e6f8],
    treePalette: [0x2b5842, 0x26503b, 0x32644b, 0x224835],
    windX: 0.4,
    windZ: 0.2,
    flakeSpeedMult: 1.0,
    nightGlow: 0.15,
  },
  autumn: {
    id: 'autumn',
    label: 'Autumn Leaves',
    season: 'autumn',
    debrisLabel: 'Leaves',
    hazardLabel: 'Mud Puddle',
    isWinterScene: false,
    skyColor: 0xebb98a,
    fogDensity: 0.0062,
    keyColor: 0xffa65c,
    keyIntensity: 2.05,
    hemiSky: 0xf2bf8c,
    hemiGround: 0x5c3e26,
    hemiIntensity: 0.78,
    envIntensity: 0.72,
    groundColor: 0xa68353,
    peakCapColor: 0xb57c4a,
    hazardColor: 0x593a22,
    hazardRoughness: 0.06,
    hazardMetalness: 0.14,
    hazardGrip: 1.35,
    debrisPalette: [0xd95f18, 0xe88b1e, 0xb83524, 0xf2b830],
    treePalette: [0xc95f20, 0xdc8826, 0x993822, 0xb87624],
    windX: 1.5,
    windZ: 0.6,
    flakeSpeedMult: 1.1,
    nightGlow: 0.55,
  },
  spring: {
    id: 'spring',
    label: 'Spring Petals',
    season: 'spring',
    debrisLabel: 'Petals',
    hazardLabel: 'Rain Puddle',
    isWinterScene: false,
    skyColor: 0xd6ecfa,
    fogDensity: 0.0056,
    keyColor: 0xfff0cc,
    keyIntensity: 2.05,
    hemiSky: 0xb8e2fa,
    hemiGround: 0x4c7844,
    hemiIntensity: 0.88,
    envIntensity: 0.92,
    groundColor: 0x7fb06b,
    peakCapColor: 0x6c9c5d,
    hazardColor: 0x4a94d4,
    hazardRoughness: 0.04,
    hazardMetalness: 0.36,
    hazardGrip: 1.05,
    debrisPalette: [0xffb3c8, 0xffd6e2, 0xf799bd, 0xfff0f5],
    treePalette: [0x3d8f58, 0x4da66a, 0xe68aad, 0x56ad6e],
    windX: 1.1,
    windZ: 0.35,
    flakeSpeedMult: 0.95,
    nightGlow: 0.15,
  },
  summer: {
    id: 'summer',
    label: 'Summer Dunes',
    season: 'summer',
    debrisLabel: 'Sand',
    hazardLabel: 'Oil Slick',
    isWinterScene: false,
    skyColor: 0xf7dfab,
    fogDensity: 0.0056,
    keyColor: 0xffe099,
    keyIntensity: 2.2,
    hemiSky: 0xffe7b8,
    hemiGround: 0x785c38,
    hemiIntensity: 0.82,
    envIntensity: 0.95,
    groundColor: 0xcfb17a,
    peakCapColor: 0xb89660,
    hazardColor: 0x292f38,
    hazardRoughness: 0.08,
    hazardMetalness: 0.48,
    hazardGrip: 0.92,
    debrisPalette: [0xe8c788, 0xdcb46c, 0xf2d9a2, 0xc99f54],
    treePalette: [0x2e6e3f, 0x3b7d48, 0x266135, 0x458852],
    windX: 2.4,
    windZ: 0.9,
    flakeSpeedMult: 1.25,
    nightGlow: 0.1,
  },
  monsoon: {
    id: 'monsoon',
    label: 'Monsoon Rain',
    season: 'spring',
    debrisLabel: 'Rain Leaves',
    hazardLabel: 'Flooded Puddle',
    isWinterScene: false,
    skyColor: 0x6f8499,
    fogDensity: 0.0082,
    keyColor: 0xc2d4e6,
    keyIntensity: 1.15,
    hemiSky: 0x7b96ad,
    hemiGround: 0x2d4534,
    hemiIntensity: 0.72,
    envIntensity: 0.62,
    groundColor: 0x4f7d4f,
    peakCapColor: 0x446b44,
    hazardColor: 0x2a5473,
    hazardRoughness: 0.03,
    hazardMetalness: 0.52,
    hazardGrip: 0.94,
    debrisPalette: [0xd4e8fa, 0xb8d6f0, 0x9ec4e6, 0xe8f4ff],
    treePalette: [0x245e38, 0x1d4f2e, 0x2e6e42, 0x1a472a],
    windX: 3.2,
    windZ: 1.4,
    flakeSpeedMult: 3.6,
    nightGlow: 0.42,
  },
  blizzard: {
    id: 'blizzard',
    label: 'Blizzard',
    season: 'winter',
    debrisLabel: 'Snow',
    hazardLabel: 'Black Ice',
    isWinterScene: true,
    skyColor: 0x9fb8cc,
    fogDensity: 0.0098,
    keyColor: 0xd0e2f2,
    keyIntensity: 1.15,
    hemiSky: 0x98b4cc,
    hemiGround: 0x3e4d5e,
    hemiIntensity: 0.72,
    envIntensity: 0.68,
    groundColor: 0xdce8f2,
    peakCapColor: 0xeef5fc,
    hazardColor: 0x7bc2eb,
    hazardRoughness: 0.1,
    hazardMetalness: 0.24,
    hazardGrip: 0.95,
    debrisPalette: [0xffffff, 0xebf3fa, 0xddeaf7, 0xcfe1f2],
    treePalette: [0x244c3a, 0x1f4333, 0x2b5842, 0x1b3c2d],
    windX: 7.0,
    windZ: 3.4,
    flakeSpeedMult: 2.25,
    nightGlow: 0.6,
  },
  aurora: {
    id: 'aurora',
    label: 'Aurora Night',
    season: 'winter',
    debrisLabel: 'Snow',
    hazardLabel: 'Frost Ice',
    isWinterScene: true,
    skyColor: 0x102238,
    fogDensity: 0.0085,
    keyColor: 0x4ee8be,
    keyIntensity: 0.85,
    hemiSky: 0x265c6b,
    hemiGround: 0x101828,
    hemiIntensity: 0.42,
    envIntensity: 0.18,
    groundColor: 0xbcd0e4,
    peakCapColor: 0xc2d8ec,
    hazardColor: 0x62c7db,
    hazardRoughness: 0.1,
    hazardMetalness: 0.25,
    hazardGrip: 1.0,
    debrisPalette: [0xe6f3ff, 0xd6eafc, 0xc8e3f7, 0xb6d9f2],
    treePalette: [0x1c4234, 0x183a2d, 0x224d3d, 0x143227],
    windX: 0.6,
    windZ: -0.3,
    flakeSpeedMult: 0.9,
    nightGlow: 1.0,
  },
};

export const WEATHER_ORDER: WeatherId[] = [
  'winter',
  'blizzard',
  'monsoon',
  'autumn',
  'spring',
  'summer',
  'aurora',
];

export const LEVELS: LevelSpec[] = [
  {
    id: 1,
    name: 'Frostpine Hollow',
    subtitle: 'Alpine plaza, stone fountain & clocktower avenues',
    chapter: 1,
    seasonTag: 'Winter Sun',
    landmark: 'fountain',
    weather: 'winter',
    durationSec: 110,
    targetPct: 74,
    snowSpacing: 1.75,
    deepChance: 0.12,
    pickupCount: 6,
    coinMult: 1.0,
    hasSnowSqualls: false,
    mapX: 12,
    mapY: 74,
    accentHex: '#38bdf8',
  },
  {
    id: 2,
    name: 'Harborwatch Quay',
    subtitle: 'Seaside docks, striped lighthouse, cranes & pier boardwalks',
    chapter: 1,
    seasonTag: 'Coastal Squall',
    landmark: 'lighthouse',
    weather: 'blizzard',
    durationSec: 110,
    targetPct: 76,
    snowSpacing: 1.72,
    deepChance: 0.18,
    pickupCount: 7,
    coinMult: 1.25,
    hasSnowSqualls: true,
    mapX: 28,
    mapY: 50,
    accentHex: '#60a5fa',
  },
  {
    id: 3,
    name: 'Maplecroft Orchard',
    subtitle: 'Spinning windmill, covered timber bridge & harvest lanes',
    chapter: 2,
    seasonTag: 'Autumn Harvest',
    landmark: 'windmill',
    weather: 'autumn',
    durationSec: 110,
    targetPct: 78,
    snowSpacing: 1.7,
    deepChance: 0.2,
    pickupCount: 7,
    coinMult: 1.45,
    hasSnowSqualls: true,
    mapX: 46,
    mapY: 72,
    accentHex: '#f59e0b',
  },
  {
    id: 4,
    name: 'Sakura Canal Town',
    subtitle: 'Twin canal boulevards, arch bridges & flower conservatory',
    chapter: 3,
    seasonTag: 'Spring Blossom',
    landmark: 'canal',
    weather: 'spring',
    durationSec: 110,
    targetPct: 80,
    snowSpacing: 1.68,
    deepChance: 0.22,
    pickupCount: 8,
    coinMult: 1.65,
    hasSnowSqualls: true,
    mapX: 60,
    mapY: 36,
    accentHex: '#f472b6',
  },
  {
    id: 5,
    name: 'Suncrest Oasis',
    subtitle: 'Desert palm spring, adobe mission arch & canyon speedway',
    chapter: 4,
    seasonTag: 'Summer Dunes',
    landmark: 'oasis',
    weather: 'summer',
    durationSec: 105,
    targetPct: 80,
    snowSpacing: 1.68,
    deepChance: 0.24,
    pickupCount: 8,
    coinMult: 1.85,
    hasSnowSqualls: true,
    mapX: 76,
    mapY: 68,
    accentHex: '#eab308',
  },
  {
    id: 6,
    name: 'Glacier Peak Spa',
    subtitle: 'Steaming hot springs, ski gondola lift & aurora hairpins',
    chapter: 5,
    seasonTag: 'Aurora Night',
    landmark: 'hotsprings',
    weather: 'aurora',
    durationSec: 105,
    targetPct: 82,
    snowSpacing: 1.66,
    deepChance: 0.26,
    pickupCount: 9,
    coinMult: 2.1,
    hasSnowSqualls: false,
    mapX: 52,
    mapY: 18,
    accentHex: '#34d399',
  },
  {
    id: 7,
    name: 'Ironwood Foundry',
    subtitle: 'Waterwheel sawmill, steel rail bridge & twin storm loops',
    chapter: 5,
    seasonTag: 'Timber Storm',
    landmark: 'sawmill',
    weather: 'blizzard',
    durationSec: 100,
    targetPct: 84,
    snowSpacing: 1.64,
    deepChance: 0.28,
    pickupCount: 9,
    coinMult: 2.35,
    hasSnowSqualls: true,
    mapX: 84,
    mapY: 36,
    accentHex: '#94a3b8',
  },
  {
    id: 8,
    name: 'Starlight Citadel',
    subtitle: 'Grand observatory dome, festival bandstand & octagonal ring',
    chapter: 6,
    seasonTag: 'Grand Aurora',
    landmark: 'observatory',
    weather: 'aurora',
    durationSec: 100,
    targetPct: 86,
    snowSpacing: 1.62,
    deepChance: 0.3,
    pickupCount: 10,
    coinMult: 2.75,
    hasSnowSqualls: true,
    mapX: 88,
    mapY: 16,
    accentHex: '#a78bfa',
  },
];

export const LEVEL_CHAPTERS: LevelChapter[] = [
  { id: 1, title: 'Valley & Coast', seasonTag: 'Winter & Blizzard', startLevel: 1, endLevel: 2 },
  { id: 2, title: 'Harvest Heartland', seasonTag: 'Autumn Leaves', startLevel: 3, endLevel: 4 },
  { id: 3, title: 'Sun & Summit', seasonTag: 'Summer & Aurora', startLevel: 5, endLevel: 6 },
  { id: 4, title: 'Foundry & Citadel', seasonTag: 'Master Finale', startLevel: 7, endLevel: 8 },
];

export function getLevelSpec(levelId: number): LevelSpec {
  const clamped = Math.max(1, Math.min(LEVELS.length, levelId));
  return LEVELS[clamped - 1];
}

export function getNextWeather(current: WeatherId): WeatherId {
  const idx = WEATHER_ORDER.indexOf(current);
  return WEATHER_ORDER[(idx + 1) % WEATHER_ORDER.length];
}

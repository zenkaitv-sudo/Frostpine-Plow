import { getTownLayout, TownLayoutConfig } from './townLayout';
import {
  LandmarkKind,
  RoadSurfaceKind,
  TownVisualStyle,
  WeatherId,
} from './types';

export const OPEN_WORLD_HALF_EXTENT = 780;
export const TOWN_STREAM_RADIUS = 165;

export type OpenWorldRegion =
  | 'Alpine Valley'
  | 'Coastal Bay'
  | 'Orchard & Riverlands'
  | 'Sunstone Canyon'
  | 'Northern Peaks';

export interface OpenWorldTownSpec {
  id: number;
  name: string;
  subtitle: string;
  region: OpenWorldRegion;
  worldX: number;
  worldZ: number;
  radius: number;
  weather: WeatherId;
  visualStyle: TownVisualStyle;
  roadSurface: RoadSurfaceKind;
  roadTint: number;
  groundTint: number;
  landmark: LandmarkKind;
  templateTownId: number;
  mapX: number; // 0..100
  mapY: number; // 0..100
  accentHex: string;
  specialty: string;
}

export interface WorldRoadLink {
  id: string;
  fromTownId: number;
  toTownId: number;
  kind: 'highway' | 'gravel' | 'bridge' | 'footpath';
  width: number;
  surface: RoadSurfaceKind;
  speedLimitKmh: number;
  hasBridgeOverWater?: boolean;
  points: Array<{ x: number; z: number }>;
}

export interface WorldSignpostSpec {
  id: string;
  x: number;
  z: number;
  facing: number;
  nearTownId: number;
  arms: Array<{ toTownId: number; toTownName: string; distanceM: number; dirX: number; dirZ: number }>;
}

export interface WorldRouteResult {
  fromTownId: number;
  toTownId: number;
  townIdsPath: number[];
  waypoints: Array<{ x: number; z: number }>;
  totalDistanceM: number;
  usesFootpath: boolean;
}

export interface WorldSurfaceSample {
  nearestTown: OpenWorldTownSpec;
  distToTownCenter: number;
  insideTown: boolean;
  onRoad: boolean;
  onFootpath: boolean;
  surfaceKind: RoadSurfaceKind | 'terrain';
  speedLimitKmh: number | null;
  roadLabel: string;
}

export const WORLD_MAP_BOUNDS = {
  minX: -490,
  maxX: 660,
  minZ: -600,
  maxZ: 460,
} as const;

/**
 * Canonical projection from 3D world (x, z) coordinates to 0..100 SVG map percentages.
 * Used identically for town pins, road polylines, live player marker, and chore/contract pins.
 */
export function worldToMapPercent(wx: number, wz: number): { mapX: number; mapY: number } {
  const spanX = WORLD_MAP_BOUNDS.maxX - WORLD_MAP_BOUNDS.minX;
  const spanZ = WORLD_MAP_BOUNDS.maxZ - WORLD_MAP_BOUNDS.minZ;
  const rawX = 6 + ((wx - WORLD_MAP_BOUNDS.minX) / spanX) * 88;
  const rawY = 8 + ((wz - WORLD_MAP_BOUNDS.minZ) / spanZ) * 84;
  return {
    mapX: Math.round(Math.max(3, Math.min(97, rawX)) * 100) / 100,
    mapY: Math.round(Math.max(3, Math.min(97, rawY)) * 100) / 100,
  };
}

export function computeBridgeColliderCircles(
  link: WorldRoadLink,
): Array<{ x: number; z: number; radius: number; kind: 'rock' | 'post' }> {
  if (link.kind !== 'bridge') return [];
  const circles: Array<{ x: number; z: number; radius: number; kind: 'rock' | 'post' }> = [];
  const riverSpanHalf = 34;

  for (let s = 0; s < link.points.length - 1; s++) {
    const a = link.points[s];
    const b = link.points[s + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const segLen = Math.hypot(dx, dz);
    if (segLen < 0.01) continue;
    const angle = Math.atan2(dx, dz);
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const cx = (a.x + b.x) * 0.5;
    const cz = (a.z + b.z) * 0.5;

    if (s === 0) {
      const clearStart = link.width * 0.5 + 4.4;
      const bankOffsets = [clearStart, clearStart + 6.8, clearStart + 13.6, clearStart + 20.4];
      for (const side of [-1, 1]) {
        for (const absOffX of bankOffsets) {
          if (absOffX > riverSpanHalf - 1.5) continue;
          const localOffX = side * absOffX;
          for (const localOffZ of [-4.2, 4.2]) {
            circles.push({
              x: cx + localOffX * cosA + localOffZ * sinA,
              z: cz - localOffX * sinA + localOffZ * cosA,
              radius: 3.0,
              kind: 'rock',
            });
          }
        }
      }
    }

    const railLen = Math.min(segLen * 0.82, 42);
    const postCount = 7;
    for (const side of [-1, 1]) {
      const railColliderOffX = side * (link.width * 0.5 + 0.55);
      for (let p = 0; p < postCount; p++) {
        const pz = -railLen * 0.48 + (p / (postCount - 1)) * (railLen * 0.96);
        circles.push({
          x: cx + railColliderOffX * cosA + pz * sinA,
          z: cz - railColliderOffX * sinA + pz * cosA,
          radius: 0.24,
          kind: 'post',
        });
      }
    }
  }

  return circles;
}

const RAW_OPEN_WORLD_TOWNS: OpenWorldTownSpec[] = [
  // Region 1: Alpine Valley (Center-South-West)
  {
    id: 1,
    name: 'Frostpine Hollow',
    subtitle: 'Timber plaza, stone fountain & bakery corner',
    region: 'Alpine Valley',
    worldX: 0,
    worldZ: 0,
    radius: 50,
    weather: 'winter',
    visualStyle: 'alpine_asphalt',
    roadSurface: 'asphalt',
    roadTint: 0xe6edf5,
    groundTint: 0xe6eff7,
    landmark: 'fountain',
    templateTownId: 1,
    mapX: 34,
    mapY: 56,
    accentHex: '#38bdf8',
    specialty: 'Fresh Bread & Plaza Goods',
  },
  {
    id: 2,
    name: 'Harborwatch Quay',
    subtitle: 'Lighthouse pier, drydock cranes & salty sea breeze',
    region: 'Coastal Bay',
    worldX: -220,
    worldZ: 180,
    radius: 50,
    weather: 'monsoon',
    visualStyle: 'coastal_cobble',
    roadSurface: 'cobble',
    roadTint: 0xdbe2ea,
    groundTint: 0xd8e5f0,
    landmark: 'lighthouse',
    templateTownId: 2,
    mapX: 19,
    mapY: 70,
    accentHex: '#60a5fa',
    specialty: 'Fresh Fish & Harbor Crates',
  },
  {
    id: 3,
    name: 'Maplecroft Orchard',
    subtitle: 'Spinning mill, cider barn & golden maple rows',
    region: 'Orchard & Riverlands',
    worldX: 210,
    worldZ: 160,
    radius: 50,
    weather: 'autumn',
    visualStyle: 'autumn_timber',
    roadSurface: 'timber',
    roadTint: 0xd8bfa2,
    groundTint: 0xb58d5a,
    landmark: 'windmill',
    templateTownId: 3,
    mapX: 52,
    mapY: 68,
    accentHex: '#f59e0b',
    specialty: 'Apples, Flour & Firewood',
  },
  {
    id: 4,
    name: 'Sakura Canal Town',
    subtitle: 'Twin waterways, arch footbridges & flower market',
    region: 'Orchard & Riverlands',
    worldX: 190,
    worldZ: -170,
    radius: 50,
    weather: 'spring',
    visualStyle: 'blossom_brick',
    roadSurface: 'brick',
    roadTint: 0xe3d3d9,
    groundTint: 0x82b36e,
    landmark: 'canal',
    templateTownId: 4,
    mapX: 50,
    mapY: 42,
    accentHex: '#f472b6',
    specialty: 'Blossom Groceries & Tea',
  },
  {
    id: 5,
    name: 'Suncrest Oasis',
    subtitle: 'Desert palm spring, adobe market & warm sandstone',
    region: 'Sunstone Canyon',
    worldX: 430,
    worldZ: 240,
    radius: 50,
    weather: 'summer',
    visualStyle: 'canyon_sandstone',
    roadSurface: 'sand',
    roadTint: 0xe5cca0,
    groundTint: 0xd4b57e,
    landmark: 'oasis',
    templateTownId: 5,
    mapX: 70,
    mapY: 75,
    accentHex: '#eab308',
    specialty: 'Citrus Crates & Oasis Water',
  },
  {
    id: 6,
    name: 'Glacier Peak Spa',
    subtitle: 'Steaming hot springs, ski lodge & northern lights',
    region: 'Northern Peaks',
    worldX: -10,
    worldZ: -380,
    radius: 50,
    weather: 'aurora',
    visualStyle: 'aurora_slate',
    roadSurface: 'cobble',
    roadTint: 0xc2d4e8,
    groundTint: 0xbfd3e6,
    landmark: 'hotsprings',
    templateTownId: 6,
    mapX: 33,
    mapY: 25,
    accentHex: '#34d399',
    specialty: 'Thermal Towels & Cocoa',
  },
  {
    id: 7,
    name: 'Ironwood Foundry',
    subtitle: 'Waterwheel sawmill, split firewood & rail depot',
    region: 'Northern Peaks',
    worldX: 390,
    worldZ: -360,
    radius: 50,
    weather: 'blizzard',
    visualStyle: 'autumn_timber',
    roadSurface: 'gravel',
    roadTint: 0xbec7d1,
    groundTint: 0xd1dfe8,
    landmark: 'sawmill',
    templateTownId: 7,
    mapX: 66,
    mapY: 27,
    accentHex: '#94a3b8',
    specialty: 'Seasoned Firewood & Hardware',
  },
  {
    id: 8,
    name: 'Starlight Citadel',
    subtitle: 'Grand hilltop observatory & starry octagonal ring',
    region: 'Northern Peaks',
    worldX: 190,
    worldZ: -560,
    radius: 50,
    weather: 'aurora',
    visualStyle: 'aurora_slate',
    roadSurface: 'asphalt',
    roadTint: 0xcbd5e1,
    groundTint: 0xb9cce0,
    landmark: 'observatory',
    templateTownId: 8,
    mapX: 50,
    mapY: 11,
    accentHex: '#a78bfa',
    specialty: 'Stargazer Lenses & Mail',
  },

  // Towns 9 - 20: Expanding the Open World across all 5 regions
  {
    id: 9,
    name: 'Stonebridge Crossing',
    subtitle: 'Twin stone arches, riverside smithy & cobbled square',
    region: 'Alpine Valley',
    worldX: -200,
    worldZ: -30,
    radius: 50,
    weather: 'winter',
    visualStyle: 'coastal_cobble',
    roadSurface: 'cobble',
    roadTint: 0xd2dbe3,
    groundTint: 0xdfe9f2,
    landmark: 'canal',
    templateTownId: 4,
    mapX: 20,
    mapY: 53,
    accentHex: '#38bdf8',
    specialty: 'Hardware Tools & Salt Sacks',
  },
  {
    id: 10,
    name: 'Meadowbrook Green',
    subtitle: 'Wildflower commons, farmstand & sunny garden lanes',
    region: 'Orchard & Riverlands',
    worldX: 10,
    worldZ: 220,
    radius: 50,
    weather: 'monsoon',
    visualStyle: 'blossom_brick',
    roadSurface: 'brick',
    roadTint: 0xe6d6c9,
    groundTint: 0x86b872,
    landmark: 'windmill',
    templateTownId: 3,
    mapX: 35,
    mapY: 74,
    accentHex: '#4ade80',
    specialty: 'Farm Vegetables & Milk',
  },
  {
    id: 11,
    name: 'Birchwood Mill',
    subtitle: 'Stacked birch logs, timber yard & crisp autumn air',
    region: 'Alpine Valley',
    worldX: -210,
    worldZ: -230,
    radius: 50,
    weather: 'autumn',
    visualStyle: 'autumn_timber',
    roadSurface: 'timber',
    roadTint: 0xcfb28c,
    groundTint: 0xaf8856,
    landmark: 'sawmill',
    templateTownId: 7,
    mapX: 19,
    mapY: 37,
    accentHex: '#fb923c',
    specialty: 'Birch Firewood & Lumber',
  },
  {
    id: 12,
    name: 'Driftwood Cove',
    subtitle: 'Sheltered fishing cove, wooden jetties & sea salt air',
    region: 'Coastal Bay',
    worldX: -430,
    worldZ: 240,
    radius: 50,
    weather: 'spring',
    visualStyle: 'coastal_cobble',
    roadSurface: 'timber',
    roadTint: 0xd9cbb8,
    groundTint: 0x9fc48d,
    landmark: 'lighthouse',
    templateTownId: 2,
    mapX: 6,
    mapY: 75,
    accentHex: '#2dd4bf',
    specialty: 'Shellfish Baskets & Rope',
  },
  {
    id: 13,
    name: 'Cloverfield Farms',
    subtitle: 'Red barns, hay bales & winding harvest dirt roads',
    region: 'Orchard & Riverlands',
    worldX: 190,
    worldZ: 390,
    radius: 50,
    weather: 'autumn',
    visualStyle: 'autumn_timber',
    roadSurface: 'gravel',
    roadTint: 0xc9b497,
    groundTint: 0xb08a58,
    landmark: 'windmill',
    templateTownId: 3,
    mapX: 50,
    mapY: 87,
    accentHex: '#facc15',
    specialty: 'Grain Sacks & Fresh Eggs',
  },
  {
    id: 14,
    name: 'Lantern Bay',
    subtitle: 'Paper-lit pier plaza, tea terrace & coastal pines',
    region: 'Coastal Bay',
    worldX: -450,
    worldZ: 20,
    radius: 50,
    weather: 'monsoon',
    visualStyle: 'blossom_brick',
    roadSurface: 'brick',
    roadTint: 0xd8c3c8,
    groundTint: 0xb3cadb,
    landmark: 'lighthouse',
    templateTownId: 2,
    mapX: 5,
    mapY: 57,
    accentHex: '#fb7185',
    specialty: 'Lantern Parcels & Spices',
  },
  {
    id: 15,
    name: 'Pinehaven Crest',
    subtitle: 'High evergreen ridge, ranger post & snowy chalets',
    region: 'Northern Peaks',
    worldX: -230,
    worldZ: -440,
    radius: 50,
    weather: 'winter',
    visualStyle: 'alpine_asphalt',
    roadSurface: 'asphalt',
    roadTint: 0xdfe7f0,
    groundTint: 0xe3eef8,
    landmark: 'fountain',
    templateTownId: 1,
    mapX: 18,
    mapY: 20,
    accentHex: '#7dd3fc',
    specialty: 'Winter Blankets & Logs',
  },
  {
    id: 16,
    name: 'Timberwolf Pass',
    subtitle: 'Mountain switchback outpost & hot stove tavern',
    region: 'Northern Peaks',
    worldX: -440,
    worldZ: -250,
    radius: 50,
    weather: 'blizzard',
    visualStyle: 'alpine_asphalt',
    roadSurface: 'gravel',
    roadTint: 0xc2ccd6,
    groundTint: 0xd5e3ef,
    landmark: 'hotsprings',
    templateTownId: 6,
    mapX: 6,
    mapY: 35,
    accentHex: '#93c5fd',
    specialty: 'Hearth Firewood & Coffee',
  },
  {
    id: 17,
    name: 'Saltmarsh Ferry',
    subtitle: 'Broad boardwalk docks, reed channels & ferry bell',
    region: 'Coastal Bay',
    worldX: -190,
    worldZ: 420,
    radius: 50,
    weather: 'monsoon',
    visualStyle: 'coastal_cobble',
    roadSurface: 'cobble',
    roadTint: 0xd5dce3,
    groundTint: 0x8dbd84,
    landmark: 'canal',
    templateTownId: 4,
    mapX: 21,
    mapY: 89,
    accentHex: '#38bdf8',
    specialty: 'Ferry Mail & Groceries',
  },
  {
    id: 18,
    name: 'Redstone Canyon',
    subtitle: 'Terracotta storefronts, dry arroyo & canyon lookout',
    region: 'Sunstone Canyon',
    worldX: 430,
    worldZ: -10,
    radius: 50,
    weather: 'summer',
    visualStyle: 'canyon_sandstone',
    roadSurface: 'sand',
    roadTint: 0xe4c290,
    groundTint: 0xcf9b63,
    landmark: 'oasis',
    templateTownId: 5,
    mapX: 70,
    mapY: 54,
    accentHex: '#f97316',
    specialty: 'Terracotta Pots & Fruit',
  },
  {
    id: 19,
    name: 'Copper Creek',
    subtitle: 'Creekside workshop, brick mill & warm lantern street',
    region: 'Sunstone Canyon',
    worldX: 610,
    worldZ: 120,
    radius: 50,
    weather: 'autumn',
    visualStyle: 'blossom_brick',
    roadSurface: 'brick',
    roadTint: 0xd9bfb2,
    groundTint: 0xbd8e5c,
    landmark: 'sawmill',
    templateTownId: 7,
    mapX: 84,
    mapY: 64,
    accentHex: '#ea580c',
    specialty: 'Copper Wire & Stove Wood',
  },
  {
    id: 20,
    name: 'Cape Lighthouse',
    subtitle: 'Eastern cliff beacon, stone promenade & telescope point',
    region: 'Sunstone Canyon',
    worldX: 620,
    worldZ: -210,
    radius: 50,
    weather: 'summer',
    visualStyle: 'coastal_cobble',
    roadSurface: 'cobble',
    roadTint: 0xe0d6c3,
    groundTint: 0xc9b583,
    landmark: 'observatory',
    templateTownId: 8,
    mapX: 85,
    mapY: 38,
    accentHex: '#fbbf24',
    specialty: 'Beacon Oil & Sea Salt',
  },
];

export const OPEN_WORLD_TOWNS: OpenWorldTownSpec[] = RAW_OPEN_WORLD_TOWNS.map((t) => {
  const { mapX, mapY } = worldToMapPercent(t.worldX, t.worldZ);
  return { ...t, mapX, mapY };
});

// Graph of connecting roads & pedestrian footpaths across all 20 towns
const RAW_WORLD_LINKS: Array<{
  a: number;
  b: number;
  kind: 'highway' | 'gravel' | 'bridge' | 'footpath';
  bend?: { x: number; z: number };
}> = [
  // Central Frostpine hub & valley
  { a: 1, b: 9, kind: 'highway' },
  { a: 1, b: 10, kind: 'highway' },
  { a: 1, b: 3, kind: 'highway', bend: { x: 105, z: 70 } },
  { a: 1, b: 4, kind: 'highway', bend: { x: 88, z: -85 } },
  { a: 1, b: 6, kind: 'highway', bend: { x: -16, z: -195 } },

  // Coastal Bay West
  { a: 9, b: 2, kind: 'highway', bend: { x: -225, z: 75 } },
  { a: 9, b: 11, kind: 'highway' },
  { a: 9, b: 14, kind: 'bridge' },
  { a: 2, b: 12, kind: 'highway' },
  { a: 2, b: 10, kind: 'highway' },
  { a: 2, b: 17, kind: 'highway' },
  { a: 12, b: 14, kind: 'gravel' },
  { a: 12, b: 17, kind: 'footpath', bend: { x: -330, z: 360 } },
  { a: 14, b: 16, kind: 'gravel' },

  // Orchard & Riverlands South/East
  { a: 10, b: 17, kind: 'bridge' },
  { a: 10, b: 13, kind: 'highway' },
  { a: 10, b: 3, kind: 'footpath', bend: { x: 115, z: 210 } },
  { a: 3, b: 13, kind: 'gravel' },
  { a: 3, b: 5, kind: 'highway' },
  { a: 3, b: 4, kind: 'highway' },
  { a: 3, b: 18, kind: 'highway' },

  // Sunstone Canyon East
  { a: 5, b: 13, kind: 'gravel' },
  { a: 5, b: 18, kind: 'highway' },
  { a: 5, b: 19, kind: 'highway' },
  { a: 18, b: 19, kind: 'highway' },
  { a: 18, b: 20, kind: 'highway' },
  { a: 18, b: 4, kind: 'highway' },
  { a: 19, b: 20, kind: 'footpath', bend: { x: 645, z: -45 } },
  { a: 4, b: 7, kind: 'highway' },
  { a: 20, b: 7, kind: 'gravel' },

  // Northern Peaks
  { a: 4, b: 6, kind: 'highway' },
  { a: 11, b: 15, kind: 'highway' },
  { a: 11, b: 16, kind: 'gravel' },
  { a: 11, b: 6, kind: 'footpath', bend: { x: -115, z: -320 } },
  { a: 15, b: 16, kind: 'gravel' },
  { a: 15, b: 6, kind: 'highway' },
  { a: 15, b: 8, kind: 'highway', bend: { x: -20, z: -505 } },
  { a: 6, b: 7, kind: 'highway' },
  { a: 6, b: 8, kind: 'highway' },
  { a: 7, b: 8, kind: 'highway' },
];

export function getOpenWorldTown(townId: number): OpenWorldTownSpec {
  return OPEN_WORLD_TOWNS.find((t) => t.id === townId) ?? OPEN_WORLD_TOWNS[0];
}

function buildRoadLinks(): WorldRoadLink[] {
  return RAW_WORLD_LINKS.map((raw, idx) => {
    const tA = getOpenWorldTown(raw.a);
    const tB = getOpenWorldTown(raw.b);
    const dx = tB.worldX - tA.worldX;
    const dz = tB.worldZ - tA.worldZ;
    const len = Math.max(1, Math.hypot(dx, dz));
    const ux = dx / len;
    const uz = dz / len;

    // Anchor nicely into each town's outer perimeter road ring (~38m from town center)
    const startPt = { x: tA.worldX + ux * 38, z: tA.worldZ + uz * 38 };
    const endPt = { x: tB.worldX - ux * 38, z: tB.worldZ - uz * 38 };

    const points = raw.bend ? [startPt, raw.bend, endPt] : [startPt, endPt];

    const isFootpath = raw.kind === 'footpath';
    const width = isFootpath ? 2.9 : raw.kind === 'gravel' ? 7.6 : 9.4;
    const surface: RoadSurfaceKind =
      isFootpath
        ? 'footpath'
        : raw.kind === 'bridge'
          ? 'timber'
          : raw.kind === 'gravel'
            ? 'gravel'
            : 'asphalt';
    const speedLimitKmh = isFootpath ? 22 : raw.kind === 'gravel' ? 50 : 65;

    return {
      id: `link-${raw.a}-${raw.b}-${idx}`,
      fromTownId: raw.a,
      toTownId: raw.b,
      kind: raw.kind,
      width,
      surface,
      speedLimitKmh,
      hasBridgeOverWater: raw.kind === 'bridge',
      points,
    };
  });
}

export const WORLD_ROAD_LINKS: WorldRoadLink[] = buildRoadLinks();

function distPointToSegmentSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): { distSq: number; t: number; cx: number; cz: number } {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 0.0001) {
    return { distSq: (px - ax) ** 2 + (pz - az) ** 2, t: 0, cx: ax, cz: az };
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
  const cx = ax + vx * t;
  const cz = az + vz * t;
  return { distSq: (px - cx) ** 2 + (pz - cz) ** 2, t, cx, cz };
}

function buildWorldSignposts(): WorldSignpostSpec[] {
  const posts: WorldSignpostSpec[] = [];
  for (const town of OPEN_WORLD_TOWNS) {
    const outgoing = WORLD_ROAD_LINKS.filter(
      (l) => (l.fromTownId === town.id || l.toTownId === town.id) && l.kind !== 'footpath',
    );
    if (outgoing.length === 0) continue;

    // Place a readable junction signpost at the first major highway exit of each town
    const primary = outgoing[0];
    const pStart = primary.fromTownId === town.id ? primary.points[0] : primary.points[primary.points.length - 1];
    const pNext = primary.fromTownId === town.id ? primary.points[1] : primary.points[primary.points.length - 2];
    const dx = pNext.x - pStart.x;
    const dz = pNext.z - pStart.z;
    const len = Math.max(1, Math.hypot(dx, dz));
    const ux = dx / len;
    const uz = dz / len;
    // Perpendicular road shoulder offset (+6.5m to side of road, 14m out from town perimeter)
    const perpX = -uz;
    const perpZ = ux;
    const sx = pStart.x + ux * 14 + perpX * 6.4;
    const sz = pStart.z + uz * 14 + perpZ * 6.4;

    const arms = outgoing.slice(0, 3).map((link) => {
      const targetId = link.fromTownId === town.id ? link.toTownId : link.fromTownId;
      const target = getOpenWorldTown(targetId);
      const tdx = target.worldX - sx;
      const tdz = target.worldZ - sz;
      const dist = Math.round(Math.hypot(tdx, tdz));
      return {
        toTownId: targetId,
        toTownName: target.name,
        distanceM: dist,
        dirX: tdx / Math.max(1, dist),
        dirZ: tdz / Math.max(1, dist),
      };
    });

    posts.push({
      id: `sign-town-${town.id}`,
      x: sx,
      z: sz,
      facing: Math.atan2(-perpX, -perpZ),
      nearTownId: town.id,
      arms,
    });
  }
  return posts;
}

export const WORLD_SIGNPOSTS: WorldSignpostSpec[] = buildWorldSignposts();

export function findNearestTown(x: number, z: number): { town: OpenWorldTownSpec; distance: number } {
  let best = OPEN_WORLD_TOWNS[0];
  let bestDistSq = Infinity;
  for (let i = 0; i < OPEN_WORLD_TOWNS.length; i++) {
    const t = OPEN_WORLD_TOWNS[i];
    const dSq = (x - t.worldX) ** 2 + (z - t.worldZ) ** 2;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = t;
    }
  }
  return { town: best, distance: Math.sqrt(bestDistSq) };
}

export function getTownsWithinRadius(x: number, z: number, radius: number, maxCount = 2): OpenWorldTownSpec[] {
  const candidates: Array<{ town: OpenWorldTownSpec; dist: number }> = [];
  for (const t of OPEN_WORLD_TOWNS) {
    const dist = Math.hypot(x - t.worldX, z - t.worldZ);
    if (dist <= radius) {
      candidates.push({ town: t, dist });
    }
  }
  candidates.sort((a, b) => a.dist - b.dist);
  return candidates.slice(0, maxCount).map((c) => c.town);
}

/**
 * Pure Dijkstra shortest path across the 20-town graph.
 * When `allowFootpaths` is false (truck driving), only drivable highways/gravel/bridges are used.
 * When `allowFootpaths` is true (Shuu on foot), scenic footpath shortcuts are included too!
 */
export function findShortestWorldRoute(
  fromTownId: number,
  toTownId: number,
  allowFootpaths = false,
): WorldRouteResult {
  const startTown = getOpenWorldTown(fromTownId);
  const endTown = getOpenWorldTown(toTownId);
  if (fromTownId === toTownId) {
    return {
      fromTownId,
      toTownId,
      townIdsPath: [fromTownId],
      waypoints: [{ x: endTown.worldX, z: endTown.worldZ }],
      totalDistanceM: 0,
      usesFootpath: false,
    };
  }

  const dist = new Map<number, number>();
  const prev = new Map<number, { parentId: number; link: WorldRoadLink }>();
  const unvisited = new Set<number>();

  for (const t of OPEN_WORLD_TOWNS) {
    dist.set(t.id, Infinity);
    unvisited.add(t.id);
  }
  dist.set(fromTownId, 0);

  while (unvisited.size > 0) {
    let u = -1;
    let bestD = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < bestD) {
        bestD = d;
        u = id;
      }
    }
    if (u === -1 || u === toTownId || bestD === Infinity) break;
    unvisited.delete(u);

    for (const link of WORLD_ROAD_LINKS) {
      if (!allowFootpaths && link.kind === 'footpath') continue;
      const v =
        link.fromTownId === u
          ? link.toTownId
          : link.toTownId === u
            ? link.fromTownId
            : -1;
      if (v === -1 || !unvisited.has(v)) continue;

      let linkDist = 0;
      for (let i = 0; i < link.points.length - 1; i++) {
        linkDist += Math.hypot(
          link.points[i + 1].x - link.points[i].x,
          link.points[i + 1].z - link.points[i].z,
        );
      }
      // Small penalty on footpaths unless noticeably shorter, and add 76m for traversing town diameters
      const weight = linkDist + 76;
      const alt = bestD + weight;
      if (alt < (dist.get(v) ?? Infinity)) {
        dist.set(v, alt);
        prev.set(v, { parentId: u, link });
      }
    }
  }

  const townIdsPath: number[] = [];
  const waypoints: Array<{ x: number; z: number }> = [];
  let usesFootpath = false;
  let curr = toTownId;

  if (!prev.has(toTownId)) {
    return {
      fromTownId,
      toTownId,
      townIdsPath: [fromTownId, toTownId],
      waypoints: [
        { x: startTown.worldX, z: startTown.worldZ },
        { x: endTown.worldX, z: endTown.worldZ },
      ],
      totalDistanceM: Math.round(Math.hypot(endTown.worldX - startTown.worldX, endTown.worldZ - startTown.worldZ)),
      usesFootpath: false,
    };
  }

  const linkStack: Array<{ link: WorldRoadLink; forward: boolean; townId: number }> = [];
  while (curr !== fromTownId) {
    const step = prev.get(curr);
    if (!step) break;
    linkStack.push({
      link: step.link,
      forward: step.link.fromTownId === step.parentId,
      townId: curr,
    });
    if (step.link.kind === 'footpath') usesFootpath = true;
    curr = step.parentId;
  }
  linkStack.reverse();

  townIdsPath.push(fromTownId);
  waypoints.push({ x: startTown.worldX, z: startTown.worldZ });

  for (const item of linkStack) {
    const pts = item.forward ? item.link.points : [...item.link.points].reverse();
    for (const pt of pts) {
      waypoints.push({ x: pt.x, z: pt.z });
    }
    const targetTown = getOpenWorldTown(item.townId);
    townIdsPath.push(item.townId);
    waypoints.push({ x: targetTown.worldX, z: targetTown.worldZ });
  }

  let totalDistanceM = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    totalDistanceM += Math.hypot(
      waypoints[i + 1].x - waypoints[i].x,
      waypoints[i + 1].z - waypoints[i].z,
    );
  }

  return {
    fromTownId,
    toTownId,
    townIdsPath,
    waypoints,
    totalDistanceM: Math.round(totalDistanceM),
    usesFootpath,
  };
}

export function getTownLayoutWorldPositioned(townId: number): TownLayoutConfig {
  const spec = getOpenWorldTown(townId);
  const template = getTownLayout(spec.templateTownId);
  const ox = spec.worldX;
  const oz = spec.worldZ;

  // Give each of the 20 towns slightly varied building facing/tints so they never feel copy-pasted
  const tintFactor = (townId % 5) * 0.04;
  return {
    ...template,
    id: spec.id,
    name: spec.name,
    roadColor: spec.roadTint,
    spawnPoint: {
      x: template.spawnPoint.x + ox,
      z: template.spawnPoint.z + oz,
      heading: template.spawnPoint.heading,
    },
    garageZone: {
      x: template.garageZone.x + ox,
      z: template.garageZone.z + oz,
      radius: template.garageZone.radius,
    },
    landmark: {
      kind: spec.landmark,
      x: template.landmark.x + ox,
      z: template.landmark.z + oz,
      radius: template.landmark.radius,
    },
    shortcutZone: {
      x: template.shortcutZone.x + ox,
      z: template.shortcutZone.z + oz,
      radius: template.shortcutZone.radius,
    },
    waterStrip: template.waterStrip
      ? {
          ...template.waterStrip,
          x: template.waterStrip.x + ox,
          z: template.waterStrip.z + oz,
        }
      : null,
    buildings: template.buildings.map((b, idx) => ({
      ...b,
      id: `t${spec.id}-${b.id}`,
      x: b.x + ox,
      z: b.z + oz,
      wallColor: tintHexColor(b.wallColor, tintFactor * (idx % 2 === 0 ? 1 : -1)),
    })),
    roadSegments: template.roadSegments.map(([minX, maxX, minZ, maxZ]) => [
      minX + ox,
      maxX + ox,
      minZ + oz,
      maxZ + oz,
    ]),
    icePatches: template.icePatches.map((p) => ({
      ...p,
      x: p.x + ox,
      z: p.z + oz,
    })),
    ramps: template.ramps.map((r) => ({
      ...r,
      id: `t${spec.id}-${r.id}`,
      x: r.x + ox,
      z: r.z + oz,
    })),
    villagers: template.villagers.map((v, idx) => ({
      ...v,
      id: `t${spec.id}-${v.id}`,
      name: getLocalizedVillagerName(spec.id, idx, v.name),
      x: v.x + ox,
      z: v.z + oz,
    })),
    props: template.props.map((p) => ({
      ...p,
      x: p.x + ox,
      z: p.z + oz,
    })),
    bellSpots: template.bellSpots.map(([bx, bz]) => [bx + ox, bz + oz]),
    pickups: template.pickups.map(([px, pz]) => [px + ox, pz + oz]),
    missionSites: template.missionSites.map((m) => ({
      ...m,
      x: m.x + ox,
      z: m.z + oz,
    })),
  };
}

const TOWN_EXTRA_NAMES: string[] = [
  'Niels', 'Freya', 'Bram', 'Klara', 'Lukas', 'Sana', 'Taro', 'Elena',
  'Milo', 'Yuki', 'Darius', 'Hana', 'Jonas', 'Rhea', 'Oskar', 'Mei',
  'Gideon', 'Tessa', 'Kiran', 'Nadia',
];

function getLocalizedVillagerName(townId: number, idx: number, baseName: string): string {
  if (townId <= 8) return baseName;
  const rolePrefix = baseName.includes(' ') ? `${baseName.split(' ')[0]} ` : '';
  const pick = TOWN_EXTRA_NAMES[(townId * 7 + idx * 3) % TOWN_EXTRA_NAMES.length];
  return `${rolePrefix}${pick}`;
}

function tintHexColor(hex: number, shift: number): number {
  const r = Math.max(0, Math.min(255, ((hex >> 16) & 255) + Math.round(shift * 140)));
  const g = Math.max(0, Math.min(255, ((hex >> 8) & 255) + Math.round(shift * 120)));
  const b = Math.max(0, Math.min(255, (hex & 255) + Math.round(shift * 100)));
  return (r << 16) | (g << 8) | b;
}

export function sampleOpenWorldSurface(x: number, z: number): WorldSurfaceSample {
  const { town, distance } = findNearestTown(x, z);
  if (distance <= town.radius) {
    return {
      nearestTown: town,
      distToTownCenter: distance,
      insideTown: true,
      onRoad: true,
      onFootpath: false,
      surfaceKind: town.roadSurface,
      speedLimitKmh: 45,
      roadLabel: town.name,
    };
  }

  let bestLink: WorldRoadLink | null = null;
  let bestDistSq = Infinity;
  for (let i = 0; i < WORLD_ROAD_LINKS.length; i++) {
    const link = WORLD_ROAD_LINKS[i];
    for (let j = 0; j < link.points.length - 1; j++) {
      const a = link.points[j];
      const b = link.points[j + 1];
      const res = distPointToSegmentSq(x, z, a.x, a.z, b.x, b.z);
      if (res.distSq < bestDistSq) {
        bestDistSq = res.distSq;
        bestLink = link;
      }
    }
  }

  if (bestLink && bestDistSq <= (bestLink.width * 0.58) ** 2) {
    const tA = getOpenWorldTown(bestLink.fromTownId);
    const tB = getOpenWorldTown(bestLink.toTownId);
    return {
      nearestTown: town,
      distToTownCenter: distance,
      insideTown: false,
      onRoad: bestLink.kind !== 'footpath',
      onFootpath: bestLink.kind === 'footpath',
      surfaceKind: bestLink.surface,
      speedLimitKmh: bestLink.speedLimitKmh,
      roadLabel:
        bestLink.kind === 'footpath'
          ? `Trail · ${tA.name.split(' ')[0]} – ${tB.name.split(' ')[0]}`
          : `Route · ${tA.name.split(' ')[0]} – ${tB.name.split(' ')[0]}`,
    };
  }

  return {
    nearestTown: town,
    distToTownCenter: distance,
    insideTown: false,
    onRoad: false,
    onFootpath: false,
    surfaceKind: 'terrain',
    speedLimitKmh: null,
    roadLabel: `${town.region} Countryside`,
  };
}

/**
 * Rolling open-world countryside height that stays 100% flat (y = 0) inside all 20 town centers
 * and beneath all highway/footpath corridors so vehicles & buildings always sit flush.
 */
export function getOpenWorldTerrainY(x: number, z: number): number {
  const { town, distance } = findNearestTown(x, z);
  const townFlatRadius = town.radius + 12;
  if (distance <= townFlatRadius) return 0;

  // Flatten generously along all highway/gravel/footpath corridors so terrain mesh triangles never clip over roads
  let minRoadDistSq = Infinity;
  for (let i = 0; i < WORLD_ROAD_LINKS.length; i++) {
    const link = WORLD_ROAD_LINKS[i];
    for (let j = 0; j < link.points.length - 1; j++) {
      const a = link.points[j];
      const b = link.points[j + 1];
      const res = distPointToSegmentSq(x, z, a.x, a.z, b.x, b.z);
      if (res.distSq < minRoadDistSq) minRoadDistSq = res.distSq;
    }
  }
  const roadDist = Math.sqrt(minRoadDistSq);
  const roadFlatHalfW = 14.5;
  if (roadDist <= roadFlatHalfW) return 0;

  const tRaw = Math.max(0, Math.min(1, (distance - townFlatRadius) / 28));
  const rRaw = Math.max(0, Math.min(1, (roadDist - roadFlatHalfW) / 22));
  const townBlend = tRaw * tRaw * (3 - 2 * tRaw);
  const roadBlend = rRaw * rRaw * (3 - 2 * rRaw);
  const blend = townBlend * roadBlend;

  const hills =
    Math.sin(x * 0.018) * Math.cos(z * 0.017) * 2.8 +
    Math.sin((x + z) * 0.009) * 1.9 +
    1.2;
  return Math.max(0, hills * blend);
}

export function findNearestSignpost(x: number, z: number, maxDist = 11): WorldSignpostSpec | null {
  let best: WorldSignpostSpec | null = null;
  let bestDistSq = maxDist * maxDist;
  for (const s of WORLD_SIGNPOSTS) {
    const dSq = (x - s.x) ** 2 + (z - s.z) ** 2;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = s;
    }
  }
  return best;
}

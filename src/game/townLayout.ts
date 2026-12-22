import { VillagerSpec } from './interactions';
import { getLevelSpec } from './levels';
import {
  IcePatch,
  LandmarkKind,
  ObstacleBox,
  PickupItem,
  RampSpec,
  ShortcutZone,
  SnowCell,
} from './types';

export type BuildingKind =
  | 'chalet'
  | 'lodge'
  | 'bakery'
  | 'garage'
  | 'cabin'
  | 'warehouse'
  | 'barn'
  | 'conservatory'
  | 'pagoda'
  | 'adobe'
  | 'ski_chalet'
  | 'foundry'
  | 'observatory_hall';

export interface BuildingSpec {
  id: string;
  name: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  roofColor: number;
  wallColor: number;
  kind: BuildingKind;
  facing: number; // radians around Y
}

export interface PropSpec {
  x: number;
  z: number;
  kind: 'pine' | 'lamp' | 'snowman' | 'rock' | 'palm' | 'cactus' | 'hay' | 'crate';
  scale: number;
}

export interface TownMissionSite {
  title: string;
  x: number;
  z: number;
  facing: number;
  vehicleColor: number;
}

export interface TownLayoutConfig {
  id: number;
  name: string;
  worldRadius: number;
  spawnPoint: { x: number; z: number; heading: number };
  garageZone: { x: number; z: number; radius: number };
  landmark: { kind: LandmarkKind; x: number; z: number; radius: number };
  shortcutZone: ShortcutZone;
  roadColor: number;
  waterStrip?: { x: number; z: number; w: number; d: number; color: number } | null;
  buildings: BuildingSpec[];
  roadSegments: Array<[number, number, number, number]>;
  icePatches: IcePatch[];
  ramps: RampSpec[];
  villagers: VillagerSpec[];
  props: PropSpec[];
  bellSpots: Array<[number, number]>;
  pickups: Array<[number, number]>;
  missionSites: TownMissionSite[];
}

export const WORLD_PLAY_RADIUS = 56;

const TOWN_1_FROSTPINE: TownLayoutConfig = {
  id: 1,
  name: 'Frostpine Hollow',
  worldRadius: WORLD_PLAY_RADIUS,
  spawnPoint: { x: 0, z: 16, heading: Math.PI },
  garageZone: { x: 26, z: 20, radius: 5.5 },
  landmark: { kind: 'fountain', x: 0, z: -7.5, radius: 2.2 },
  shortcutZone: { x: 30, z: 2, radius: 5.2 },
  roadColor: 0xffffff,
  buildings: [
    { id: 'clocktower-lodge', name: 'Frostpine Lodge', x: 0, z: -30, w: 12, d: 8.5, h: 7.4, roofColor: 0x8b3a32, wallColor: 0x8d5b3c, kind: 'lodge', facing: 0 },
    { id: 'garage-workshop', name: 'Alpine Garage', x: 32, z: 22, w: 9, d: 7.5, h: 4.5, roofColor: 0x3b6078, wallColor: 0xd9cbb8, kind: 'garage', facing: -Math.PI / 2 },
    { id: 'cocoa-bakery', name: 'Hearth Bakery', x: -24, z: -12, w: 8, d: 7, h: 4.8, roofColor: 0xa44a3f, wallColor: 0xe8dcc8, kind: 'bakery', facing: Math.PI / 2 },
    { id: 'timber-chalet-nw', name: 'Spruce Chalet', x: -26, z: 10, w: 7.5, d: 6.5, h: 4.6, roofColor: 0x3f5e4d, wallColor: 0x9b6b49, kind: 'chalet', facing: Math.PI / 2 },
    { id: 'timber-chalet-ne', name: 'Pinecrest Inn', x: 25, z: -14, w: 8.5, d: 7, h: 5.0, roofColor: 0x455a6e, wallColor: 0xdfd3be, kind: 'chalet', facing: -Math.PI / 2 },
    { id: 'shuu-home', name: 'My Home', x: -18, z: 32, w: 7.5, d: 6, h: 4.2, roofColor: 0x8e4238, wallColor: 0x845538, kind: 'cabin', facing: Math.PI },
  ],
  roadSegments: [
    [-5.2, 5.2, -22, 42],
    [-16, 16, -15, -1.5],
    [-16.5, -5.2, -15, 24],
    [-40, -14, -4.5, 4.5],
    [5.2, 16.5, -15, 28],
    [14, 27, 14, 26],
    [-16, 16.5, 19, 28],
    [-40, 40, -23, -15],
    [-40, 40, 36, 44],
    [-44, -36, -23, 44],
    [36, 44, -23, 44],
  ],
  icePatches: [
    { x: -8.6, z: -7.8, radius: 2.6 },
    { x: -11, z: 8, radius: 3.1 },
    { x: 11, z: -3, radius: 3.2 },
    { x: 6, z: 23, radius: 3.0 },
    { x: -24, z: -19, radius: 3.1 },
    { x: 22, z: 40, radius: 3.2 },
  ],
  ramps: [
    { id: 'fp-main', x: 0, z: 7.0, dirX: 0, dirZ: -1, width: 3.6, length: 4.0 },
    { id: 'fp-north', x: -12, z: -19.0, dirX: 1, dirZ: 0, width: 3.6, length: 4.0 },
    { id: 'fp-east', x: 11, z: 9.0, dirX: 0, dirZ: 1, width: 3.6, length: 4.0 },
    { id: 'fp-south', x: 16, z: 40.0, dirX: 1, dirZ: 0, width: 3.6, length: 4.0 },
  ],
  villagers: [
    { id: 'fp-astrid', name: 'Mayor Astrid', x: -2.5, z: -24.8, facing: 0, coatColor: 0xd94436, hatColor: 0x1e293b, scarfColor: 0xfbbf24, activity: 'wander' },
    { id: 'fp-henrik', name: 'Carpenter Henrik', x: 6.4, z: -25.2, facing: 0, coatColor: 0x0284c7, hatColor: 0x92400e, scarfColor: 0xfef3c7, activity: 'build' },
    { id: 'fp-clara', name: 'Chef Clara', x: -18.5, z: -9.0, facing: Math.PI / 2, coatColor: 0xf59e0b, hatColor: 0x991b1b, scarfColor: 0xfef08a, activity: 'cook' },
    { id: 'fp-soren', name: 'Soren', x: -19.5, z: 9.0, facing: Math.PI / 2, coatColor: 0x2e7d5b, hatColor: 0x0f172a, scarfColor: 0xfb7185, activity: 'wander' },
    { id: 'fp-mina', name: 'Mina', x: 19.2, z: -9.5, facing: -Math.PI / 2, coatColor: 0x8b5cf6, hatColor: 0xf43f5e, scarfColor: 0xe0f2fe, activity: 'shovel' },
    { id: 'fp-otto', name: 'Otto', x: 24.5, z: 29.0, facing: -Math.PI * 0.75, coatColor: 0xea580c, hatColor: 0x1d4ed8, scarfColor: 0xfde047, activity: 'wander' },
    { id: 'fp-finn', name: 'Angler Finn', x: 23.8, z: 2.0, facing: Math.PI / 2, coatColor: 0x0f766e, hatColor: 0x1e293b, scarfColor: 0xfef08a, activity: 'fish' },
    { id: 'fp-nora', name: 'Nora', x: -12.0, z: 31.5, facing: 0.5, coatColor: 0xb91c1c, hatColor: 0x451a03, scarfColor: 0xbae6fd, activity: 'cocoa' },
  ],
  props: [
    { x: -6.2, z: 7, kind: 'lamp', scale: 1 },
    { x: 6.2, z: 7, kind: 'lamp', scale: 1 },
    { x: -6.2, z: -24.5, kind: 'lamp', scale: 1 },
    { x: 6.2, z: -24.5, kind: 'lamp', scale: 1 },
    { x: -17.5, z: -11, kind: 'lamp', scale: 1 },
    { x: 18.2, z: 11.5, kind: 'lamp', scale: 1 },
    { x: -18.0, z: 13.0, kind: 'snowman', scale: 1.05 },
    { x: 18.5, z: -12.5, kind: 'snowman', scale: 1.0 },
    { x: 18.5, z: 30.0, kind: 'snowman', scale: 0.95 },
    { x: -33, z: -32, kind: 'pine', scale: 1.25 },
    { x: -24, z: -34, kind: 'pine', scale: 1.1 },
    { x: -12, z: -36, kind: 'pine', scale: 1.3 },
    { x: 12, z: -36, kind: 'pine', scale: 1.2 },
    { x: 28, z: -33, kind: 'pine', scale: 1.35 },
    { x: 48, z: -24, kind: 'pine', scale: 1.2 },
    { x: 48, z: 4, kind: 'pine', scale: 1.25 },
    { x: 48, z: 26, kind: 'pine', scale: 1.15 },
    { x: 20, z: 48, kind: 'pine', scale: 1.25 },
    { x: -18, z: 48, kind: 'pine', scale: 1.2 },
    { x: -48, z: 26, kind: 'pine', scale: 1.3 },
    { x: -48, z: -8, kind: 'pine', scale: 1.2 },
    { x: -19.0, z: 3.0, kind: 'pine', scale: 0.95 },
    { x: 19.5, z: 4.5, kind: 'pine', scale: 0.95 },
    { x: -31, z: -28, kind: 'rock', scale: 1.2 },
    { x: 33, z: -29, kind: 'rock', scale: 1.3 },
    { x: 32, z: 49, kind: 'rock', scale: 1.1 },
    { x: -32, z: 24, kind: 'rock', scale: 1.15 },
  ],
  bellSpots: [
    [6.4, -14.2],
    [-15.6, 15.6],
  ],
  pickups: [
    [0, -2.5], [-11, -9], [11, -9], [-10, 12], [10.5, 16],
    [0, 23], [-28, 0], [22, 20], [-40, 12], [40, 12],
  ],
  missionSites: [
    { title: 'Clear Bakery Van', x: -11.5, z: -6.5, facing: 0, vehicleColor: 0xe67e22 },
    { title: 'Rescue Mail Truck', x: 11.5, z: -9.5, facing: Math.PI / 2, vehicleColor: 0x2563eb },
    { title: 'Free Lodge Shuttle', x: -24.0, z: -19.0, facing: Math.PI / 2, vehicleColor: 0x16a34a },
    { title: 'Unbury Ranger Jeep', x: -8.0, z: 23.0, facing: Math.PI, vehicleColor: 0xca8a04 },
    { title: 'Tow South Convoy', x: 10.0, z: 40.0, facing: -Math.PI / 2, vehicleColor: 0xdc2626 },
  ],
};

// Town 2: Harborwatch Quay — Coastal Boardwalk, Piers & Lighthouse (Blizzard Coast)
const TOWN_2_HARBOR: TownLayoutConfig = {
  id: 2,
  name: 'Harborwatch Quay',
  worldRadius: WORLD_PLAY_RADIUS,
  spawnPoint: { x: -24, z: 0, heading: Math.PI / 2 },
  garageZone: { x: -32, z: -26, radius: 5.5 },
  landmark: { kind: 'lighthouse', x: 34, z: -26, radius: 3.2 },
  shortcutZone: { x: 24, z: 28, radius: 5.2 },
  roadColor: 0xebe6dd,
  waterStrip: { x: 54, z: 0, w: 34, d: 150, color: 0x1d4e78 },
  buildings: [
    { id: 'hb-fishmarket', name: 'Cod & Kettle Market', x: -2, z: -28, w: 13, d: 8, h: 5.0, roofColor: 0x1e4e6e, wallColor: 0xe2d6c4, kind: 'warehouse', facing: 0 },
    { id: 'hb-garage', name: 'Drydock Boatworks', x: -36, z: -32, w: 9.5, d: 7.5, h: 4.8, roofColor: 0x3b6078, wallColor: 0xcbd5e1, kind: 'garage', facing: 0 },
    { id: 'hb-customs', name: 'Harbor Master Hall', x: -34, z: 18, w: 9, d: 7.5, h: 5.6, roofColor: 0x9a3412, wallColor: 0xf1e8d8, kind: 'warehouse', facing: Math.PI / 2 },
    { id: 'hb-cannery', name: 'North Pier Cannery', x: 16, z: 14, w: 9, d: 6.5, h: 4.8, roofColor: 0x334155, wallColor: 0xb94a3e, kind: 'warehouse', facing: 0 },
    { id: 'hb-tavern', name: 'Anchor Inn', x: -2, z: 32, w: 10, d: 7.5, h: 4.8, roofColor: 0x2c5282, wallColor: 0xe5d3b3, kind: 'chalet', facing: Math.PI },
  ],
  roadSegments: [
    // Seaside North-South Promenade overlooking the eastern quay
    [24, 34, -36, 40],
    // Central Dockyard Boulevard
    [-36, 34, -5, 5],
    // North Cargo Loop
    [-38, 28, -22, -13],
    // South Pier Avenue
    [-36, 34, 20, 29],
    // West Inland Highway
    [-40, -28, -32, 36],
    // Center Connector
    [-8, 3, -22, 28],
    // Finger Piers extending east toward ocean water
    [32, 42, -2, 6],
    [32, 42, 20, 28],
  ],
  icePatches: [
    { x: 29, z: -10, radius: 3.1 },
    { x: 29, z: 12, radius: 3.2 },
    { x: -16, z: 0, radius: 3.0 },
    { x: -18, z: -17, radius: 2.9 },
    { x: 8, z: 24, radius: 3.1 },
  ],
  ramps: [
    { id: 'hb-promenade', x: 29, z: -2, dirX: 0, dirZ: -1, width: 3.6, length: 4.0 },
    { id: 'hb-main', x: -12, z: 0, dirX: 1, dirZ: 0, width: 3.6, length: 4.0 },
    { id: 'hb-south', x: 12, z: 24.5, dirX: 1, dirZ: 0, width: 3.6, length: 4.0 },
  ],
  villagers: [
    { id: 'hb-cap', name: 'Captain Lars', x: 20, z: -28, facing: -Math.PI / 2, coatColor: 0xfacc15, hatColor: 0x1e293b, scarfColor: 0x0ea5e9, activity: 'wander' },
    { id: 'hb-eva', name: 'Chef Eva', x: -14, z: -27, facing: 0, coatColor: 0xd94436, hatColor: 0x0f172a, scarfColor: 0xfef08a, activity: 'cook' },
    { id: 'hb-tobias', name: 'Shipwright Tobias', x: -24, z: 12, facing: 0, coatColor: 0x0284c7, hatColor: 0x451a03, scarfColor: 0xffffff, activity: 'build' },
    { id: 'hb-freja', name: 'Freja', x: 12, z: -9, facing: Math.PI, coatColor: 0x16a34a, hatColor: 0x1e293b, scarfColor: 0xfda4af, activity: 'wander' },
    { id: 'hb-bo', name: 'Angler Bo', x: 35.5, z: 13.0, facing: Math.PI / 2, coatColor: 0xea580c, hatColor: 0x1e3a8a, scarfColor: 0xfde047, activity: 'fish' },
    { id: 'hb-liv', name: 'Liv', x: -14, z: 32, facing: Math.PI, coatColor: 0x7c3aed, hatColor: 0x0f172a, scarfColor: 0xbae6fd, activity: 'wander' },
  ],
  props: [
    { x: 22.5, z: -18, kind: 'lamp', scale: 1 },
    { x: 22.5, z: 14, kind: 'lamp', scale: 1 },
    { x: -12, z: -10, kind: 'lamp', scale: 1 },
    { x: -12, z: 10, kind: 'lamp', scale: 1 },
    { x: 14, z: 31, kind: 'lamp', scale: 1 },
    { x: -21, z: -28, kind: 'snowman', scale: 1.05 },
    { x: 9, z: 11, kind: 'crate', scale: 1.1 },
    { x: 12, z: 32, kind: 'crate', scale: 1.0 },
    { x: -45, z: -28, kind: 'pine', scale: 1.25 },
    { x: -45, z: 0, kind: 'pine', scale: 1.2 },
    { x: -45, z: 28, kind: 'pine', scale: 1.3 },
    { x: -20, z: -38, kind: 'pine', scale: 1.2 },
    { x: 10, z: -38, kind: 'pine', scale: 1.25 },
    { x: -20, z: 42, kind: 'pine', scale: 1.15 },
    { x: 12, z: 42, kind: 'pine', scale: 1.2 },
    { x: -16, z: 9, kind: 'pine', scale: 0.95 },
    { x: 14, z: -28, kind: 'rock', scale: 1.25 },
    { x: -44, z: -14, kind: 'rock', scale: 1.15 },
  ],
  bellSpots: [
    [22.5, 4.0],
    [-26.0, -10.5],
  ],
  pickups: [
    [29, -18], [29, 8], [29, 32], [-18, 0], [-2, -18],
    [-34, -8], [-34, 24], [12, 24], [38, 2], [38, 24],
  ],
  missionSites: [
    { title: 'Clear Fish Van', x: -2, z: -17, facing: 0, vehicleColor: 0x0284c7 },
    { title: 'Rescue Pier Truck', x: 29, z: 2, facing: 0, vehicleColor: 0xea580c },
    { title: 'Tow Dock Freight', x: -22, z: 24, facing: Math.PI / 2, vehicleColor: 0x16a34a },
    { title: 'Unbury Tug Tender', x: 29, z: -24, facing: Math.PI, vehicleColor: 0xdc2626 },
  ],
};

// Town 3: Maplecroft Orchard — Autumn Harvest, Spinning Windmill & Covered Bridge
const TOWN_3_MAPLE: TownLayoutConfig = {
  id: 3,
  name: 'Maplecroft Orchard',
  worldRadius: WORLD_PLAY_RADIUS,
  spawnPoint: { x: -34, z: 22, heading: 0 },
  garageZone: { x: -32, z: -26, radius: 5.5 },
  landmark: { kind: 'windmill', x: 0, z: 0, radius: 3.0 },
  shortcutZone: { x: 22, z: -22, radius: 5.2 },
  roadColor: 0xdccab2,
  buildings: [
    { id: 'mc-barn', name: 'Crimson Harvest Barn', x: 18, z: 16, w: 12, d: 8.5, h: 6.4, roofColor: 0x7f1d1d, wallColor: 0xb91c1c, kind: 'barn', facing: -Math.PI / 2 },
    { id: 'mc-garage', name: 'Tractor & Plow Shed', x: -38, z: -30, w: 9, d: 7.5, h: 4.5, roofColor: 0x4d7c0f, wallColor: 0xe7dcc8, kind: 'garage', facing: Math.PI / 2 },
    { id: 'mc-cider', name: 'Golden Cider Press', x: -16, z: -22, w: 8.5, d: 7, h: 4.8, roofColor: 0x92400e, wallColor: 0xfef3c7, kind: 'bakery', facing: 0 },
    { id: 'mc-farm', name: 'Orchard Farmhouse', x: 24, z: -34, w: 8.5, d: 7, h: 4.8, roofColor: 0x78350f, wallColor: 0xfde68a, kind: 'chalet', facing: 0 },
    { id: 'mc-market', name: 'Pumpkin Stand Barn', x: -14, z: 26, w: 8, d: 6.5, h: 4.4, roofColor: 0xb45309, wallColor: 0x9a3412, kind: 'barn', facing: Math.PI },
  ],
  roadSegments: [
    // Outer Country Harvest Ring Road
    [-40, -28, -32, 38],
    [28, 40, -32, 38],
    [-40, 40, -34, -24],
    [-40, 40, 30, 40],
    // Inner Windmill Diamond/Cross Lanes
    [-32, -8, -6, 5],
    [8, 32, -6, 5],
    [-6, 5, -30, -8],
    [-6, 5, 8, 34],
    [-12, 12, -12, 12],
  ],
  icePatches: [
    { x: -34, z: 0, radius: 3.2 },
    { x: 0, z: -29, radius: 3.1 },
    { x: 34, z: 0, radius: 3.2 },
    { x: 12, z: 35, radius: 3.0 },
    { x: -18, z: 0, radius: 2.8 },
  ],
  ramps: [
    { id: 'mc-west', x: -34, z: 8, dirX: 0, dirZ: -1, width: 3.6, length: 4.0 },
    { id: 'mc-north', x: 0, z: -18, dirX: 0, dirZ: 1, width: 3.6, length: 4.0 },
    { id: 'mc-east', x: 34, z: 10, dirX: 0, dirZ: 1, width: 3.6, length: 4.0 },
  ],
  villagers: [
    { id: 'mc-miller', name: 'Miller Giles', x: 13.5, z: -13.5, facing: -Math.PI * 0.75, coatColor: 0xd97706, hatColor: 0x78350f, scarfColor: 0xfef08a, activity: 'wander' },
    { id: 'mc-hazel', name: 'Baker Hazel', x: -10, z: -15, facing: 0, coatColor: 0xb91c1c, hatColor: 0x451a03, scarfColor: 0xfdba74, activity: 'cook' },
    { id: 'mc-caleb', name: 'Builder Caleb', x: 9.5, z: 16, facing: Math.PI / 2, coatColor: 0x15803d, hatColor: 0x713f12, scarfColor: 0xfef08a, activity: 'build' },
    { id: 'mc-mae', name: 'Maeve', x: -22, z: 16, facing: 0, coatColor: 0xea580c, hatColor: 0x1e293b, scarfColor: 0xfef3c7, activity: 'wander' },
    { id: 'mc-rowan', name: 'Angler Rowan', x: 18.0, z: -18.5, facing: Math.PI * 0.75, coatColor: 0x9333ea, hatColor: 0x78350f, scarfColor: 0xfde047, activity: 'fish' },
    { id: 'mc-cora', name: 'Cora', x: -24, z: -14, facing: Math.PI / 2, coatColor: 0xbe123c, hatColor: 0x0f172a, scarfColor: 0xfed7aa, activity: 'wander' },
  ],
  props: [
    { x: 10, z: -10, kind: 'hay', scale: 1.1 },
    { x: -10, z: 10, kind: 'hay', scale: 1.05 },
    { x: 24, z: 22, kind: 'hay', scale: 1.15 },
    { x: -22, z: -10, kind: 'hay', scale: 1.0 },
    { x: -25, z: -18, kind: 'lamp', scale: 1 },
    { x: 25, z: -18, kind: 'lamp', scale: 1 },
    { x: -25, z: 22, kind: 'lamp', scale: 1 },
    { x: 25, z: 25, kind: 'lamp', scale: 1 },
    { x: -18, z: 14, kind: 'pine', scale: 1.1 },
    { x: 17, z: -12, kind: 'pine', scale: 1.15 },
    { x: -46, z: -20, kind: 'pine', scale: 1.3 },
    { x: -46, z: 18, kind: 'pine', scale: 1.25 },
    { x: 46, z: -18, kind: 'pine', scale: 1.25 },
    { x: 46, z: 18, kind: 'pine', scale: 1.3 },
    { x: 0, z: -44, kind: 'pine', scale: 1.35 },
    { x: -18, z: -44, kind: 'pine', scale: 1.15 },
    { x: 0, z: 46, kind: 'pine', scale: 1.25 },
    { x: -26, z: 10, kind: 'rock', scale: 1.15 },
    { x: 44, z: 32, kind: 'rock', scale: 1.25 },
  ],
  bellSpots: [
    [7.5, -7.5],
    [-26.5, 27.5],
  ],
  pickups: [
    [-34, 0], [-34, -28], [0, -29], [34, -28], [34, 0],
    [34, 34], [0, 34], [-18, 0], [18, 0], [0, 18],
  ],
  missionSites: [
    { title: 'Clear Cider Wagon', x: -14, z: -29, facing: 0, vehicleColor: 0xd97706 },
    { title: 'Rescue Hay Truck', x: 34, z: 14, facing: 0, vehicleColor: 0x16a34a },
    { title: 'Tow Orchard Tractor', x: 0, z: 35, facing: Math.PI / 2, vehicleColor: 0xdc2626 },
    { title: 'Unbury Mill Delivery', x: -34, z: -12, facing: Math.PI, vehicleColor: 0x2563eb },
  ],
};

// Town 4: Sakura Canal Town — Spring Petals, Twin Boulevards, Central Canal & Conservatory
const TOWN_4_CANAL: TownLayoutConfig = {
  id: 4,
  name: 'Sakura Canal Town',
  worldRadius: WORLD_PLAY_RADIUS,
  spawnPoint: { x: -14, z: 30, heading: Math.PI },
  garageZone: { x: -26, z: -26, radius: 5.5 },
  landmark: { kind: 'canal', x: 0, z: 0, radius: 2.5 },
  shortcutZone: { x: 26, z: -22, radius: 5.2 },
  roadColor: 0xf1ebe4,
  waterStrip: { x: 0, z: 0, w: 6.4, d: 88, color: 0x38bdf8 },
  buildings: [
    { id: 'sc-conservatory', name: 'Crystal Conservatory', x: 0, z: -36, w: 14, d: 8, h: 6.2, roofColor: 0x67e8f9, wallColor: 0xe0f2fe, kind: 'conservatory', facing: 0 },
    { id: 'sc-garage', name: 'Blossom Works Garage', x: -32, z: -30, w: 9, d: 7.5, h: 4.5, roofColor: 0xdb2777, wallColor: 0xfdf2f8, kind: 'garage', facing: 0 },
    { id: 'sc-pagoda-w', name: 'Tea Lantern Pagoda', x: -28, z: 6, w: 8, d: 7.5, h: 6.2, roofColor: 0xbe185d, wallColor: 0xfef3c7, kind: 'pagoda', facing: Math.PI / 2 },
    { id: 'sc-pagoda-e', name: 'Florist Hall', x: 28, z: 6, w: 8.5, d: 7.5, h: 5.8, roofColor: 0x047857, wallColor: 0xfaf5ff, kind: 'pagoda', facing: -Math.PI / 2 },
    { id: 'sc-inn', name: 'Willow Canal Inn', x: 28, z: -32, w: 8.5, d: 7, h: 4.8, roofColor: 0x0f766e, wallColor: 0xfef9c3, kind: 'chalet', facing: 0 },
  ],
  roadSegments: [
    // West & East Canal Boulevards flanking the central waterway (x = -3.2 .. +3.2)
    [-19, -8, -28, 40],
    [8, 19, -28, 40],
    // Three Cross-Canal Bridge Avenues (x spans right across 0)
    [-38, 38, -28, -19],
    [-38, 38, -4, 4],
    [-38, 38, 28, 38],
    // Outer East & West Scenic Lanes
    [-40, -32, -26, 36],
    [32, 40, -26, 36],
  ],
  icePatches: [
    { x: -13.5, z: -12, radius: 3.0 },
    { x: 13.5, z: 12, radius: 3.1 },
    { x: -13.5, z: 15, radius: 2.9 },
    { x: 13.5, z: -12, radius: 3.0 },
    { x: 0, z: 33, radius: 2.8 },
  ],
  ramps: [
    { id: 'sc-w', x: -13.5, z: 5, dirX: 0, dirZ: -1, width: 3.6, length: 4.0 },
    { id: 'sc-e', x: 13.5, z: -5, dirX: 0, dirZ: 1, width: 3.6, length: 4.0 },
    { id: 'sc-s', x: 0, z: 33, dirX: 1, dirZ: 0, width: 3.4, length: 4.0 },
  ],
  villagers: [
    { id: 'sc-hana', name: 'Chef Hana', x: -22, z: -11, facing: Math.PI / 2, coatColor: 0xf472b6, hatColor: 0x831843, scarfColor: 0xfef08a, activity: 'cook' },
    { id: 'sc-kenji', name: 'Builder Kenji', x: 22, z: -11, facing: -Math.PI / 2, coatColor: 0x10b981, hatColor: 0x064e3b, scarfColor: 0xfbcfe8, activity: 'build' },
    { id: 'sc-mei', name: 'Mei', x: -22, z: 16, facing: Math.PI / 2, coatColor: 0xe11d48, hatColor: 0x1e293b, scarfColor: 0xffffff, activity: 'wander' },
    { id: 'sc-taro', name: 'Gardener Taro', x: 22, z: 16, facing: -Math.PI / 2, coatColor: 0x0284c7, hatColor: 0x78350f, scarfColor: 0xfef08a, activity: 'wander' },
    { id: 'sc-yuna', name: 'Yuna', x: -12, z: -32, facing: 0, coatColor: 0xa855f7, hatColor: 0x3b0764, scarfColor: 0xfbcfe8, activity: 'cocoa' },
    { id: 'sc-ren', name: 'Angler Ren', x: -4.8, z: 14, facing: Math.PI / 2, coatColor: 0xf59e0b, hatColor: 0x451a03, scarfColor: 0xecfdf5, activity: 'fish' },
  ],
  props: [
    { x: -7, z: -10, kind: 'lamp', scale: 1 },
    { x: 7, z: -10, kind: 'lamp', scale: 1 },
    { x: -7, z: 10, kind: 'lamp', scale: 1 },
    { x: 7, z: 10, kind: 'lamp', scale: 1 },
    { x: -24, z: -14, kind: 'pine', scale: 1.15 },
    { x: 24, z: -14, kind: 'pine', scale: 1.15 },
    { x: -24, z: 20, kind: 'pine', scale: 1.1 },
    { x: 24, z: 20, kind: 'pine', scale: 1.1 },
    { x: -45, z: -16, kind: 'pine', scale: 1.25 },
    { x: -45, z: 16, kind: 'pine', scale: 1.25 },
    { x: 45, z: -16, kind: 'pine', scale: 1.25 },
    { x: 45, z: 16, kind: 'pine', scale: 1.25 },
    { x: 0, z: 44, kind: 'pine', scale: 1.2 },
    { x: -26, z: 44, kind: 'pine', scale: 1.15 },
    { x: 26, z: 44, kind: 'pine', scale: 1.15 },
    { x: -26, z: -42, kind: 'rock', scale: 1.1 },
    { x: 26, z: -42, kind: 'rock', scale: 1.1 },
  ],
  bellSpots: [
    [-7.2, -16],
    [7.2, 16],
  ],
  pickups: [
    [-13.5, 0], [13.5, 0], [0, 0], [0, -23.5], [0, 33],
    [-36, 0], [36, 0], [-13.5, -23], [13.5, 33], [36, 20],
  ],
  missionSites: [
    { title: 'Clear Florist Van', x: -13.5, z: -16, facing: 0, vehicleColor: 0xec4899 },
    { title: 'Rescue Canal Cart', x: 13.5, z: 8, facing: Math.PI, vehicleColor: 0x10b981 },
    { title: 'Tow Tea Truck', x: 0, z: -23.5, facing: Math.PI / 2, vehicleColor: 0xf59e0b },
    { title: 'Unbury Blossom Bus', x: 35, z: 16, facing: 0, vehicleColor: 0x6366f1 },
  ],
};

// Town 5: Suncrest Oasis — Summer Sand Dunes, Desert Palm Pool, Adobe Arch & Speedway
const TOWN_5_OASIS: TownLayoutConfig = {
  id: 5,
  name: 'Suncrest Oasis',
  worldRadius: WORLD_PLAY_RADIUS,
  spawnPoint: { x: 0, z: 32, heading: Math.PI },
  garageZone: { x: 30, z: 24, radius: 5.5 },
  landmark: { kind: 'oasis', x: 0, z: 0, radius: 4.0 },
  shortcutZone: { x: -28, z: -24, radius: 5.4 },
  roadColor: 0xd9c298,
  buildings: [
    { id: 'so-mission', name: 'Suncrest Mission Arch', x: 0, z: -34, w: 13, d: 7.5, h: 6.2, roofColor: 0xb45309, wallColor: 0xfef3c7, kind: 'adobe', facing: 0 },
    { id: 'so-garage', name: 'Canyon Tune-Up', x: 36, z: 26, w: 9, d: 7.5, h: 4.5, roofColor: 0x0f766e, wallColor: 0xfde68a, kind: 'garage', facing: -Math.PI / 2 },
    { id: 'so-diner', name: 'Mirage Diner', x: -28, z: 8, w: 9, d: 7, h: 4.6, roofColor: 0xdc2626, wallColor: 0xfef9c3, kind: 'adobe', facing: Math.PI / 2 },
    { id: 'so-outpost', name: 'Dune Freight Post', x: 28, z: -12, w: 8.5, d: 7, h: 4.8, roofColor: 0x9a3412, wallColor: 0xfed7aa, kind: 'adobe', facing: -Math.PI / 2 },
    { id: 'so-motel', name: 'Palm Springs Lodge', x: -24, z: 32, w: 9, d: 7, h: 4.5, roofColor: 0x0369a1, wallColor: 0xfef3c7, kind: 'adobe', facing: 0 },
  ],
  roadSegments: [
    // Wide Oasis Ring Avenue
    [-19, 19, -22, -11],
    [-19, 19, 11, 22],
    [-20, -10, -22, 22],
    [10, 20, -22, 22],
    // Outer Desert Speedway
    [-42, -33, -30, 38],
    [33, 42, -30, 38],
    [-42, 42, -30, -21],
    [-42, 42, 28, 38],
    // North & South Entrance Spokes
    [-5, 5, -30, -18],
    [-5, 5, 18, 38],
  ],
  icePatches: [
    { x: -15, z: 0, radius: 3.1 },
    { x: 15, z: 0, radius: 3.1 },
    { x: 0, z: -16.5, radius: 3.0 },
    { x: 24, z: 33, radius: 3.2 },
    { x: -37.5, z: -8, radius: 3.2 },
  ],
  ramps: [
    { id: 'so-main', x: 0, z: 24, dirX: 0, dirZ: -1, width: 3.6, length: 4.0 },
    { id: 'so-west', x: -37.5, z: 10, dirX: 0, dirZ: -1, width: 3.6, length: 4.0 },
    { id: 'so-north', x: 14, z: -25.5, dirX: 1, dirZ: 0, width: 3.6, length: 4.0 },
  ],
  villagers: [
    { id: 'so-diego', name: 'Angler Diego', x: 5.4, z: 5.0, facing: -Math.PI * 0.75, coatColor: 0x0284c7, hatColor: 0x78350f, scarfColor: 0xfef08a, activity: 'fish' },
    { id: 'so-rosa', name: 'Chef Rosa', x: -22, z: 0, facing: Math.PI / 2, coatColor: 0xe11d48, hatColor: 0x451a03, scarfColor: 0xfde047, activity: 'cook' },
    { id: 'so-samir', name: 'Builder Samir', x: 22, z: 0, facing: -Math.PI / 2, coatColor: 0x059669, hatColor: 0x78350f, scarfColor: 0xfef3c7, activity: 'build' },
    { id: 'so-leo', name: 'Scout Leo', x: -12, z: 24, facing: 0, coatColor: 0xd97706, hatColor: 0x1e293b, scarfColor: 0xbae6fd, activity: 'wander' },
    { id: 'so-maya', name: 'Maya', x: 22, z: -16, facing: 0, coatColor: 0x7c3aed, hatColor: 0x451a03, scarfColor: 0xfef08a, activity: 'wander' },
    { id: 'so-zeke', name: 'Zeke', x: -14, z: -34, facing: 0, coatColor: 0xdc2626, hatColor: 0x78350f, scarfColor: 0xffffff, activity: 'cocoa' },
  ],
  props: [
    { x: -7, z: -7, kind: 'palm', scale: 1.15 },
    { x: 7, z: -7, kind: 'palm', scale: 1.2 },
    { x: -7, z: 7, kind: 'palm', scale: 1.1 },
    { x: 7, z: 7, kind: 'palm', scale: 1.15 },
    { x: -26, z: -12, kind: 'cactus', scale: 1.2 },
    { x: 26, z: 12, kind: 'cactus', scale: 1.15 },
    { x: -46, z: -22, kind: 'palm', scale: 1.3 },
    { x: 46, z: -22, kind: 'palm', scale: 1.3 },
    { x: -46, z: 22, kind: 'cactus', scale: 1.35 },
    { x: 46, z: 22, kind: 'cactus', scale: 1.25 },
    { x: 18, z: -42, kind: 'cactus', scale: 1.3 },
    { x: -18, z: -42, kind: 'palm', scale: 1.25 },
    { x: 16, z: 44, kind: 'palm', scale: 1.2 },
    { x: -30, z: -38, kind: 'rock', scale: 1.4 },
    { x: 32, z: -38, kind: 'rock', scale: 1.35 },
    { x: -46, z: 0, kind: 'rock', scale: 1.45 },
    { x: 46, z: 0, kind: 'rock', scale: 1.4 },
  ],
  bellSpots: [
    [-7.5, -16],
    [7.5, 16],
  ],
  pickups: [
    [-15, -15], [15, -15], [-15, 15], [15, 15], [0, -16.5],
    [-37.5, 0], [37.5, 0], [0, 33], [24, -25.5], [-24, 33],
  ],
  missionSites: [
    { title: 'Clear Dune Buggy', x: -15, z: -8, facing: 0, vehicleColor: 0xeab308 },
    { title: 'Rescue Desert Bus', x: 37.5, z: -8, facing: 0, vehicleColor: 0xea580c },
    { title: 'Tow Safari Jeep', x: 0, z: -25.5, facing: Math.PI / 2, vehicleColor: 0x16a34a },
    { title: 'Unbury Oasis Van', x: -37.5, z: 22, facing: Math.PI, vehicleColor: 0x0284c7 },
  ],
};

// Town 6: Glacier Peak Spa — Aurora Night, Hot Springs & Ski Gondola Resort
const TOWN_6_GLACIER: TownLayoutConfig = {
  id: 6,
  name: 'Glacier Peak Spa',
  worldRadius: WORLD_PLAY_RADIUS,
  spawnPoint: { x: 0, z: 34, heading: Math.PI },
  garageZone: { x: -30, z: 26, radius: 5.5 },
  landmark: { kind: 'hotsprings', x: 0, z: 0, radius: 3.8 },
  shortcutZone: { x: 30, z: 24, radius: 5.2 },
  roadColor: 0xdde5ef,
  buildings: [
    { id: 'gp-lodge', name: 'Aurora Thermal Spa', x: 0, z: -36, w: 13, d: 8, h: 6.4, roofColor: 0x1e3a5f, wallColor: 0xe2e8f0, kind: 'ski_chalet', facing: 0 },
    { id: 'gp-garage', name: 'Snowcat Tuning Bay', x: -36, z: 28, w: 9, d: 7.5, h: 4.5, roofColor: 0x0f766e, wallColor: 0xcbd5e1, kind: 'garage', facing: Math.PI / 2 },
    { id: 'gp-chalet-w', name: 'Powder Ridge Chalet', x: -28, z: -8, w: 8, d: 7, h: 5.6, roofColor: 0x9a3412, wallColor: 0x7c4d32, kind: 'ski_chalet', facing: Math.PI / 2 },
    { id: 'gp-chalet-e', name: 'Alpenglow Inn', x: 28, z: -8, w: 8, d: 7, h: 5.6, roofColor: 0x4c1d95, wallColor: 0xf1f5f9, kind: 'ski_chalet', facing: -Math.PI / 2 },
    { id: 'gp-hut', name: 'Gondola Base Hut', x: 24, z: 32, w: 8, d: 6.5, h: 4.6, roofColor: 0x0369a1, wallColor: 0x8d5b3c, kind: 'cabin', facing: Math.PI },
  ],
  roadSegments: [
    // Hot Springs Hairpin Promenade
    [-20, 20, -22, -11],
    [-20, 20, 11, 22],
    [-21, -11, -22, 22],
    [11, 21, -22, 22],
    // High-Altitude Outer Switchback Ring
    [-42, -33, -32, 38],
    [33, 42, -32, 38],
    [-42, 42, -32, -23],
    [-42, 42, 30, 40],
    // Gondola Valley Axis
    [-6, 6, 18, 40],
    [-6, 6, -30, -18],
  ],
  icePatches: [
    { x: -16, z: 0, radius: 3.3 },
    { x: 16, z: 0, radius: 3.3 },
    { x: 0, z: -16.5, radius: 3.2 },
    { x: -37.5, z: -14, radius: 3.2 },
    { x: 37.5, z: 10, radius: 3.2 },
  ],
  ramps: [
    { id: 'gp-gondola', x: 0, z: 24, dirX: 0, dirZ: -1, width: 3.6, length: 4.0 },
    { id: 'gp-west', x: -37.5, z: 4, dirX: 0, dirZ: -1, width: 3.6, length: 4.0 },
    { id: 'gp-east', x: 37.5, z: -8, dirX: 0, dirZ: 1, width: 3.6, length: 4.0 },
  ],
  villagers: [
    { id: 'gp-sven', name: 'Ski Guide Sven', x: 7, z: 8, facing: -Math.PI * 0.75, coatColor: 0x38bdf8, hatColor: 0x0f172a, scarfColor: 0xfde047, activity: 'wander' },
    { id: 'gp-astrid2', name: 'Chef Ingrid', x: -23, z: 2, facing: Math.PI / 2, coatColor: 0xe11d48, hatColor: 0x1e293b, scarfColor: 0xffffff, activity: 'cook' },
    { id: 'gp-olaf', name: 'Builder Olaf', x: 23, z: 2, facing: -Math.PI / 2, coatColor: 0x10b981, hatColor: 0x1e293b, scarfColor: 0xa7f3d0, activity: 'build' },
    { id: 'gp-linnea', name: 'Linnea', x: -12, z: -35, facing: 0, coatColor: 0xa855f7, hatColor: 0x0f172a, scarfColor: 0xfbcfe8, activity: 'wander' },
    { id: 'gp-erik', name: 'Erik', x: 14, z: -35, facing: 0, coatColor: 0xf59e0b, hatColor: 0x1e293b, scarfColor: 0xe0f2fe, activity: 'cocoa' },
    { id: 'gp-kaia', name: 'Ice Angler Kaia', x: 24.5, z: 24, facing: Math.PI / 2, coatColor: 0x06b6d4, hatColor: 0x0f172a, scarfColor: 0xfef08a, activity: 'fish' },
  ],
  props: [
    { x: -8, z: -8, kind: 'lamp', scale: 1 },
    { x: 8, z: -8, kind: 'lamp', scale: 1 },
    { x: -8, z: 8, kind: 'lamp', scale: 1 },
    { x: 8, z: 8, kind: 'lamp', scale: 1 },
    { x: -24, z: -20, kind: 'snowman', scale: 1.05 },
    { x: 24, z: -20, kind: 'snowman', scale: 1.0 },
    { x: -26, z: 16, kind: 'pine', scale: 1.2 },
    { x: 26, z: 16, kind: 'pine', scale: 1.2 },
    { x: -46, z: -24, kind: 'pine', scale: 1.35 },
    { x: -46, z: 16, kind: 'pine', scale: 1.3 },
    { x: 46, z: -24, kind: 'pine', scale: 1.35 },
    { x: 46, z: 16, kind: 'pine', scale: 1.3 },
    { x: -20, z: -44, kind: 'pine', scale: 1.25 },
    { x: 20, z: -44, kind: 'pine', scale: 1.25 },
    { x: 0, z: 45, kind: 'pine', scale: 1.2 },
    { x: -30, z: -38, kind: 'rock', scale: 1.3 },
    { x: 30, z: -38, kind: 'rock', scale: 1.3 },
  ],
  bellSpots: [
    [-7.5, -16],
    [7.5, 16],
  ],
  pickups: [
    [-16, -16], [16, -16], [-16, 16], [16, 16], [0, -16.5],
    [-37.5, 0], [37.5, 0], [0, 35], [24, -27], [-24, 35],
  ],
  missionSites: [
    { title: 'Clear Ski Shuttle', x: -16, z: -8, facing: 0, vehicleColor: 0x38bdf8 },
    { title: 'Rescue Gondola Van', x: 37.5, z: -16, facing: 0, vehicleColor: 0xf43f5e },
    { title: 'Tow Spa Limo', x: 0, z: -27, facing: Math.PI / 2, vehicleColor: 0xa855f7 },
    { title: 'Unbury Snowcat', x: -37.5, z: 18, facing: Math.PI, vehicleColor: 0xeab308 },
  ],
};

// Town 7: Ironwood Foundry — Timber Storm, Waterwheel Sawmill & Rail Overpass
const TOWN_7_FOUNDRY: TownLayoutConfig = {
  id: 7,
  name: 'Ironwood Foundry',
  worldRadius: WORLD_PLAY_RADIUS,
  spawnPoint: { x: -32, z: 0, heading: Math.PI / 2 },
  garageZone: { x: 26, z: -28, radius: 5.5 },
  landmark: { kind: 'sawmill', x: 0, z: -8, radius: 3.8 },
  shortcutZone: { x: -24, z: 26, radius: 5.2 },
  roadColor: 0xcbd5e1,
  buildings: [
    { id: 'iw-foundry', name: 'Ironwood Railworks', x: 0, z: 24, w: 14, d: 8, h: 6.0, roofColor: 0x475569, wallColor: 0x7c2d12, kind: 'foundry', facing: Math.PI },
    { id: 'iw-garage', name: 'Heavy Diesel Bay', x: 34, z: -30, w: 9, d: 7.5, h: 4.5, roofColor: 0xca8a04, wallColor: 0x334155, kind: 'garage', facing: 0 },
    { id: 'iw-depot-w', name: 'Timber Mill Store', x: -28, z: -22, w: 9, d: 7, h: 5.0, roofColor: 0x78350f, wallColor: 0xd6c7b2, kind: 'foundry', facing: Math.PI / 2 },
    { id: 'iw-depot-e', name: 'Steel Yard Office', x: 28, z: 14, w: 8.5, d: 7, h: 4.8, roofColor: 0x1e293b, wallColor: 0xb91c1c, kind: 'warehouse', facing: -Math.PI / 2 },
    { id: 'iw-tower', name: 'Signalman Cabin', x: -26, z: 32, w: 7.5, d: 6.5, h: 5.2, roofColor: 0x991b1b, wallColor: 0x92400e, kind: 'cabin', facing: 0 },
  ],
  roadSegments: [
    // Central Highway & Sawmill Yard
    [-40, 40, -2, 7],
    [-40, 40, 32, 42],
    [-40, 40, -22, -13],
    // Vertical Yard Corridors
    [-40, -30, -34, 42],
    [30, 40, -34, 42],
    [-16, -7, -34, 42],
    [7, 16, -34, 42],
    [-40, 40, -36, -28],
  ],
  icePatches: [
    { x: -11.5, z: 16, radius: 3.2 },
    { x: 11.5, z: -17, radius: 3.2 },
    { x: -24, z: 2.5, radius: 3.1 },
    { x: 24, z: 2.5, radius: 3.1 },
    { x: 0, z: 37, radius: 3.2 },
  ],
  ramps: [
    { id: 'iw-center', x: -22, z: 2.5, dirX: 1, dirZ: 0, width: 3.6, length: 4.0 },
    { id: 'iw-east', x: 11.5, z: 14, dirX: 0, dirZ: -1, width: 3.6, length: 4.0 },
    { id: 'iw-south', x: 0, z: 37, dirX: 1, dirZ: 0, width: 3.6, length: 4.0 },
  ],
  villagers: [
    { id: 'iw-foreman', name: 'Foreman Axel', x: 6.5, z: -11, facing: 0, coatColor: 0xf59e0b, hatColor: 0x1e293b, scarfColor: 0xffffff, activity: 'build' },
    { id: 'iw-greta', name: 'Greta', x: -22, z: -8, facing: Math.PI / 2, coatColor: 0xd94436, hatColor: 0x0f172a, scarfColor: 0xfde047, activity: 'wander' },
    { id: 'iw-bram', name: 'Camp Cook Bram', x: 22, z: -8, facing: -Math.PI / 2, coatColor: 0x0284c7, hatColor: 0x451a03, scarfColor: 0xe0f2fe, activity: 'cook' },
    { id: 'iw-sigrid', name: 'Sigrid', x: -22, z: 16, facing: 0, coatColor: 0x16a34a, hatColor: 0x1e293b, scarfColor: 0xfef08a, activity: 'wander' },
    { id: 'iw-kyle', name: 'Builder Kyle', x: 20, z: 25, facing: -Math.PI / 2, coatColor: 0x9333ea, hatColor: 0x0f172a, scarfColor: 0xfdba74, activity: 'build' },
    { id: 'iw-mira', name: 'Angler Mira', x: -24.5, z: 20.2, facing: 0, coatColor: 0xea580c, hatColor: 0x1e293b, scarfColor: 0xfef3c7, activity: 'fish' },
  ],
  props: [
    { x: -20, z: -10, kind: 'crate', scale: 1.15 },
    { x: 20, z: -10, kind: 'crate', scale: 1.15 },
    { x: -22, z: 20, kind: 'lamp', scale: 1 },
    { x: 22, z: 20, kind: 'lamp', scale: 1 },
    { x: -6, z: 12, kind: 'lamp', scale: 1 },
    { x: 6, z: 12, kind: 'lamp', scale: 1 },
    { x: -22, z: -32, kind: 'snowman', scale: 1.05 },
    { x: 22, z: 3, kind: 'pine', scale: 1.0 },
    { x: -46, z: -16, kind: 'pine', scale: 1.3 },
    { x: -46, z: 18, kind: 'pine', scale: 1.3 },
    { x: 46, z: -16, kind: 'pine', scale: 1.3 },
    { x: 46, z: 18, kind: 'pine', scale: 1.3 },
    { x: 0, z: -44, kind: 'pine', scale: 1.25 },
    { x: 0, z: 48, kind: 'pine', scale: 1.25 },
    { x: -46, z: 0, kind: 'rock', scale: 1.3 },
    { x: 46, z: 0, kind: 'rock', scale: 1.3 },
  ],
  bellSpots: [
    [-5.5, 11.5],
    [22.5, -11.5],
  ],
  pickups: [
    [-11.5, 2.5], [11.5, 2.5], [-11.5, -17], [11.5, -32], [35, 2.5],
    [-35, 22], [11.5, 37], [-11.5, 37], [35, -17], [-35, -17],
  ],
  missionSites: [
    { title: 'Clear Timber Flatbed', x: -11.5, z: -26, facing: 0, vehicleColor: 0xca8a04 },
    { title: 'Rescue Rail Loader', x: 11.5, z: 14, facing: Math.PI, vehicleColor: 0x0284c7 },
    { title: 'Tow Foundry Truck', x: 35, z: 2.5, facing: 0, vehicleColor: 0xdc2626 },
    { title: 'Unbury Mill Jeep', x: -35, z: 22, facing: Math.PI / 2, vehicleColor: 0x16a34a },
  ],
};

// Town 8: Starlight Citadel — Grand Festival Octagon, Observatory Dome & Finale
const TOWN_8_CITADEL: TownLayoutConfig = {
  id: 8,
  name: 'Starlight Citadel',
  worldRadius: WORLD_PLAY_RADIUS,
  spawnPoint: { x: 0, z: 36, heading: Math.PI },
  garageZone: { x: 30, z: 30, radius: 5.5 },
  landmark: { kind: 'observatory', x: 0, z: 0, radius: 4.2 },
  shortcutZone: { x: -30, z: 28, radius: 5.4 },
  roadColor: 0xe8edf5,
  buildings: [
    { id: 'sc8-hall', name: 'Starlight Guildhall', x: 0, z: -38, w: 14, d: 8.5, h: 7.0, roofColor: 0x4c1d95, wallColor: 0xf1f5f9, kind: 'observatory_hall', facing: 0 },
    { id: 'sc8-garage', name: 'Citadel Royal Works', x: 36, z: 32, w: 9, d: 7.5, h: 4.6, roofColor: 0x0284c7, wallColor: 0xf8fafc, kind: 'garage', facing: -Math.PI / 2 },
    { id: 'sc8-west', name: 'Aurora Planetarium', x: -34, z: 0, w: 9, d: 8, h: 5.8, roofColor: 0x0f766e, wallColor: 0xe2e8f0, kind: 'observatory_hall', facing: Math.PI / 2 },
    { id: 'sc8-east', name: 'Astronomer Inn', x: 34, z: 0, w: 9, d: 8, h: 5.8, roofColor: 0x991b1b, wallColor: 0xfef3c7, kind: 'observatory_hall', facing: -Math.PI / 2 },
    { id: 'sc8-south', name: 'Winter Gatehouse', x: -24, z: 34, w: 8, d: 6.5, h: 4.6, roofColor: 0x1e3a8a, wallColor: 0xdbeafe, kind: 'chalet', facing: 0 },
  ],
  roadSegments: [
    // Grand Observatory Inner Ring
    [-20, 20, -20, -10],
    [-20, 20, 10, 20],
    [-20, -10, -20, 20],
    [10, 20, -20, 20],
    // Grand Axial Boulevards
    [-5.5, 5.5, -32, -14],
    [-5.5, 5.5, 14, 42],
    [-42, -14, -5.5, 5.5],
    [14, 42, -5.5, 5.5],
    // Outer Royal Speedway Ring
    [-44, -36, -34, 40],
    [36, 44, -34, 40],
    [-44, 44, -34, -25],
    [-44, 44, 32, 42],
  ],
  icePatches: [
    { x: -15, z: -15, radius: 3.1 },
    { x: 15, z: -15, radius: 3.1 },
    { x: -15, z: 15, radius: 3.1 },
    { x: 15, z: 15, radius: 3.1 },
    { x: 0, z: -29.5, radius: 3.2 },
    { x: 0, z: 26, radius: 3.0 },
  ],
  ramps: [
    { id: 'sc8-s', x: 0, z: 23, dirX: 0, dirZ: -1, width: 3.6, length: 4.0 },
    { id: 'sc8-n', x: 0, z: -23, dirX: 0, dirZ: 1, width: 3.6, length: 4.0 },
    { id: 'sc8-w', x: -25, z: 0, dirX: 1, dirZ: 0, width: 3.6, length: 4.0 },
    { id: 'sc8-e', x: 25, z: 0, dirX: -1, dirZ: 0, width: 3.6, length: 4.0 },
  ],
  villagers: [
    { id: 'sc8-celeste', name: 'Astronomer Celeste', x: 7.5, z: 7.5, facing: -Math.PI * 0.75, coatColor: 0x7c3aed, hatColor: 0x1e1b4b, scarfColor: 0xfde047, activity: 'wander' },
    { id: 'sc8-orion', name: 'Festival Chef Orion', x: -7.5, z: -7.5, facing: Math.PI / 4, coatColor: 0x0ea5e9, hatColor: 0x0f172a, scarfColor: 0xe0f2fe, activity: 'cook' },
    { id: 'sc8-lyra', name: 'Lyra', x: -25, z: 12, facing: Math.PI / 2, coatColor: 0xe11d48, hatColor: 0x1e293b, scarfColor: 0xfef08a, activity: 'wander' },
    { id: 'sc8-nova', name: 'Carpenter Nova', x: 25, z: -12, facing: -Math.PI / 2, coatColor: 0x10b981, hatColor: 0x064e3b, scarfColor: 0xfef3c7, activity: 'build' },
    { id: 'sc8-vega', name: 'Mayor Vega', x: -12, z: -38, facing: 0, coatColor: 0xf59e0b, hatColor: 0x1e293b, scarfColor: 0xffffff, activity: 'wander' },
    { id: 'sc8-atlas', name: 'Angler Atlas', x: -24.2, z: 28, facing: -Math.PI / 2, coatColor: 0xd94436, hatColor: 0x0f172a, scarfColor: 0xbae6fd, activity: 'fish' },
  ],
  props: [
    { x: -8.5, z: -8.5, kind: 'lamp', scale: 1 },
    { x: 8.5, z: -8.5, kind: 'lamp', scale: 1 },
    { x: -8.5, z: 8.5, kind: 'lamp', scale: 1 },
    { x: 8.5, z: 8.5, kind: 'lamp', scale: 1 },
    { x: -24, z: -12, kind: 'snowman', scale: 1.1 },
    { x: 24, z: 12, kind: 'snowman', scale: 1.05 },
    { x: -27, z: -16, kind: 'pine', scale: 1.25 },
    { x: 27, z: -16, kind: 'pine', scale: 1.25 },
    { x: -27, z: 16, kind: 'pine', scale: 1.2 },
    { x: 27, z: 16, kind: 'pine', scale: 1.2 },
    { x: -48, z: -24, kind: 'pine', scale: 1.35 },
    { x: -48, z: 24, kind: 'pine', scale: 1.35 },
    { x: 48, z: -24, kind: 'pine', scale: 1.35 },
    { x: 48, z: 24, kind: 'pine', scale: 1.35 },
    { x: -20, z: -46, kind: 'rock', scale: 1.3 },
    { x: 20, z: -46, kind: 'rock', scale: 1.3 },
  ],
  bellSpots: [
    [-8, -22],
    [8, 22],
  ],
  pickups: [
    [0, -15], [0, 15], [-15, 0], [15, 0], [-40, -29.5],
    [40, -29.5], [-40, 36.5], [40, 12], [20, -29.5], [-20, 36.5],
  ],
  missionSites: [
    { title: 'Clear Star Shuttle', x: 0, z: -15, facing: Math.PI / 2, vehicleColor: 0xa855f7 },
    { title: 'Rescue Telescope Van', x: -40, z: -15, facing: 0, vehicleColor: 0x38bdf8 },
    { title: 'Tow Festival Bus', x: 40, z: 14, facing: Math.PI, vehicleColor: 0xf59e0b },
    { title: 'Unbury Royal Plow', x: -16, z: 36.5, facing: Math.PI / 2, vehicleColor: 0xef4444 },
  ],
};

export const TOWN_LAYOUTS: Record<number, TownLayoutConfig> = {
  1: TOWN_1_FROSTPINE,
  2: TOWN_2_HARBOR,
  3: TOWN_3_MAPLE,
  4: TOWN_4_CANAL,
  5: TOWN_5_OASIS,
  6: TOWN_6_GLACIER,
  7: TOWN_7_FOUNDRY,
  8: TOWN_8_CITADEL,
};

export function getTownLayout(townId = 1): TownLayoutConfig {
  return TOWN_LAYOUTS[townId] ?? TOWN_1_FROSTPINE;
}

// Backwards-compatible Town 1 default exports
export const GARAGE_ZONE = TOWN_1_FROSTPINE.garageZone;
export const FOUNTAIN_ZONE = TOWN_1_FROSTPINE.landmark;
export const SPAWN_POINT = TOWN_1_FROSTPINE.spawnPoint;
export const BUILDINGS = TOWN_1_FROSTPINE.buildings;
export const ROAD_SEGMENTS = TOWN_1_FROSTPINE.roadSegments;
export const ICE_PATCHES = TOWN_1_FROSTPINE.icePatches;
export const TOWN_RAMPS = TOWN_1_FROSTPINE.ramps;
export const SHORTCUT_ZONE = TOWN_1_FROSTPINE.shortcutZone;
export const VILLAGERS = TOWN_1_FROSTPINE.villagers;
export const PROPS = TOWN_1_FROSTPINE.props;

export function isPointOnRoad(
  x: number,
  z: number,
  margin = 0,
  townId = 1,
): boolean {
  const layout = getTownLayout(townId);
  for (const [minX, maxX, minZ, maxZ] of layout.roadSegments) {
    if (
      x >= minX + margin &&
      x <= maxX - margin &&
      z >= minZ + margin &&
      z <= maxZ - margin
    ) {
      return true;
    }
  }
  return false;
}

export function buildObstacleBoxes(townId = 1): ObstacleBox[] {
  const layout = getTownLayout(townId);
  const boxes: ObstacleBox[] = [];
  for (const b of layout.buildings) {
    boxes.push({
      x: b.x,
      z: b.z,
      halfW: b.w * 0.5 + 0.35,
      halfD: b.d * 0.5 + 0.35,
      kind: 'building',
    });
  }
  for (const p of layout.props) {
    if (p.kind === 'rock') {
      boxes.push({
        x: p.x,
        z: p.z,
        halfW: 1.1 * p.scale,
        halfD: 1.1 * p.scale,
        kind: 'prop',
      });
    } else if (p.kind === 'lamp') {
      boxes.push({
        x: p.x,
        z: p.z,
        halfW: 0.45,
        halfD: 0.45,
        kind: 'prop',
      });
    } else if (p.kind === 'hay' || p.kind === 'crate') {
      boxes.push({
        x: p.x,
        z: p.z,
        halfW: 0.72 * p.scale,
        halfD: 0.72 * p.scale,
        kind: 'prop',
      });
    }
  }
  // Town central/signature landmark footprint (except canal where bridges span x=0)
  if (layout.landmark.kind !== 'canal') {
    boxes.push({
      x: layout.landmark.x,
      z: layout.landmark.z,
      halfW: Math.max(1.9, layout.landmark.radius + 0.15),
      halfD: Math.max(1.9, layout.landmark.radius + 0.15),
      kind: 'prop',
    });
  }
  boxes.push(...buildWaterObstacleBoxesForLayout(layout));
  return boxes;
}

export function buildWaterObstacleBoxesForLayout(layout: TownLayoutConfig): ObstacleBox[] {
  const boxes: ObstacleBox[] = [];
  if (!layout.waterStrip) return boxes;

  const ws = layout.waterStrip;
  if (layout.landmark.kind === 'canal') {
    // Central canal runs N-S centered at landmark.x; keep the 3 bridge spans open!
    const cx = layout.landmark.x;
    const cz = layout.landmark.z;
    const halfCanalW = Math.max(2.6, ws.w * 0.5 - 0.3);
    const waterSpans: Array<[number, number]> = [
      [cz - ws.d * 0.5, cz - 28.5],
      [cz - 18.5, cz - 4.5],
      [cz + 4.5, cz + 27.5],
      [cz + 38.5, cz + ws.d * 0.5],
    ];
    for (const [zMin, zMax] of waterSpans) {
      if (zMax <= zMin) continue;
      boxes.push({
        x: cx,
        z: (zMin + zMax) * 0.5,
        halfW: halfCanalW,
        halfD: (zMax - zMin) * 0.5,
        kind: 'prop',
      });
    }
    return boxes;
  }

  // Harbor ocean waterfront (ws.x > landmark/plaza): block open sea while leaving boardwalk finger piers drivable
  const waterLeftX = ws.x - ws.w * 0.5;
  const cx = layout.landmark.kind === 'lighthouse' ? layout.landmark.x - 34 : (layout.spawnPoint.x + 24);
  const cz = ws.z;
  const pierCutouts: Array<[number, number]> =
    layout.roadSegments.filter((seg) => seg[1] > waterLeftX + 1.0).map((seg) => [seg[2], seg[3]]);

  if (pierCutouts.length > 0 && layout.landmark.kind === 'lighthouse') {
    // Coastal seawall strips between finger piers + deep water beyond pier heads (x > waterLeftX + 4.5)
    pierCutouts.sort((a, b) => a[0] - b[0]);
    const zStart = cz - ws.d * 0.5;
    const zEnd = cz + ws.d * 0.5;
    let cursor = zStart;
    for (const [pz0, pz1] of pierCutouts) {
      if (pz0 > cursor + 0.5) {
        boxes.push({
          x: ws.x,
          z: (cursor + pz0) * 0.5,
          halfW: ws.w * 0.5,
          halfD: (pz0 - cursor) * 0.5,
          kind: 'prop',
        });
      }
      cursor = Math.max(cursor, pz1);
    }
    if (zEnd > cursor + 0.5) {
      boxes.push({
        x: ws.x,
        z: (cursor + zEnd) * 0.5,
        halfW: ws.w * 0.5,
        halfD: (zEnd - cursor) * 0.5,
        kind: 'prop',
      });
    }
    // Deep ocean barrier past finger pier tips
    const pierHeadX = waterLeftX + 5.2;
    const outerRightX = ws.x + ws.w * 0.5;
    if (outerRightX > pierHeadX) {
      boxes.push({
        x: (pierHeadX + outerRightX) * 0.5,
        z: cz,
        halfW: (outerRightX - pierHeadX) * 0.5,
        halfD: ws.d * 0.5,
        kind: 'prop',
      });
    }
    void cx;
  } else {
    boxes.push({
      x: ws.x,
      z: ws.z,
      halfW: ws.w * 0.5,
      halfD: ws.d * 0.5,
      kind: 'prop',
    });
  }
  return boxes;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function generateShiftSnowCells(levelId: number): SnowCell[] {
  const level = getLevelSpec(levelId);
  const layout = getTownLayout(level.id);
  const rand = seededRandom(1337 + level.id * 97);
  const cells: SnowCell[] = [];
  const spacing = level.snowSpacing;
  let id = 0;

  for (let x = -45; x <= 45; x += spacing) {
    for (let z = -37; z <= 45; z += spacing) {
      const jitterX = (rand() - 0.5) * 0.36;
      const jitterZ = (rand() - 0.5) * 0.36;
      const px = x + jitterX;
      const pz = z + jitterZ;

      if (!isPointOnRoad(px, pz, 0.3, level.id)) continue;

      // Clear pad right beneath truck spawn
      const dxSpawn = px - layout.spawnPoint.x;
      const dzSpawn = pz - layout.spawnPoint.z;
      if (dxSpawn * dxSpawn + dzSpawn * dzSpawn < 4.5) continue;

      // Keep Garage service pad clear
      const dxGarage = px - layout.garageZone.x;
      const dzGarage = pz - layout.garageZone.z;
      if (Math.abs(dxGarage) < 3.6 && Math.abs(dzGarage) < 3.6) continue;

      // Keep Landmark apron clear
      if (layout.landmark.kind !== 'canal') {
        const dxLm = px - layout.landmark.x;
        const dzLm = pz - layout.landmark.z;
        const lmClear = layout.landmark.radius + 0.85;
        if (dxLm * dxLm + dzLm * dzLm < lmClear * lmClear) continue;
      }

      // Leave seasonal road hazard centers visible
      let onHazardCenter = false;
      for (let h = 0; h < layout.icePatches.length; h++) {
        const patch = layout.icePatches[h];
        const dhx = px - patch.x;
        const dhz = pz - patch.z;
        const innerR = patch.radius * 0.78;
        if (dhx * dhx + dhz * dhz < innerR * innerR) {
          onHazardCenter = true;
          break;
        }
      }
      if (onHazardCenter) continue;

      // Leave stunt jump ramp decks visible above snow
      let onRamp = false;
      for (let r = 0; r < layout.ramps.length; r++) {
        const ramp = layout.ramps[r];
        if (Math.abs(px - ramp.x) < 2.2 && Math.abs(pz - ramp.z) < 2.2) {
          onRamp = true;
          break;
        }
      }
      if (onRamp) continue;

      const isDeep = rand() < level.deepChance;

      cells.push({
        id: id++,
        x: px,
        z: pz,
        radius: isDeep ? 1.36 : 1.22,
        height: isDeep ? 0.68 + rand() * 0.18 : 0.36 + rand() * 0.12,
        isDeep,
        cleared: false,
        clearAnim: 0,
      });
    }
  }

  return cells;
}

export function generateLevelPickups(levelId: number): PickupItem[] {
  const level = getLevelSpec(levelId);
  const layout = getTownLayout(level.id);
  const count = Math.min(layout.pickups.length, level.pickupCount);
  const items: PickupItem[] = [];
  for (let i = 0; i < count; i++) {
    const [x, z] = layout.pickups[i];
    items.push({
      id: i,
      x,
      z,
      kind: i % 2 === 0 ? 'cocoa' : 'coin_crate',
      collected: false,
    });
  }
  return items;
}

export function getShiftDuration(levelId: number): number {
  return getLevelSpec(levelId).durationSec;
}

export function getShiftTargetPct(levelId: number): number {
  return getLevelSpec(levelId).targetPct;
}

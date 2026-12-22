import { ApologyPhase, WeatherId } from './types';

export type VillagerActivity =
  | 'shovel'
  | 'cocoa'
  | 'wave'
  | 'stroll'
  | 'wander'
  | 'cook'
  | 'fish'
  | 'build';

export interface VillagerSpec {
  id: string;
  name: string;
  x: number;
  z: number;
  facing: number;
  coatColor: number;
  hatColor: number;
  scarfColor: number;
  activity: VillagerActivity;
  patrolAxis?: 'x' | 'z';
  patrolRange?: number;
}

export type SeasonalHatKind = 'beanie' | 'beret' | 'cap' | 'sunhat';

export interface SeasonalWardrobeSpec {
  weather: WeatherId;
  style:
    | 'winter_parka'
    | 'storm_parka'
    | 'aurora_parka'
    | 'autumn_sweater'
    | 'spring_cardigan'
    | 'summer_beach';
  hasScarf: boolean;
  hasMittens: boolean;
  hasFurTrim: boolean;
  shortSleeves: boolean;
  shorts: boolean;
  hatKind: SeasonalHatKind;
  hasSunglasses: boolean;
  pantsColor: number;
  footwearColor: number;
  coatMixTarget: number | null;
  coatMixWeight: number;
}

export function getSeasonalWardrobeSpec(weather: WeatherId): SeasonalWardrobeSpec {
  switch (weather) {
    case 'summer':
      return {
        weather,
        style: 'summer_beach',
        hasScarf: false,
        hasMittens: false,
        hasFurTrim: false,
        shortSleeves: true,
        shorts: true,
        hatKind: 'sunhat',
        hasSunglasses: true,
        pantsColor: 0xd6b88d,
        footwearColor: 0x92400e,
        coatMixTarget: 0xfef08a,
        coatMixWeight: 0.42,
      };
    case 'spring':
      return {
        weather,
        style: 'spring_cardigan',
        hasScarf: false,
        hasMittens: false,
        hasFurTrim: false,
        shortSleeves: true,
        shorts: false,
        hatKind: 'cap',
        hasSunglasses: false,
        pantsColor: 0x475569,
        footwearColor: 0xf1f5f9,
        coatMixTarget: 0x7dd3fc,
        coatMixWeight: 0.36,
      };
    case 'autumn':
      return {
        weather,
        style: 'autumn_sweater',
        hasScarf: false,
        hasMittens: false,
        hasFurTrim: false,
        shortSleeves: false,
        shorts: false,
        hatKind: 'beret',
        hasSunglasses: false,
        pantsColor: 0x4a2e1f,
        footwearColor: 0x3b2214,
        coatMixTarget: 0xd97706,
        coatMixWeight: 0.4,
      };
    case 'monsoon':
      return {
        weather,
        style: 'spring_cardigan',
        hasScarf: false,
        hasMittens: false,
        hasFurTrim: false,
        shortSleeves: false,
        shorts: false,
        hatKind: 'cap',
        hasSunglasses: false,
        pantsColor: 0x1e293b,
        footwearColor: 0x0f172a,
        coatMixTarget: 0xfacc15,
        coatMixWeight: 0.45,
      };
    case 'blizzard':
      return {
        weather,
        style: 'storm_parka',
        hasScarf: true,
        hasMittens: true,
        hasFurTrim: true,
        shortSleeves: false,
        shorts: false,
        hatKind: 'beanie',
        hasSunglasses: true,
        pantsColor: 0x1e293b,
        footwearColor: 0x1e1b18,
        coatMixTarget: 0x1d4ed8,
        coatMixWeight: 0.28,
      };
    case 'aurora':
      return {
        weather,
        style: 'aurora_parka',
        hasScarf: true,
        hasMittens: true,
        hasFurTrim: true,
        shortSleeves: false,
        shorts: false,
        hatKind: 'beanie',
        hasSunglasses: false,
        pantsColor: 0x1e293b,
        footwearColor: 0x2d1e14,
        coatMixTarget: 0x312e81,
        coatMixWeight: 0.25,
      };
    case 'winter':
    default:
      return {
        weather: 'winter',
        style: 'winter_parka',
        hasScarf: true,
        hasMittens: true,
        hasFurTrim: false,
        shortSleeves: false,
        shorts: false,
        hatKind: 'beanie',
        hasSunglasses: false,
        pantsColor: 0x263244,
        footwearColor: 0x2d1e14,
        coatMixTarget: null,
        coatMixWeight: 0,
      };
  }
}

export interface PathRoamContext {
  roadSegments: Array<[number, number, number, number]>;
  buildings: Array<{ x: number; z: number; w: number; d: number }>;
  worldRadius?: number;
  centerX?: number;
  centerZ?: number;
}

export interface VillagerRuntimeState {
  id: string;
  name: string;
  homeX: number;
  homeZ: number;
  x: number;
  y: number;
  z: number;
  facing: number;
  cheerTimer: number;
  startledTimer: number;
  apologyCooldown: number;
  knockVelX: number;
  knockVelY: number;
  knockVelZ: number;
  fallProgress: number; // 0 = standing, 1 = knocked flat on ground
  knockAngle: number; // direction tilted onto ground
  knockSpin: number;
  wanderMode: 'walk' | 'pause';
  targetX: number;
  targetZ: number;
  walkSpeed: number;
  stateTimer: number;
  phaseOffset: number;
  isMoving: boolean;
}

export interface ApologyEncounterState {
  active: boolean;
  villagerIndex: number;
  villagerName: string;
  phase: ApologyPhase;
  timer: number;
  duration: number;
  doorOpen: number; // 0..1
  driverX: number;
  driverY: number;
  driverZ: number;
  driverHeading: number;
  driverBow: number; // 0..1
  driverWalkPhase: number;
  driverWave: number; // 0..1
  driverLine: string;
  villagerLine: string;
  truckDoorX: number;
  truckDoorZ: number;
  standSpotX: number;
  standSpotZ: number;
}

export interface VillagerStepResult {
  triggeredApology: boolean;
  villagerIndex: number;
  villagerName: string | null;
}

export interface ApologyStepResult {
  phaseChangedTo: ApologyPhase | null;
  finished: boolean;
}

export type InteractivePropKind = 'cone' | 'bell' | 'fountain';

export interface InteractivePropState {
  id: string;
  kind: InteractivePropKind;
  homeX: number;
  homeZ: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotZ: number;
  rotVelX: number;
  rotVelZ: number;
  knocked: boolean;
  resetTimer: number;
  cooldown: number;
  swingPhase: number;
  swingAmp: number;
}

export interface InteractionStepResult {
  coinsEarned: number;
  scoreEarned: number;
  conesKnocked: number;
  bellsRung: number;
  toast: string | null;
  events: Array<{ kind: 'cone' | 'bell'; x: number; z: number }>;
}

export type DestructiblePropKind = 'pine' | 'snowman';

export interface DestructiblePropState {
  id: string;
  kind: DestructiblePropKind;
  x: number;
  z: number;
  scale: number;
  hp: number;
  maxHp: number;
  broken: boolean;
  hitCooldown: number;
  bendAngle: number;
  bendVel: number;
  bendDirX: number;
  bendDirZ: number;
  fallProgress: number; // 0..1 while toppling after breaking
  respawnTimer: number;
  regrowScale: number;
}

export interface DestructibleStepEvent {
  id: string;
  kind: DestructiblePropKind;
  broken: boolean;
  hp: number;
  maxHp: number;
  x: number;
  z: number;
}

export interface DestructibleStepResult {
  bentCount: number;
  brokeCount: number;
  coinsEarned: number;
  scoreEarned: number;
  toast: string | null;
  events: DestructibleStepEvent[];
}

export interface HornInteractionResult {
  coinsEarned: number;
  scoreEarned: number;
  fountainSplashed: boolean;
  bellsRung: number;
  villagersCheered: number;
  toast: string | null;
  events: Array<{ kind: 'fountain' | 'bell' | 'villager'; x: number; z: number }>;
}

const CONE_SPOTS: Array<[number, number]> = [
  [-4.1, 3.8],
  [4.1, 3.8],
  [-11.2, -2.5],
  [11.2, -2.5],
  [-12.2, -13.0],
  [12.2, -13.0],
  [-5.6, 13.8],
  [13.4, 10.5],
  [17.2, 12.2],
  [-15.0, -14.8],
];

const BELL_SPOTS: Array<{ id: string; x: number; z: number }> = [
  { id: 'bakery-bell', x: -14.2, z: -7.2 },
  { id: 'plaza-bell', x: 6.2, z: -13.8 },
];

export function createVillagerStates(specs: VillagerSpec[]): VillagerRuntimeState[] {
  return specs.map((v, idx) => ({
    id: v.id,
    name: v.name,
    homeX: v.x,
    homeZ: v.z,
    x: v.x,
    y: 0,
    z: v.z,
    facing: v.facing,
    cheerTimer: 0,
    startledTimer: 0,
    apologyCooldown: 0,
    knockVelX: 0,
    knockVelY: 0,
    knockVelZ: 0,
    fallProgress: 0,
    knockAngle: 0,
    knockSpin: 0,
    wanderMode: v.activity === 'wander' || v.activity === 'stroll' ? 'walk' : 'pause',
    targetX: v.x,
    targetZ: v.z,
    walkSpeed: 1.55 + ((idx * 37) % 10) * 0.09 + Math.random() * 0.25,
    stateTimer: 0.4 + Math.random() * 2.2,
    phaseOffset: idx * 2.17 + Math.random() * 3.1,
    isMoving: false,
  }));
}

export function createInitialApologyState(): ApologyEncounterState {
  return {
    active: false,
    villagerIndex: -1,
    villagerName: '',
    phase: 'none',
    timer: 0,
    duration: 3.7,
    doorOpen: 0,
    driverX: 0,
    driverY: 0,
    driverZ: 0,
    driverHeading: 0,
    driverBow: 0,
    driverWalkPhase: 0,
    driverWave: 0,
    driverLine: '',
    villagerLine: '',
    truckDoorX: 0,
    truckDoorZ: 0,
    standSpotX: 0,
    standSpotZ: 0,
  };
}

function pickRandomPathwayTarget(
  v: VillagerRuntimeState,
  spec: VillagerSpec,
  ctx?: PathRoamContext,
): { x: number; z: number } {
  const maxR = (ctx?.worldRadius ?? 52) - 4;
  const cx = ctx?.centerX ?? 0;
  const cz = ctx?.centerZ ?? 0;
  const segments = ctx?.roadSegments ?? [];
  const buildings = ctx?.buildings ?? [];

  for (let attempt = 0; attempt < 12; attempt++) {
    let tx = v.homeX + (Math.random() - 0.5) * 18;
    let tz = v.homeZ + (Math.random() - 0.5) * 18;

    if (segments.length > 0 && Math.random() < 0.78) {
      // Pick a random pathway segment or sidewalk shoulder to roam along
      const seg = segments[Math.floor(Math.random() * segments.length)];
      const [minX, maxX, minZ, maxZ] = seg;
      const w = maxX - minX;
      const d = maxZ - minZ;
      if (w >= d) {
        tx = minX + Math.random() * w;
        // Walk either along the pathway edge or cross the lane freely
        const edgeChoice = Math.random();
        tz =
          edgeChoice < 0.38
            ? minZ + 0.65 + Math.random() * 1.4
            : edgeChoice < 0.76
              ? maxZ - 0.65 - Math.random() * 1.4
              : minZ + Math.random() * d;
      } else {
        tz = minZ + Math.random() * d;
        const edgeChoice = Math.random();
        tx =
          edgeChoice < 0.38
            ? minX + 0.65 + Math.random() * 1.4
            : edgeChoice < 0.76
              ? maxX - 0.65 - Math.random() * 1.4
              : minX + Math.random() * w;
      }
    } else if (spec.activity === 'stroll') {
      const r = (spec.patrolRange ?? 4.5) * (0.6 + Math.random() * 0.9);
      const ang = Math.random() * Math.PI * 2;
      tx = v.homeX + Math.cos(ang) * r;
      tz = v.homeZ + Math.sin(ang) * r;
    }

    tx = Math.max(cx - maxR, Math.min(cx + maxR, tx));
    tz = Math.max(cz - maxR, Math.min(cz + maxR, tz));

    const blocked = buildings.some(
      (b) => Math.abs(tx - b.x) < b.w * 0.5 + 1.25 && Math.abs(tz - b.z) < b.d * 0.5 + 1.25,
    );
    if (!blocked && Math.hypot(tx - v.x, tz - v.z) > 2.2) {
      return { x: tx, z: tz };
    }
  }

  return {
    x: Math.max(cx - maxR, Math.min(cx + maxR, v.homeX + (Math.random() - 0.5) * 6)),
    z: Math.max(cz - maxR, Math.min(cz + maxR, v.homeZ + (Math.random() - 0.5) * 6)),
  };
}

export function stepVillagerInteractions(
  villagers: VillagerRuntimeState[],
  specs: VillagerSpec[],
  apology: ApologyEncounterState,
  truckX: number,
  truckZ: number,
  truckHeading: number,
  truckSpeed: number,
  bladeX: number,
  bladeZ: number,
  dt: number,
  nowSec: number,
  pathContext?: PathRoamContext,
): VillagerStepResult {
  for (let i = 0; i < villagers.length && i < specs.length; i++) {
    const v = villagers[i];
    const spec = specs[i];
    if (v.cheerTimer > 0) v.cheerTimer = Math.max(0, v.cheerTimer - dt);
    if (v.startledTimer > 0) v.startledTimer = Math.max(0, v.startledTimer - dt);
    if (v.apologyCooldown > 0) v.apologyCooldown = Math.max(0, v.apologyCooldown - dt);

    // Apply visible knockback arc & bounce on impact
    if (v.y > 0 || v.knockVelY !== 0) {
      v.y += v.knockVelY * dt;
      v.knockVelY -= 16.5 * dt;
      if (v.y <= 0) {
        v.y = 0;
        if (v.knockVelY < -2.4) {
          v.knockVelY = -v.knockVelY * 0.28;
        } else {
          v.knockVelY = 0;
        }
      }
    }

    if (Math.abs(v.knockVelX) > 0.01 || Math.abs(v.knockVelZ) > 0.01) {
      const cx = pathContext?.centerX ?? 0;
      const cz = pathContext?.centerZ ?? 0;
      const bound = (pathContext?.worldRadius ?? 56) - 4;
      v.x += v.knockVelX * dt;
      v.z += v.knockVelZ * dt;
      v.x = Math.max(cx - bound, Math.min(cx + bound, v.x));
      v.z = Math.max(cz - bound, Math.min(cz + bound, v.z));
      const damp = Math.exp(-4.6 * dt);
      v.knockVelX *= damp;
      v.knockVelZ *= damp;
      v.knockSpin += dt * 4.5;
    }

    const isApologyTarget = apology.active && apology.villagerIndex === i;
    v.isMoving = false;
    if (!isApologyTarget && v.startledTimer <= 0) {
      v.fallProgress = Math.max(0, v.fallProgress - dt * 3.5);
      const isRoamer =
        spec.activity === 'wander' ||
        spec.activity === 'stroll' ||
        spec.activity === 'wave' ||
        spec.activity === 'cocoa';

      if (isRoamer && v.apologyCooldown <= 0.8) {
        v.stateTimer -= dt;
        if (v.wanderMode === 'pause') {
          // Subtle random looking around while pausing on pathway/plaza
          if (v.stateTimer <= 0) {
            const nextPt = pickRandomPathwayTarget(v, spec, pathContext);
            v.targetX = nextPt.x;
            v.targetZ = nextPt.z;
            v.wanderMode = 'walk';
            v.walkSpeed = 1.45 + Math.random() * 1.15;
            v.stateTimer = 3.2 + Math.random() * 4.4;
          }
        } else {
          const dx = v.targetX - v.x;
          const dz = v.targetZ - v.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.45 || v.stateTimer <= 0) {
            v.wanderMode = 'pause';
            v.stateTimer = 1.6 + Math.random() * 3.4;
          } else {
            const step = Math.min(dist, v.walkSpeed * dt);
            v.x += (dx / dist) * step;
            v.z += (dz / dist) * step;
            const targetAngle = Math.atan2(dx, dz);
            const diff = Math.atan2(
              Math.sin(targetAngle - v.facing),
              Math.cos(targetAngle - v.facing),
            );
            v.facing += diff * Math.min(1, dt * 6.5);
            v.isMoving = true;
          }
        }
      } else if (v.apologyCooldown <= 1.2) {
        // Station workers (cook, fish, build, shovel) settle cleanly back at their station
        const dxHome = v.homeX - v.x;
        const dzHome = v.homeZ - v.z;
        const homeDist = Math.hypot(dxHome, dzHome);
        if (homeDist > 0.28) {
          v.x += dxHome * (1 - Math.exp(-3.5 * dt));
          v.z += dzHome * (1 - Math.exp(-3.5 * dt));
          v.facing = Math.atan2(dxHome, dzHome);
          v.isMoving = true;
        } else {
          const baseFacing = spec.facing + Math.sin(nowSec * 0.45 + v.phaseOffset) * 0.14;
          const diff = Math.atan2(
            Math.sin(baseFacing - v.facing),
            Math.cos(baseFacing - v.facing),
          );
          v.facing += diff * Math.min(1, dt * 4.5);
        }
      }
    }
  }

  if (apology.active || truckSpeed < 0.75) {
    return { triggeredApology: false, villagerIndex: -1, villagerName: null };
  }

  for (let i = 0; i < villagers.length; i++) {
    const v = villagers[i];
    if (v.apologyCooldown > 0) continue;

    const dx = v.x - truckX;
    const dz = v.z - truckZ;
    const dist = Math.hypot(dx, dz);
    const bladeDist = Math.hypot(v.x - bladeX, v.z - bladeZ);

    if (dist <= 2.15 || bladeDist <= 1.68) {
      // Launch villager outward with knockback momentum & tumble onto the ground
      const safeDist = Math.max(0.05, dist);
      const nx = dist > 0.05 ? dx / safeDist : Math.sin(truckHeading);
      const nz = dist > 0.05 ? dz / safeDist : Math.cos(truckHeading);
      const minGap = 2.55;
      if (dist < minGap) {
        v.x = truckX + nx * minGap;
        v.z = truckZ + nz * minGap;
      }
      const knockSpeed = 5.4 + Math.min(4.6, truckSpeed * 0.28);
      v.knockVelX = nx * knockSpeed;
      v.knockVelY = 4.6 + Math.min(2.2, truckSpeed * 0.12);
      v.knockVelZ = nz * knockSpeed;
      v.fallProgress = 0.25;
      v.knockAngle = Math.atan2(nx, nz);
      v.knockSpin = 0;
      v.startledTimer = 1.6;
      v.cheerTimer = 0;
      v.facing = Math.atan2(truckX - v.x, truckZ - v.z);

      // Compute driver-side cab door position in world space (+X left side of truck)
      const lx = Math.cos(truckHeading);
      const lz = -Math.sin(truckHeading);
      const fx = Math.sin(truckHeading);
      const fz = Math.cos(truckHeading);
      const doorX = truckX + lx * 1.25 + fx * 0.15;
      const doorZ = truckZ + lz * 1.25 + fz * 0.15;

      // Predict resting knockback spot so driver runs to help them up
      const landX = v.x + nx * 1.15;
      const landZ = v.z + nz * 1.15;
      const vxToDoor = doorX - landX;
      const vzToDoor = doorZ - landZ;
      const vDoorLen = Math.max(0.1, Math.hypot(vxToDoor, vzToDoor));
      let standX = landX + (vxToDoor / vDoorLen) * 1.28;
      let standZ = landZ + (vzToDoor / vDoorLen) * 1.28;
      const standToTruck = Math.hypot(standX - truckX, standZ - truckZ);
      if (standToTruck < 1.75) {
        standX = landX + lx * 1.2;
        standZ = landZ + lz * 1.2;
      }

      apology.active = true;
      apology.villagerIndex = i;
      apology.villagerName = v.name;
      apology.phase = 'exiting';
      apology.timer = 0;
      apology.duration = 3.85;
      apology.doorOpen = 0;
      apology.truckDoorX = doorX;
      apology.truckDoorZ = doorZ;
      apology.standSpotX = standX;
      apology.standSpotZ = standZ;
      apology.driverX = doorX;
      apology.driverY = 0.72;
      apology.driverZ = doorZ;
      apology.driverHeading = Math.atan2(v.x - doorX, v.z - doorZ);
      apology.driverBow = 0;
      apology.driverWalkPhase = 0;
      apology.driverWave = 0;
      apology.driverLine = `Whoa! Hold on—I'm coming out!`;
      apology.villagerLine = 'Whoa!! Ouch!';

      return {
        triggeredApology: true,
        villagerIndex: i,
        villagerName: v.name,
      };
    }
  }

  return { triggeredApology: false, villagerIndex: -1, villagerName: null };
}

export function stepApologyEncounter(
  apology: ApologyEncounterState,
  villagers: VillagerRuntimeState[],
  dt: number,
): ApologyStepResult {
  if (!apology.active) {
    return { phaseChangedTo: null, finished: false };
  }

  const prevPhase = apology.phase;
  apology.timer += dt;
  const t = apology.timer;
  const v = villagers[apology.villagerIndex];

  // Continue villager knockback physics & fall pose while apology runs
  if (v) {
    if (v.y > 0 || v.knockVelY !== 0) {
      v.y += v.knockVelY * dt;
      v.knockVelY -= 16.5 * dt;
      if (v.y <= 0) {
        v.y = 0;
        if (v.knockVelY < -2.2) {
          v.knockVelY = -v.knockVelY * 0.25;
        } else {
          v.knockVelY = 0;
        }
      }
    }
    if (Math.abs(v.knockVelX) > 0.01 || Math.abs(v.knockVelZ) > 0.01) {
      v.x += v.knockVelX * dt;
      v.z += v.knockVelZ * dt;
      const damp = Math.exp(-4.6 * dt);
      v.knockVelX *= damp;
      v.knockVelZ *= damp;
      v.knockSpin += dt * 4.5;
    }
    if (t < 1.2) {
      // Tumble backwards onto the ground during phase 1
      v.fallProgress = Math.min(1, v.fallProgress + dt * 3.8);
    } else if (t < 2.25) {
      // Sit partway up while driver checks on them & apologizes
      v.fallProgress = Math.max(0.45, v.fallProgress - dt * 0.65);
    } else {
      // Stand back up when forgiven
      v.fallProgress = Math.max(0, v.fallProgress - dt * 2.4);
    }
  }

  const vx = v ? v.x : apology.standSpotX;
  const vz = v ? v.z : apology.standSpotZ;

  // Keep driver standing right beside wherever villager landed
  if (t < 1.25 && v) {
    const dx = apology.truckDoorX - vx;
    const dz = apology.truckDoorZ - vz;
    const len = Math.max(0.1, Math.hypot(dx, dz));
    apology.standSpotX = vx + (dx / len) * 1.28;
    apology.standSpotZ = vz + (dz / len) * 1.28;
  }

  if (t < 1.25) {
    // Phase 1: Door opens, driver hops out of cab and runs to fallen villager
    apology.phase = 'exiting';
    apology.doorOpen = Math.min(1, t / 0.35);
    const hopT = Math.max(0, Math.min(1, (t - 0.15) / 0.35));
    apology.driverY = (1 - hopT) * 0.72 + Math.sin(hopT * Math.PI) * 0.14;
    const walkT = Math.max(0, Math.min(1, (t - 0.5) / 0.75));
    apology.driverX = apology.truckDoorX + (apology.standSpotX - apology.truckDoorX) * walkT;
    apology.driverZ = apology.truckDoorZ + (apology.standSpotZ - apology.truckDoorZ) * walkT;
    apology.driverWalkPhase = walkT > 0 && walkT < 1 ? t * 10.5 : 0;
    apology.driverHeading = Math.atan2(vx - apology.driverX, vz - apology.driverZ);
    apology.driverBow = 0;
    apology.driverWave = 0;
    apology.driverLine = walkT > 0.1 ? `So sorry, ${apology.villagerName}! Need a hand?` : `Whoa! Hang on—I'm coming out!`;
    apology.villagerLine = t < 0.75 ? 'Whoa!! *thud*' : 'Oof, knocked me off my boots!';
  } else if (t < 2.4) {
    // Phase 2: Deep polite bow & sincere apology as villager gets back up
    apology.phase = 'apologizing';
    apology.doorOpen = 1;
    apology.driverX = apology.standSpotX;
    apology.driverY = 0;
    apology.driverZ = apology.standSpotZ;
    apology.driverHeading = Math.atan2(vx - apology.driverX, vz - apology.driverZ);
    const localT = (t - 1.25) / 1.15;
    apology.driverBow = Math.sin(Math.min(1, localT * 1.35) * Math.PI * 0.5);
    apology.driverWalkPhase = 0;
    apology.driverWave = 0;
    apology.driverLine = `I'm really sorry about that bump!`;
    apology.villagerLine = localT > 0.45 ? `Dusting myself off—no worries!` : `Whoa, snowy brakes!`;
    if (v) {
      v.facing = Math.atan2(apology.driverX - v.x, apology.driverZ - v.z);
    }
  } else if (t < 3.05) {
    // Phase 3: Back on feet, forgiven & friendly waves
    apology.phase = 'forgiven';
    apology.doorOpen = 1;
    apology.driverX = apology.standSpotX;
    apology.driverY = 0;
    apology.driverZ = apology.standSpotZ;
    apology.driverHeading = Math.atan2(vx - apology.driverX, vz - apology.driverZ);
    const localT = (t - 2.4) / 0.65;
    apology.driverBow = Math.max(0, 1 - localT * 3);
    apology.driverWave = Math.min(1, localT * 2);
    apology.driverWalkPhase = 0;
    apology.driverLine = `Glad you're okay! Watchful driving ahead!`;
    apology.villagerLine = `All good, driver! Safe travels!`;
    if (v) {
      v.facing = Math.atan2(apology.driverX - v.x, apology.driverZ - v.z);
      v.cheerTimer = 1.4;
    }
  } else if (t < apology.duration) {
    // Phase 4: Driver walks back to truck, climbs into cab, closes door
    apology.phase = 'returning';
    const localT = (t - 3.05) / (apology.duration - 3.05);
    const walkBackT = Math.min(1, localT / 0.65);
    apology.driverX = apology.standSpotX + (apology.truckDoorX - apology.standSpotX) * walkBackT;
    apology.driverZ = apology.standSpotZ + (apology.truckDoorZ - apology.standSpotZ) * walkBackT;
    apology.driverHeading = Math.atan2(
      apology.truckDoorX - apology.standSpotX,
      apology.truckDoorZ - apology.standSpotZ,
    );
    apology.driverWalkPhase = walkBackT < 1 ? t * 9.5 : 0;
    const climbT = Math.max(0, (localT - 0.65) / 0.25);
    apology.driverY = Math.min(1, climbT) * 0.72;
    const closeT = Math.max(0, (localT - 0.78) / 0.22);
    apology.doorOpen = Math.max(0, 1 - closeT);
    apology.driverBow = 0;
    apology.driverWave = 0;
    apology.driverLine = 'Back on patrol!';
    apology.villagerLine = 'See ya around!';
  } else {
    finishApologyEncounter(apology, villagers);
    return { phaseChangedTo: 'none', finished: true };
  }

  const phaseChangedTo = apology.phase !== prevPhase ? apology.phase : null;
  return { phaseChangedTo, finished: false };
}

export function finishApologyEncounter(
  apology: ApologyEncounterState,
  villagers: VillagerRuntimeState[],
): void {
  if (apology.villagerIndex >= 0 && apology.villagerIndex < villagers.length) {
    const v = villagers[apology.villagerIndex];
    v.apologyCooldown = 4.0;
    v.startledTimer = 0;
    v.cheerTimer = 1.0;
    v.fallProgress = 0;
    v.y = 0;
    v.knockVelX = 0;
    v.knockVelY = 0;
    v.knockVelZ = 0;
  }
  apology.active = false;
  apology.phase = 'none';
  apology.doorOpen = 0;
  apology.driverBow = 0;
  apology.driverWave = 0;
  apology.driverWalkPhase = 0;
  apology.driverLine = '';
  apology.villagerLine = '';
}

export function createInteractiveProps(
  fountainX: number,
  fountainZ: number,
  bellSpots?: Array<[number, number]>,
  customCones?: Array<[number, number]>,
): InteractivePropState[] {
  const props: InteractivePropState[] = [];
  const cones = customCones && customCones.length > 0 ? customCones : CONE_SPOTS;
  const bells =
    bellSpots && bellSpots.length > 0
      ? bellSpots.map(([x, z], idx) => ({ id: `town-bell-${idx}`, x, z }))
      : BELL_SPOTS;

  cones.forEach(([x, z], idx) => {
    props.push({
      id: `cone-${idx}`,
      kind: 'cone',
      homeX: x,
      homeZ: z,
      x,
      y: 0,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      rotX: 0,
      rotZ: 0,
      rotVelX: 0,
      rotVelZ: 0,
      knocked: false,
      resetTimer: 0,
      cooldown: 0,
      swingPhase: 0,
      swingAmp: 0,
    });
  });

  bells.forEach((b) => {
    props.push({
      id: b.id,
      kind: 'bell',
      homeX: b.x,
      homeZ: b.z,
      x: b.x,
      y: 0,
      z: b.z,
      vx: 0,
      vy: 0,
      vz: 0,
      rotX: 0,
      rotZ: 0,
      rotVelX: 0,
      rotVelZ: 0,
      knocked: false,
      resetTimer: 0,
      cooldown: 0,
      swingPhase: 0,
      swingAmp: 0,
    });
  });

  props.push({
    id: 'plaza-fountain',
    kind: 'fountain',
    homeX: fountainX,
    homeZ: fountainZ,
    x: fountainX,
    y: 0,
    z: fountainZ,
    vx: 0,
    vy: 0,
    vz: 0,
    rotX: 0,
    rotZ: 0,
    rotVelX: 0,
    rotVelZ: 0,
    knocked: false,
    resetTimer: 0,
    cooldown: 0,
    swingPhase: 0,
    swingAmp: 0,
  });

  return props;
}

export function stepInteractiveProps(
  props: InteractivePropState[],
  truckX: number,
  truckZ: number,
  truckVx: number,
  truckVz: number,
  truckSpeed: number,
  dt: number,
  actorHitRadius = 2.35,
): InteractionStepResult {
  let coinsEarned = 0;
  let scoreEarned = 0;
  let conesKnocked = 0;
  let bellsRung = 0;
  let toast: string | null = null;
  const events: Array<{ kind: 'cone' | 'bell'; x: number; z: number }> = [];
  const coneRadiusSq = actorHitRadius * actorHitRadius;
  const bellRadius = Math.max(1.55, actorHitRadius + 0.85);
  const bellRadiusSq = bellRadius * bellRadius;

  for (let i = 0; i < props.length; i++) {
    const p = props[i];
    if (p.cooldown > 0) {
      p.cooldown = Math.max(0, p.cooldown - dt);
    }

    if (p.kind === 'cone') {
      if (!p.knocked) {
        const dx = p.x - truckX;
        const dz = p.z - truckZ;
        const distSq = dx * dx + dz * dz;
        if (distSq <= coneRadiusSq) {
          const dist = Math.max(0.15, Math.sqrt(distSq));
          const pushX = dx / dist;
          const pushZ = dz / dist;
          const isFootScale = actorHitRadius < 1.5;
          const launchSpeed = isFootScale
            ? Math.max(3.6, truckSpeed * 0.85)
            : Math.max(6.5, truckSpeed * 0.95);
          p.knocked = true;
          p.resetTimer = 8.5;
          p.vx = truckVx * 0.65 + pushX * launchSpeed * 0.72;
          p.vz = truckVz * 0.65 + pushZ * launchSpeed * 0.72;
          p.vy = (isFootScale ? 3.4 : 5.4) + Math.min(4.2, truckSpeed * 0.22);
          p.rotVelX = (pushZ >= 0 ? 1 : -1) * (8 + Math.random() * 5);
          p.rotVelZ = (pushX >= 0 ? -1 : 1) * (8 + Math.random() * 5);
          conesKnocked++;
          scoreEarned += 75;
          toast = 'CONE FLIP! +75 PTS';
          events.push({ kind: 'cone', x: p.x, z: p.z });
        }
      } else {
        // Tumbling flying cone physics
        p.vy -= 18 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.rotX += p.rotVelX * dt;
        p.rotZ += p.rotVelZ * dt;

        if (p.y <= 0) {
          p.y = 0;
          if (Math.abs(p.vy) > 2.2) {
            p.vy = -p.vy * 0.42;
          } else {
            p.vy = 0;
          }
          p.vx *= Math.exp(-5.5 * dt);
          p.vz *= Math.exp(-5.5 * dt);
          p.rotVelX *= Math.exp(-5.0 * dt);
          p.rotVelZ *= Math.exp(-5.0 * dt);
        }

        p.resetTimer -= dt;
        if (p.resetTimer <= 0) {
          p.knocked = false;
          p.x = p.homeX;
          p.y = 0;
          p.z = p.homeZ;
          p.vx = 0;
          p.vy = 0;
          p.vz = 0;
          p.rotX = 0;
          p.rotZ = 0;
          p.rotVelX = 0;
          p.rotVelZ = 0;
        }
      }
    } else if (p.kind === 'bell') {
      if (p.swingAmp > 0.005) {
        p.swingPhase += dt * 11;
        p.swingAmp *= Math.exp(-2.1 * dt);
      } else {
        p.swingAmp = 0;
      }

      const dx = p.x - truckX;
      const dz = p.z - truckZ;
      if (p.cooldown <= 0 && dx * dx + dz * dz <= bellRadiusSq) {
        p.cooldown = 12;
        p.swingAmp = 0.55;
        p.swingPhase = 0;
        bellsRung++;
        scoreEarned += 140;
        toast = 'TOWN BELL! +140 PTS';
        events.push({ kind: 'bell', x: p.x, z: p.z });
      }
    }
  }

  return { coinsEarned, scoreEarned, conesKnocked, bellsRung, toast, events };
}

export function triggerHornInteractions(
  props: InteractivePropState[],
  villagers: Array<{ x: number; z: number }>,
  villagerCheerTimers: Float32Array,
  truckX: number,
  truckZ: number,
  radius = 9.5,
): HornInteractionResult {
  let coinsEarned = 0;
  let scoreEarned = 0;
  let fountainSplashed = false;
  let bellsRung = 0;
  let villagersCheered = 0;
  let toast: string | null = null;
  const events: Array<{ kind: 'fountain' | 'bell' | 'villager'; x: number; z: number }> = [];

  const rSq = radius * radius;

  // 1. Fountain Wish & Town Bells
  for (let i = 0; i < props.length; i++) {
    const p = props[i];
    const dx = p.x - truckX;
    const dz = p.z - truckZ;
    if (dx * dx + dz * dz > rSq) continue;

    if (p.kind === 'fountain' && p.cooldown <= 0) {
      p.cooldown = 18;
      fountainSplashed = true;
      scoreEarned += 300;
      toast = 'FOUNTAIN SPLASH! +300 PTS';
      events.push({ kind: 'fountain', x: p.x, z: p.z });
    } else if (p.kind === 'bell' && p.cooldown <= 0) {
      p.cooldown = 12;
      p.swingAmp = 0.65;
      p.swingPhase = 0;
      bellsRung++;
      scoreEarned += 140;
      if (!toast) toast = 'TOWN BELL! +140 PTS';
      events.push({ kind: 'bell', x: p.x, z: p.z });
    }
  }

  // 2. Nearby Villagers wave & cheer
  for (let i = 0; i < villagers.length; i++) {
    const v = villagers[i];
    const dx = v.x - truckX;
    const dz = v.z - truckZ;
    if (dx * dx + dz * dz <= (radius + 2.5) * (radius + 2.5)) {
      const wasCheering = villagerCheerTimers[i] > 0.2;
      villagerCheerTimers[i] = 3.2;
      villagersCheered++;
      if (!wasCheering) {
        scoreEarned += 80;
        events.push({ kind: 'villager', x: v.x, z: v.z });
        if (!toast) {
          toast = 'VILLAGER CHEER! +80 PTS';
        }
      }
    }
  }

  return {
    coinsEarned,
    scoreEarned,
    fountainSplashed,
    bellsRung,
    villagersCheered,
    toast,
    events,
  };
}

export function createDestructibleProps(
  props: Array<{ x: number; z: number; kind: string; scale: number }>,
): DestructiblePropState[] {
  const items: DestructiblePropState[] = [];
  let pineIdx = 0;
  let snowmanIdx = 0;

  for (const p of props) {
    if (p.kind !== 'pine' && p.kind !== 'snowman') continue;
    const kind: DestructiblePropKind = p.kind;
    const maxHp = kind === 'pine' ? Math.round(100 * Math.max(0.85, p.scale)) : 60;
    const id = kind === 'pine' ? `pine-${pineIdx++}` : `snowman-${snowmanIdx++}`;
    items.push({
      id,
      kind,
      x: p.x,
      z: p.z,
      scale: p.scale,
      hp: maxHp,
      maxHp,
      broken: false,
      hitCooldown: 0,
      bendAngle: 0,
      bendVel: 0,
      bendDirX: 0,
      bendDirZ: 1,
      fallProgress: 0,
      respawnTimer: 0,
      regrowScale: 1,
    });
  }

  return items;
}

export function stepDestructibleProps(
  items: DestructiblePropState[],
  truck: {
    x: number;
    z: number;
    vx: number;
    vz: number;
    speed: number;
    heading: number;
    isBoosting: boolean;
    bumpFlash: number;
  },
  bladeX: number,
  bladeZ: number,
  dt: number,
  onFoot = false,
): DestructibleStepResult {
  let bentCount = 0;
  let brokeCount = 0;
  let coinsEarned = 0;
  let scoreEarned = 0;
  let toast: string | null = null;
  const events: DestructibleStepEvent[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.hitCooldown > 0) {
      item.hitCooldown = Math.max(0, item.hitCooldown - dt);
    }

    if (item.broken) {
      if (item.fallProgress < 1) {
        item.fallProgress = Math.min(1, item.fallProgress + dt * 2.6);
      }
      item.respawnTimer -= dt;
      if (item.respawnTimer <= 0) {
        item.broken = false;
        item.hp = item.maxHp;
        item.bendAngle = 0;
        item.bendVel = 0;
        item.fallProgress = 0;
        item.regrowScale = 0.12;
      }
      continue;
    }

    if (item.regrowScale < 1) {
      item.regrowScale = Math.min(1, item.regrowScale + dt * 2.8);
    }

    // Damped spring oscillation when bent by a non-fatal bump
    if (Math.abs(item.bendAngle) > 0.001 || Math.abs(item.bendVel) > 0.001) {
      const springK = item.kind === 'pine' ? 28 : 34;
      const damping = item.kind === 'pine' ? 5.2 : 6.0;
      const accel = -springK * item.bendAngle - damping * item.bendVel;
      item.bendVel += accel * dt;
      item.bendAngle += item.bendVel * dt;
      if (Math.abs(item.bendAngle) < 0.002 && Math.abs(item.bendVel) < 0.01) {
        item.bendAngle = 0;
        item.bendVel = 0;
      }
    }

    // Check collision against truck body and front plow blade (or Shuu on foot)
    const hitRadius = (item.kind === 'pine' ? 0.92 : 0.72) * item.scale;
    const dxTruck = truck.x - item.x;
    const dzTruck = truck.z - item.z;
    const distTruck = Math.hypot(dxTruck, dzTruck);
    const distBlade = Math.hypot(bladeX - item.x, bladeZ - item.z);

    const truckHitDist = hitRadius + (onFoot ? 0.42 : 1.18);
    const bladeHitDist = hitRadius + (onFoot ? 0.42 : 1.05);

    if (distTruck < truckHitDist || distBlade < bladeHitDist) {
      const safeDist = Math.max(0.05, distTruck);
      const pushOutX = distTruck > 0.05 ? dxTruck / safeDist : -Math.sin(truck.heading);
      const pushOutZ = distTruck > 0.05 ? dzTruck / safeDist : -Math.cos(truck.heading);
      // Impact direction from actor toward prop (direction prop bends/falls)
      const dirX = -pushOutX;
      const dirZ = -pushOutZ;

      const impactSpeed = Math.max(truck.speed, Math.hypot(truck.vx, truck.vz));
      const strongHit =
        !onFoot &&
        ((item.kind === 'pine' ? impactSpeed >= 13.5 : impactSpeed >= 10.0) ||
          (truck.isBoosting && impactSpeed >= 9.5));

      if (item.hitCooldown <= 0 && impactSpeed >= 0.85) {
        const damage = onFoot
          ? item.kind === 'snowman'
            ? 8
            : 0
          : strongHit
            ? item.maxHp
            : Math.max(22, Math.round(18 + impactSpeed * 4.1));
        item.hp = onFoot
          ? Math.max(1, item.hp - damage)
          : strongHit
            ? 0
            : Math.max(0, item.hp - damage);
        item.hitCooldown = 0.42;
        item.bendDirX = dirX;
        item.bendDirZ = dirZ;
        truck.bumpFlash = Math.min(1, truck.bumpFlash + 0.55);

        if (!onFoot && item.hp <= 0) {
          item.broken = true;
          item.fallProgress = 0;
          item.respawnTimer = 22;
          item.bendAngle = 0;
          item.bendVel = 0;
          truck.vx *= 0.82;
          truck.vz *= 0.82;
          truck.speed *= 0.82;
          brokeCount++;
          const rewardPts = item.kind === 'pine' ? 220 : 140;
          scoreEarned += rewardPts;
          toast =
            item.kind === 'pine'
              ? `TIMBER! +${rewardPts} PTS`
              : `SNOWMAN SMASH! +${rewardPts} PTS`;
          events.push({
            id: item.id,
            kind: item.kind,
            broken: true,
            hp: 0,
            maxHp: item.maxHp,
            x: item.x,
            z: item.z,
          });
          continue;
        } else {
          // Light hit: tree/snowman bends away & springs back while keeping trunk collision
          item.bendAngle = Math.max(item.bendAngle, onFoot ? 0.14 : 0.22);
          item.bendVel += (onFoot ? 2.6 : 4.6) + impactSpeed * 0.28;
          bentCount++;
          if (!onFoot) {
            toast = `${item.kind === 'pine' ? 'PINE TREE' : 'SNOWMAN'} ${item.hp}/${item.maxHp} HP`;
          }
          events.push({
            id: item.id,
            kind: item.kind,
            broken: false,
            hp: item.hp,
            maxHp: item.maxHp,
            x: item.x,
            z: item.z,
          });
        }
      }

      // If still standing, gently repel actor from trunk core so player doesn't pass through
      if (!item.broken && distTruck < truckHitDist) {
        truck.x = item.x + pushOutX * truckHitDist;
        truck.z = item.z + pushOutZ * truckHitDist;
        const vn = truck.vx * pushOutX + truck.vz * pushOutZ;
        if (vn < 0) {
          truck.vx -= pushOutX * vn * 1.15;
          truck.vz -= pushOutZ * vn * 1.15;
          truck.speed = Math.hypot(truck.vx, truck.vz);
        }
      }
    }
  }

  return {
    bentCount,
    brokeCount,
    coinsEarned,
    scoreEarned,
    toast,
    events,
  };
}


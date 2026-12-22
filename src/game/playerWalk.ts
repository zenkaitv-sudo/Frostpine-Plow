import { OPEN_WORLD_HALF_EXTENT } from './openWorld';
import {
  CargoKind,
  CircleCollider,
  DitchRescueSite,
  IcePatch,
  ObstacleBox,
  RampSpec,
  SnowCell,
  TrailerState,
  TruckState,
  WalkPov,
  WaterPondSpec,
} from './types';

export interface ShuuWalkState {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vy: number;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  heading: number; // camera/look heading radians, 0 = +Z
  bodyHeading: number; // character facing heading in world radians
  turnLean: number; // banking tilt into turns (-0.24..0.24)
  forwardLean: number; // sprint/jog forward posture tilt
  idleTime: number; // accumulated idle time for subtle weight shift
  pitch: number; // vertical look pitch for TPP/FPP
  speed: number;
  walkPhase: number;
  stamina: number; // 0..100
  isSprinting: boolean;
  winded: boolean; // sprinted the stamina bar empty: no sprint until it refills to WINDED_RECOVER_STAMINA
  onFootpath: boolean;
  inSnowDrag: boolean;
  onIce: boolean;
  pov: WalkPov;
  carryingCargo: CargoKind | null;
}

export interface ShuuWalkInput {
  forward: number; // -1..1
  strafe: number; // -1..1
  yawDelta: number; // radians change this tick
  pitchDelta: number; // radians change this tick
  sprint: boolean;
  jump?: boolean;
  sprintSpeedMult?: number; // < 1 slows the sprint top speed (freezing Shuu)
}

/** Stamina a winded Shuu needs back before sprinting again (stops sprint flickering on/off at empty). */
export const WINDED_RECOVER_STAMINA = 40;

export interface WalkWorldSurfaceContext {
  ramps?: RampSpec[];
  snowCells?: SnowCell[];
  icePatches?: IcePatch[];
  truck?: TruckState | null;
  plowAttached?: boolean;
  trailer?: TrailerState | null;
  ditchRescues?: DitchRescueSite[];
  waterPonds?: WaterPondSpec[];
  solidCircles?: CircleCollider[];
  onRoad?: boolean;
  isWinterWeather?: boolean;
}

export interface ShuuWalkStepResult {
  tookOff: boolean;
  landed: boolean;
  impactVy: number;
  trampledSnow: boolean;
  snowPuffX: number;
  snowPuffZ: number;
  onRamp: boolean;
  inSnow: boolean;
  touchedWaterEdge: boolean;
  bumpedCircles: CircleCollider[];
}

export function createInitialShuuWalkState(): ShuuWalkState {
  return {
    active: false,
    x: 0,
    y: 0,
    z: 16,
    vy: 0,
    grounded: true,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    heading: Math.PI,
    bodyHeading: Math.PI,
    turnLean: 0,
    forwardLean: 0,
    idleTime: 0,
    pitch: -0.08,
    speed: 0,
    walkPhase: 0,
    stamina: 100,
    isSprinting: false,
    winded: false,
    onFootpath: false,
    inSnowDrag: false,
    onIce: false,
    pov: 'tpp',
    carryingCargo: null,
  };
}

export function tryExitTruck(
  shuu: ShuuWalkState,
  truck: TruckState,
  obstacles: ObstacleBox[],
  getTerrainY: (x: number, z: number) => number,
  maxRadius = OPEN_WORLD_HALF_EXTENT - 4,
): { exited: boolean; reason: string | null } {
  if (shuu.active) return { exited: false, reason: 'Already walking' };
  if (truck.airborne) return { exited: false, reason: 'Land the truck first!' };
  if (truck.speed > 5.2) return { exited: false, reason: 'Slow down before stepping out!' };

  // Gently brake parked truck cleanly
  truck.vx = 0;
  truck.vz = 0;
  truck.speed = 0;

  const lx = Math.cos(truck.heading);
  const lz = -Math.sin(truck.heading);

  const candidates = [
    { x: truck.x + lx * 2.1, z: truck.z + lz * 2.1 },
    { x: truck.x - lx * 2.1, z: truck.z - lz * 2.1 },
    { x: truck.x - Math.sin(truck.heading) * 2.4, z: truck.z - Math.cos(truck.heading) * 2.4 },
  ];

  let chosen = candidates[0];
  for (const c of candidates) {
    const blocked = obstacles.some(
      (b) => Math.abs(c.x - b.x) < b.halfW + 0.55 && Math.abs(c.z - b.z) < b.halfD + 0.55,
    );
    if (!blocked) {
      chosen = c;
      break;
    }
  }

  shuu.x = Math.max(-maxRadius, Math.min(maxRadius, chosen.x));
  shuu.z = Math.max(-maxRadius, Math.min(maxRadius, chosen.z));
  shuu.y = getTerrainY(shuu.x, shuu.z);
  shuu.vy = 0;
  shuu.grounded = true;
  shuu.coyoteTimer = 0;
  shuu.jumpBufferTimer = 0;
  shuu.heading = truck.heading;
  shuu.bodyHeading = truck.heading;
  shuu.turnLean = 0;
  shuu.forwardLean = 0;
  shuu.idleTime = 0;
  shuu.pitch = -0.06;
  shuu.speed = 0;
  shuu.walkPhase = 0;
  shuu.inSnowDrag = false;
  shuu.onIce = false;
  shuu.active = true;

  return { exited: true, reason: null };
}

export function canEnterTruck(shuu: ShuuWalkState, truck: TruckState): boolean {
  if (!shuu.active) return false;
  return Math.hypot(shuu.x - truck.x, shuu.z - truck.z) <= 4.4;
}

export function tryEnterTruck(shuu: ShuuWalkState, truck: TruckState): boolean {
  if (!canEnterTruck(shuu, truck)) return false;
  shuu.active = false;
  shuu.speed = 0;
  shuu.vy = 0;
  shuu.grounded = true;
  shuu.inSnowDrag = false;
  shuu.onIce = false;
  return true;
}

function wrapAngleDiff(target: number, current: number): number {
  return Math.atan2(Math.sin(target - current), Math.cos(target - current));
}

export function computeWalkKeyMove(keys: ReadonlySet<string>): {
  forward: number;
  strafe: number;
} {
  const forward =
    (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
    (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  const strafe =
    (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
    (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  return { forward, strafe };
}

export function computeWalkMouseLookDelta(
  dx: number,
  dy: number,
  steerSensitivity: number,
  isPointerLocked: boolean,
): { yawDelta: number; pitchDelta: number } {
  const sensScale = 0.55 + Math.max(0.2, Math.min(1.5, steerSensitivity)) * 0.9;
  const baseYawRate = isPointerLocked ? 0.0028 : 0.0052;
  const basePitchRate = isPointerLocked ? 0.0022 : 0.0038;
  return {
    yawDelta: -dx * baseYawRate * sensScale,
    pitchDelta: -dy * basePitchRate * sensScale,
  };
}

/**
 * Exact sloped deck & side snow rail height above ground for stunt ramps matching createRampMesh().
 * Returns null if (x, z) is outside every ramp's footprint.
 */
export function getRampSurfaceY(
  x: number,
  z: number,
  ramps: RampSpec[],
  getTerrainY?: (x: number, z: number) => number,
): number | null {
  let highest: number | null = null;
  for (let i = 0; i < ramps.length; i++) {
    const r = ramps[i];
    const halfLen = r.length * 0.5;
    const halfW = r.width * 0.5;
    const dx = x - r.x;
    const dz = z - r.z;
    if (Math.abs(dx) > halfLen + halfW + 0.8 || Math.abs(dz) > halfLen + halfW + 0.8) {
      continue;
    }
    const dirMag = Math.hypot(r.dirX, r.dirZ) || 1;
    const fx = r.dirX / dirMag;
    const fz = r.dirZ / dirMag;
    const rx = fz;
    const rz = -fx;

    const along = dx * fx + dz * fz;
    const lat = dx * rx + dz * rz;
    const absAlong = Math.abs(along);
    const absLat = Math.abs(lat);

    if (absAlong <= halfLen + 0.16 && absLat <= halfW + 0.44) {
      const base = getTerrainY ? getTerrainY(r.x, r.z) : 0;
      let surfY: number;
      if (absLat <= halfW + 0.12) {
        const slopeRatio = Math.max(0, 1 - absAlong / halfLen);
        surfY = base + 0.03 + 0.78 * slopeRatio;
      } else {
        // Side snow berm rails along the ramp edges
        surfY = base + (absAlong <= halfLen * 0.92 ? 0.34 : 0.1);
      }
      if (highest === null || surfY > highest) {
        highest = surfY;
      }
    }
  }
  return highest;
}

/**
 * Computes snow mound top surface height matching createRealisticSnowDriftGeo() + syncSnowToGpu().
 */
export function getSnowSurfaceY(
  x: number,
  z: number,
  snowCells: SnowCell[],
  isWinterWeather = true,
): { height: number; deep: boolean; touchedCells: SnowCell[] } {
  const heightMult = isWinterWeather ? 1.45 : 0.7;
  const radMult = isWinterWeather ? 1.0 : 1.12;
  let maxY = 0;
  let deep = false;
  const touchedCells: SnowCell[] = [];

  for (let i = 0; i < snowCells.length; i++) {
    const c = snowCells[i];
    if (c.cleared) continue;
    const effR = c.radius * radMult * 1.05;
    const dx = x - c.x;
    const dz = z - c.z;
    if (Math.abs(dx) > effR || Math.abs(dz) > effR) continue;
    const distSq = dx * dx + dz * dz;
    const rSq = effR * effR;
    if (distSq >= rSq) continue;

    touchedCells.push(c);
    if (c.isDeep && c.height > 0.32) deep = true;
    const normSq = distSq / Math.max(0.01, rSq);
    const domeFactor = Math.sqrt(Math.max(0, 1 - normSq));
    // Matches snow drift geo max Y (~0.55 unit scale * cell.height * heightMult) + 0.04 base offset
    const surfY = 0.04 + 0.52 * c.height * heightMult * domeFactor;
    if (surfY > maxY) {
      maxY = surfY;
    }
  }

  return { height: maxY, deep, touchedCells };
}

function resolveRotatedBoxCollision(
  shuu: ShuuWalkState,
  boxX: number,
  boxZ: number,
  heading: number,
  halfW: number,
  frontLen: number,
  backLen: number,
  deckY: number,
  shuuRadius: number,
): number | null {
  const dx = shuu.x - boxX;
  const dz = shuu.z - boxZ;
  if (Math.abs(dx) > 5.5 || Math.abs(dz) > 5.5) return null;

  const fx = Math.sin(heading);
  const fz = Math.cos(heading);
  const rx = fz;
  const rz = -fx;

  const localZ = dx * fx + dz * fz;
  const localX = dx * rx + dz * rz;

  const closestX = Math.max(-halfW, Math.min(halfW, localX));
  const closestZ = Math.max(-backLen, Math.min(frontLen, localZ));
  const diffX = localX - closestX;
  const diffZ = localZ - closestZ;
  const distSq = diffX * diffX + diffZ * diffZ;

  if (distSq >= shuuRadius * shuuRadius) return null;

  // If Shuu has jumped cleanly above the deck/bed level, let him stand on top instead of pushing sideways
  if (shuu.y >= deckY - 0.12) {
    return deckY;
  }

  // Push Shuu horizontally out in local space, then transform back to world space
  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    const push = shuuRadius - dist;
    const nx = diffX / dist;
    const nz = diffZ / dist;
    shuu.x += (rx * nx + fx * nz) * push;
    shuu.z += (rz * nx + fz * nz) * push;
  } else {
    // Deep inside box fallback: push out nearest edge
    const outX = halfW + shuuRadius - Math.abs(localX);
    const outZFront = frontLen + shuuRadius - localZ;
    const outZBack = backLen + shuuRadius + localZ;
    if (outX <= outZFront && outX <= outZBack) {
      const sign = localX >= 0 ? 1 : -1;
      const targetLocalX = sign * (halfW + shuuRadius);
      shuu.x = boxX + rx * targetLocalX + fx * localZ;
      shuu.z = boxZ + rz * targetLocalX + fz * localZ;
    } else if (outZFront <= outZBack) {
      const targetLocalZ = frontLen + shuuRadius;
      shuu.x = boxX + rx * localX + fx * targetLocalZ;
      shuu.z = boxZ + rz * localX + fz * targetLocalZ;
    } else {
      const targetLocalZ = -(backLen + shuuRadius);
      shuu.x = boxX + rx * localX + fx * targetLocalZ;
      shuu.z = boxZ + rz * localX + fz * targetLocalZ;
    }
  }
  return null;
}

export function stepShuuWalk(
  shuu: ShuuWalkState,
  input: ShuuWalkInput,
  obstacles: ObstacleBox[],
  getTerrainY: (x: number, z: number) => number,
  onFootpath: boolean,
  dt: number,
  maxExtent = OPEN_WORLD_HALF_EXTENT - 4,
  worldCtx?: WalkWorldSurfaceContext,
): ShuuWalkStepResult {
  const emptyResult: ShuuWalkStepResult = {
    tookOff: false,
    landed: false,
    impactVy: 0,
    trampledSnow: false,
    snowPuffX: shuu.x,
    snowPuffZ: shuu.z,
    onRamp: false,
    inSnow: false,
    touchedWaterEdge: false,
    bumpedCircles: [],
  };
  if (!shuu.active) return emptyResult;
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  if (clampedDt === 0) return emptyResult;

  shuu.onFootpath = onFootpath;
  shuu.heading += input.yawDelta;
  shuu.pitch = Math.max(-0.56, Math.min(0.48, shuu.pitch + input.pitchDelta));

  if (input.jump) {
    shuu.jumpBufferTimer = 0.12;
  } else if (shuu.jumpBufferTimer > 0) {
    shuu.jumpBufferTimer = Math.max(0, shuu.jumpBufferTimer - clampedDt);
  }

  if (shuu.grounded) {
    shuu.coyoteTimer = 0.1;
  } else if (shuu.coyoteTimer > 0) {
    shuu.coyoteTimer = Math.max(0, shuu.coyoteTimer - clampedDt);
  }

  const moveLen = Math.hypot(input.forward, input.strafe);
  const normF = moveLen > 1 ? input.forward / moveLen : input.forward;
  const normS = moveLen > 1 ? input.strafe / moveLen : input.strafe;

  // Sprinting the bar empty leaves Shuu winded: he jogs until stamina refills, then sprint works again.
  if (shuu.stamina <= 0.5) {
    shuu.winded = true;
  } else if (shuu.winded && shuu.stamina >= WINDED_RECOVER_STAMINA) {
    shuu.winded = false;
  }
  const canSprint = input.sprint && !shuu.winded && moveLen > 0.1;
  shuu.isSprinting = canSprint;
  if (canSprint) {
    shuu.stamina = Math.max(0, shuu.stamina - 22 * clampedDt);
  } else {
    shuu.stamina = Math.min(100, shuu.stamina + 18 * clampedDt);
  }

  // Check ice patch slip & snow wading drag at current feet position
  let onIce = false;
  if (worldCtx?.icePatches && worldCtx.icePatches.length > 0) {
    for (let i = 0; i < worldCtx.icePatches.length; i++) {
      const p = worldCtx.icePatches[i];
      const dx = shuu.x - p.x;
      const dz = shuu.z - p.z;
      if (dx * dx + dz * dz <= (p.radius + 0.2) * (p.radius + 0.2)) {
        onIce = true;
        break;
      }
    }
  }
  shuu.onIce = onIce;

  const preSnow =
    worldCtx?.snowCells && worldCtx.snowCells.length > 0
      ? getSnowSurfaceY(
          shuu.x,
          shuu.z,
          worldCtx.snowCells,
          worldCtx.isWinterWeather ?? true,
        )
      : { height: 0, deep: false, touchedCells: [] as SnowCell[] };
  shuu.inSnowDrag = shuu.grounded && preSnow.touchedCells.length > 0;

  const baseMax = canSprint ? 9.0 * (input.sprintSpeedMult ?? 1) : 5.1;
  const pathBonus = onFootpath ? 1.12 : 1.0;
  const snowSlowMult = shuu.inSnowDrag ? (preSnow.deep ? 0.72 : 0.84) : 1.0;
  const iceSpeedMult = onIce ? 1.14 : 1.0;
  const targetSpeed =
    moveLen > 0.05 ? baseMax * pathBonus * snowSlowMult * iceSpeedMult * Math.min(1, moveLen) : 0;

  const accelRate = onIce ? 4.2 : 12.0;
  shuu.speed += (targetSpeed - shuu.speed) * (1 - Math.exp(-accelRate * clampedDt));

  const fx = Math.sin(shuu.heading);
  const fz = Math.cos(shuu.heading);
  const rx = -Math.cos(shuu.heading);
  const rz = Math.sin(shuu.heading);

  const dirX = fx * normF + rx * normS;
  const dirZ = fz * normF + rz * normS;
  const dirMag = Math.hypot(dirX, dirZ);

  let targetTurnLean = 0;
  let targetFwdLean = 0;

  if (dirMag > 0.01 && shuu.speed > 0.05) {
    const ux = dirX / dirMag;
    const uz = dirZ / dirMag;
    shuu.x += ux * shuu.speed * clampedDt;
    shuu.z += uz * shuu.speed * clampedDt;
    if (shuu.grounded) {
      shuu.walkPhase += shuu.speed * 1.9 * clampedDt;
    }

    if (shuu.pov === 'tpp') {
      const targetBodyAngle = Math.atan2(ux, uz);
      const angDiff = wrapAngleDiff(targetBodyAngle, shuu.bodyHeading);
      const turnAlpha = 1 - Math.exp(-13.5 * clampedDt);
      shuu.bodyHeading += angDiff * turnAlpha;
      targetTurnLean = Math.max(-0.22, Math.min(0.22, angDiff * 0.28));
    } else {
      const camDiff = wrapAngleDiff(shuu.heading, shuu.bodyHeading);
      shuu.bodyHeading += camDiff * (1 - Math.exp(-18 * clampedDt));
      targetTurnLean = -normS * 0.06;
    }
    targetFwdLean = canSprint ? 0.16 : 0.075;
    shuu.idleTime = 0;
  } else {
    const decelRate = onIce ? 4.5 : 18.0;
    shuu.speed = Math.max(0, shuu.speed - decelRate * clampedDt);
    shuu.idleTime += clampedDt;
    if (shuu.pov === 'fpp') {
      const camDiff = wrapAngleDiff(shuu.heading, shuu.bodyHeading);
      shuu.bodyHeading += camDiff * (1 - Math.exp(-15 * clampedDt));
    } else if (Math.abs(input.yawDelta) > 0.0001) {
      shuu.bodyHeading += input.yawDelta;
    }
  }

  const leanBlend = 1 - Math.exp(-11 * clampedDt);
  shuu.turnLean += (targetTurnLean - shuu.turnLean) * leanBlend;
  shuu.forwardLean += (targetFwdLean - shuu.forwardLean) * leanBlend;

  // Smooth horizontal collision sliding against buildings & props
  const shuuRadius = 0.45;
  for (let i = 0; i < obstacles.length; i++) {
    const box = obstacles[i];
    const closestX = Math.max(box.x - box.halfW, Math.min(shuu.x, box.x + box.halfW));
    const closestZ = Math.max(box.z - box.halfD, Math.min(shuu.z, box.z + box.halfD));
    const dx = shuu.x - closestX;
    const dz = shuu.z - closestZ;
    const dSq = dx * dx + dz * dz;
    if (dSq < shuuRadius * shuuRadius) {
      if (dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        const push = shuuRadius - d;
        shuu.x += (dx / d) * push;
        shuu.z += (dz / d) * push;
      } else {
        shuu.z = box.z + (shuu.z >= box.z ? 1 : -1) * (box.halfD + shuuRadius);
      }
    }
  }

  // Smooth horizontal circular collision against trees, boulders, snowmen, signposts, bells & villagers
  const bumpedCircles: CircleCollider[] = [];
  if (worldCtx?.solidCircles && worldCtx.solidCircles.length > 0) {
    for (let i = 0; i < worldCtx.solidCircles.length; i++) {
      const c = worldCtx.solidCircles[i];
      const minDist = shuuRadius + c.radius;
      const dx = shuu.x - c.x;
      const dz = shuu.z - c.z;
      if (Math.abs(dx) >= minDist || Math.abs(dz) >= minDist) continue;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDist * minDist) {
        bumpedCircles.push(c);
        if (dSq > 0.0001) {
          const d = Math.sqrt(dSq);
          const push = minDist - d;
          shuu.x += (dx / d) * push;
          shuu.z += (dz / d) * push;
        } else {
          shuu.z = c.z + minDist;
        }
      }
    }
  }

  // Horizontal collisions (and jump-on-top decks) for truck, hitched trailer, and ditch cars
  let vehicleDeckY: number | null = null;
  if (worldCtx?.truck) {
    const tr = worldCtx.truck;
    const frontLen = worldCtx.plowAttached ? 2.65 : 2.15;
    const hitDeck = resolveRotatedBoxCollision(
      shuu,
      tr.x,
      tr.z,
      tr.heading,
      0.96,
      frontLen,
      1.95,
      tr.y + 1.05,
      0.42,
    );
    if (hitDeck !== null) {
      vehicleDeckY = vehicleDeckY === null ? hitDeck : Math.max(vehicleDeckY, hitDeck);
    }
  }

  if (worldCtx?.trailer && worldCtx.trailer.unlocked && worldCtx.trailer.hitched) {
    const tl = worldCtx.trailer;
    const hitDeck = resolveRotatedBoxCollision(
      shuu,
      tl.x,
      tl.z,
      tl.heading,
      0.72,
      1.2,
      1.2,
      0.66,
      0.38,
    );
    if (hitDeck !== null) {
      vehicleDeckY = vehicleDeckY === null ? hitDeck : Math.max(vehicleDeckY, hitDeck);
    }
  }

  if (worldCtx?.ditchRescues) {
    for (let i = 0; i < worldCtx.ditchRescues.length; i++) {
      const site = worldCtx.ditchRescues[i];
      if (site.rescued) continue;
      const hitDeck = resolveRotatedBoxCollision(
        shuu,
        site.x,
        site.z,
        site.facing,
        0.82,
        1.5,
        1.5,
        0.95,
        0.4,
      );
      if (hitDeck !== null) {
        vehicleDeckY = vehicleDeckY === null ? hitDeck : Math.max(vehicleDeckY, hitDeck);
      }
    }
  }

  // Circular pond shoreline containment + walkable wooden fishing dock decks
  let dockDeckY: number | null = null;
  let touchedWaterEdge = false;
  if (worldCtx?.waterPonds && worldCtx.waterPonds.length > 0) {
    for (let i = 0; i < worldCtx.waterPonds.length; i++) {
      const pond = worldCtx.waterPonds[i];
      const dDock = pond.dock;
      const inDock =
        dDock !== undefined &&
        shuu.x >= dDock.minX &&
        shuu.x <= dDock.maxX &&
        shuu.z >= dDock.minZ &&
        shuu.z <= dDock.maxZ;

      if (inDock && dDock) {
        dockDeckY = dockDeckY === null ? dDock.deckY : Math.max(dockDeckY, dDock.deckY);
        // Prevent stepping off water-facing edges of the wooden dock into deep pond water
        if (Math.hypot(dDock.maxX + 0.35 - pond.x, shuu.z - pond.z) < pond.radius + 0.05) {
          if (shuu.x > dDock.maxX - 0.22) {
            shuu.x = dDock.maxX - 0.22;
            touchedWaterEdge = true;
          }
        }
        if (Math.hypot(dDock.minX - 0.35 - pond.x, shuu.z - pond.z) < pond.radius + 0.05) {
          if (shuu.x < dDock.minX + 0.22) {
            shuu.x = dDock.minX + 0.22;
            touchedWaterEdge = true;
          }
        }
        if (Math.hypot(shuu.x - pond.x, dDock.maxZ + 0.35 - pond.z) < pond.radius + 0.05) {
          if (shuu.z > dDock.maxZ - 0.22) {
            shuu.z = dDock.maxZ - 0.22;
            touchedWaterEdge = true;
          }
        }
        if (Math.hypot(shuu.x - pond.x, dDock.minZ - 0.35 - pond.z) < pond.radius + 0.05) {
          if (shuu.z < dDock.minZ + 0.22) {
            shuu.z = dDock.minZ + 0.22;
            touchedWaterEdge = true;
          }
        }
      } else {
        const dx = shuu.x - pond.x;
        const dz = shuu.z - pond.z;
        const dist = Math.hypot(dx, dz);
        const shoreDist = pond.radius + 0.18;
        if (dist < shoreDist) {
          touchedWaterEdge = true;
          if (dist > 0.001) {
            shuu.x = pond.x + (dx / dist) * shoreDist;
            shuu.z = pond.z + (dz / dist) * shoreDist;
          } else {
            shuu.x = pond.x - shoreDist;
          }
        }
      }
    }
  }

  shuu.x = Math.max(-maxExtent, Math.min(maxExtent, shuu.x));
  shuu.z = Math.max(-maxExtent, Math.min(maxExtent, shuu.z));

  // Compute exact support surface height (Terrain + Stunt Ramps + Snow Mounds + Wooden Docks + Vehicle Deck)
  const terrainY = getTerrainY(shuu.x, shuu.z);
  const rampY =
    worldCtx?.ramps && worldCtx.ramps.length > 0
      ? getRampSurfaceY(shuu.x, shuu.z, worldCtx.ramps, getTerrainY)
      : null;

  const snowSurf =
    worldCtx?.snowCells && worldCtx.snowCells.length > 0
      ? getSnowSurfaceY(
          shuu.x,
          shuu.z,
          worldCtx.snowCells,
          worldCtx.isWinterWeather ?? true,
        )
      : { height: 0, deep: false, touchedCells: [] as SnowCell[] };

  let supportY = terrainY;
  let onRamp = false;
  let inSnow = false;
  if (rampY !== null && rampY > supportY) {
    supportY = rampY;
    onRamp = true;
  }
  if (snowSurf.height > supportY) {
    supportY = snowSurf.height;
    inSnow = true;
    onRamp = false;
  }
  if (dockDeckY !== null && dockDeckY > supportY) {
    supportY = dockDeckY;
    onRamp = false;
    inSnow = false;
  }
  if (vehicleDeckY !== null && vehicleDeckY > supportY) {
    supportY = vehicleDeckY;
    onRamp = false;
    inSnow = false;
  }
  // Off-road winter terrain counts as snow-covered underfoot, while paved roads/footpaths/docks/ramps stay snow-free unless an unplowed drift sits right underfoot
  if (
    !inSnow &&
    !onRamp &&
    dockDeckY === null &&
    vehicleDeckY === null &&
    !worldCtx?.onRoad &&
    !onFootpath &&
    worldCtx?.isWinterWeather
  ) {
    inSnow = true;
  }

  // Jump Trigger (Ground or Coyote window + Jump Buffer)
  let tookOff = false;
  if (shuu.jumpBufferTimer > 0 && (shuu.grounded || shuu.coyoteTimer > 0)) {
    shuu.vy = 7.4;
    shuu.grounded = false;
    shuu.coyoteTimer = 0;
    shuu.jumpBufferTimer = 0;
    tookOff = true;
  }

  // Vertical integration + landing + stepping cleanly down gentle slopes
  let landed = false;
  let impactVy = 0;
  if (!shuu.grounded || shuu.y > supportY + 0.08) {
    shuu.grounded = false;
    shuu.vy -= 21.5 * clampedDt;
    shuu.y += shuu.vy * clampedDt;
    if (shuu.y <= supportY) {
      impactVy = Math.abs(shuu.vy);
      shuu.y = supportY;
      shuu.vy = 0;
      shuu.grounded = true;
      if (impactVy > 1.4) {
        landed = true;
      }
    }
  } else {
    // Walk up slopes (ramps, snow mounds) & stay glued down gentle slopes
    shuu.y = supportY;
    shuu.vy = 0;
    shuu.grounded = true;
  }

  // Compress/trample touched snow cells underfoot when stepping or jump-stomping onto snow!
  let trampledSnow = false;
  if (snowSurf.touchedCells.length > 0 && (shuu.grounded || landed)) {
    const trampleSpeedFactor = landed
      ? Math.min(0.32, 0.16 + impactVy * 0.022)
      : shuu.speed > 0.25
        ? Math.min(1.4, shuu.speed * 0.19) * clampedDt
        : 0;
    if (trampleSpeedFactor > 0) {
      for (let i = 0; i < snowSurf.touchedCells.length; i++) {
        const sc = snowSurf.touchedCells[i];
        if (sc.height > 0.1) {
          sc.height = Math.max(0.1, sc.height - trampleSpeedFactor);
          trampledSnow = true;
        }
      }
    }
  }

  return {
    tookOff,
    landed,
    impactVy,
    trampledSnow,
    snowPuffX: shuu.x,
    snowPuffZ: shuu.z,
    onRamp,
    inSnow,
    touchedWaterEdge,
    bumpedCircles,
  };
}


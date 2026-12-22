import { getTownLayout, WORLD_PLAY_RADIUS } from './townLayout';
import { ObstacleBox, RivalState, SnowCell } from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function createInitialRivalState(townId = 1): RivalState {
  const layout = getTownLayout(townId);
  const startRoad = layout.roadSegments[0] ?? [-5, 5, -18, 18];
  const rx = (startRoad[0] + startRoad[1]) * 0.5;
  const rz = (startRoad[2] + startRoad[3]) * 0.5 - 4;
  return {
    x: rx,
    z: rz,
    heading: 0,
    speed: 0,
    wheelSpin: 0,
    clearedCount: 0,
    targetX: rx + 6,
    targetZ: rz + 6,
    retargetTimer: 0,
  };
}

export interface RivalStepResult {
  newlyCleared: SnowCell[];
}

export function stepRivalAI(
  rival: RivalState,
  snowCells: SnowCell[],
  obstacles: ObstacleBox[],
  dt: number,
  speedScale = 1.0,
  worldRadius = WORLD_PLAY_RADIUS,
): RivalStepResult {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  if (clampedDt === 0) return { newlyCleared: [] };

  rival.retargetTimer -= clampedDt;
  if (rival.retargetTimer <= 0) {
    rival.retargetTimer = 0.8;
    let bestDistSq = Infinity;
    let found = false;
    for (let i = 0; i < snowCells.length; i += 3) {
      const c = snowCells[i];
      if (c.cleared) continue;
      const dSq = (c.x - rival.x) ** 2 + (c.z - rival.z) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        rival.targetX = c.x;
        rival.targetZ = c.z;
        found = true;
      }
    }
    if (!found) {
      for (let i = 0; i < snowCells.length; i++) {
        const c = snowCells[i];
        if (!c.cleared) {
          rival.targetX = c.x;
          rival.targetZ = c.z;
          break;
        }
      }
    }
  }

  const dx = rival.targetX - rival.x;
  const dz = rival.targetZ - rival.z;
  const dist = Math.hypot(dx, dz);

  if (dist > 0.4) {
    const fx = Math.sin(rival.heading);
    const fz = Math.cos(rival.heading);
    const lx = Math.cos(rival.heading);
    const lz = -Math.sin(rival.heading);
    const fDot = (dx * fx + dz * fz) / dist;
    const lDot = (dx * lx + dz * lz) / dist;
    const angleErr = Math.atan2(lDot, fDot);
    const maxTurn = 3.2 * clampedDt;
    rival.heading += clamp(angleErr, -maxTurn, maxTurn);
  }

  const targetSpeed = 10.6 * speedScale;
  rival.speed += (targetSpeed - rival.speed) * (1 - Math.exp(-4.5 * clampedDt));

  const nfx = Math.sin(rival.heading);
  const nfz = Math.cos(rival.heading);
  rival.x += nfx * rival.speed * clampedDt;
  rival.z += nfz * rival.speed * clampedDt;
  rival.wheelSpin += (rival.speed / 0.48) * clampedDt;

  const r = 1.4;
  for (const box of obstacles) {
    const cx = Math.max(box.x - box.halfW, Math.min(rival.x, box.x + box.halfW));
    const cz = Math.max(box.z - box.halfD, Math.min(rival.z, box.z + box.halfD));
    const bx = rival.x - cx;
    const bz = rival.z - cz;
    const dSq = bx * bx + bz * bz;
    if (dSq < r * r) {
      if (dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        rival.x += (bx / d) * (r - d);
        rival.z += (bz / d) * (r - d);
      } else {
        rival.x += 0.5;
      }
      rival.heading += 0.55 * clampedDt * 10;
      rival.retargetTimer = 0.15;
    }
  }

  rival.x = clamp(rival.x, -worldRadius, worldRadius);
  rival.z = clamp(rival.z, -worldRadius, worldRadius);

  const bladeX = rival.x + nfx * 1.95;
  const bladeZ = rival.z + nfz * 1.95;
  const rSq = 2.25 * 2.25;
  const newlyCleared: SnowCell[] = [];
  for (let i = 0; i < snowCells.length; i++) {
    const c = snowCells[i];
    if (c.cleared) continue;
    const cdx = c.x - bladeX;
    const cdz = c.z - bladeZ;
    if (cdx * cdx + cdz * cdz <= rSq) {
      c.cleared = true;
      c.clearAnim = 0.01;
      rival.clearedCount++;
      newlyCleared.push(c);
    }
  }

  return { newlyCleared };
}

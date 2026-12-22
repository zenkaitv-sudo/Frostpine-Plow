import { getTownLayout, ICE_PATCHES, WORLD_PLAY_RADIUS } from './townLayout';
import {
  IcePatch,
  ObstacleBox,
  RampSpec,
  ShortcutZone,
  TruckInput,
  TruckState,
  TruckStats,
} from './types';

export function createInitialTruckState(townId = 1): TruckState {
  const sp = getTownLayout(townId).spawnPoint;
  return {
    x: sp.x,
    z: sp.z,
    y: 0,
    vy: 0,
    airborne: false,
    onShortcut: false,
    heading: sp.heading,
    vx: 0,
    vz: 0,
    speed: 0,
    steerAngle: 0,
    gearIndex: 1,
    shiftPauseTimer: 0,
    driftFactor: 0,
    isDrifting: false,
    driftCharge: 0,
    boostEnergy: 100,
    isBoosting: false,
    wheelSpin: 0,
    bumpFlash: 0,
    frenzyTimer: 0,
  };
}

export interface PhysicsStepResult {
  bumped: boolean;
  bumpIntensity: number;
  onIce: boolean;
  launchedStunt: boolean;
  landedStunt: boolean;
  onShortcut: boolean;
  gearChangedTo: number | null;
}

export function isPointOnIce(
  x: number,
  z: number,
  patches: IcePatch[] = ICE_PATCHES,
): boolean {
  for (const patch of patches) {
    const dx = x - patch.x;
    const dz = z - patch.z;
    if (dx * dx + dz * dz <= patch.radius * patch.radius) {
      return true;
    }
  }
  return false;
}

export function getPlowBladeCenter(
  truck: TruckState,
  offset = 2.05,
): { x: number; z: number } {
  const fx = Math.sin(truck.heading);
  const fz = Math.cos(truck.heading);
  return {
    x: truck.x + fx * offset,
    z: truck.z + fz * offset,
  };
}

export function stepTruckPhysics(
  truck: TruckState,
  input: TruckInput,
  stats: TruckStats,
  obstacles: ObstacleBox[],
  dt: number,
  hazardGrip = 1.15,
  ramps: RampSpec[] = [],
  shortcut: ShortcutZone | null = null,
  saltActive = false,
  steerSensitivity = 0.65,
  icePatches: IcePatch[] = ICE_PATCHES,
  worldRadius = WORLD_PLAY_RADIUS,
  speedLimitKmh: number | null = null,
  groundY = 0,
  snowDragFactor = 1.0,
  outOfFuel = false,
): PhysicsStepResult {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  if (clampedDt === 0) {
    return {
      bumped: false,
      bumpIntensity: 0,
      onIce: isPointOnIce(truck.x, truck.z, icePatches),
      launchedStunt: false,
      landedStunt: false,
      onShortcut: false,
      gearChangedTo: null,
    };
  }

  const onIce = !saltActive && isPointOnIce(truck.x, truck.z, icePatches);
  const onShortcut =
    shortcut !== null &&
    (truck.x - shortcut.x) ** 2 + (truck.z - shortcut.z) ** 2 <=
      shortcut.radius * shortcut.radius;
  truck.onShortcut = onShortcut;

  const fx = Math.sin(truck.heading);
  const fz = Math.cos(truck.heading);
  const lx = Math.cos(truck.heading);
  const lz = -Math.sin(truck.heading);

  let vForward = truck.vx * fx + truck.vz * fz;
  let vLat = truck.vx * lx + truck.vz * lz;

  if (truck.frenzyTimer > 0) {
    truck.frenzyTimer = Math.max(0, truck.frenzyTimer - clampedDt);
  }
  const frenzyActive = truck.frenzyTimer > 0;

  const wantsBoost =
    !outOfFuel &&
    ((frenzyActive && input.throttle > 0.1) ||
      (input.boost && input.throttle > 0.1 && truck.boostEnergy > 4));
  truck.isBoosting = wantsBoost;
  if (frenzyActive && !outOfFuel) {
    truck.boostEnergy = Math.min(100, truck.boostEnergy + 35 * clampedDt);
  } else if (wantsBoost) {
    truck.boostEnergy = Math.max(0, truck.boostEnergy - stats.boostDrainRate * clampedDt);
  } else {
    truck.boostEnergy = Math.min(100, truck.boostEnergy + stats.boostRegenRate * clampedDt);
  }

  const clampedSnowFactor = Math.max(0.28, Math.min(1.0, snowDragFactor));
  const shortcutMult = onShortcut ? 1.24 : 1.0;
  const boostMult = (wantsBoost ? stats.boostPower * (frenzyActive ? 1.12 : 1) : 1.0) * shortcutMult;
  const speedLimitMs = speedLimitKmh !== null && speedLimitKmh > 0 ? speedLimitKmh / 3.2 : null;
  const dragAdjustedMax = stats.maxSpeed * boostMult * clampedSnowFactor;
  const maxFwd = speedLimitMs !== null ? Math.min(dragAdjustedMax, speedLimitMs) : dragAdjustedMax;
  const maxRev = (speedLimitMs !== null ? Math.min(stats.maxSpeed * 0.45, speedLimitMs * 0.65) : stats.maxSpeed * 0.45) * clampedSnowFactor;

  // Progressive 4-Speed Automatic Transmission (G1 slow launch -> G2 -> G3 -> G4)
  if (truck.shiftPauseTimer > 0) {
    truck.shiftPauseTimer = Math.max(0, truck.shiftPauseTimer - clampedDt);
  }

  const prevGear = truck.gearIndex;
  let gearChangedTo: number | null = null;
  const effGearTop = speedLimitMs !== null ? Math.min(stats.maxSpeed, speedLimitMs) : stats.maxSpeed;
  const g1Top = Math.max(3.6, effGearTop * 0.34);
  const g2Top = Math.max(6.2, effGearTop * 0.62);
  const g3Top = Math.max(9.0, effGearTop * 0.88);

  if (vForward < -0.35 || (input.throttle < -0.1 && vForward <= 0.35)) {
    truck.gearIndex = -1;
  } else if (vForward < g1Top) {
    truck.gearIndex = 1;
  } else if (vForward < g2Top) {
    truck.gearIndex = prevGear === 3 && vForward > g2Top - 1.2 ? 3 : 2;
  } else if (vForward < g3Top) {
    truck.gearIndex = prevGear === 4 && vForward > g3Top - 1.2 ? 4 : 3;
  } else {
    truck.gearIndex = 4;
  }

  if (truck.gearIndex > prevGear && prevGear >= 1 && truck.gearIndex > 1) {
    // Brief clutch shift pulse between gears so acceleration steps up smoothly
    truck.shiftPauseTimer = 0.14;
    gearChangedTo = truck.gearIndex;
  } else if (truck.gearIndex !== prevGear) {
    gearChangedTo = truck.gearIndex;
  }

  // Gear-dependent torque curve: Gear 1 starts calm & steady, higher gears build speed
  const gearAccelMult =
    truck.gearIndex === 1
      ? 0.56
      : truck.gearIndex === 2
        ? 0.78
        : truck.gearIndex === 3
          ? 0.96
          : truck.gearIndex === 4
            ? 1.06
            : 0.75;
  const shiftDamping = truck.shiftPauseTimer > 0 ? 0.28 : 1.0;

  if (outOfFuel) {
    vForward *= Math.exp(-7.5 * clampedDt);
    if (Math.abs(vForward) < 0.05) {
      vForward = 0;
    }
  } else if (input.throttle > 0) {
    if (vForward > maxFwd) {
      vForward += (maxFwd - vForward) * Math.min(1, 6.5 * clampedDt);
    } else {
      vForward = Math.min(
        maxFwd,
        vForward + input.throttle * stats.accel * gearAccelMult * shiftDamping * boostMult * (0.45 + 0.55 * clampedSnowFactor) * clampedDt,
      );
    }
  } else if (input.throttle < 0) {
    const decelRate = vForward > 0.5 ? stats.accel * 1.45 : stats.accel * 0.68;
    vForward += input.throttle * decelRate * clampedDt;
  } else {
    const snowCoastDrag = clampedSnowFactor < 0.9 ? -5.8 : -2.8;
    const drag = Math.exp(snowCoastDrag * clampedDt);
    vForward *= drag;
  }

  vForward = outOfFuel ? vForward : Math.max(-maxRev, Math.min(maxFwd, vForward));

  // Steering sensitivity (calm trackpad/rotation control)
  const sensScale = Math.max(0.28, Math.min(1.5, steerSensitivity));
  const targetSteerAngle = -input.steer * 0.46;
  truck.steerAngle += (targetSteerAngle - truck.steerAngle) * (1 - Math.exp(-12 * clampedDt));

  const speedRatio = Math.min(1, Math.abs(vForward) / 3.2);
  const reverseSign = vForward >= -0.2 ? 1 : -1;
  const driftTurnBoost = input.drift ? 1.22 : 1.0;
  const yawRate =
    -input.steer * stats.turnRate * sensScale * speedRatio * reverseSign * driftTurnBoost;
  truck.heading += yawRate * clampedDt;

  const nfx = Math.sin(truck.heading);
  const nfz = Math.cos(truck.heading);
  const nlx = Math.cos(truck.heading);
  const nlz = -Math.sin(truck.heading);

  const lateralGrip = onIce
    ? hazardGrip
    : clampedSnowFactor < 0.85
      ? 5.2
      : input.drift
        ? stats.driftGrip
        : 9.0;

  if (input.drift && Math.abs(input.steer) > 0.15 && Math.abs(vForward) > 4.5) {
    vLat += input.steer * 7.0 * clampedDt;
  }

  vLat *= Math.exp(-lateralGrip * clampedDt);
  if (outOfFuel && Math.abs(vLat) < 0.05) {
    vLat = 0;
  }

  let nextVx = nfx * vForward + nlx * vLat;
  let nextVz = nfz * vForward + nlz * vLat;
  if (speedLimitMs !== null && !truck.airborne) {
    const planarSpeed = Math.hypot(nextVx, nextVz);
    if (planarSpeed > speedLimitMs) {
      const capScale = speedLimitMs / planarSpeed;
      nextVx *= capScale;
      nextVz *= capScale;
    }
  }
  truck.vx = nextVx;
  truck.vz = nextVz;

  truck.x += truck.vx * clampedDt;
  truck.z += truck.vz * clampedDt;

  truck.speed = Math.hypot(truck.vx, truck.vz);
  truck.wheelSpin += (vForward / 0.48) * clampedDt;

  // Snowbank Jump Ramp Launch & Airborne Gravity
  let launchedStunt = false;
  let landedStunt = false;
  if (!truck.airborne && truck.y <= groundY + 0.04 && truck.speed >= 6.4 && ramps.length > 0) {
    for (const r of ramps) {
      const rx = truck.x - r.x;
      const rz = truck.z - r.z;
      if (Math.abs(rx) <= r.width * 0.52 && Math.abs(rz) <= r.length * 0.45) {
        const dirDot = Math.abs(nfx * r.dirX + nfz * r.dirZ);
        if (dirDot > 0.55) {
          truck.airborne = true;
          truck.vy = Math.min(11.8, 6.4 + truck.speed * 0.24);
          truck.y = groundY + 0.16;
          launchedStunt = true;
          break;
        }
      }
    }
  } else if (truck.airborne || truck.y > groundY) {
    truck.y += truck.vy * clampedDt;
    truck.vy -= 24 * clampedDt;
    if (truck.y <= groundY) {
      truck.y = groundY;
      truck.vy = 0;
      truck.airborne = false;
      landedStunt = true;
    }
  } else {
    truck.y = groundY;
  }

  const slipRatio = Math.abs(vLat);
  const activelyDrifting =
    truck.speed > 4.2 &&
    ((input.drift && (Math.abs(input.steer) > 0.1 || slipRatio > 1.5)) ||
      slipRatio > 2.6);

  truck.isDrifting = activelyDrifting;
  const targetDriftFactor = activelyDrifting ? Math.min(1, slipRatio / 5.5 + 0.35) : 0;
  truck.driftFactor += (targetDriftFactor - truck.driftFactor) * (1 - Math.exp(-10 * clampedDt));
  truck.driftCharge = activelyDrifting ? truck.driftCharge + clampedDt : 0;

  // Obstacle collisions
  const truckRadius = 1.45;
  let bumped = false;
  let bumpIntensity = 0;

  for (const box of obstacles) {
    const closestX = Math.max(box.x - box.halfW, Math.min(truck.x, box.x + box.halfW));
    const closestZ = Math.max(box.z - box.halfD, Math.min(truck.z, box.z + box.halfD));
    const dx = truck.x - closestX;
    const dz = truck.z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < truckRadius * truckRadius) {
      let nx = 0;
      let nz = 0;
      let overlap = 0;

      if (distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        nx = dx / dist;
        nz = dz / dist;
        overlap = truckRadius - dist;
      } else {
        const penX = box.halfW + truckRadius - Math.abs(truck.x - box.x);
        const penZ = box.halfD + truckRadius - Math.abs(truck.z - box.z);
        if (penX < penZ) {
          nx = truck.x >= box.x ? 1 : -1;
          overlap = penX;
        } else {
          nz = truck.z >= box.z ? 1 : -1;
          overlap = penZ;
        }
      }

      truck.x += nx * overlap;
      truck.z += nz * overlap;

      const vn = truck.vx * nx + truck.vz * nz;
      if (vn < 0) {
        const impact = Math.abs(vn);
        if (impact > 3.5) {
          bumped = true;
          bumpIntensity = Math.max(bumpIntensity, Math.min(1, impact / 14));
        }
        const restitution = 1.25;
        truck.vx -= nx * vn * restitution;
        truck.vz -= nz * vn * restitution;
      }
    }
  }

  // Expanded outer valley perimeter
  if (Math.abs(truck.x) > worldRadius) {
    const sign = Math.sign(truck.x);
    truck.x = sign * worldRadius;
    if (truck.vx * sign > 0) {
      if (Math.abs(truck.vx) > 4) {
        bumped = true;
        bumpIntensity = Math.max(bumpIntensity, 0.45);
      }
      truck.vx *= -0.35;
    }
  }
  if (Math.abs(truck.z) > worldRadius) {
    const sign = Math.sign(truck.z);
    truck.z = sign * worldRadius;
    if (truck.vz * sign > 0) {
      if (Math.abs(truck.vz) > 4) {
        bumped = true;
        bumpIntensity = Math.max(bumpIntensity, 0.45);
      }
      truck.vz *= -0.35;
    }
  }

  if (bumped) {
    truck.bumpFlash = 1.0;
  } else {
    truck.bumpFlash = Math.max(0, truck.bumpFlash - clampedDt * 5);
  }

  return {
    bumped,
    bumpIntensity,
    onIce,
    launchedStunt,
    landedStunt,
    onShortcut,
    gearChangedTo,
  };
}

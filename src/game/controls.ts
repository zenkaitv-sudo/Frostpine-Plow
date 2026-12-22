import { TruckInput } from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function shapeSteerResponse(angleError: number, sensitivity: number): number {
  const sens = clamp(sensitivity, 0.25, 1.5);
  // Subtle deadzone so tiny trackpad micro-movements stay calm when driving straight
  const deadzone = 0.065;
  if (Math.abs(angleError) < deadzone) return 0;
  const adjusted =
    Math.sign(angleError) * (Math.abs(angleError) - deadzone);
  // Wider divisor + soft power curve prevents twitchy snapping at lower sensitivities
  const norm = clamp(adjusted / (1.05 / Math.sqrt(sens)), -1, 1);
  return Math.sign(norm) * Math.pow(Math.abs(norm), 1.22);
}

/**
 * Computes steering & throttle for driving toward a world-space ground point
 * projected from mouse or trackpad pointer coordinates.
 * Supports Forward ('drive') and Reverse ('reverse') gear with adjustable sensitivity.
 */
export function computePointerSteering(
  truckX: number,
  truckZ: number,
  truckHeading: number,
  targetX: number,
  targetZ: number,
  drift: boolean,
  boost: boolean,
  reverse = false,
  sensitivity = 0.65,
): TruckInput {
  const dx = targetX - truckX;
  const dz = targetZ - truckZ;
  const dist = Math.hypot(dx, dz);

  // Stop gently when cursor sits right on top of the truck
  if (dist < 1.65) {
    return { throttle: 0, steer: 0, drift: false, boost: false };
  }

  // Truck forward & left unit vectors in XZ plane
  const fx = Math.sin(truckHeading);
  const fz = Math.cos(truckHeading);
  const lx = Math.cos(truckHeading);
  const lz = -Math.sin(truckHeading);

  const forwardDot = (dx * fx + dz * fz) / dist;
  const leftDot = (dx * lx + dz * lz) / dist;

  const distFactor = clamp((dist - 1.65) / 4.2, 0.36, 1);

  if (reverse) {
    const angleError = Math.atan2(-leftDot, -forwardDot);
    const steer = shapeSteerResponse(angleError, sensitivity);
    const sharpTurnFactor = Math.abs(angleError) > 1.75 ? 0.6 : 1.0;
    const throttle = -clamp(distFactor * sharpTurnFactor, 0.36, 1);
    return {
      throttle,
      steer,
      drift: drift || (Math.abs(angleError) > 1.05 && dist > 3.8),
      boost: false,
    };
  }

  const angleError = Math.atan2(leftDot, forwardDot);
  const steer = -shapeSteerResponse(angleError, sensitivity);
  const sharpTurnFactor = Math.abs(angleError) > 1.75 ? 0.55 : 1.0;
  const throttle = clamp(distFactor * sharpTurnFactor, 0.3, 1);

  return {
    throttle,
    steer,
    drift: drift || (Math.abs(angleError) > 1.05 && dist > 3.8),
    boost,
  };
}

/**
 * Converts a 2D thumbstick (-1..1 X right, -1..1 Y down) into truck throttle & steer.
 */
export function computeJoystickInput(
  stickX: number,
  stickY: number,
  drift = false,
  boost = false,
): TruckInput {
  const mag = Math.hypot(stickX, stickY);
  if (mag < 0.12) {
    return { throttle: 0, steer: 0, drift, boost };
  }

  const sx = clamp(stickX, -1, 1);
  const sy = clamp(stickY, -1, 1);

  let throttle = clamp(-sy, -1, 1);
  if (Math.abs(throttle) < 0.18 && Math.abs(sx) > 0.2) {
    throttle = Math.abs(sx) * 0.72;
  }

  return {
    throttle,
    steer: sx,
    drift,
    boost,
  };
}

export function mergeTruckInputs(sources: Array<TruckInput | null | undefined>): TruckInput {
  let throttle = 0;
  let steer = 0;
  let drift = false;
  let boost = false;

  for (const src of sources) {
    if (!src) continue;
    if (Math.abs(src.throttle) > Math.abs(throttle)) {
      throttle = src.throttle;
    }
    if (Math.abs(src.steer) > Math.abs(steer)) {
      steer = src.steer;
    }
    if (src.drift) drift = true;
    if (src.boost) boost = true;
  }

  return {
    throttle: clamp(throttle, -1, 1),
    steer: clamp(steer, -1, 1),
    drift,
    boost,
  };
}

export interface GamepadPollResult {
  connected: boolean;
  input: TruckInput;
  hornPressed: boolean;
  weatherPressed: boolean;
  pausePressed: boolean;
  shopPressed: boolean;
  rotateCamDelta: -1 | 0 | 1;
}

export function pollGamepadState(): GamepadPollResult | null {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return null;
  }
  const pads = navigator.getGamepads();
  if (!pads) return null;

  let activePad: Gamepad | null = null;
  for (let i = 0; i < pads.length; i++) {
    if (pads[i] && pads[i]!.connected) {
      activePad = pads[i];
      break;
    }
  }
  if (!activePad) return null;

  const btn = (idx: number): number => activePad!.buttons[idx]?.value ?? 0;
  const pressed = (idx: number): boolean => Boolean(activePad!.buttons[idx]?.pressed);
  const axis = (idx: number): number => {
    const v = activePad!.axes[idx] ?? 0;
    return Math.abs(v) < 0.14 ? 0 : v;
  };

  const dpadX = (pressed(15) ? 1 : 0) - (pressed(14) ? 1 : 0);
  const dpadY = (pressed(12) ? 1 : 0) - (pressed(13) ? 1 : 0);

  const stickSteer = axis(0);
  const steer = Math.abs(stickSteer) > 0.14 ? stickSteer : dpadX;

  const rt = btn(7);
  const lt = btn(6);
  const aThrottle = pressed(0) ? 1 : 0;
  const bReverse = pressed(2) ? 0.85 : 0;
  let throttle = rt - lt;
  if (Math.abs(throttle) < 0.08) {
    throttle = aThrottle - bReverse || dpadY;
  }
  if (Math.abs(throttle) < 0.1 && Math.abs(axis(1)) > 0.18) {
    throttle = -axis(1);
  }

  const drift = pressed(4) || pressed(2);
  const boost = pressed(5) || pressed(3);
  const hornPressed = pressed(1);
  const pausePressed = pressed(9);
  const shopPressed = pressed(8);
  const weatherPressed = pressed(10);
  const rightStickX = axis(2);
  const rotateCamDelta: -1 | 0 | 1 =
    rightStickX > 0.65 ? 1 : rightStickX < -0.65 ? -1 : 0;

  return {
    connected: true,
    input: {
      throttle: clamp(throttle, -1, 1),
      steer: clamp(steer, -1, 1),
      drift,
      boost,
    },
    hornPressed,
    weatherPressed,
    pausePressed,
    shopPressed,
    rotateCamDelta,
  };
}

import React, { useEffect, useRef, useState } from 'react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Snowflake } from 'lucide-react';
import { computeJoystickInput } from '../game/controls';
import { isNativeApp } from '../game/platform';
import { TruckInput } from '../game/types';

interface TouchControllerProps {
  /** Driving shows BOOST / DRIFT / REV / HORN; walking shows SPRINT / JUMP / USE. */
  mode: 'driving' | 'walking';
  pulseCooldownPct: number;
  /** Something is in reach on foot (villager, door, truck...), so USE is highlighted. */
  interactReady: boolean;
  /** What USE does right now (TALK, ENTER, GET IN...), or USE when nothing is in reach. */
  useLabel: string;
  /** What is in reach, shown above the USE button (e.g. "Talk to Baker Mara"). */
  useHint: string | null;
  /** On-foot stamina 0..100, shown as the SPRINT button's fill. */
  staminaPct: number;
  /** Stamina ran out: sprint pauses until it refills. */
  staminaWinded: boolean;
  /** Freezing: sprint is slowed. */
  sprintCold: boolean;
  onTouchInput: (partial: Partial<TruckInput>) => void;
  onTriggerPulse: () => void;
  onWalkJump: () => void;
  onInteract: () => void;
}

const NO_INPUT: TruckInput = { throttle: 0, steer: 0, drift: false, boost: false };

// Bottom strip holding the left-thumb and right-thumb clusters.
const TOUCH_LAYER_CLASS =
  'fixed inset-x-0 bottom-24 sm:bottom-24 short:bottom-2 z-20 pointer-events-none flex items-end justify-between px-3 sm:px-7';

/** Short buzz for on-screen button presses in the Android app (no-op in the browser). */
function buzz(style: ImpactStyle = ImpactStyle.Light): void {
  if (!isNativeApp) return;
  Haptics.impact({ style }).catch(() => {});
}

/** Zeroes touch input when a control set unmounts, since its held buttons never get their pointerup. */
function useReleaseOnUnmount(onTouchInput: (partial: Partial<TruckInput>) => void): void {
  const latest = useRef(onTouchInput);
  latest.current = onTouchInput;
  useEffect(() => () => latest.current({ ...NO_INPUT }), []);
}

/**
 * On-foot action buttons for both touch layouts, placed for the right thumb: JUMP is the big button in the
 * bottom-right corner, SPRINT (tap on, tap off) sits beside it and USE above it. Moving stays on the left
 * thumb, so walking or sprinting and jumping work at the same time.
 *
 * USE names the action it will do (TALK, ENTER, GET IN...) with what's in reach shown above it, and
 * SPRINT fills like a tank with stamina: it drains while sprinting and reads TIRED once it ran out.
 */
const WalkActionPad: React.FC<{
  sprintOn: boolean;
  staminaPct: number;
  winded: boolean;
  cold: boolean;
  interactReady: boolean;
  useLabel: string;
  useHint: string | null;
  onToggleSprint: () => void;
  onJump: () => void;
  onInteract: () => void;
}> = ({
  sprintOn,
  staminaPct,
  winded,
  cold,
  interactReady,
  useLabel,
  useHint,
  onToggleSprint,
  onJump,
  onInteract,
}) => (
  <div
    data-testid="touch-walk-actions"
    className="pointer-events-auto flex flex-col items-end gap-1.5 touch-none select-none"
  >
    {interactReady && useHint && (
      <span
        data-testid="touch-use-hint"
        className="max-w-[156px] truncate px-2 py-0.5 rounded-full bg-[#172638]/90 border border-[#f4b23c] text-[10px] font-bold text-[#fff3d6]"
      >
        {useHint}
      </span>
    )}
    <div className="flex items-end gap-2">
      <button
        type="button"
        tabIndex={-1}
        data-testid="touch-boost-btn"
        aria-pressed={sprintOn}
        aria-label={`Sprint ${sprintOn ? 'on' : 'off'}, stamina ${Math.round(staminaPct)}%`}
        onPointerDown={(e) => {
          e.preventDefault();
          buzz();
          onToggleSprint();
        }}
        className={`relative overflow-hidden w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 bg-[#172638]/95 font-display font-bold text-[11px] sm:text-sm tracking-wide text-white cursor-pointer shadow-[0_3px_0_#0f1c2b] ${
          sprintOn ? 'border-white' : 'border-[#3d6c91]'
        }`}
      >
        {/* Stamina tank: drains while sprinting, refills while walking or standing */}
        <span
          className={`absolute inset-x-0 bottom-0 transition-[height] duration-150 ${
            winded ? 'bg-[#f59e0b]/80' : sprintOn ? 'bg-[#38bdf8]' : 'bg-[#38bdf8]/45'
          }`}
          style={{ height: `${Math.max(0, Math.min(100, staminaPct))}%` }}
        />
        <span className="relative z-10 flex flex-col items-center gap-0.5 leading-none [text-shadow:0_1px_2px_rgba(0,0,0,0.7)]">
          {cold && <Snowflake className="w-3 h-3" />}
          <span>{winded ? 'TIRED' : 'SPRINT'}</span>
        </span>
      </button>
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          tabIndex={-1}
          data-testid="touch-use-btn"
          onPointerDown={(e) => {
            e.preventDefault();
            buzz(ImpactStyle.Medium);
            onInteract();
          }}
          className={`w-[84px] h-10 sm:w-24 sm:h-12 rounded-2xl border-2 font-display font-bold text-xs sm:text-sm tracking-wide cursor-pointer shadow-[0_3px_0_#0f1c2b] active:translate-y-0.5 ${
            interactReady
              ? 'bg-[#f4b23c] text-[#172638] border-[#fff3d6]'
              : 'bg-[#172638]/95 text-[#94a3b8] border-[#344b66]'
          }`}
        >
          {useLabel}
        </button>
        <button
          type="button"
          tabIndex={-1}
          data-testid="touch-jump-btn"
          onPointerDown={(e) => {
            e.preventDefault();
            buzz();
            onJump();
          }}
          className="w-[84px] h-[84px] sm:w-24 sm:h-24 rounded-full border-2 font-display font-bold text-sm sm:text-base tracking-wide cursor-pointer shadow-[0_3px_0_#0f1c2b] bg-[#1d4d3e]/95 text-[#6ee7b7] border-[#34d399] active:bg-[#34d399] active:text-[#062e22] active:translate-y-0.5"
        >
          JUMP
        </button>
      </div>
    </div>
  </div>
);

/**
 * Arrow pad for walking with one thumb. It reads where the finger is (like a rocker), so holding the corner
 * between two arrows walks and turns at once, and sliding from arrow to arrow works without lifting.
 */
const WalkDpad: React.FC<{ onChange: (forward: number, turn: number) => void }> = ({ onChange }) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const dirRef = useRef({ forward: 0, turn: 0 });
  const [dir, setDir] = useState(dirRef.current);

  const apply = (forward: number, turn: number) => {
    if (dirRef.current.forward === forward && dirRef.current.turn === turn) return;
    dirRef.current = { forward, turn };
    setDir(dirRef.current);
    onChange(forward, turn);
  };

  const updateFromPointer = (clientX: number, clientY: number) => {
    const rect = padRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((clientY - rect.top) / rect.height) * 2 - 1;
    // 3x3 layout: the middle edge cells are the arrows, each corner combines its two neighbours.
    apply(ny < -0.34 ? 1 : ny > 0.34 ? -1 : 0, nx > 0.34 ? 1 : nx < -0.34 ? -1 : 0);
  };

  const release = (pointerId: number) => {
    if (pointerIdRef.current !== pointerId) return;
    pointerIdRef.current = null;
    apply(0, 0);
  };

  const arrow = (active: boolean, Icon: React.ComponentType<{ className?: string }>) => (
    <div
      className={`rounded-2xl border-2 flex items-center justify-center shadow-[0_3px_0_#0f1c2b] ${
        active
          ? 'bg-[#f4b23c] text-[#172638] border-[#fff3d6]'
          : 'bg-[#172638]/90 text-[#e2eef8] border-[#476484]'
      }`}
    >
      <Icon className="w-8 h-8 stroke-[3]" />
    </div>
  );

  return (
    <div
      ref={padRef}
      data-testid="touch-walk-dpad"
      aria-label="Walk: up and down move, left and right turn"
      onPointerDown={(e) => {
        e.preventDefault();
        if (pointerIdRef.current !== null) return;
        pointerIdRef.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        buzz();
        updateFromPointer(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current === e.pointerId) updateFromPointer(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => release(e.pointerId)}
      onPointerCancel={(e) => release(e.pointerId)}
      onLostPointerCapture={(e) => release(e.pointerId)}
      className="pointer-events-auto grid grid-cols-3 grid-rows-3 gap-1 w-[156px] h-[156px] sm:w-[186px] sm:h-[186px] rounded-3xl bg-[#172638]/35 touch-none select-none cursor-pointer"
    >
      <span />
      {arrow(dir.forward === 1, ChevronUp)}
      <span />
      {arrow(dir.turn === -1, ChevronLeft)}
      <span />
      {arrow(dir.turn === 1, ChevronRight)}
      <span />
      {arrow(dir.forward === -1, ChevronDown)}
      <span />
    </div>
  );
};

export const TouchController: React.FC<TouchControllerProps> = ({
  mode,
  pulseCooldownPct,
  interactReady,
  useLabel,
  useHint,
  staminaPct,
  staminaWinded,
  sprintCold,
  onTouchInput,
  onTriggerPulse,
  onWalkJump,
  onInteract,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [driftHeld, setDriftHeld] = useState(false);
  // BOOST while driving (held); SPRINT on foot (tap on / tap off).
  const [boostHeld, setBoostHeld] = useState(false);
  const [reverseHeld, setReverseHeld] = useState(false);
  const stickAxesRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const maxRadius = 40;
  const isWalking = mode === 'walking';

  const pushStick = (
    nx: number,
    ny: number,
    nextDrift = driftHeld,
    nextBoost = boostHeld,
    nextRev = reverseHeld,
  ) => {
    const computed = computeJoystickInput(nx, ny, nextDrift, nextBoost);
    // BOOST / SPRINT on its own goes forward, so it works without also pushing the stick up.
    const throttle = nextRev
      ? -0.9
      : nextBoost && Math.abs(computed.throttle) < 0.1
        ? 1
        : computed.throttle;
    onTouchInput({
      throttle,
      steer: computed.steer,
      drift: nextDrift,
      boost: nextBoost,
    });
  };

  // Switching between truck and on-foot swaps the button set, so a held button never sees its
  // pointerup: release BOOST / DRIFT / REV (and end a sprint) here instead of leaving them stuck on.
  const lastModeRef = useRef(mode);
  useEffect(() => {
    if (lastModeRef.current === mode) return;
    lastModeRef.current = mode;
    setDriftHeld(false);
    setBoostHeld(false);
    setReverseHeld(false);
    const { x, y } = stickAxesRef.current;
    const computed = computeJoystickInput(x, y, false, false);
    onTouchInput({ throttle: computed.throttle, steer: computed.steer, drift: false, boost: false });
  }, [mode, onTouchInput]);

  const updateStickFromEvent = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    const nx = dx / maxRadius;
    const ny = dy / maxRadius;
    stickAxesRef.current = { x: nx, y: ny };
    // On foot, pulling the stick back ends a sprint rather than sprinting backwards.
    if (isWalking && boostHeld && ny > 0.5) {
      setBoostHeld(false);
      pushStick(nx, ny, driftHeld, false, reverseHeld);
      return;
    }
    pushStick(nx, ny);
  };

  const resetStick = () => {
    stickPointerIdRef.current = null;
    stickAxesRef.current = { x: 0, y: 0 };
    setKnobOffset({ x: 0, y: 0 });
    pushStick(0, 0);
  };

  const pulseReady = pulseCooldownPct >= 100;

  return (
    <div data-testid="touch-controller" className={TOUCH_LAYER_CLASS}>
      {/* Left Virtual Analog Thumbstick */}
      <div className="pointer-events-auto flex flex-col items-center gap-1.5">
        <div
          ref={padRef}
          data-testid="virtual-joystick"
          onPointerDown={(e) => {
            e.preventDefault();
            stickPointerIdRef.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateStickFromEvent(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (stickPointerIdRef.current !== e.pointerId) return;
            updateStickFromEvent(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (stickPointerIdRef.current !== e.pointerId) return;
            resetStick();
          }}
          onPointerCancel={(e) => {
            if (stickPointerIdRef.current !== e.pointerId) return;
            resetStick();
          }}
          className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-[#172638]/90 border-2 border-[#476484] shadow-[0_6px_18px_rgba(10,18,28,0.45)] touch-none select-none flex items-center justify-center cursor-grab active:cursor-grabbing"
        >
          {/* Crosshair guide */}
          <div className="absolute inset-3 rounded-full border border-dashed border-[#344b66]" />
          <div className="absolute w-px h-14 bg-[#2e4661]" />
          <div className="absolute h-px w-14 bg-[#2e4661]" />

          {/* Draggable stick cap */}
          <div
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#f4b23c] border-2 border-[#fff3d6] shadow-[0_3px_0_#9b6310] pointer-events-none flex items-center justify-center"
          >
            <div className="w-4 h-4 rounded-full bg-[#fff3d6]/60" />
          </div>
        </div>
        <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider text-[#d8e6f5] bg-[#172638]/90 px-2 py-0.5 rounded border border-[#344b66]">
          Drag Stick
        </span>
      </div>

      {/* Right Tactile Action Pad */}
      {isWalking ? (
        <WalkActionPad
          sprintOn={boostHeld}
          staminaPct={staminaPct}
          winded={staminaWinded}
          cold={sprintCold}
          interactReady={interactReady}
          useLabel={useLabel}
          useHint={useHint}
          onToggleSprint={() => {
            const next = !boostHeld;
            setBoostHeld(next);
            pushStick(stickAxesRef.current.x, stickAxesRef.current.y, driftHeld, next, reverseHeld);
          }}
          onJump={onWalkJump}
          onInteract={onInteract}
        />
      ) : (
        <div className="pointer-events-auto grid grid-cols-2 gap-2 touch-none select-none">
          <button
            type="button"
            tabIndex={-1}
            onPointerDown={(e) => {
              e.preventDefault();
              buzz();
              setBoostHeld(true);
              pushStick(stickAxesRef.current.x, stickAxesRef.current.y, driftHeld, true, reverseHeld);
            }}
            onPointerUp={() => {
              setBoostHeld(false);
              pushStick(stickAxesRef.current.x, stickAxesRef.current.y, driftHeld, false, reverseHeld);
            }}
            onPointerLeave={() => {
              if (boostHeld) {
                setBoostHeld(false);
                pushStick(stickAxesRef.current.x, stickAxesRef.current.y, driftHeld, false, reverseHeld);
              }
            }}
            className={`w-16 h-12 sm:w-20 sm:h-14 rounded-xl border-2 font-display font-bold text-xs sm:text-sm tracking-wide cursor-pointer shadow-[0_3px_0_#0f1c2b] ${
              boostHeld
                ? 'bg-[#38bdf8] text-[#0d1824] border-white translate-y-0.5'
                : 'bg-[#1c3952]/95 hover:bg-[#234766] text-[#8ce1ff] border-[#3d6c91]'
            }`}
          >
            BOOST
          </button>

          <button
            type="button"
            tabIndex={-1}
            onPointerDown={(e) => {
              e.preventDefault();
              buzz();
              setDriftHeld(true);
              pushStick(stickAxesRef.current.x, stickAxesRef.current.y, true, boostHeld, reverseHeld);
            }}
            onPointerUp={() => {
              setDriftHeld(false);
              pushStick(stickAxesRef.current.x, stickAxesRef.current.y, false, boostHeld, reverseHeld);
            }}
            onPointerLeave={() => {
              if (driftHeld) {
                setDriftHeld(false);
                pushStick(stickAxesRef.current.x, stickAxesRef.current.y, false, boostHeld, reverseHeld);
              }
            }}
            className={`w-16 h-12 sm:w-20 sm:h-14 rounded-xl border-2 font-display font-bold text-xs sm:text-sm tracking-wide cursor-pointer shadow-[0_3px_0_#0f1c2b] ${
              driftHeld
                ? 'bg-[#f97316] text-white border-white translate-y-0.5'
                : 'bg-[#3c2718]/95 hover:bg-[#4d321e] text-[#fdba74] border-[#8b552a]'
            }`}
          >
            DRIFT
          </button>

          <button
            type="button"
            tabIndex={-1}
            onPointerDown={(e) => {
              e.preventDefault();
              buzz();
              setReverseHeld(true);
              pushStick(stickAxesRef.current.x, stickAxesRef.current.y, driftHeld, boostHeld, true);
            }}
            onPointerUp={() => {
              setReverseHeld(false);
              pushStick(stickAxesRef.current.x, stickAxesRef.current.y, driftHeld, boostHeld, false);
            }}
            onPointerLeave={() => {
              if (reverseHeld) {
                setReverseHeld(false);
                pushStick(stickAxesRef.current.x, stickAxesRef.current.y, driftHeld, boostHeld, false);
              }
            }}
            className={`w-16 h-12 sm:w-20 sm:h-14 rounded-xl border-2 font-display font-bold text-xs sm:text-sm tracking-wide cursor-pointer shadow-[0_3px_0_#0f1c2b] ${
              reverseHeld
                ? 'bg-[#e2e8f0] text-[#0f172a] border-white translate-y-0.5'
                : 'bg-[#172638]/95 hover:bg-[#243952] text-[#cbd5e1] border-[#3d5775]'
            }`}
          >
            REV
          </button>

          <button
            type="button"
            tabIndex={-1}
            onPointerDown={(e) => {
              e.preventDefault();
              buzz(ImpactStyle.Medium);
              onTriggerPulse();
            }}
            className={`relative overflow-hidden w-16 h-12 sm:w-20 sm:h-14 rounded-xl border-2 font-display font-bold text-xs sm:text-sm tracking-wide cursor-pointer shadow-[0_3px_0_#0f1c2b] ${
              pulseReady
                ? 'bg-[#f4b23c] hover:bg-[#e5a22b] text-[#172638] border-[#fff3d6]'
                : 'bg-[#172638]/95 text-[#94a3b8] border-[#344b66]'
            }`}
          >
            {!pulseReady && (
              <span
                className="absolute inset-y-0 left-0 bg-[#f4b23c]/25 pointer-events-none"
                style={{ width: `${pulseCooldownPct}%` }}
              />
            )}
            <span className="relative z-10">HORN</span>
          </button>
        </div>
      )}
    </div>
  );
};

type HoldKey = 'left' | 'right' | 'gas' | 'back' | 'boost' | 'drift';

const NO_HOLDS: Record<HoldKey, boolean> = {
  left: false,
  right: false,
  gas: false,
  back: false,
  boost: false,
  drift: false,
};

const BIG_BTN = 'w-[76px] h-[76px] sm:w-24 sm:h-24 text-xs sm:text-sm';
const SMALL_BTN = 'h-10 sm:h-12 text-xs sm:text-sm';

/**
 * Driving buttons: ◀ ▶ steer on the left thumb, BOOST / DRIFT above REV / GAS on the right thumb.
 * They act from the truck's point of view, which matches the default chase camera.
 */
const DriveButtons: React.FC<TouchControllerProps> = ({ onTouchInput }) => {
  const holdsRef = useRef<Record<HoldKey, boolean>>({ ...NO_HOLDS });
  const [holds, setHolds] = useState<Record<HoldKey, boolean>>(holdsRef.current);

  useReleaseOnUnmount(onTouchInput);

  const setHold = (key: HoldKey, down: boolean) => {
    if (holdsRef.current[key] === down) return;
    const next = { ...holdsRef.current, [key]: down };
    holdsRef.current = next;
    setHolds(next);
    onTouchInput({
      // BOOST on its own also drives forward, so it works without holding GAS with the same thumb.
      throttle: (next.gas || next.boost ? 1 : 0) - (next.back ? 1 : 0),
      steer: (next.right ? 1 : 0) - (next.left ? 1 : 0),
      drift: next.drift,
      boost: next.boost,
    });
  };

  const holdButton = (
    key: HoldKey,
    label: React.ReactNode,
    ariaLabel: string,
    sizeClass: string,
    idleClass: string,
    activeClass: string,
  ) => (
    <button
      type="button"
      tabIndex={-1}
      aria-label={ariaLabel}
      data-testid={`touch-${key}-btn`}
      onPointerDown={(e) => {
        e.preventDefault();
        // Keep this finger's events even if it slides past the button edge mid-turn.
        e.currentTarget.setPointerCapture(e.pointerId);
        buzz();
        setHold(key, true);
      }}
      onPointerUp={() => setHold(key, false)}
      onPointerCancel={() => setHold(key, false)}
      onLostPointerCapture={() => setHold(key, false)}
      className={`${sizeClass} rounded-2xl border-2 font-display font-bold tracking-wide flex flex-col items-center justify-center gap-0.5 cursor-pointer shadow-[0_3px_0_#0f1c2b] ${
        holds[key] ? `${activeClass} translate-y-0.5` : idleClass
      }`}
    >
      {label}
    </button>
  );

  const steerIdle = 'bg-[#172638]/90 text-[#e2eef8] border-[#476484]';
  const steerActive = 'bg-[#f4b23c] text-[#172638] border-[#fff3d6]';

  return (
    <div data-testid="touch-buttons" className={TOUCH_LAYER_CLASS}>
      {/* Left: steer */}
      <div className="pointer-events-auto flex items-end gap-2 touch-none select-none">
        {holdButton(
          'left',
          <ChevronLeft className="w-10 h-10 stroke-[3]" />,
          'Steer left',
          BIG_BTN,
          steerIdle,
          steerActive,
        )}
        {holdButton(
          'right',
          <ChevronRight className="w-10 h-10 stroke-[3]" />,
          'Steer right',
          BIG_BTN,
          steerIdle,
          steerActive,
        )}
      </div>

      {/* Right: BOOST / DRIFT on top, REV / GAS pedals below */}
      <div className="pointer-events-auto grid grid-cols-2 gap-2 touch-none select-none">
        {holdButton(
          'boost',
          'BOOST',
          'Boost',
          SMALL_BTN,
          'bg-[#1c3952]/95 text-[#8ce1ff] border-[#3d6c91]',
          'bg-[#38bdf8] text-[#0d1824] border-white',
        )}
        {holdButton(
          'drift',
          'DRIFT',
          'Drift',
          SMALL_BTN,
          'bg-[#3c2718]/95 text-[#fdba74] border-[#8b552a]',
          'bg-[#f97316] text-white border-white',
        )}
        {holdButton(
          'back',
          <>
            <ChevronDown className="w-8 h-8 stroke-[3]" />
            <span>REV</span>
          </>,
          'Brake / reverse',
          BIG_BTN,
          'bg-[#3a1d24]/95 text-[#fca5a5] border-[#d94436]/70',
          'bg-[#d94436] text-white border-white',
        )}
        {holdButton(
          'gas',
          <>
            <ChevronUp className="w-8 h-8 stroke-[3]" />
            <span>GAS</span>
          </>,
          'Gas',
          BIG_BTN,
          'bg-[#1d4d3e]/95 text-[#6ee7b7] border-[#34d399]/70',
          'bg-[#34d399] text-[#062e22] border-white',
        )}
      </div>
    </div>
  );
};

/** On-foot buttons: arrow pad for the left thumb; JUMP, SPRINT and USE for the right thumb. */
const WalkButtons: React.FC<TouchControllerProps> = ({
  interactReady,
  useLabel,
  useHint,
  staminaPct,
  staminaWinded,
  sprintCold,
  onTouchInput,
  onWalkJump,
  onInteract,
}) => {
  const dirRef = useRef({ forward: 0, turn: 0 });
  const sprintRef = useRef(false);
  const [sprintOn, setSprintOn] = useState(false);

  useReleaseOnUnmount(onTouchInput);

  const pushInput = () => {
    const { forward, turn } = dirRef.current;
    onTouchInput({
      // SPRINT on its own runs forward, so it works without holding the up arrow too.
      throttle: forward !== 0 ? forward : sprintRef.current ? 1 : 0,
      steer: turn,
      drift: false,
      boost: sprintRef.current,
    });
  };

  const setSprint = (on: boolean) => {
    sprintRef.current = on;
    setSprintOn(on);
  };

  return (
    <div data-testid="touch-buttons" className={TOUCH_LAYER_CLASS}>
      <WalkDpad
        onChange={(forward, turn) => {
          dirRef.current = { forward, turn };
          // Stepping back ends a sprint rather than sprinting backwards.
          if (forward === -1 && sprintRef.current) setSprint(false);
          pushInput();
        }}
      />
      <WalkActionPad
        sprintOn={sprintOn}
        staminaPct={staminaPct}
        winded={staminaWinded}
        cold={sprintCold}
        interactReady={interactReady}
        useLabel={useLabel}
        useHint={useHint}
        onToggleSprint={() => {
          setSprint(!sprintRef.current);
          pushInput();
        }}
        onJump={onWalkJump}
        onInteract={onInteract}
      />
    </div>
  );
};

/** The "Buttons" control mode: separate driving and on-foot layouts (switching remounts and releases input). */
export const TouchButtons: React.FC<TouchControllerProps> = (props) =>
  props.mode === 'walking' ? <WalkButtons {...props} /> : <DriveButtons {...props} />;

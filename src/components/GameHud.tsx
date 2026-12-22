import React, { useState } from 'react';
import {
  ArrowUp,
  ArrowUpDown,
  BatteryMedium,
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  DoorOpen,
  FastForward,
  Flame,
  Footprints,
  Fuel,
  Gamepad2,
  Hand,
  Home,
  Lightbulb,
  Link2,
  Map as MapIcon,
  Moon,
  MousePointer,
  Navigation,
  Package,
  RotateCcw,
  RotateCw,
  Settings,
  Signpost,
  Sun,
  SwitchCamera,
  Truck,
  Utensils,
  Volume2,
  Wrench,
  Zap,
} from 'lucide-react';
import { getGadgetSpec } from '../game/gadgets';
import { isTouchDevice, keyHint } from '../game/platform';
import { HudSnapshot, NearbyPromptState, TruckInput } from '../game/types';
import { canBuyUpgrade, UPGRADE_SPECS } from '../game/upgrades';
import { getGarageRefuelCost } from '../game/worldSystems';
import {
  MuteIcon,
  PauseIcon,
  ResetIcon,
  SnowCoinIcon,
  SnowPlowIcon,
  WeatherIcon,
} from './GameIcons';
import { TouchButtons, TouchController } from './TouchController';
import { TownMinimap } from './TownMinimap';

/** What the on-foot USE button does for each nearby prompt, shown on the button itself. */
const USE_ACTION_LABELS: Record<NearbyPromptState['kind'], string> = {
  villager: 'TALK',
  cafe_chef: 'TALK',
  enter_door: 'ENTER',
  exit_door: 'EXIT',
  notice_board: 'JOBS',
  pickup_spot: 'PICK UP',
  delivery_spot: 'DELIVER',
  refuel_truck: 'REFUEL',
  fuel_pump: 'REFUEL',
  winch_rescue: 'WINCH',
  truck: 'GET IN',
  signpost: 'READ',
  eat: 'EAT',
  sleep: 'SLEEP',
  rest: 'REST',
  fuel_can: 'TAKE',
  garage_shop: 'SHOP',
  open_map: 'MAP',
};

/** On/off HUD preference kept in localStorage, so it survives the HUD unmounting on pause. */
function useSavedToggle(storageKey: string): [boolean, () => void] {
  const [on, setOn] = useState(() => {
    try {
      return localStorage.getItem(storageKey) === '1';
    } catch {
      return false;
    }
  });
  const toggle = () => {
    const next = !on;
    setOn(next);
    try {
      localStorage.setItem(storageKey, next ? '1' : '0');
    } catch {
      // ignore storage errors (private mode)
    }
  };
  return [on, toggle];
}

interface GameHudProps {
  hud: HudSnapshot;
  dockCollapsed: boolean;
  onToggleDockCollapsed: () => void;
  onOpenShop: () => void;
  onOpenSettings: () => void;
  onOpenMap: () => void;
  onSkipTravel: () => void;
  onCycleWeather: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onBackToHome: () => void;
  onSkipApology: () => void;
  onCycleControlMode: () => void;
  onToggleDriveGear: () => void;
  onCycleSpeedLimit: () => void;
  onTogglePlow: () => void;
  onCycleCameraPov: () => void;
  onToggleWalkPov: () => void;
  onToggleWalkMouseLook: () => void;
  onWalkJump: () => void;
  onToggleExitEnterTruck: () => void;
  onInteractContext: () => void;
  onClearGps: () => void;
  onTouchInput: (partial: Partial<TruckInput>) => void;
  onRotateCamera: (delta: -1 | 1) => void;
  onTriggerPulse: () => void;
  onActivateGadget: () => void;
  onToggleHeadlights: () => void;
  onRefuelGarage: () => void;
  onWarmupCafe: () => void;
  onToggleWinchTow: () => void;
  onAbandonContract: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  dockCollapsed,
  onToggleDockCollapsed,
  onOpenShop,
  onOpenSettings,
  onOpenMap,
  onSkipTravel,
  onCycleWeather,
  onToggleMute,
  onPause,
  onRestart,
  onBackToHome,
  onSkipApology,
  onCycleControlMode,
  onToggleDriveGear,
  onCycleSpeedLimit,
  onTogglePlow,
  onCycleCameraPov,
  onToggleWalkPov,
  onToggleWalkMouseLook,
  onWalkJump,
  onToggleExitEnterTruck,
  onInteractContext,
  onClearGps,
  onTouchInput,
  onRotateCamera,
  onTriggerPulse,
  onActivateGadget,
  onToggleHeadlights,
  onRefuelGarage,
  onWarmupCafe,
  onToggleWinchTow,
  onAbandonContract,
}) => {
  const [statsMinimized, toggleStatsMinimized] = useSavedToggle('frostpine_hud_stats_min');
  const [minimapMinimized, toggleMinimapMinimized] = useSavedToggle('frostpine_hud_minimap_min');

  // Inter-town scenic highway drive cutscene HUD (Classic Modes)
  if (hud.phase === 'traveling') {
    return (
      <div className="fixed inset-0 z-20 pointer-events-none flex flex-col items-center justify-between p-4 sm:p-8">
        <div
          data-testid="travel-banner"
          className="pointer-events-auto w-full max-w-md bg-[#172638]/95 text-[#fffaf0] border-3 border-[#f4b23c] rounded-2xl px-4 py-3.5 shadow-[0_10px_24px_rgba(10,18,28,0.55)]"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold uppercase tracking-wider text-[#9fc2e3]">
            <span className="flex items-center gap-1.5">
              <Navigation className="w-3.5 h-3.5 text-[#f4b23c]" />
              <span>Highway Transit · T{hud.travel.fromTownId} → T{hud.travel.toTownId}</span>
            </span>
            <span className="px-2 py-0.5 rounded bg-[#223750] text-[#ffd470] border border-[#3d5775]">
              {hud.travel.toWeatherLabel}
            </span>
          </div>

          <h2 className="mt-1 font-display text-2xl font-bold text-[#ffd470]">
            Driving to {hud.travel.toTownName}
          </h2>

          <div className="mt-2.5 h-2.5 w-full rounded-full bg-[#0e1926] overflow-hidden border border-[#2a3f57]">
            <div
              className="h-full bg-[#38bdf8] transition-[width] duration-75"
              style={{ width: `${hud.travel.progressPct}%` }}
            />
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#c5d7ea] tabular-nums">
              En route... {hud.travel.progressPct}%
            </span>
            <button
              type="button"
              data-testid="skip-travel-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onSkipTravel();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f4b23c] hover:bg-[#e5a22b] text-[#172638] border-2 border-[#172638] text-xs font-extrabold cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>Skip Drive</span>
            </button>
          </div>
        </div>
        <div />
      </div>
    );
  }

  const anyUpgradeAffordable = UPGRADE_SPECS.some((u) =>
    canBuyUpgrade(hud.coins, u.id, hud.upgrades, hud.highestUnlockedLevel),
  );

  const isOw = hud.gameMode === 'openworld';
  const isWalking = isOw && hud.playerMode === 'walking';
  const isExplore = hud.gameMode === 'explore';
  const isSurvival = hud.gameMode === 'survival';
  const mins = Math.floor(hud.timeRemaining / 60);
  const secs = String(hud.timeRemaining % 60).padStart(2, '0');
  const timeLow = !isExplore && !isOw && hud.timeRemaining <= 15;
  const clearRatio = Math.min(100, Math.round((hud.clearedPct / hud.targetPct) * 100));
  const pulseReady = hud.pulseCooldownPct >= 100;
  const gadgetSpec = getGadgetSpec(hud.equippedGadget);
  const gadgetActive = hud.gadgetActivePct > 0;
  const gadgetReady = !gadgetActive && hud.gadgetCooldownPct >= 100;

  const autoGearLabel =
    hud.gearIndex < 0 ? 'R' : hud.gearIndex === 0 ? 'N' : `G${hud.gearIndex}`;

  const modeLabel =
    hud.controlMode === 'cursor'
      ? 'Cursor'
      : hud.controlMode === 'pad'
        ? 'Joystick'
        : hud.controlMode === 'buttons'
          ? 'Buttons'
          : 'Keyboard';

  const povLabel =
    hud.cameraPov === 'chase'
      ? 'Chase'
      : hud.cameraPov === 'hood'
        ? 'Cab'
        : hud.cameraPov === 'top'
          ? 'Top'
          : 'Iso';
  const viewLabel = isWalking ? (hud.walkPov === 'fpp' ? 'FPP' : 'TPP') : povLabel;
  const OnScreenControls = hud.controlMode === 'buttons' ? TouchButtons : TouchController;
  // The on-foot USE button names its action (TALK, ENTER...) and shows what's in reach above it.
  const useLabel = hud.nearbyPrompt
    ? USE_ACTION_LABELS[hud.nearbyPrompt.kind]
    : hud.canEnterTruck
      ? 'GET IN'
      : 'USE';
  const useHint = hud.nearbyPrompt?.label ?? (hud.canEnterTruck ? 'Climb In Truck' : null);

  const activeChore = hud.activeChores[0] ?? null;
  const activeCargo = isWalking ? hud.shuuCargo : hud.truckCargo;
  const showOnScreenControls = hud.controlMode === 'buttons' || hud.controlMode === 'pad';
  // "Get out" appears once the truck has actually stopped (the engine allows it below ~20 km/h).
  const truckStopped = isOw && !isWalking && hud.canExitTruck && hud.speedKmh <= 5;
  // On touch screens these prompts already have their own button (the labelled USE button on foot, Get in /
  // Get out, or the winch and refuel chips while driving), so the prompt chip would only repeat them.
  const promptOnOwnButton =
    isTouchDevice &&
    !!hud.nearbyPrompt &&
    (hud.nearbyPrompt.kind === 'truck' ||
      hud.nearbyPrompt.kind === 'winch_rescue' ||
      hud.nearbyPrompt.kind === 'fuel_pump' ||
      (isWalking && showOnScreenControls));
  const vitals = [
    { id: 'fuel', label: 'Fuel', pct: hud.fuelPct, low: hud.lowFuelWarning, icon: Fuel, color: 'text-[#38bdf8]', bar: 'bg-[#38bdf8]', lowBar: 'bg-[#ef4444]' },
    { id: 'warmth', label: 'Warmth', pct: hud.warmthPct, low: hud.coldWarning, icon: Flame, color: 'text-[#fb923c]', bar: 'bg-[#fb923c]', lowBar: 'bg-[#60a5fa]' },
    { id: 'hunger', label: 'Food', pct: hud.hungerPct, low: hud.hungerPct < 25, icon: Utensils, color: 'text-[#22c55e]', bar: 'bg-[#22c55e]', lowBar: 'bg-[#ef4444]' },
    { id: 'energy', label: 'Energy', pct: hud.energyPct, low: hud.energyPct < 25, icon: BatteryMedium, color: 'text-[#a78bfa]', bar: 'bg-[#a78bfa]', lowBar: 'bg-[#f59e0b]' },
  ];

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2 sm:p-5">
      {/* Subtle Center Aim Reticle when Walking in View Look Mode */}
      {isWalking &&
        hud.walkMouseLook &&
        !hud.bargain?.active &&
        !hud.noticeBoard?.active && (
          <div
            data-testid="walk-reticle"
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10 flex items-center justify-center"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-white/90 border-2 border-[#172638] shadow-sm" />
          </div>
        )}

      {/* Screen-Projected Villager Apology Speech Bubbles */}
      {hud.apology.active && (() => {
        const dx = hud.apology.driverScreenX;
        const dy = hud.apology.driverScreenY;
        const vx = hud.apology.villagerScreenX;
        const vy = hud.apology.villagerScreenY;
        const bothVisible = dx !== null && vx !== null && Math.abs(dx - vx) < 230;
        const driverOnLeft = dx !== null && vx !== null ? dx <= vx : true;

        return (
          <>
            {dx !== null && dy !== null && hud.apology.driverLine && (
              <div
                data-testid="driver-speech-bubble"
                style={{
                  left: bothVisible
                    ? driverOnLeft
                      ? `clamp(16px, ${dx - 195}px, calc(100vw - 210px))`
                      : `clamp(16px, ${dx + 14}px, calc(100vw - 210px))`
                    : `clamp(16px, ${dx - 95}px, calc(100vw - 210px))`,
                  top: `clamp(72px, ${dy - 22}px, calc(100vh - 96px))`,
                }}
                className="fixed -translate-y-full z-20 pointer-events-none w-[190px] bg-[#fffaf0] text-[#172638] border-2 border-[#172638] rounded-xl px-2.5 py-1.5 shadow-[0_4px_0_#172638]"
              >
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#d94436]">
                  Shuu
                </div>
                <div className="text-xs font-bold leading-snug">{hud.apology.driverLine}</div>
              </div>
            )}

            {vx !== null && vy !== null && hud.apology.villagerLine && (
              <div
                data-testid="villager-speech-bubble"
                style={{
                  left: bothVisible
                    ? !driverOnLeft
                      ? `clamp(16px, ${vx - 195}px, calc(100vw - 210px))`
                      : `clamp(16px, ${vx + 14}px, calc(100vw - 210px))`
                    : `clamp(16px, ${vx - 95}px, calc(100vw - 210px))`,
                  top: `clamp(72px, ${vy - 22}px, calc(100vh - 96px))`,
                }}
                className="fixed -translate-y-full z-20 pointer-events-none w-[190px] bg-[#fef3c7] text-[#172638] border-2 border-[#172638] rounded-xl px-2.5 py-1.5 shadow-[0_4px_0_#172638]"
              >
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#0f766e]">
                  {hud.apology.villagerName}
                </div>
                <div className="text-xs font-bold leading-snug">{hud.apology.villagerLine}</div>
              </div>
            )}
          </>
        );
      })()}

      {/* Top Perimeter Clusters */}
      <div className="flex items-start justify-between gap-1.5 sm:gap-3">
        {/* Top-Left: Location / Stats + Minimap (side by side on short landscape screens) */}
        <div className="flex flex-col short:flex-row items-start gap-1.5 sm:gap-2 min-w-0 shrink-0">
          {/* Minimized stats: clock (or timer) plus warning icons only */}
          {statsMinimized && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-stats-expand"
              aria-label="Show stats"
              onClick={(e) => {
                e.currentTarget.blur();
                toggleStatsMinimized();
              }}
              className="pointer-events-auto flex items-center gap-1 h-7 px-2 rounded-xl bg-[#172638]/92 border-2 border-[#344b66] text-[10px] font-bold text-[#dbeafe] tabular-nums cursor-pointer shrink-0 shadow-[0_4px_12px_rgba(14,24,38,0.35)]"
            >
              {isOw ? (
                <>
                  {hud.isNightShift ? (
                    <Moon className="w-3 h-3 text-[#fde68a] shrink-0" />
                  ) : (
                    <Sun className="w-3 h-3 text-[#fbbf24] shrink-0" />
                  )}
                  <span data-testid="hud-clock">{hud.clockLabel}</span>
                  {vitals
                    .filter((v) => v.low)
                    .map((v) => (
                      <v.icon key={v.id} className="w-3 h-3 text-[#f87171] shrink-0" />
                    ))}
                </>
              ) : (
                <>
                  <span className={timeLow ? 'text-[#ff7666]' : 'text-[#ffe08a]'}>
                    {isExplore ? 'FREE' : `${mins}:${secs}`}
                  </span>
                  <span className="text-white">
                    {isSurvival || isExplore ? hud.clearedCount : `${hud.clearedPct}%`}
                  </span>
                </>
              )}
              <ChevronDown className="w-3 h-3 text-[#9fc2e3] shrink-0" />
            </button>
          )}

          <div
            className={`pointer-events-auto w-[136px] sm:w-[210px] shrink-0 bg-[#172638]/92 text-[#f9f5eb] border-2 border-[#344b66] rounded-xl px-2 py-1 sm:px-3 sm:py-2 shadow-[0_4px_12px_rgba(14,24,38,0.35)] ${
              statsMinimized ? 'hidden' : ''
            }`}
          >
            {isOw ? (
              <>
                {/* Tap the header to minimize */}
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="hud-stats-minimize"
                  aria-label="Minimize stats"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    toggleStatsMinimized();
                  }}
                  className="w-full flex items-center justify-between gap-1 cursor-pointer"
                >
                  <span
                    data-testid="hud-location-label"
                    className="text-[10px] sm:text-xs font-bold text-[#9fc2e3] truncate"
                  >
                    {hud.isInsideBuilding && hud.currentBuildingName
                      ? hud.currentBuildingName
                      : hud.currentLocationLabel}
                  </span>
                  <ChevronUp className="w-3.5 h-3.5 text-[#9fc2e3] shrink-0" />
                </button>

                {/* Day/Night Clock + Lights */}
                <div className="mt-0.5 flex items-center justify-between gap-1 text-[10px] font-bold">
                  <div className="flex items-center gap-1 min-w-0 text-[#dbeafe]">
                    {hud.isNightShift ? (
                      <Moon className="w-3 h-3 text-[#fde68a] shrink-0" />
                    ) : (
                      <Sun className="w-3 h-3 text-[#fbbf24] shrink-0" />
                    )}
                    <span data-testid="hud-clock" className="tabular-nums truncate">
                      {hud.clockLabel}
                    </span>
                  </div>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="hud-lights-btn"
                    aria-label={hud.headlightsOn ? 'Turn headlights off' : 'Turn headlights on'}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleHeadlights();
                    }}
                    className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded border text-[9px] font-extrabold cursor-pointer shrink-0 ${
                      hud.headlightsOn
                        ? 'bg-[#fde047] text-[#172638] border-[#fef9c3]'
                        : 'bg-[#223750] text-[#9fc2e3] border-[#3d5775]'
                    }`}
                  >
                    <Lightbulb className="w-2.5 h-2.5" />
                    {!isTouchDevice && <span>{keyHint('L').trim()}</span>}
                  </button>
                </div>

                {/* Fuel · Warmth · Food · Energy as small bars (numbers on bigger screens) */}
                <div className="mt-1 grid grid-cols-2 gap-x-2 gap-y-1">
                  {vitals.map((v) => (
                    <div
                      key={v.id}
                      data-testid={`hud-${v.id}-pct`}
                      title={`${v.label} ${Math.round(v.pct)}%`}
                      className="flex items-center gap-1"
                    >
                      <v.icon className={`w-2.5 h-2.5 shrink-0 ${v.color}`} />
                      <div className="flex-1 h-1.5 rounded-full bg-[#0e1926] overflow-hidden border border-[#2a3f57]">
                        <div
                          className={`h-full ${v.low ? v.lowBar : v.bar}`}
                          style={{ width: `${Math.max(0, Math.min(100, v.pct))}%` }}
                        />
                      </div>
                      <span className="hidden sm:inline text-[9px] font-extrabold tabular-nums text-[#cbd5e1]">
                        {Math.round(v.pct)}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between gap-1.5 sm:gap-3">
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="hud-stats-minimize"
                    aria-label="Minimize stats"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      toggleStatsMinimized();
                    }}
                    className="flex items-center gap-1 sm:gap-2 min-w-0 cursor-pointer"
                  >
                    <SnowPlowIcon className="w-3.5 h-3.5 sm:w-5 sm:h-5 shrink-0" />
                    <span className="sm:hidden text-[10px] font-bold uppercase tracking-wide text-[#9fc2e3] truncate">
                      {isExplore
                        ? 'Free'
                        : isSurvival
                          ? `Wave ${hud.survivalWave}`
                          : `Lv ${hud.level}`}
                    </span>
                    <span className="hidden sm:inline text-[11px] font-bold uppercase tracking-wider text-[#9fc2e3] truncate">
                      {isExplore
                        ? `Free Play · ${hud.levelName}`
                        : isSurvival
                          ? `Endless · Wave ${hud.survivalWave}`
                          : `Level ${hud.level} · ${hud.levelName}`}
                    </span>
                    <ChevronUp className="w-3.5 h-3.5 text-[#9fc2e3] shrink-0" />
                  </button>
                  {isExplore ? (
                    <span
                      data-testid="hud-timer"
                      className="font-display text-[11px] sm:text-sm font-bold tracking-wider text-[#7dd3fc] shrink-0"
                    >
                      FREE
                    </span>
                  ) : (
                    <span
                      data-testid="hud-timer"
                      className={`font-display text-sm sm:text-lg font-bold tabular-nums shrink-0 ${
                        timeLow ? 'text-[#ff7666]' : 'text-[#ffe08a]'
                      }`}
                    >
                      {mins}:{secs}
                    </span>
                  )}
                </div>

                <div className="mt-0.5 sm:mt-1 flex items-baseline justify-between gap-1.5 sm:gap-2">
                  <div className="flex items-baseline gap-1">
                    <span
                      data-testid="hud-cleared"
                      className="font-display text-lg sm:text-3xl font-bold leading-none tabular-nums text-[#ffffff]"
                    >
                      {isSurvival || isExplore ? hud.clearedCount : `${hud.clearedPct}%`}
                    </span>
                    <span className="text-[10px] sm:text-xs font-semibold text-[#a8c2dc] tabular-nums">
                      {isSurvival || isExplore ? 'spots' : `/ ${hud.targetPct}%`}
                    </span>
                  </div>
                  <span className="text-[10px] sm:text-xs font-bold text-[#ffd470] tabular-nums shrink-0">
                    {hud.score}
                    <span className="hidden sm:inline"> pts</span>
                  </span>
                </div>

                {hud.rivalEnabled && (
                  <div
                    data-testid="rival-hud"
                    className="mt-1 flex items-center justify-between text-[10px] font-bold text-[#5eead4] tabular-nums"
                  >
                    <span>Rival Plow</span>
                    <span>{hud.rivalPct}%</span>
                  </div>
                )}

                <div className="mt-1.5 sm:mt-2 h-1.5 sm:h-2 w-full rounded-full bg-[#0e1926] overflow-hidden border border-[#2a3f57]">
                  <div
                    className={`h-full transition-[width] duration-150 ${
                      isExplore
                        ? 'bg-[#38bdf8]'
                        : isSurvival
                          ? 'bg-[#a78bfa]'
                          : 'bg-[#5ec8f2]'
                    }`}
                    style={{ width: `${isSurvival || isExplore ? 100 : clearRatio}%` }}
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex items-start gap-2">
            <TownMinimap
              minimap={hud.minimap}
              cameraYawIndex={hud.cameraYawIndex}
              townId={hud.level}
              gameMode={hud.gameMode}
              minimized={minimapMinimized}
              onToggleMinimized={toggleMinimapMinimized}
            />

            {/* Classic SOS missions only; open-world chores show in the direction pill */}
            {!isOw && hud.activeMission && (
              <div
                data-testid="mission-banner"
                className="pointer-events-auto sm:hidden bg-[#172638]/92 border-2 border-[#fbbf24] rounded-xl px-2 py-1.5 max-w-[120px] shadow-[0_4px_12px_rgba(14,24,38,0.35)]"
              >
                <div className="text-[9px] font-extrabold uppercase tracking-wider text-[#fbbf24]">
                  {isOw ? 'Chore' : 'SOS Mission'}
                </div>
                <div className="text-[11px] font-bold text-white leading-tight truncate">
                  {hud.activeMission.title}
                </div>
                <div className="mt-1 h-1.5 w-full rounded-full bg-[#0e1926] overflow-hidden">
                  <div
                    className="h-full bg-[#fbbf24]"
                    style={{ width: `${hud.activeMission.progressPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Top-Center (desktop): Manual GPS Compass, Active Chore, Signposts & Toasts */}
        <div
          className={`${isTouchDevice ? 'hidden' : 'hidden lg:flex'} flex-col items-center gap-1.5 min-w-0 flex-1 max-w-md`}
        >
          {isOw && hud.gpsRoute && (
            <div
              data-testid="gps-compass-bar"
              className="pointer-events-auto bg-[#172638]/94 border-2 border-[#38bdf8] rounded-xl px-3.5 py-1.5 flex items-center gap-3 shadow-[0_4px_14px_rgba(14,24,38,0.4)]"
            >
              <Compass
                className="w-4 h-4 text-[#38bdf8] shrink-0"
                style={{ transform: `rotate(${hud.gpsRoute.bearingDeg}deg)` }}
              />
              <div className="text-xs font-bold text-white">
                <span className="text-[#7dd3fc]">GPS → {hud.gpsRoute.targetTownName}</span>
                <span className="mx-1.5 text-[#64748b]">·</span>
                <span className="tabular-nums text-[#ffd470]">{hud.gpsRoute.distanceM}m</span>
              </div>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onClearGps();
                }}
                className="text-[10px] font-extrabold text-[#9fc2e3] hover:text-white px-1.5 py-0.5 rounded bg-[#223750] cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}

          {isOw && hud.activeContract && (
            <div
              data-testid="active-contract-card"
              className="pointer-events-auto bg-[#172638]/95 border-2 border-[#38bdf8] rounded-xl px-3.5 py-1.5 flex items-center gap-2.5 shadow-[0_4px_14px_rgba(14,24,38,0.45)]"
            >
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#38bdf8] text-[#082032] shrink-0">
                Contract
              </span>
              <div className="text-xs font-bold text-white min-w-0">
                <span className="truncate">{hud.activeContract.title}</span>
                <span className="text-[#7dd3fc] ml-1.5">
                  {hud.activeContract.kind === 'storm_plow'
                    ? `${hud.activeContract.snowDone}/${hud.activeContract.snowRequired}`
                    : hud.activeContract.stops[hud.activeContract.currentStopIdx]?.label ?? ''}
                </span>
              </div>
              <span className="text-xs font-extrabold text-[#fde047] tabular-nums shrink-0">
                {Math.floor(hud.activeContract.timeRemainingSec / 60)}:
                {String(Math.floor(hud.activeContract.timeRemainingSec % 60)).padStart(2, '0')}
              </span>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onAbandonContract();
                }}
                className="text-[10px] font-extrabold text-[#fca5a5] hover:text-white px-1.5 py-0.5 rounded bg-[#223750] cursor-pointer shrink-0"
              >
                Cancel
              </button>
            </div>
          )}

          {isOw && hud.taskGuide && (
            <div
              data-testid="task-direction-hud"
              className={`pointer-events-auto bg-[#172638]/95 border-2 rounded-xl px-3 py-1.5 flex items-center gap-2.5 shadow-[0_4px_14px_rgba(14,24,38,0.45)] ${
                hud.taskGuide.phase === 'deliver'
                  ? 'border-[#22c55e]'
                  : hud.taskGuide.phase === 'contract'
                    ? 'border-[#38bdf8]'
                    : 'border-[#fbbf24]'
              }`}
            >
              <div
                aria-hidden="true"
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border border-[#0f1b29] ${
                  hud.taskGuide.phase === 'deliver'
                    ? 'bg-[#22c55e] text-[#052e16]'
                    : hud.taskGuide.phase === 'contract'
                      ? 'bg-[#38bdf8] text-[#082032]'
                      : 'bg-[#fbbf24] text-[#172638]'
                }`}
              >
                <ArrowUp
                  className="w-4 h-4 stroke-[2.75]"
                  style={{ transform: `rotate(${hud.taskGuide.screenArrowDeg}deg)` }}
                />
              </div>
              <div className="text-xs font-bold text-white min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.2 rounded ${
                      hud.taskGuide.phase === 'deliver'
                        ? 'bg-[#22c55e] text-[#052e16]'
                        : hud.taskGuide.phase === 'contract'
                          ? 'bg-[#38bdf8] text-[#082032]'
                          : 'bg-[#fbbf24] text-[#172638]'
                    }`}
                  >
                    {hud.taskGuide.phase === 'pickup'
                      ? 'Pick Up'
                      : hud.taskGuide.phase === 'deliver'
                        ? 'Deliver'
                        : hud.taskGuide.phase === 'clear_snow'
                          ? 'Clear'
                          : 'Contract'}
                  </span>
                  <span className="truncate">{hud.taskGuide.targetLabel}</span>
                </div>
                <div className="text-[11px] font-semibold text-[#cbd5e1] tabular-nums">
                  Follow arrow · {hud.taskGuide.distanceM}m {hud.taskGuide.cardinal}
                </div>
              </div>
              <button
                type="button"
                tabIndex={-1}
                data-testid="task-map-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenMap();
                }}
                className="flex items-center gap-1 text-[11px] font-extrabold text-[#082032] bg-[#7dd3fc] hover:bg-[#38bdf8] px-2 py-1 rounded-lg border border-[#172638] cursor-pointer shrink-0"
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>Map</span>
              </button>
            </div>
          )}

          {isOw && activeChore && (
            <div
              data-testid="active-chore-card"
              className="bg-[#172638]/94 border border-[#344b66] rounded-xl px-3 py-1 flex items-center gap-2.5 text-xs font-bold text-[#e2eef8]"
            >
              <span>{activeChore.title}</span>
              <span className="text-[#ffd470] tabular-nums">({activeChore.agreedPay}c)</span>
              {activeChore.kind === 'snow_clear' && (
                <span className="text-[11px] font-bold text-[#7dd3fc] tabular-nums">
                  {activeChore.snowClearedDone}/{activeChore.snowClearRequired}
                </span>
              )}
            </div>
          )}

          {isOw && hud.nearbySignpost && (
            <div
              data-testid="signpost-banner"
              className="bg-[#23374f]/94 border border-[#d9a84e] rounded-xl px-3 py-1 flex items-center gap-2 text-xs font-bold text-[#fef3c7]"
            >
              <Signpost className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" />
              <span>{hud.nearbySignpost}</span>
            </div>
          )}

          {hud.apology.active && (
            <div
              data-testid="apology-banner"
              className="pointer-events-auto bg-[#172638]/95 border-2 border-[#f4b23c] rounded-xl px-4 py-1.5 flex items-center gap-3 shadow-[0_4px_14px_rgba(14,24,38,0.45)]"
            >
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#f4b23c]">
                Polite Stop
              </span>
              <span className="font-display text-sm font-bold text-white">
                Apologizing to {hud.apology.villagerName}
              </span>
              {(hud.apology.phase === 'forgiven' || hud.apology.phase === 'returning') && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSkipApology();
                  }}
                  className="px-2 py-0.5 rounded-md bg-[#f4b23c] text-[#172638] text-[11px] font-extrabold cursor-pointer"
                >
                  Hop Back In [Space]
                </button>
              )}
            </div>
          )}

          {!isOw && hud.activeMission && (
            <div
              data-testid="mission-banner-desktop"
              className="bg-[#172638]/94 border-2 border-[#fbbf24] rounded-xl px-4 py-1.5 flex items-center gap-3 shadow-[0_4px_14px_rgba(14,24,38,0.4)]"
            >
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#fbbf24]">
                SOS
              </span>
              <span className="font-display text-sm font-bold text-white">
                {hud.activeMission.title}
              </span>
              <div className="w-20 h-2 rounded-full bg-[#0e1926] overflow-hidden border border-[#2a3f57]">
                <div
                  className="h-full bg-[#fbbf24]"
                  style={{ width: `${hud.activeMission.progressPct}%` }}
                />
              </div>
              <span className="text-xs font-bold text-[#ffd470] tabular-nums">
                {hud.activeMission.progressPct}%
              </span>
            </div>
          )}

          {hud.comboPoints > 0 ? (
            <div className="bg-[#172638]/92 border-2 border-[#f4b23c] rounded-xl px-4 py-2 text-center shadow-[0_4px_14px_rgba(14,24,38,0.4)]">
              <div className="flex items-center justify-center gap-2">
                <span className="font-display text-xl font-bold text-[#ffd266] tabular-nums">
                  {hud.comboMultiplier}x
                </span>
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#fff5dc]">
                  {hud.isDriftCombo ? 'Drift Plow' : `${hud.debrisLabel} Streak`}
                </span>
                <span className="font-display text-xl font-bold text-[#7ce0ff] tabular-nums">
                  +{hud.comboPoints}
                </span>
              </div>
              <div className="mt-1 h-1.5 w-36 rounded-full bg-[#0e1926] overflow-hidden">
                <div
                  className="h-full bg-[#f4b23c]"
                  style={{ width: `${hud.comboTimerPct}%` }}
                />
              </div>
            </div>
          ) : hud.bankedToast ? (
            <div className="bg-[#234b3b]/95 border-2 border-[#6ee7b7] rounded-xl px-4 py-1.5 font-display text-lg font-bold text-[#ecfdf5] tabular-nums">
              {hud.bankedToast}
            </div>
          ) : null}

          {hud.pickupToast && (
            <div className="bg-[#2a3c54]/95 border-2 border-[#ffd166] rounded-xl px-4 py-1 font-display text-sm font-bold text-[#fff3cc] tabular-nums">
              {hud.pickupToast}
            </div>
          )}
        </div>

        {/* Top-Right: Coins, Map, Weather, Garage, Settings, Home & Pause (wraps on narrow phones) */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1 sm:gap-2 min-w-0">
          <div className="bg-[#172638]/92 border-2 border-[#344b66] rounded-xl px-1.5 py-1 sm:px-3 sm:py-2 flex items-center gap-1 sm:gap-2 shadow-[0_4px_12px_rgba(14,24,38,0.35)]">
            <SnowCoinIcon className="w-3.5 h-3.5 sm:w-5 sm:h-5 shrink-0" />
            <span
              data-testid="hud-coins"
              className="font-display text-xs sm:text-xl font-bold leading-none text-[#ffd978] tabular-nums"
            >
              {hud.coins}
            </span>
          </div>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-map-btn"
            aria-label="Open World Map"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMap();
            }}
            className="flex items-center justify-center gap-1.5 w-7 h-7 sm:w-auto sm:h-10 sm:px-3 rounded-xl bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#082032] border-2 border-[#172638] text-xs font-bold shadow-[0_3px_0_#132030] cursor-pointer"
          >
            <MapIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="hidden sm:inline">Map</span>
          </button>

          {/* One View button: cycles truck cameras (Chase → Cab → Top → Iso) or TPP / FPP on foot */}
          <button
            type="button"
            tabIndex={-1}
            data-testid={isWalking ? 'walk-pov-btn' : 'camera-pov-btn'}
            aria-label={`Change view (now ${viewLabel})`}
            onClick={(e) => {
              e.currentTarget.blur();
              if (isWalking) {
                onToggleWalkPov();
              } else {
                onCycleCameraPov();
              }
            }}
            className="flex items-center justify-center gap-1 h-7 px-1.5 sm:h-10 sm:px-3 rounded-xl bg-[#172638]/92 hover:bg-[#243952] text-[#f5efe2] border-2 border-[#38bdf8] text-[11px] sm:text-xs font-bold shadow-[0_3px_0_#132030] cursor-pointer"
          >
            <SwitchCamera className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-[#7dd3fc]" />
            {!isTouchDevice && (
              <span>
                {viewLabel}
                <span className="text-[#9fc2e3]">{keyHint('X')}</span>
              </span>
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={`Switch weather (${hud.weatherLabel})`}
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleWeather();
            }}
            className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#172638]/92 hover:bg-[#243952] text-[#f5efe2] border-2 border-[#344b66] text-xs font-bold cursor-pointer"
          >
            <WeatherIcon weather={hud.weather} className="w-4 h-4" />
            <span>{hud.weatherLabel}</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="garage-shop-btn"
            aria-label="Open Garage"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenShop();
            }}
            className={`flex items-center justify-center w-7 h-7 sm:w-auto sm:h-auto font-display font-bold sm:text-base sm:px-3.5 sm:py-2 rounded-xl border-2 transition-colors cursor-pointer shadow-[0_3px_0_#132030] ${
              hud.nearGarage || anyUpgradeAffordable
                ? 'bg-[#f4b23c] hover:bg-[#e5a22b] text-[#172638] border-[#172638]'
                : 'bg-[#21354d]/95 hover:bg-[#2a425e] text-[#f9f5eb] border-[#3d5775]'
            }`}
          >
            <Wrench className="sm:hidden w-3.5 h-3.5" />
            <span className="hidden sm:inline">Garage{keyHint('B')}</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-settings-btn"
            aria-label="Open Settings"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            className="flex items-center gap-1.5 w-7 h-7 sm:w-auto sm:h-10 sm:px-3 rounded-xl bg-[#172638]/92 hover:bg-[#243952] text-[#f5efe2] border-2 border-[#344b66] justify-center text-xs font-bold cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="hidden sm:inline">Settings</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-home-btn"
            aria-label="Back to Home"
            onClick={(e) => {
              e.currentTarget.blur();
              onBackToHome();
            }}
            className="w-7 h-7 sm:w-10 sm:h-10 rounded-xl bg-[#172638]/92 hover:bg-[#243952] text-[#f5efe2] border-2 border-[#344b66] flex items-center justify-center cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="hidden sm:flex w-10 h-10 rounded-xl bg-[#172638]/92 hover:bg-[#243952] text-[#f5efe2] border-2 border-[#344b66] items-center justify-center cursor-pointer"
          >
            <MuteIcon muted={hud.muted} />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause game"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-7 h-7 sm:w-10 sm:h-10 rounded-xl bg-[#172638]/92 hover:bg-[#243952] text-[#f5efe2] border-2 border-[#344b66] flex items-center justify-center cursor-pointer"
          >
            <PauseIcon />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Restart town"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="hidden sm:flex w-10 h-10 rounded-xl bg-[#172638]/92 hover:bg-[#243952] text-[#f5efe2] border-2 border-[#344b66] items-center justify-center cursor-pointer"
          >
            <ResetIcon />
          </button>
        </div>
      </div>

      {/* Phones & tablets: one small direction pill and a one-line message, pinned top-centre so the
          middle of the screen stays clear (the detailed cards above are for desktop screens) */}
      {(hud.apology.active || hud.pickupToast || (isOw && (hud.gpsRoute || hud.taskGuide))) && (
        <div
          className={`fixed top-2 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1 max-w-[34vw] pointer-events-none ${
            isTouchDevice ? '' : 'lg:hidden'
          }`}
        >
          {isOw && (hud.taskGuide || hud.gpsRoute) && (
            <div
              data-testid="hud-direction-pill"
              className="bg-[#172638]/90 border border-[#344b66] rounded-full px-2 py-0.5 flex items-center gap-1.5 text-[10px] font-bold text-white max-w-full"
            >
              {hud.taskGuide ? (
                <ArrowUp
                  className="w-3.5 h-3.5 stroke-[2.75] text-[#fbbf24] shrink-0"
                  style={{ transform: `rotate(${hud.taskGuide.screenArrowDeg}deg)` }}
                />
              ) : (
                <Compass
                  className="w-3.5 h-3.5 text-[#38bdf8] shrink-0"
                  style={{ transform: `rotate(${hud.gpsRoute!.bearingDeg}deg)` }}
                />
              )}
              <span className="text-[#ffd470] tabular-nums shrink-0">
                {hud.taskGuide ? hud.taskGuide.distanceM : hud.gpsRoute!.distanceM}m
              </span>
              <span className="truncate">
                {hud.taskGuide ? hud.taskGuide.targetLabel : hud.gpsRoute!.targetTownName}
              </span>
              {hud.activeContract && (
                <span className="text-[#fde047] tabular-nums shrink-0">
                  {Math.floor(hud.activeContract.timeRemainingSec / 60)}:
                  {String(Math.floor(hud.activeContract.timeRemainingSec % 60)).padStart(2, '0')}
                </span>
              )}
            </div>
          )}
          {hud.apology.active &&
            (hud.apology.phase === 'forgiven' || hud.apology.phase === 'returning') && (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSkipApology();
                }}
                className="pointer-events-auto px-3 py-1 rounded-full bg-[#f4b23c] text-[#172638] border border-[#172638] text-[11px] font-extrabold cursor-pointer"
              >
                Continue
              </button>
            )}
          {hud.pickupToast && !hud.apology.active && (
            <div className="bg-[#2a3c54]/90 border border-[#ffd166] rounded-full px-2.5 py-0.5 text-[10px] font-bold text-[#fff3cc] tabular-nums truncate max-w-full">
              {hud.pickupToast}
            </div>
          )}
        </div>
      )}

      {/* On-Screen Controls: arrow buttons (default on phones) or the joystick pad */}
      {(hud.controlMode === 'buttons' || hud.controlMode === 'pad') && (
        <OnScreenControls
          mode={isWalking ? 'walking' : 'driving'}
          pulseCooldownPct={hud.pulseCooldownPct}
          interactReady={Boolean(hud.nearbyPrompt || hud.nearbySignpost) || hud.canEnterTruck}
          useLabel={useLabel}
          useHint={useHint}
          staminaPct={hud.boostPct}
          staminaWinded={hud.staminaWinded}
          sprintCold={hud.warmthPct < 20}
          onTouchInput={onTouchInput}
          onTriggerPulse={onTriggerPulse}
          onWalkJump={onWalkJump}
          onInteract={onInteractContext}
        />
      )}

      {/* Bottom Dock + contextual action buttons (short labels on touch screens, key hints on desktop) */}
      <div className="flex flex-col items-center gap-1.5">
        {isOw && hud.winch && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="winch-tow-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleWinchTow();
            }}
            className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-[#082032] border-2 border-[#172638] shadow-[0_3px_0_#172638] text-[11px] sm:text-xs font-extrabold cursor-pointer max-w-[40vw]"
          >
            <Link2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {isTouchDevice
                ? hud.winch.attached
                  ? `Towing ${Math.round(hud.winch.progressPct)}%`
                  : 'Hook winch'
                : hud.winch.attached
                  ? `Towing ${hud.winch.targetTitle} · ${Math.round(hud.winch.progressPct)}% [U]`
                  : `Hook Winch: ${hud.winch.targetTitle} (${hud.winch.distanceM.toFixed(1)}m) [U]`}
            </span>
          </button>
        )}

        {isOw && hud.nearCafeChef && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="cafe-warmup-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onWarmupCafe();
            }}
            className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl bg-[#fde68a] hover:bg-[#fcd34d] text-[#172638] border-2 border-[#172638] shadow-[0_3px_0_#172638] text-[11px] sm:text-xs font-extrabold cursor-pointer max-w-[40vw]"
          >
            <Flame className="w-3.5 h-3.5 text-[#d97706] shrink-0" />
            <span className="truncate">
              {isTouchDevice
                ? `Warm up${hud.perks.freeCafeWarmup ? '' : ' · 10c'}`
                : `Cocoa & Hearth (+40% Warmth) · ${hud.perks.freeCafeWarmup ? 'FREE' : '10c'} [H]`}
            </span>
          </button>
        )}

        {isOw && hud.nearGarage && hud.fuelPct < 98 && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="quick-refuel-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onRefuelGarage();
            }}
            className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1 sm:px-3 rounded-xl bg-[#d1fae5] hover:bg-[#a7f3d0] text-[#064e3b] border-2 border-[#172638] text-[11px] sm:text-xs font-extrabold cursor-pointer"
          >
            <Fuel className="w-3.5 h-3.5 shrink-0" />
            <span>
              {`${isTouchDevice ? 'Refuel' : 'Top Up Diesel'} (${getGarageRefuelCost(hud.fuelPct, hud.perks.discountPct)}c)${keyHint('R')}`}
            </span>
          </button>
        )}

        {isOw && hud.nearbyPrompt && !promptOnOwnButton && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="interact-prompt-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onInteractContext();
            }}
            className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl bg-[#fffaf0] hover:bg-[#fef3c7] text-[#172638] border-2 border-[#172638] shadow-[0_3px_0_#172638] text-xs font-bold cursor-pointer max-w-[40vw] sm:max-w-[calc(100vw-24px)]"
          >
            {isTouchDevice ? (
              <Hand className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <span className="px-1.5 py-0.5 rounded bg-[#172638] text-[#ffd470] font-extrabold text-[11px] shrink-0">
                [{hud.nearbyPrompt.actionHint}]
              </span>
            )}
            <span className="font-display text-xs sm:text-sm font-bold truncate">
              {hud.nearbyPrompt.label}
            </span>
            {hud.nearbyPrompt.sublabel && !isTouchDevice && (
              <span className="hidden sm:inline text-[11px] text-[#4d6278] truncate">
                · {hud.nearbyPrompt.sublabel}
              </span>
            )}
          </button>
        )}

        {isTouchDevice && truckStopped && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="get-out-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleExitEnterTruck();
            }}
            className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052e16] border-2 border-[#172638] shadow-[0_3px_0_#172638] text-xs font-extrabold cursor-pointer"
          >
            <Footprints className="w-4 h-4 shrink-0" />
            <span>Get out</span>
          </button>
        )}

        {/* With the on-screen buttons, USE already reads GET IN next to the truck */}
        {isTouchDevice && isWalking && hud.canEnterTruck && !hud.isInsideBuilding && !showOnScreenControls && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="get-in-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleExitEnterTruck();
            }}
            className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#f4b23c] hover:bg-[#e5a22b] text-[#172638] border-2 border-[#172638] shadow-[0_3px_0_#172638] text-xs font-extrabold cursor-pointer"
          >
            <Truck className="w-4 h-4 shrink-0" />
            <span>Get in</span>
          </button>
        )}

        {isTouchDevice && isWalking && hud.isInsideBuilding && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="exit-building-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleExitEnterTruck();
            }}
            className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white border-2 border-[#172638] shadow-[0_3px_0_#172638] text-xs font-extrabold cursor-pointer"
          >
            <DoorOpen className="w-4 h-4 shrink-0" />
            <span>Exit</span>
          </button>
        )}

        <div className="flex flex-col items-center">
          <div className="flex items-end gap-1.5">
            {!isWalking && (
              <>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={`${gadgetSpec.name}${gadgetActive ? ' (on)' : ''}`}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onActivateGadget();
                  }}
                  className={`sm:hidden pointer-events-auto relative overflow-hidden flex items-center justify-center px-3 py-1 rounded-t-lg border border-b-0 cursor-pointer ${
                    gadgetActive
                      ? 'bg-[#a78bfa] text-[#172638] border-[#ede9fe]'
                      : gadgetReady
                        ? 'bg-[#38bdf8] text-[#082032] border-[#e0f2fe]'
                        : 'bg-[#172638]/90 text-[#94a3b8] border-[#344b66]'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Horn pulse"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onTriggerPulse();
                  }}
                  className={`sm:hidden pointer-events-auto relative overflow-hidden flex items-center justify-center px-3 py-1 rounded-t-lg border border-b-0 cursor-pointer ${
                    pulseReady
                      ? 'bg-[#f4b23c] text-[#172638] border-[#fff3d6]'
                      : 'bg-[#172638]/90 text-[#94a3b8] border-[#344b66]'
                  }`}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            <button
              type="button"
              tabIndex={-1}
              aria-label={dockCollapsed ? 'Show controls bar' : 'Hide controls bar'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleDockCollapsed();
              }}
              className="pointer-events-auto px-3 py-0.5 rounded-t-lg bg-[#172638]/90 text-[#c5d7ea] hover:text-white border border-b-0 border-[#344b66] text-[11px] font-bold tracking-wide cursor-pointer"
            >
              {isTouchDevice ? (
                dockCollapsed ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )
              ) : dockCollapsed ? (
                '▴ HUD'
              ) : (
                '▾ Hide'
              )}
            </button>
          </div>

          {!dockCollapsed && (
            <div className="pointer-events-auto bg-[#172638]/92 text-[#f9f5eb] border-2 border-[#344b66] rounded-xl px-1.5 py-1 sm:px-3.5 sm:py-2 flex items-center justify-center gap-1 sm:gap-2.5 shadow-[0_4px_14px_rgba(14,24,38,0.4)] max-w-[calc(100vw-16px)] sm:max-w-full overflow-hidden">
              {isWalking ? (
                <>
                  {/* Shuu On-Foot Telemetry & Controls */}
                  <div className="flex items-center gap-1.5 shrink-0 px-1">
                    <Footprints className="w-4 h-4 text-[#34d399]" />
                    {!isTouchDevice && (
                      <>
                        <span
                          data-testid="hud-speed"
                          className="font-display text-sm sm:text-lg font-bold tabular-nums text-white"
                        >
                          {hud.speedKmh}
                        </span>
                        <span className="hidden sm:inline text-[10px] font-bold uppercase text-[#9fc2e3]">
                          km/h
                        </span>
                      </>
                    )}
                  </div>

                  {/* Phones with the on-screen buttons show stamina inside the SPRINT button instead */}
                  {!(isTouchDevice && showOnScreenControls) && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-wider text-[#6ee7b7]">
                        Stamina
                      </span>
                      <div className="w-10 sm:w-16 h-2 rounded-full bg-[#0e1926] overflow-hidden border border-[#2a3f57]">
                        <div
                          className={`h-full ${hud.staminaWinded ? 'bg-[#f59e0b]' : 'bg-[#34d399]'}`}
                          style={{ width: `${hud.boostPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {activeCargo && (
                    <span
                      title={activeCargo}
                      className="flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-lg bg-[#f4b23c] text-[#172638] text-[10px] sm:text-xs font-extrabold uppercase shrink-0"
                    >
                      <Package className="w-3 h-3" />
                      {!isTouchDevice && <span>{activeCargo}</span>}
                    </span>
                  )}

                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="walk-look-mode-btn"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleWalkMouseLook();
                    }}
                    className={`${isTouchDevice ? 'hidden' : 'flex'} items-center gap-1 px-1.5 sm:px-2.5 py-1 rounded-lg border text-[10px] sm:text-[11px] font-bold cursor-pointer shrink-0 transition-colors ${
                      hud.walkMouseLook
                        ? 'bg-[#fde047] hover:bg-[#facc15] text-[#172638] border-[#fef9c3]'
                        : 'bg-[#21354d] hover:bg-[#2a425e] text-[#e2e8f0] border-[#475569]'
                    }`}
                  >
                    {hud.walkMouseLook ? (
                      <Crosshair className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    ) : (
                      <MousePointer className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    )}
                    <span className="sm:hidden">{hud.walkMouseLook ? 'View' : 'Cursor'}</span>
                    <span className="hidden sm:inline">
                      {hud.walkMouseLook ? 'View Look [C]' : 'Cursor [C]'}
                    </span>
                  </button>

                  {/* The on-screen button pad already has JUMP */}
                  {!(isTouchDevice && showOnScreenControls) && (
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="walk-jump-btn"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onWalkJump();
                      }}
                      className="flex items-center gap-1 px-1.5 sm:px-2.5 py-1 rounded-lg border text-[10px] sm:text-[11px] font-bold cursor-pointer bg-[#34d399] hover:bg-[#10b981] text-[#052e16] border-[#d1fae5] shrink-0"
                    >
                      <ArrowUp className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      <span>Jump{keyHint('Space')}</span>
                    </button>
                  )}

                  {/* Touch screens use the Get in / Exit buttons above the dock instead */}
                  {!isTouchDevice && (
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="enter-truck-btn"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onToggleExitEnterTruck();
                      }}
                      className="flex items-center gap-1 px-1.5 sm:px-2.5 py-1 rounded-lg border text-[10px] sm:text-[11px] font-bold cursor-pointer bg-[#f4b23c] hover:bg-[#e5a22b] text-[#172638] border-[#fff3d6] shrink-0"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span className="sm:hidden">{hud.isInsideBuilding ? 'Exit' : 'Truck'}</span>
                      <span className="hidden sm:inline">
                        {hud.isInsideBuilding ? 'Exit Building' : 'Climb In [E]'}
                      </span>
                    </button>
                  )}
                </>
              ) : (
                <>
                  {/* Truck Driving Dock */}
                  <div className="flex items-center gap-1.5 shrink-0 px-0.5">
                    <span
                      data-testid="hud-gear-badge"
                      className={`px-1.5 py-0.5 rounded text-[10px] sm:text-xs font-extrabold tabular-nums border ${
                        hud.gearIndex < 0
                          ? 'bg-[#a855f7] text-white border-[#e9d5ff]'
                          : hud.gearIndex >= 4
                            ? 'bg-[#d94436] text-white border-[#fecaca]'
                            : hud.gearIndex >= 2
                              ? 'bg-[#f4b23c] text-[#172638] border-[#fef08a]'
                              : 'bg-[#223750] text-[#7dd3fc] border-[#3d5775]'
                      }`}
                    >
                      {autoGearLabel}
                    </span>
                    <div className="flex items-baseline gap-0.5 sm:gap-1">
                      <span
                        data-testid="hud-speed"
                        className="font-display text-sm sm:text-lg font-bold tabular-nums text-white"
                      >
                        {hud.speedKmh}
                      </span>
                      <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-wider text-[#9fc2e3]">
                        km/h
                      </span>
                    </div>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="hud-speed-limit-btn"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onCycleSpeedLimit();
                      }}
                      className={`hidden sm:inline-flex px-1.5 py-0.5 rounded-md border-2 text-[9px] sm:text-[10px] font-extrabold tracking-tight tabular-nums cursor-pointer transition-colors ${
                        hud.speedLimitKmh === null
                          ? 'bg-[#223750] hover:bg-[#2d4868] text-[#9fc2e3] border-[#4b6787]'
                          : hud.speedKmh >= hud.speedLimitKmh - 2
                            ? 'bg-[#fef3c7] text-[#92400e] border-[#f59e0b]'
                            : 'bg-[#fffaf0] hover:bg-[#fef3c7] text-[#172638] border-[#d94436]'
                      }`}
                    >
                      {hud.speedLimitKmh !== null ? `MAX ${hud.speedLimitKmh}` : 'NO MAX'}
                    </button>
                  </div>

                  {activeCargo && (
                    <span className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#f4b23c] text-[#172638] text-[10px] font-extrabold uppercase shrink-0">
                      <Package className="w-3 h-3" />
                      <span>{activeCargo}</span>
                    </span>
                  )}

                  <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#7ce0ff]">
                      {hud.frenzyActive ? 'Frenzy!' : 'Boost'}
                    </span>
                    <div className="w-14 h-2 rounded-full bg-[#0e1926] overflow-hidden border border-[#2a3f57]">
                      <div
                        className={`h-full ${hud.frenzyActive ? 'bg-[#ffd166]' : 'bg-[#5ec8f2]'}`}
                        style={{ width: `${hud.frenzyActive ? 100 : hud.boostPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Phones pick Buttons / Joystick / Cursor in Settings; desktops can also cycle here or with [C] */}
                  {!isTouchDevice && (
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="control-mode-btn"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onCycleControlMode();
                      }}
                      className={`flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-1 rounded-lg border text-[10px] sm:text-[11px] font-bold cursor-pointer transition-colors shrink-0 ${
                        hud.controlMode === 'cursor'
                          ? 'bg-[#f4b23c] text-[#172638] border-[#fff3d6]'
                          : hud.controlMode === 'pad' || hud.controlMode === 'buttons'
                            ? 'bg-[#38bdf8] text-[#0e1926] border-[#e0f2fe]'
                            : 'bg-[#21354d] hover:bg-[#2a425e] text-[#f5efe2] border-[#3d5775]'
                      }`}
                    >
                      {hud.controlMode === 'pad' || hud.controlMode === 'buttons' ? (
                        <Gamepad2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                      ) : (
                        <MousePointer className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                      )}
                      <span className="sm:hidden">
                        {hud.controlMode === 'keyboard' ? 'Keys' : modeLabel}
                      </span>
                      <span className="hidden sm:inline">{modeLabel} [C]</span>
                    </button>
                  )}

                  {/* Forward / reverse gear only steers Cursor driving (and Keyboard's cab view) */}
                  {(hud.controlMode === 'cursor' || hud.controlMode === 'keyboard') && (
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="drive-gear-btn"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onToggleDriveGear();
                      }}
                      className={`flex items-center gap-1 px-1.5 sm:px-2.5 py-1 rounded-lg border text-[10px] sm:text-[11px] font-bold cursor-pointer transition-colors shrink-0 ${
                        hud.driveGear === 'reverse'
                          ? 'bg-[#a855f7] hover:bg-[#9333ea] text-white border-[#f3e8ff]'
                          : 'bg-[#1c3932] hover:bg-[#244a41] text-[#a7f3d0] border-[#34d399]/50'
                      }`}
                    >
                      <ArrowUpDown className="w-3 h-3 shrink-0" />
                      <span className="sm:hidden">{hud.driveGear === 'reverse' ? 'REV' : 'FWD'}</span>
                      <span className="hidden sm:inline">
                        {`${hud.driveGear === 'reverse' ? 'REV' : 'FWD'}${keyHint('F')}`}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="toggle-plow-btn"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onTogglePlow();
                    }}
                    className={`flex items-center gap-1 px-1.5 sm:px-2.5 py-1 rounded-lg border text-[10px] sm:text-[11px] font-bold cursor-pointer transition-colors shrink-0 ${
                      hud.plowAttached
                        ? 'bg-[#0284c7] hover:bg-[#0369a1] text-white border-[#bae6fd]'
                        : hud.snowDragActive
                          ? 'bg-[#f59e0b] hover:bg-[#d97706] text-[#172638] border-[#fef3c7]'
                          : 'bg-[#21354d] hover:bg-[#2a425e] text-[#ffd470] border-[#f4b23c]/70'
                    }`}
                  >
                    <SnowPlowIcon className="w-3.5 h-3.5 shrink-0" />
                    {/* Phones: icon only (blue = plow on, amber = deep snow, needs the plow) */}
                    {!isTouchDevice && (
                      <span className="sm:hidden">{hud.plowAttached ? 'Plow ON' : 'No Plow'}</span>
                    )}
                    <span className="hidden sm:inline">
                      {hud.plowAttached
                        ? `Plow ON${keyHint('T')}`
                        : hud.snowDragActive
                          ? `Slow Snow! Plow${keyHint('T')}`
                          : `Attach Plow${keyHint('T')}`}
                    </span>
                  </button>

                  {/* Touch screens get a "Get out" button once the truck stops */}
                  {isOw && !isTouchDevice && (
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="exit-truck-btn"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onToggleExitEnterTruck();
                      }}
                      className={`flex items-center gap-1 px-1.5 sm:px-2.5 py-1 rounded-lg border text-[10px] sm:text-[11px] font-bold cursor-pointer shrink-0 ${
                        hud.canExitTruck
                          ? 'bg-[#10b981] hover:bg-[#059669] text-[#052e16] border-[#a7f3d0]'
                          : 'bg-[#122030] text-[#7c94ad] border-[#2d4766]'
                      }`}
                    >
                      <Footprints className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                      <span className="sm:hidden">Walk</span>
                      <span className="hidden sm:inline">Step Out [E]</span>
                    </button>
                  )}

                  <div className="hidden sm:flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label="Rotate camera left"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onRotateCamera(-1);
                      }}
                      className="w-7 h-7 rounded-lg bg-[#21354d] hover:bg-[#2a425e] border border-[#3d5775] text-[#d8e6f5] flex items-center justify-center cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label="Rotate camera right"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onRotateCamera(1);
                      }}
                      className="w-7 h-7 rounded-lg bg-[#21354d] hover:bg-[#2a425e] border border-[#3d5775] text-[#d8e6f5] flex items-center justify-center cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="gadget-btn"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onActivateGadget();
                    }}
                    className={`hidden sm:flex relative overflow-hidden items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer shrink-0 ${
                      gadgetActive
                        ? 'bg-[#a78bfa] text-[#172638] border-[#ede9fe]'
                        : gadgetReady
                          ? 'bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#082032] border-[#e0f2fe]'
                          : 'bg-[#0e1926] text-[#94a3b8] border-[#344b66]'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5 relative z-10" />
                    <span className="relative z-10">
                      {gadgetActive ? 'Active!' : `${gadgetSpec.name.split(' ').pop()}${keyHint('G')}`}
                    </span>
                  </button>

                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="horn-pulse-btn"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onTriggerPulse();
                    }}
                    className={`hidden sm:flex relative overflow-hidden items-center gap-1 px-1.5 sm:px-2.5 py-1 rounded-lg border text-[10px] sm:text-[11px] font-bold cursor-pointer shrink-0 ${
                      pulseReady
                        ? 'bg-[#f4b23c]/95 hover:bg-[#f4b23c] text-[#172638] border-[#fff3d6]'
                        : 'bg-[#0e1926] text-[#94a3b8] border-[#344b66]'
                    }`}
                  >
                    <Volume2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 relative z-10" />
                    <span className="relative z-10 sm:hidden">Pulse</span>
                    <span className="relative z-10 hidden sm:inline">Pulse{keyHint('H')}</span>
                  </button>

                  {hud.gamepadConnected && (
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-[#234b3b] text-[#6ee7b7] border border-[#34d399]/50 shrink-0">
                      Pad Ready
                    </span>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

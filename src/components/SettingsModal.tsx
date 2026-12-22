import React from 'react';
import {
  Eye,
  Gamepad2,
  Home,
  Joystick,
  Keyboard,
  Map as MapIcon,
  MousePointer,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { WEATHERS } from '../game/levels';
import { isTouchDevice } from '../game/platform';
import { CameraPov, ControlMode, DriveGear, HudSnapshot, WeatherId } from '../game/types';
import { WeatherIcon } from './GameIcons';

interface SettingsModalProps {
  hud: HudSnapshot;
  isTitleScreen: boolean;
  dockCollapsed: boolean;
  onClose: () => void;
  onSelectControlMode: (mode: ControlMode) => void;
  onSelectDriveGear: (gear: DriveGear) => void;
  onChangeSteerSensitivity: (val: number) => void;
  onChangeSpeedLimit: (kmh: number | null) => void;
  onSelectCameraPov: (pov: CameraPov) => void;
  onRotateCamera: (delta: -1 | 1) => void;
  onResetTitleCamera: () => void;
  onSelectWeather: (weather: WeatherId) => void;
  onToggleMute: () => void;
  onToggleDockCollapsed: () => void;
  onOpenGarage: () => void;
  onOpenMap: () => void;
  onRestartShift: () => void;
  onBackToHome: () => void;
}

const WEATHER_ORDER: WeatherId[] = [
  'winter',
  'blizzard',
  'monsoon',
  'autumn',
  'spring',
  'summer',
  'aurora',
];

interface ControlOption {
  id: ControlMode;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ALL_CONTROL_OPTIONS: ControlOption[] = [
  {
    id: 'buttons',
    label: 'Buttons',
    hint: 'Easiest: hold ◀ ▶ to steer, GAS to drive, REV to brake and back up.',
    icon: Gamepad2,
  },
  {
    id: 'pad',
    label: 'Joystick',
    hint: 'Drag the stick: up drives forward, down reverses, sideways steers.',
    icon: Joystick,
  },
  {
    id: 'cursor',
    label: 'Cursor',
    hint: 'Hold on the road and the truck drives toward your finger or mouse.',
    icon: MousePointer,
  },
  {
    id: 'keyboard',
    label: 'Keyboard',
    hint: 'WASD / arrow keys drive, Space drifts, Shift boosts.',
    icon: Keyboard,
  },
];

// Keyboard-only would leave a phone with no controls on screen, so touch devices don't offer it.
const CONTROL_OPTIONS = ALL_CONTROL_OPTIONS.filter(
  (option) => !(isTouchDevice && option.id === 'keyboard'),
);

const CAMERA_OPTIONS: Array<{ id: CameraPov; label: string }> = [
  { id: 'chase', label: 'Chase' },
  { id: 'hood', label: 'Cab' },
  { id: 'top', label: 'Top' },
  { id: 'iso', label: 'Iso' },
];

const STEER_PRESETS: Array<{ label: string; value: number }> = [
  { label: 'Calm 35%', value: 0.35 },
  { label: 'Smooth 65%', value: 0.65 },
  { label: 'Crisp 100%', value: 1.0 },
  { label: 'Fast 135%', value: 1.35 },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  hud,
  isTitleScreen,
  dockCollapsed,
  onClose,
  onSelectControlMode,
  onSelectDriveGear,
  onChangeSteerSensitivity,
  onChangeSpeedLimit,
  onSelectCameraPov,
  onRotateCamera,
  onResetTitleCamera,
  onSelectWeather,
  onToggleMute,
  onToggleDockCollapsed,
  onOpenGarage,
  onOpenMap,
  onRestartShift,
  onBackToHome,
}) => {
  const sensitivityPct = Math.round(hud.steerSensitivity * 100);
  const activeControl = CONTROL_OPTIONS.find((o) => o.id === hud.controlMode);

  return (
    <div
      data-testid="settings-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-[#0f1b29]/75 pointer-events-auto"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-[#f7f1e3] text-[#172638] border-4 border-[#172638] rounded-2xl shadow-[0_12px_0_#172638] p-4 sm:p-6"
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b-2 border-[#d8cdb7]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#172638] text-[#ffd470] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h2 id="settings-modal-title" className="font-display text-2xl font-bold leading-tight">
                Game Settings
              </h2>
              <p className="text-xs font-semibold text-[#51677d]">
                Controls, camera view, weather &amp; audio
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="close-settings-btn"
            aria-label="Close settings"
            onClick={(e) => {
              e.currentTarget.blur();
              onClose();
            }}
            className="w-9 h-9 rounded-xl bg-[#e7decb] hover:bg-[#dad0ba] text-[#172638] border-2 border-[#172638] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-4">
          {/* 1. Controls, Gear & Steering Sensitivity */}
          <section className="rounded-xl bg-[#fffaf0] border-2 border-[#c9bea7] p-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#4d6278] mb-2">
              Controls
            </h3>
            <div className={`grid gap-1.5 ${CONTROL_OPTIONS.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
              {CONTROL_OPTIONS.map((m) => {
                const active = hud.controlMode === m.id;
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-testid={`setting-control-${m.id}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectControlMode(m.id);
                    }}
                    className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-2 px-2 rounded-lg border-2 text-xs font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#f4b23c] text-[#172638] border-[#172638]'
                        : 'bg-[#f3ebda] hover:bg-[#e7decb] text-[#3b4f63] border-[#c9bea7]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="text-center leading-tight">{m.label}</span>
                  </button>
                );
              })}
            </div>
            {activeControl && (
              <p data-testid="setting-control-hint" className="mt-1.5 text-[11px] font-semibold text-[#51677d]">
                {activeControl.hint}
              </p>
            )}

            {/* Forward / reverse gear only steers Cursor driving (and Keyboard's cab view) */}
            {(hud.controlMode === 'cursor' || hud.controlMode === 'keyboard') && (
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="setting-gear-drive"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectDriveGear('drive');
                  }}
                  className={`py-2 px-3 rounded-lg border-2 text-xs font-bold cursor-pointer transition-colors ${
                    hud.driveGear === 'drive'
                      ? 'bg-[#2b6b4c] text-white border-[#172638]'
                      : 'bg-[#f3ebda] hover:bg-[#e7decb] text-[#3b4f63] border-[#c9bea7]'
                  }`}
                >
                  Forward Gear (FWD)
                </button>
                <button
                  type="button"
                  data-testid="setting-gear-reverse"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectDriveGear('reverse');
                  }}
                  className={`py-2 px-3 rounded-lg border-2 text-xs font-bold cursor-pointer transition-colors ${
                    hud.driveGear === 'reverse'
                      ? 'bg-[#7c3aed] text-white border-[#172638]'
                      : 'bg-[#f3ebda] hover:bg-[#e7decb] text-[#3b4f63] border-[#c9bea7]'
                  }`}
                >
                  Reverse Gear (REV)
                </button>
              </div>
            )}

            {/* Steering / Trackpad Rotation Sensitivity */}
            <div className="mt-3 pt-3 border-t border-[#e4dac5]">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="steer-sensitivity-range"
                  className="text-xs font-extrabold uppercase tracking-wider text-[#4d6278]"
                >
                  Steering / Trackpad Sensitivity
                </label>
                <span
                  data-testid="setting-steer-value"
                  className="px-2 py-0.5 rounded-md bg-[#172638] text-[#ffd470] text-xs font-bold tabular-nums"
                >
                  {sensitivityPct}%
                </span>
              </div>
              <input
                id="steer-sensitivity-range"
                data-testid="setting-steer-slider"
                type="range"
                min={0.25}
                max={1.5}
                step={0.05}
                value={hud.steerSensitivity}
                onChange={(e) => onChangeSteerSensitivity(parseFloat(e.target.value))}
                className="w-full accent-[#d94436] cursor-pointer"
              />
              <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                {STEER_PRESETS.map((preset) => {
                  const isMatch = Math.abs(hud.steerSensitivity - preset.value) < 0.03;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      data-testid={`setting-steer-preset-${Math.round(preset.value * 100)}`}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onChangeSteerSensitivity(preset.value);
                      }}
                      className={`py-1 px-1.5 rounded-md border text-[11px] font-bold cursor-pointer transition-colors ${
                        isMatch
                          ? 'bg-[#172638] text-[#ffd470] border-[#172638]'
                          : 'bg-[#f3ebda] hover:bg-[#e7decb] text-[#3b4f63] border-[#c9bea7]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Town Speed Limit Governor */}
            <div className="mt-3 pt-3 border-t border-[#e4dac5]">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="town-speed-limit-range"
                  className="text-xs font-extrabold uppercase tracking-wider text-[#4d6278]"
                >
                  Town Speed Limit
                </label>
                <span
                  data-testid="setting-speed-limit-value"
                  className={`px-2 py-0.5 rounded-md text-xs font-bold tabular-nums ${
                    hud.speedLimitKmh === null
                      ? 'bg-[#475569] text-white'
                      : 'bg-[#fffaf0] text-[#172638] border-2 border-[#d94436]'
                  }`}
                >
                  {hud.speedLimitKmh !== null ? `${hud.speedLimitKmh} km/h` : 'No Limit'}
                </span>
              </div>
              <input
                id="town-speed-limit-range"
                data-testid="setting-speed-limit-slider"
                type="range"
                min={20}
                max={80}
                step={5}
                value={hud.speedLimitKmh ?? 80}
                onChange={(e) => onChangeSpeedLimit(parseInt(e.target.value, 10))}
                className="w-full accent-[#d94436] cursor-pointer"
              />
              <div className="mt-1.5 grid grid-cols-5 gap-1.5">
                {([25, 35, 45, 60, null] as Array<number | null>).map((presetVal) => {
                  const isMatch = hud.speedLimitKmh === presetVal;
                  const testSuffix = presetVal === null ? 'off' : String(presetVal);
                  return (
                    <button
                      key={testSuffix}
                      type="button"
                      data-testid={`setting-speed-limit-${testSuffix}`}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onChangeSpeedLimit(presetVal);
                      }}
                      className={`py-1 px-1.5 rounded-md border text-[11px] font-bold cursor-pointer transition-colors tabular-nums ${
                        isMatch
                          ? 'bg-[#172638] text-[#ffd470] border-[#172638]'
                          : 'bg-[#f3ebda] hover:bg-[#e7decb] text-[#3b4f63] border-[#c9bea7]'
                      }`}
                    >
                      {presetVal === null ? 'Off' : `${presetVal}`}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 2. Camera POV & Orbit */}
          <section className="rounded-xl bg-[#fffaf0] border-2 border-[#c9bea7] p-3">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#4d6278] flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" />
                <span>Camera View</span>
              </h3>
              <span className="text-[11px] font-bold text-[#5d738a]">
                Angle {hud.cameraYawIndex * 90}°
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {CAMERA_OPTIONS.map((p) => {
                const active = hud.cameraPov === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    data-testid={`setting-pov-${p.id}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectCameraPov(p.id);
                    }}
                    className={`py-2 rounded-lg border-2 text-xs font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#0ea5e9] text-[#082032] border-[#172638]'
                        : 'bg-[#f3ebda] hover:bg-[#e7decb] text-[#3b4f63] border-[#c9bea7]'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] font-semibold text-[#51677d]">
              Chase (behind the truck) is the default. Switch any time with the View button
              {isTouchDevice ? '' : ' or [X]'} while playing.
            </p>

            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="setting-rotate-left"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRotateCamera(-1);
                }}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#e7decb] hover:bg-[#dcd0b8] text-[#172638] border-2 border-[#c9bea7] text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Orbit Left</span>
              </button>
              <button
                type="button"
                data-testid="setting-rotate-right"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRotateCamera(1);
                }}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#e7decb] hover:bg-[#dcd0b8] text-[#172638] border-2 border-[#c9bea7] text-xs font-bold cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Orbit Right</span>
              </button>
              {isTitleScreen && (
                <button
                  type="button"
                  data-testid="setting-reset-view"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onResetTitleCamera();
                  }}
                  className="py-2 px-3 rounded-lg bg-[#dbeafe] hover:bg-[#bfdbfe] text-[#1e3a5f] border-2 border-[#93c5fd] text-xs font-bold cursor-pointer"
                >
                  Reset View
                </button>
              )}
            </div>
          </section>

          {/* 3. Season & Weather */}
          <section className="rounded-xl bg-[#fffaf0] border-2 border-[#c9bea7] p-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#4d6278] mb-2">
              Season &amp; Weather
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {WEATHER_ORDER.map((wId) => {
                const spec = WEATHERS[wId];
                const active = hud.weather === wId;
                return (
                  <button
                    key={wId}
                    type="button"
                    data-testid={`setting-weather-${wId}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectWeather(wId);
                    }}
                    className={`flex items-center gap-2 py-2 px-2.5 rounded-lg border-2 text-xs font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#172638] text-[#ffd470] border-[#172638]'
                        : 'bg-[#f3ebda] hover:bg-[#e7decb] text-[#283c52] border-[#c9bea7]'
                    }`}
                  >
                    <WeatherIcon weather={wId} className="w-4 h-4 shrink-0" />
                    <span className="truncate">{spec.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. Audio & HUD Display */}
          <section className="rounded-xl bg-[#fffaf0] border-2 border-[#c9bea7] p-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#4d6278] mb-2">
              Audio &amp; HUD Display
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="setting-mute-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg border-2 text-xs font-bold cursor-pointer ${
                  hud.muted
                    ? 'bg-[#fee2e2] text-[#991b1b] border-[#fca5a5]'
                    : 'bg-[#dcfce7] text-[#166534] border-[#86efac]'
                }`}
              >
                {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>{hud.muted ? 'Audio Muted' : 'Audio On'}</span>
              </button>

              {!isTitleScreen && (
                <button
                  type="button"
                  data-testid="setting-dock-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleDockCollapsed();
                  }}
                  className="py-2 px-3 rounded-lg bg-[#e7decb] hover:bg-[#dcd0b8] text-[#172638] border-2 border-[#c9bea7] text-xs font-bold cursor-pointer"
                >
                  {dockCollapsed ? 'Show Bottom Control Bar' : 'Hide Bottom Control Bar'}
                </button>
              )}
            </div>
          </section>

          {/* 5. Quick Actions */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              data-testid="setting-map-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMap();
              }}
              className="flex items-center gap-1.5 py-2 px-3 rounded-xl bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#082032] border-2 border-[#172638] text-xs font-bold cursor-pointer"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Town Map</span>
            </button>

            {!isTitleScreen && (
              <>
                <button
                  type="button"
                  data-testid="setting-garage-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenGarage();
                  }}
                  className="flex items-center gap-1.5 py-2 px-3 rounded-xl bg-[#f4b23c] hover:bg-[#e5a22b] text-[#172638] border-2 border-[#172638] text-xs font-bold cursor-pointer"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Garage ({hud.coins} Coins)</span>
                </button>
                <button
                  type="button"
                  data-testid="setting-restart-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onRestartShift();
                  }}
                  className="py-2 px-3 rounded-xl bg-[#e7decb] hover:bg-[#dcd0b8] text-[#172638] border-2 border-[#172638] text-xs font-bold cursor-pointer"
                >
                  Restart Town
                </button>
                <button
                  type="button"
                  data-testid="setting-home-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onBackToHome();
                  }}
                  className="flex items-center gap-1.5 py-2 px-3 rounded-xl bg-[#d9e9f5] hover:bg-[#c6ddf0] text-[#172638] border-2 border-[#172638] text-xs font-bold cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>Back to Home</span>
                </button>
              </>
            )}

            <button
              type="button"
              data-testid="setting-done-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onClose();
              }}
              className="ml-auto font-display text-base font-bold py-2 px-5 rounded-xl bg-[#d94436] hover:bg-[#c3372a] text-[#fffaf0] border-2 border-[#172638] shadow-[0_3px_0_#172638] cursor-pointer"
            >
              {isTitleScreen ? 'Done' : 'Resume Driving'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

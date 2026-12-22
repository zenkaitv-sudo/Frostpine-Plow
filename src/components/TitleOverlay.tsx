import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Flag,
  Footprints,
  Globe,
  Infinity as InfinityIcon,
  Lock,
  Map as MapIcon,
  Play,
  Settings,
  Star,
  Truck,
} from 'lucide-react';
import { LEVELS, WEATHERS } from '../game/levels';
import { isTouchDevice } from '../game/platform';
import { LEVEL_BASE_COIN_REWARDS } from '../game/scoring';
import { GameMode, PlayerMode, WeatherId } from '../game/types';
import { FrostpineTitleEmblem, WeatherIcon } from './GameIcons';

interface TitleOverlayProps {
  bestScore: number;
  coins: number;
  gameMode: GameMode;
  startPlayerMode: PlayerMode;
  selectedLevel: number;
  highestUnlockedLevel: number;
  completedLevels: number[];
  levelStars: Record<number, number>;
  discoveredTownsCount: number;
  weather: WeatherId;
  onSelectMode: (mode: GameMode) => void;
  onSelectStartPlayerMode: (mode: PlayerMode) => void;
  onSelectLevel: (levelId: number) => void;
  onCycleWeather: () => void;
  onOpenSettings: () => void;
  onOpenMap: () => void;
  onStart: () => void;
}

const CLASSIC_TABS: Array<{
  id: GameMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'career', label: 'Levels', icon: Star },
  { id: 'explore', label: 'Free Play', icon: Compass },
  { id: 'rival', label: 'Race', icon: Flag },
  { id: 'survival', label: 'Endless', icon: InfinityIcon },
];

/**
 * Home screen: one big Play button plus Map / Settings / Modes. Mode, level and Car / Person
 * choices stay tucked inside "Modes" so the first screen stays simple.
 */
export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  bestScore,
  coins,
  gameMode,
  startPlayerMode,
  selectedLevel,
  highestUnlockedLevel,
  completedLevels,
  levelStars,
  discoveredTownsCount,
  weather,
  onSelectMode,
  onSelectStartPlayerMode,
  onSelectLevel,
  onCycleWeather,
  onOpenSettings,
  onOpenMap,
  onStart,
}) => {
  const activeSpec = LEVELS.find((l) => l.id === selectedLevel) ?? LEVELS[0];
  const [modesOpen, setModesOpen] = useState(false);
  const [lockedHintLevel, setLockedHintLevel] = useState<number | null>(null);
  const weatherSpec = WEATHERS[weather];

  const baseCoinReward = LEVEL_BASE_COIN_REWARDS[Math.max(0, Math.min(7, activeSpec.id - 1))];
  const maxCoinReward = Math.round(baseCoinReward * 1.3);

  const isOw = gameMode === 'openworld';

  const startSubtitle = isOw
    ? startPlayerMode === 'walking'
      ? 'Open World · Person'
      : 'Open World · Car'
    : gameMode === 'explore'
      ? `Free Play · Lv ${selectedLevel}`
      : gameMode === 'survival'
        ? 'Endless Mode'
        : gameMode === 'rival'
          ? `Race · Lv ${selectedLevel}`
          : `Levels · Lv ${selectedLevel}`;

  // Touch players get on-screen buttons, so only keyboard players need a hint line.
  const keyboardGuideText = isOw
    ? startPlayerMode === 'walking'
      ? 'WASD Walk · Space Jump · Mouse Look (C Cursor) · E Enter Truck · X View'
      : 'WASD Drive · Space Drift · Shift Boost · E Step Out · X View'
    : 'WASD Drive · Space Drift · Shift Boost · X View';

  const progressParts = [
    `${discoveredTownsCount}/20 Towns`,
    ...(coins > 0 ? [`${coins} Coins`] : []),
    ...(bestScore > 0 ? [`Best ${bestScore}`] : []),
  ];

  const selectMode = (mode: GameMode) => {
    setLockedHintLevel(null);
    onSelectMode(mode);
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-7 short:p-2">
      {/* Scrolls when the screen is too short for the open Modes list (phones in landscape). */}
      <div className="w-full max-w-[400px] min-h-0 overflow-y-auto overscroll-contain flex flex-col items-stretch gap-2.5 short:gap-1.5 pointer-events-auto">
        <FrostpineTitleEmblem />

        <div className="w-full flex flex-col gap-2.5 bg-[#172638]/95 border-2 border-[#344b66] rounded-2xl p-3 sm:p-4 shadow-[0_8px_22px_rgba(14,24,38,0.45)]">
          {/* 1. Play */}
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="w-full min-h-[56px] flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-[#d94436] hover:bg-[#c5382b] active:translate-y-0.5 text-[#fffaf0] border-2 border-[#18283b] shadow-[0_4px_0_#18283b] transition-transform cursor-pointer"
          >
            <span className="flex items-center gap-2 font-display text-2xl font-bold tracking-wide">
              <Play className="w-6 h-6 fill-current shrink-0" />
              <span>Play</span>
            </span>
            <span data-testid="title-start-subtitle" className="text-xs font-bold text-[#ffe8d6] whitespace-nowrap">
              {startSubtitle}
            </span>
          </button>

          {/* 2. Map · Settings · Modes */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              data-testid="title-map-btn"
              aria-label="Open 20-town world map"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMap();
              }}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-2 rounded-xl bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#082032] border-2 border-[#172638] text-xs sm:text-sm font-bold cursor-pointer"
            >
              <MapIcon className="w-4 h-4 shrink-0" />
              <span>Map</span>
            </button>
            <button
              type="button"
              data-testid="title-settings-btn"
              aria-label="Open settings"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSettings();
              }}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-2 rounded-xl bg-[#223750] hover:bg-[#2d4868] text-[#fff8e7] border-2 border-[#456385] text-xs sm:text-sm font-bold cursor-pointer"
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>Settings</span>
            </button>
            <button
              type="button"
              data-testid="title-modes-btn"
              aria-expanded={modesOpen}
              onClick={(e) => {
                e.currentTarget.blur();
                setModesOpen((open) => !open);
              }}
              className={`min-h-[44px] flex items-center justify-center gap-1.5 px-2 rounded-xl border-2 text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                modesOpen
                  ? 'bg-[#f4b23c] text-[#172638] border-[#fff5d6]'
                  : 'bg-[#223750] hover:bg-[#2d4868] text-[#fff8e7] border-[#456385]'
              }`}
            >
              {modesOpen ? (
                <ChevronUp className="w-4 h-4 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0" />
              )}
              <span>Modes</span>
            </button>
          </div>

          <div className="text-center text-[11px] font-bold text-[#9fc1e3] tabular-nums">
            {progressParts.join(' · ')}
          </div>

          {/* 3. Modes (collapsed by default) */}
          {modesOpen && (
            <div data-testid="title-modes-panel" className="flex flex-col gap-2 border-t border-[#2a3f57] pt-2.5">
              <button
                type="button"
                data-testid="mode-openworld-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  selectMode('openworld');
                }}
                className={`w-full min-h-[42px] px-3 py-2 rounded-xl border-2 flex items-center justify-between text-sm font-bold transition-colors cursor-pointer ${
                  isOw
                    ? 'bg-[#f4b23c] text-[#172638] border-[#fff5d6]'
                    : 'bg-[#122030] hover:bg-[#1e324a] text-[#e2eef8] border-[#283e57]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Globe className="w-4 h-4 shrink-0" />
                  <span>Open World</span>
                </span>
                <span className={`text-xs font-bold ${isOw ? 'text-[#283b54]' : 'text-[#8cb0d4]'}`}>
                  20 Towns · Car &amp; Person
                </span>
              </button>

              <div className="grid grid-cols-4 gap-1.5">
                {CLASSIC_TABS.map((m) => {
                  const active = gameMode === m.id;
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      data-testid={`mode-${m.id}-btn`}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        selectMode(m.id);
                      }}
                      className={`min-h-[40px] flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-xl text-[11px] sm:text-xs font-bold border-2 transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? m.id === 'rival'
                            ? 'bg-[#0d9488] text-white border-[#5eead4]'
                            : m.id === 'survival'
                              ? 'bg-[#7c3aed] text-white border-[#ddd6fe]'
                              : m.id === 'explore'
                                ? 'bg-[#0ea5e9] text-[#082032] border-[#e0f2fe]'
                                : 'bg-[#f4b23c] text-[#172638] border-[#fff5d6]'
                          : 'bg-[#122030] hover:bg-[#1e324a] text-[#9ab4cf] border-[#283e57]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {isOw ? (
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="uppercase tracking-wider text-[#9fc1e3]">Start As</span>
                    <span className="text-[#8cb0d4]">
                      {isTouchDevice ? 'Switch anytime in game' : 'Switch anytime with [E]'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      data-testid="start-player-driving-btn"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSelectStartPlayerMode('driving');
                      }}
                      className={`min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 rounded-xl border-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                        startPlayerMode === 'driving'
                          ? 'bg-[#38bdf8] text-[#082032] border-[#e0f2fe]'
                          : 'bg-[#122030] hover:bg-[#1e324a] text-[#b9d2eb] border-[#283e57]'
                      }`}
                    >
                      <Truck className="w-4 h-4 shrink-0" />
                      <span>Car (Drive)</span>
                    </button>
                    <button
                      type="button"
                      data-testid="start-player-walking-btn"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSelectStartPlayerMode('walking');
                      }}
                      className={`min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 rounded-xl border-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                        startPlayerMode === 'walking'
                          ? 'bg-[#34d399] text-[#062e22] border-[#d1fae5]'
                          : 'bg-[#122030] hover:bg-[#1e324a] text-[#b9d2eb] border-[#283e57]'
                      }`}
                    >
                      <Footprints className="w-4 h-4 shrink-0" />
                      <span>Person (Walk)</span>
                    </button>
                  </div>
                </div>
              ) : gameMode === 'survival' ? (
                <div className="text-xs font-semibold text-[#dbeafe]">
                  Clear snow fast for bonus time! Help stuck cars for{' '}
                  <span className="text-[#fbbf24] font-bold">+12s &amp; Coins</span>.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#c5dcf2]">
                      {gameMode === 'explore'
                        ? `Town ${activeSpec.id}: ${activeSpec.name}`
                        : `Town ${activeSpec.id} · Clear ${activeSpec.targetPct}% (${maxCoinReward} Coins)`}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onCycleWeather();
                      }}
                      className="flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded-lg bg-[#223750] hover:bg-[#2d4868] text-[#fff8e7] text-xs font-bold border border-[#456385] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <WeatherIcon weather={weather} className="w-3.5 h-3.5 shrink-0" />
                      <span>{weatherSpec.label}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {LEVELS.map((town) => {
                      const selected = town.id === selectedLevel;
                      const cleared = completedLevels.includes(town.id);
                      const stars = levelStars[town.id] ?? (cleared ? 1 : 0);
                      const isLocked = gameMode !== 'explore' && town.id > highestUnlockedLevel;
                      return (
                        <button
                          key={town.id}
                          type="button"
                          data-testid={`title-town-btn-${town.id}`}
                          onClick={(e) => {
                            e.currentTarget.blur();
                            if (isLocked) {
                              setLockedHintLevel(town.id);
                              return;
                            }
                            setLockedHintLevel(null);
                            onSelectLevel(town.id);
                          }}
                          className={`relative min-h-[46px] py-1 px-1.5 rounded-xl border-2 transition-colors flex flex-col items-center justify-center leading-tight ${
                            isLocked
                              ? 'bg-[#101c2b]/80 text-[#667d96] border-[#24364d] cursor-not-allowed opacity-75'
                              : selected
                                ? 'bg-[#f4b23c] text-[#172638] border-[#fff5d6] cursor-pointer shadow-[0_2px_0_#925d0b]'
                                : cleared
                                  ? 'bg-[#1e463a] hover:bg-[#26594a] text-[#e6fff5] border-[#4ca885] cursor-pointer'
                                  : 'bg-[#223750] hover:bg-[#2d4868] text-[#f5efe2] border-[#527499] cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center gap-1 font-display font-bold text-xs tabular-nums">
                            {isLocked ? (
                              <Lock className="w-3 h-3 shrink-0 text-[#7d95ad]" />
                            ) : cleared ? (
                              <Check className="w-3 h-3 shrink-0 text-[#4ade80]" />
                            ) : (
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: town.accentHex }}
                              />
                            )}
                            <span>Lv {town.id}</span>
                          </div>
                          <span
                            className={`text-[10px] font-bold truncate max-w-full ${
                              selected ? 'text-[#172638]' : 'text-[#c3d7eb]'
                            }`}
                          >
                            {town.name.split(' ')[0]}
                          </span>
                          {cleared && !isLocked && (
                            <div className="mt-0.5 flex items-center gap-0.5">
                              {[1, 2, 3].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-2.5 h-2.5 ${
                                    s <= stars
                                      ? selected
                                        ? 'fill-[#172638] text-[#172638]'
                                        : 'fill-[#fbbf24] text-[#fbbf24]'
                                      : 'text-[#6c87a3]'
                                  }`}
                                />
                              ))}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {lockedHintLevel !== null && (
                    <div
                      data-testid="locked-level-hint"
                      className="rounded-lg bg-[#273d57] border border-[#fbbf24]/60 px-2.5 py-1.5 text-xs font-bold text-[#ffe699]"
                    >
                      Finish Level {lockedHintLevel - 1} first to unlock Level {lockedHintLevel}!
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {!isTouchDevice && (
        <div className="w-full text-center pb-0.5 short:hidden">
          <p className="inline-block px-3.5 py-1.5 rounded-lg bg-[#18283b]/85 text-[#f4f7fa] text-[11px] sm:text-sm font-semibold tracking-wide">
            {keyboardGuideText}
          </p>
        </div>
      )}
    </div>
  );
};

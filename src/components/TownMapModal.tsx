import React, { useEffect, useState } from 'react';
import {
  Check,
  Compass,
  Flag,
  Lock,
  Map as MapIcon,
  MapPin,
  Navigation,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { LEVELS, WEATHERS } from '../game/levels';
import {
  findShortestWorldRoute,
  getOpenWorldTown,
  OPEN_WORLD_TOWNS,
  WORLD_ROAD_LINKS,
  worldToMapPercent,
} from '../game/openWorld';
import { isTouchDevice } from '../game/platform';
import { LEVEL_BASE_COIN_REWARDS } from '../game/scoring';
import { GameMode, GpsRouteHudState, TaskGuideHudState } from '../game/types';
import { WeatherIcon } from './GameIcons';

interface TownMapModalProps {
  gameMode: GameMode;
  currentTownId: number;
  playerX: number;
  playerZ: number;
  discoveredTowns: number[];
  gpsRoute: GpsRouteHudState | null;
  activeTaskTarget?: TaskGuideHudState | null;
  highestUnlockedLevel: number;
  completedLevels: number[];
  levelStars: Record<number, number>;
  onSetGpsTarget: (townId: number | null) => void;
  onDriveToTown: (townId: number, mode?: GameMode) => void;
  onEnterMyHome?: () => void;
  onClose: () => void;
}

const CLASSIC_ROAD_CONNECTIONS: Array<[number, number]> = [
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [4, 6],
  [5, 7],
  [6, 8],
  [7, 8],
];

const LANDMARK_LABELS: Record<string, string> = {
  fountain: 'Alpine Fountain Plaza',
  lighthouse: 'Coastal Lighthouse',
  windmill: 'Orchard Windmill',
  canal: 'Twin Blossom Canals',
  oasis: 'Desert Palm Oasis',
  hotsprings: 'Aurora Hot Springs',
  sawmill: 'Waterwheel Sawmill',
  observatory: 'Grand Observatory Dome',
};

const SURFACE_LABELS: Record<string, string> = {
  asphalt: 'Paved Asphalt',
  cobble: 'Cobblestone Streets',
  brick: 'Terracotta Brick',
  timber: 'Timber Boardwalk',
  gravel: 'Country Gravel',
  sand: 'Canyon Sandstone',
};

export const TownMapModal: React.FC<TownMapModalProps> = ({
  gameMode,
  currentTownId,
  playerX,
  playerZ,
  discoveredTowns,
  gpsRoute,
  activeTaskTarget = null,
  highestUnlockedLevel,
  completedLevels,
  levelStars,
  onSetGpsTarget,
  onDriveToTown,
  onEnterMyHome,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<number>(currentTownId);

  const onCloseRef = React.useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    setSelectedId(currentTownId);
  }, [currentTownId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);

  if (gameMode === 'openworld') {
    const selectedTown = getOpenWorldTown(selectedId);
    const weatherSpec = WEATHERS[selectedTown.weather];
    const isCurrent = selectedTown.id === currentTownId;
    const isDiscovered = discoveredTowns.includes(selectedTown.id);
    const isGpsTarget = gpsRoute?.targetTownId === selectedTown.id;

    const previewRoute =
      selectedTown.id !== currentTownId
        ? findShortestWorldRoute(currentTownId, selectedTown.id, true)
        : null;
    const directDistM = Math.round(
      Math.hypot(selectedTown.worldX - playerX, selectedTown.worldZ - playerZ),
    );

    const activePathEdges = new Set<string>();
    const highlightPath = gpsRoute?.townIdsPath ?? previewRoute?.townIdsPath ?? [];
    for (let i = 0; i < highlightPath.length - 1; i++) {
      const a = highlightPath[i];
      const b = highlightPath[i + 1];
      activePathEdges.add(`${Math.min(a, b)}-${Math.max(a, b)}`);
    }

    // Exact unified projection of Shuu / truck & active chore target into 0..100 SVG map space
    const playerMapPos = worldToMapPercent(playerX, playerZ);
    const playerMapX = playerMapPos.mapX;
    const playerMapY = playerMapPos.mapY;
    const taskMapPos = activeTaskTarget
      ? worldToMapPercent(activeTaskTarget.x, activeTaskTarget.z)
      : null;
    const taskMapX = taskMapPos?.mapX ?? null;
    const taskMapY = taskMapPos?.mapY ?? null;
    const taskColor =
      activeTaskTarget?.phase === 'deliver'
        ? '#22c55e'
        : activeTaskTarget?.phase === 'contract'
          ? '#38bdf8'
          : '#f59e0b';

    return (
      <div
        data-testid="town-map-modal"
        className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-5 bg-[#0f1b29]/75 pointer-events-auto"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="town-map-title"
          className="w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-[#f7f1e3] text-[#172638] border-4 border-[#172638] rounded-2xl shadow-[0_12px_0_#172638] p-4 sm:p-6"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 pb-3 border-b-2 border-[#d8cdb7]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#172638] text-[#ffd470] flex items-center justify-center shrink-0">
                <MapIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 id="town-map-title" className="font-display text-xl sm:text-2xl font-bold leading-tight">
                  20-Town Open World Map
                </h2>
                <p className="text-xs font-semibold text-[#51677d]">
                  Tap any town to drop a manual GPS pin — follow roads, bridges &amp; footpaths yourself! ({discoveredTowns.length}/20 Discovered)
                </p>
              </div>
            </div>

            <button
              type="button"
              data-testid="close-map-btn"
              aria-label="Close town map"
              onClick={(e) => {
                e.currentTarget.blur();
                onClose();
              }}
              className="w-9 h-9 rounded-xl bg-[#e7decb] hover:bg-[#dad0ba] text-[#172638] border-2 border-[#172638] flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 20-Town Interactive Open-World Map */}
          <div className="mt-3.5 relative w-full h-[270px] sm:h-[340px] rounded-xl border-2 border-[#172638] overflow-hidden bg-[#102437] shadow-inner">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              {/* Biome tint regions */}
              <ellipse cx="32" cy="18" rx="30" ry="18" fill="#1e3a56" opacity="0.7" />
              <ellipse cx="14" cy="70" rx="18" ry="26" fill="#0e4a66" opacity="0.55" />
              <ellipse cx="78" cy="52" rx="22" ry="28" fill="#7c4f24" opacity="0.28" />
              <ellipse cx="44" cy="78" rx="26" ry="18" fill="#1d4d3e" opacity="0.32" />

              {/* 37 Connecting Roads, Bridges & Footpaths */}
              {WORLD_ROAD_LINKS.map((link) => {
                const a = getOpenWorldTown(link.fromTownId);
                const b = getOpenWorldTown(link.toTownId);
                const key = `${Math.min(a.id, b.id)}-${Math.max(a.id, b.id)}`;
                const isRouteEdge = activePathEdges.has(key);
                const strokeColor = isRouteEdge
                  ? '#fbbf24'
                  : link.kind === 'footpath'
                    ? '#34d399'
                    : link.kind === 'bridge'
                      ? '#38bdf8'
                      : link.kind === 'gravel'
                        ? '#b08968'
                        : '#64748b';

                const polyPoints = [
                  `${a.mapX},${a.mapY}`,
                  ...link.points.map((pt) => {
                    const p = worldToMapPercent(pt.x, pt.z);
                    return `${p.mapX},${p.mapY}`;
                  }),
                  `${b.mapX},${b.mapY}`,
                ].join(' ');

                return (
                  <g key={link.id}>
                    <polyline
                      points={polyPoints}
                      fill="none"
                      stroke="#09131f"
                      strokeWidth={isRouteEdge ? '2.2' : '1.45'}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <polyline
                      points={polyPoints}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={isRouteEdge ? '1.35' : link.kind === 'highway' ? '0.95' : '0.72'}
                      strokeDasharray={link.kind === 'footpath' ? '1.5 1.4' : undefined}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                );
              })}

              {/* Active Chore / Contract Target Line & Pin */}
              {activeTaskTarget && taskMapX !== null && taskMapY !== null && (
                <g>
                  <line
                    x1={playerMapX}
                    y1={playerMapY}
                    x2={taskMapX}
                    y2={taskMapY}
                    stroke={taskColor}
                    strokeWidth="1.25"
                    strokeDasharray="2.2 1.8"
                    strokeLinecap="round"
                  />
                  <circle cx={taskMapX} cy={taskMapY} r="3.6" fill={taskColor} opacity={0.32} />
                  <circle cx={taskMapX} cy={taskMapY} r="2.0" fill={taskColor} stroke="#ffffff" strokeWidth="0.65" />
                </g>
              )}

              {/* Live Shuu / Truck dot */}
              <circle cx={playerMapX} cy={playerMapY} r="2.1" fill="#38bdf8" stroke="#ffffff" strokeWidth="0.7" />
            </svg>

            {/* 20 Town Nodes */}
            {OPEN_WORLD_TOWNS.map((town) => {
              const active = town.id === selectedId;
              const current = town.id === currentTownId;
              const discovered = discoveredTowns.includes(town.id);
              const isGps = gpsRoute?.targetTownId === town.id;

              return (
                <button
                  key={town.id}
                  type="button"
                  data-testid={`map-town-pin-${town.id}`}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setSelectedId(town.id);
                  }}
                  style={{ left: `${town.mapX}%`, top: `${town.mapY}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer focus:outline-none group"
                >
                  <div
                    className={`relative w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 flex items-center justify-center font-display font-bold text-[10px] transition-transform ${
                      active
                        ? 'scale-125 bg-[#f4b23c] text-[#172638] border-[#fffaf0] z-20 shadow-[0_0_0_3px_rgba(244,178,60,0.45)]'
                        : isGps
                          ? 'bg-[#22c55e] text-[#052e16] border-white z-10'
                          : current
                            ? 'bg-[#38bdf8] text-[#082032] border-white z-10'
                            : discovered
                              ? 'bg-[#1e463a] text-[#d1fae5] border-[#4ca885]'
                              : 'bg-[#16273b] hover:bg-[#233d59] text-[#cbd5e1] border-[#4e6f91]'
                    }`}
                  >
                    <span>{town.id}</span>
                    {isGps && (
                      <Flag className="w-2.5 h-2.5 absolute -top-1.5 -right-1.5 text-[#facc15] fill-[#facc15]" />
                    )}
                  </div>
                  <span
                    className={`mt-0.5 px-1 py-0.2 rounded text-[8px] sm:text-[9px] font-bold leading-none whitespace-nowrap border ${
                      active
                        ? 'bg-[#ffd470] text-[#172638] border-[#172638] z-20'
                        : town.id === 1
                          ? 'bg-[#065f46]/95 text-[#d1fae5] border-[#34d399]'
                          : 'bg-[#0f1b29]/88 text-[#e2eef8] border-[#344b66]'
                    }`}
                  >
                    {town.id === 1 ? 'Home · Frostpine' : town.name.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Map Road Legend */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#4d6278]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex items-center gap-1">
                <span className="w-3 h-1 rounded bg-[#64748b] inline-block" /> Highway
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-1 rounded bg-[#b08968] inline-block" /> Gravel
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-1 rounded bg-[#38bdf8] inline-block" /> Bridge
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-0.5 border-b-2 border-dashed border-[#34d399] inline-block" /> Footpath
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-1 rounded bg-[#fbbf24] inline-block" /> GPS / Task
              </span>
            </div>
            <span>Manual Navigation · Follow 3D Signposts</span>
          </div>

          {activeTaskTarget && (
            <div
              data-testid="map-active-task-banner"
              className="mt-2.5 rounded-xl bg-[#172638] text-white border-2 border-[#fbbf24] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#ffd470]">
                  Active Task Route · {activeTaskTarget.distanceM}m {activeTaskTarget.cardinal}
                </div>
                <div className="text-xs sm:text-sm font-bold truncate">
                  {activeTaskTarget.targetLabel} ({activeTaskTarget.targetTownName})
                </div>
              </div>
              {activeTaskTarget.targetTownId !== currentTownId && gpsRoute?.targetTownId !== activeTaskTarget.targetTownId && (
                <button
                  type="button"
                  data-testid="map-track-task-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSetGpsTarget(activeTaskTarget.targetTownId);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#fbbf24] hover:bg-[#f59e0b] text-[#172638] font-display text-xs font-bold cursor-pointer shrink-0"
                >
                  Track Task on GPS
                </button>
              )}
            </div>
          )}

          {/* Selected Town Details & Manual GPS Controls */}
          <div className="mt-3 rounded-xl bg-[#fffaf0] border-2 border-[#c9bea7] p-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-lg sm:text-xl font-bold text-[#172638]">
                    #{selectedTown.id} {selectedTown.name}
                  </span>
                  {isCurrent && (
                    <span className="px-2 py-0.5 rounded-md bg-[#e0f2fe] text-[#0369a1] border border-[#7dd3fc] text-[10px] font-extrabold uppercase tracking-wider">
                      You Are Here
                    </span>
                  )}
                  {isDiscovered && !isCurrent && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#dcfce7] text-[#166534] border border-[#86efac] text-[10px] font-extrabold uppercase tracking-wider">
                      <Check className="w-3 h-3" /> Discovered
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#4d6278]">
                  {selectedTown.region} · {selectedTown.subtitle}
                </p>
              </div>

              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#172638] text-[#fffaf0] text-xs font-bold shrink-0">
                <WeatherIcon weather={selectedTown.weather} className="w-3.5 h-3.5" />
                <span>{weatherSpec.label}</span>
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold text-[#41576c]">
              <span className="flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[#d97706]" />
                {LANDMARK_LABELS[selectedTown.landmark] ?? selectedTown.landmark}
              </span>
              <span>·</span>
              <span>{SURFACE_LABELS[selectedTown.roadSurface] ?? selectedTown.roadSurface}</span>
              <span>·</span>
              <span>Goods: {selectedTown.specialty}</span>
              {!isCurrent && (
                <>
                  <span>·</span>
                  <span className="text-[#0369a1] tabular-nums">
                    {directDistM}m away ({previewRoute ? `${previewRoute.totalDistanceM}m by road` : 'nearby'})
                  </span>
                </>
              )}
            </div>

            <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
              {!isCurrent ? (
                <button
                  type="button"
                  data-testid="map-set-gps-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSetGpsTarget(isGpsTarget ? null : selectedTown.id);
                    onClose();
                  }}
                  className={`flex-1 min-w-[190px] flex items-center justify-center gap-2 font-display text-base font-bold py-2.5 px-4 rounded-xl border-2 cursor-pointer transition-colors ${
                    isGpsTarget
                      ? 'bg-[#e7decb] hover:bg-[#dcd0b8] text-[#172638] border-[#172638]'
                      : 'bg-[#0ea5e9] hover:bg-[#0284c7] text-[#082032] border-[#172638] shadow-[0_3px_0_#172638]'
                  }`}
                >
                  <MapPin className="w-4 h-4" />
                  <span>
                    {isGpsTarget
                      ? 'Clear GPS Pin'
                      : `Set Manual GPS Pin → ${selectedTown.name.split(' ')[0]}`}
                  </span>
                </button>
              ) : (
                <div className="flex-1 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#166534] bg-[#dcfce7] border border-[#86efac] rounded-xl px-3 py-2">
                  <span>
                    You are inside {selectedTown.name}.
                    {isTouchDevice ? '' : ' Park & press [E] to explore!'}
                  </span>
                  {selectedTown.id === 1 && onEnterMyHome && (
                    <button
                      type="button"
                      data-testid="map-enter-home-btn"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onEnterMyHome();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white font-display text-xs font-bold border-2 border-[#172638] cursor-pointer shrink-0"
                    >
                      Enter My Home
                    </button>
                  )}
                </div>
              )}

              {gpsRoute && (
                <button
                  type="button"
                  data-testid="map-clear-gps-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSetGpsTarget(null);
                  }}
                  className="font-display text-sm font-bold py-2.5 px-3.5 rounded-xl bg-[#e7decb] hover:bg-[#dcd0b8] text-[#172638] border-2 border-[#172638] cursor-pointer"
                >
                  Clear GPS
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Classic Modes (Levels 1-8)
  const selectedTown = LEVELS.find((t) => t.id === selectedId) ?? LEVELS[0];
  const weatherSpec = WEATHERS[selectedTown.weather];
  const isCompleted = completedLevels.includes(selectedTown.id);
  const isCurrent = selectedTown.id === currentTownId;
  const isLocked = selectedTown.id > highestUnlockedLevel;
  const selectedStars = levelStars[selectedTown.id] ?? (isCompleted ? 1 : 0);
  const baseCoins = LEVEL_BASE_COIN_REWARDS[Math.max(0, Math.min(7, selectedTown.id - 1))];

  return (
    <div
      data-testid="town-map-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-[#0f1b29]/75 pointer-events-auto"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="town-map-title"
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#f7f1e3] text-[#172638] border-4 border-[#172638] rounded-2xl shadow-[0_12px_0_#172638] p-4 sm:p-6"
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b-2 border-[#d8cdb7]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#172638] text-[#ffd470] flex items-center justify-center shrink-0">
              <MapIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 id="town-map-title" className="font-display text-2xl font-bold leading-tight">
                Town &amp; Level Map
              </h2>
              <p className="text-xs font-semibold text-[#51677d]">
                Tap any town to play a level or drive around in Free Explore!
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="close-map-btn"
            aria-label="Close town map"
            onClick={(e) => {
              e.currentTarget.blur();
              onClose();
            }}
            className="w-9 h-9 rounded-xl bg-[#e7decb] hover:bg-[#dad0ba] text-[#172638] border-2 border-[#172638] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 relative w-full h-[230px] sm:h-[290px] rounded-xl border-2 border-[#172638] overflow-hidden bg-[#12263a] shadow-inner">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            <path d="M 0,100 L 0,58 Q 28,44 52,62 T 100,48 L 100,100 Z" fill="#18344c" opacity="0.65" />
            <path d="M 0,0 L 100,0 L 100,32 Q 65,22 35,38 T 0,25 Z" fill="#162d42" opacity="0.7" />
            <ellipse cx="25" cy="52" rx="14" ry="8" fill="#1d4e78" opacity="0.45" />
            <circle cx="76" cy="68" r="14" fill="#9a6b24" opacity="0.22" />
            <ellipse cx="70" cy="17" rx="26" ry="11" fill="#10b981" opacity="0.16" />

            {CLASSIC_ROAD_CONNECTIONS.map(([fromId, toId]) => {
              const a = LEVELS.find((l) => l.id === fromId);
              const b = LEVELS.find((l) => l.id === toId);
              if (!a || !b) return null;
              const activeEdge = selectedId === fromId || selectedId === toId;
              return (
                <g key={`${fromId}-${toId}`}>
                  <line
                    x1={a.mapX}
                    y1={a.mapY}
                    x2={b.mapX}
                    y2={b.mapY}
                    stroke="#0b1521"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                  <line
                    x1={a.mapX}
                    y1={a.mapY}
                    x2={b.mapX}
                    y2={b.mapY}
                    stroke={activeEdge ? '#ffd470' : '#4e6f91'}
                    strokeWidth={activeEdge ? '1.35' : '1.05'}
                    strokeDasharray="2.4 2.0"
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
          </svg>

          {LEVELS.map((town) => {
            const active = town.id === selectedId;
            const current = town.id === currentTownId;
            const cleared = completedLevels.includes(town.id);
            const locked = town.id > highestUnlockedLevel;
            const pinStars = levelStars[town.id] ?? (cleared ? 1 : 0);

            return (
              <button
                key={town.id}
                type="button"
                data-testid={`map-town-pin-${town.id}`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setSelectedId(town.id);
                }}
                style={{ left: `${town.mapX}%`, top: `${town.mapY}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer focus:outline-none"
              >
                <div
                  className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 flex items-center justify-center font-display font-bold text-[11px] sm:text-xs transition-transform ${
                    active
                      ? 'scale-115 bg-[#f4b23c] text-[#172638] border-[#fffaf0] shadow-[0_0_0_3px_rgba(244,178,60,0.45)]'
                      : current
                        ? 'bg-[#38bdf8] text-[#082032] border-white'
                        : cleared
                          ? 'bg-[#10b981] text-[#052e16] border-[#d1fae5]'
                          : locked
                            ? 'bg-[#152436] hover:bg-[#1e354d] text-[#94a3b8] border-[#475569]'
                            : 'bg-[#1e354d] hover:bg-[#2a4a6b] text-[#f5efe2] border-[#6b8fb3]'
                  }`}
                >
                  <span>Lv {town.id}</span>
                  {locked && (
                    <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#172638] text-[#cbd5e1] flex items-center justify-center border border-[#64748b]">
                      <Lock className="w-2.5 h-2.5" />
                    </span>
                  )}
                </div>
                <span
                  className={`mt-0.5 px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] font-bold leading-none whitespace-nowrap border ${
                    active
                      ? 'bg-[#ffd470] text-[#172638] border-[#172638]'
                      : 'bg-[#0f1b29]/90 text-[#e2eef8] border-[#344b66]'
                  }`}
                >
                  {town.name.split(' ')[0]}
                </span>
                {cleared && (
                  <div className="mt-0.5 flex items-center gap-0.5 bg-[#0f1b29]/85 px-1 py-0.5 rounded">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-2 h-2 ${
                          s <= pinStars ? 'fill-[#fbbf24] text-[#fbbf24]' : 'text-[#475569]'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-3.5 rounded-xl bg-[#fffaf0] border-2 border-[#c9bea7] p-3.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-lg sm:text-xl font-bold text-[#172638]">
                  Level {selectedTown.id}: {selectedTown.name}
                </span>
                {isCurrent && (
                  <span className="px-2 py-0.5 rounded-md bg-[#e0f2fe] text-[#0369a1] border border-[#7dd3fc] text-[10px] font-extrabold uppercase tracking-wider">
                    Here Now
                  </span>
                )}
                {isCompleted && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#dcfce7] text-[#166534] border border-[#86efac] text-[10px] font-extrabold uppercase tracking-wider">
                    <span>{selectedStars}/3</span>
                    <Star className="w-3 h-3 fill-[#f59e0b] text-[#f59e0b]" />
                  </span>
                )}
                {isLocked && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#f1f5f9] text-[#475569] border border-[#cbd5e1] text-[10px] font-extrabold uppercase tracking-wider">
                    <Lock className="w-3 h-3" />
                    <span>Unlock after Lv {selectedTown.id - 1}</span>
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#4d6278]">
                {selectedTown.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#172638] text-[#fffaf0] text-xs font-bold shrink-0">
              <WeatherIcon weather={selectedTown.weather} className="w-3.5 h-3.5" />
              <span>{selectedTown.seasonTag}</span>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs font-bold text-[#41576c]">
            <span className="flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[#d97706]" />
              {LANDMARK_LABELS[selectedTown.landmark] ?? selectedTown.landmark}
            </span>
            <span>·</span>
            <span>
              Goal: Clean {selectedTown.targetPct}% {weatherSpec.debrisLabel}
            </span>
            <span>·</span>
            <span className="text-[#b45309]">Win ~{baseCoins} Coins</span>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isLocked}
              data-testid="map-drive-career-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                if (!isLocked) onDriveToTown(selectedTown.id, 'career');
              }}
              className={`flex-1 min-w-[160px] flex items-center justify-center gap-2 font-display text-base font-bold py-2.5 px-4 rounded-xl border-2 transition-colors ${
                isLocked
                  ? 'bg-[#e2e8f0] text-[#64748b] border-[#94a3b8] cursor-not-allowed'
                  : 'bg-[#d94436] hover:bg-[#c3372a] text-[#fffaf0] border-[#172638] shadow-[0_3px_0_#172638] cursor-pointer'
              }`}
            >
              {isLocked ? <Lock className="w-4 h-4" /> : <Navigation className="w-4 h-4" />}
              <span>
                {isLocked ? `Finish Level ${selectedTown.id - 1} First` : `Play Level ${selectedTown.id}`}
              </span>
            </button>

            <button
              type="button"
              data-testid="map-drive-explore-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onDriveToTown(selectedTown.id, 'explore');
              }}
              className="flex items-center justify-center gap-1.5 font-display text-sm sm:text-base font-bold py-2.5 px-4 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-[#082032] border-2 border-[#172638] shadow-[0_3px_0_#172638] cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>Free Explore</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

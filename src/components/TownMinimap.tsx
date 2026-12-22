import React from 'react';
import { Radar } from 'lucide-react';
import { getTownLayoutWorldPositioned } from '../game/openWorld';
import { isTouchDevice } from '../game/platform';
import { getTownLayout } from '../game/townLayout';
import { GameMode, MinimapSnapshot } from '../game/types';

interface TownMinimapProps {
  minimap: MinimapSnapshot;
  cameraYawIndex: number;
  townId: number;
  gameMode: GameMode;
  /** Shrunk to a small radar button; tapping either version toggles it. */
  minimized: boolean;
  onToggleMinimized: () => void;
}

export const TownMinimap: React.FC<TownMinimapProps> = ({
  minimap,
  cameraYawIndex,
  townId,
  gameMode,
  minimized,
  onToggleMinimized,
}) => {
  if (minimized) {
    return (
      <button
        type="button"
        tabIndex={-1}
        data-testid="minimap-expand-btn"
        aria-label="Show minimap"
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleMinimized();
        }}
        className="pointer-events-auto w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#172638]/92 border-2 border-[#344b66] text-[#7dd3fc] flex items-center justify-center cursor-pointer shadow-[0_4px_12px_rgba(14,24,38,0.35)]"
      >
        <Radar className="w-4 h-4 sm:w-5 sm:h-5" />
      </button>
    );
  }

  const isOw = gameMode === 'openworld';
  const layout = isOw ? getTownLayoutWorldPositioned(townId) : getTownLayout(townId);
  const viewDeg = -cameraYawIndex * 90;

  const px = isOw ? (minimap.playerX ?? minimap.truckX) : minimap.truckX;
  const pz = isOw ? (minimap.playerZ ?? minimap.truckZ) : minimap.truckZ;
  const pHeading = isOw ? (minimap.playerHeading ?? minimap.truckHeading) : minimap.truckHeading;
  const playerDeg = (-pHeading * 180) / Math.PI;
  const truckDeg = (-minimap.truckHeading * 180) / Math.PI;
  const rivalDeg = minimap.rival ? (-minimap.rival.heading * 180) / Math.PI : 0;

  const halfSpan = isOw ? 64 : 52;
  const vbX = isOw ? px - halfSpan : -halfSpan;
  const vbZ = isOw ? pz - halfSpan : -halfSpan;
  const vbSize = halfSpan * 2;

  // Directional edge pointer toward active GPS town if outside radar window
  let gpsEdgeArrow: { x: number; z: number; angleDeg: number } | null = null;
  if (isOw && minimap.gpsTarget) {
    const dx = minimap.gpsTarget.x - px;
    const dz = minimap.gpsTarget.z - pz;
    const dist = Math.hypot(dx, dz);
    if (dist > 6) {
      const clampedR = Math.min(dist, halfSpan - 9);
      const ux = dx / dist;
      const uz = dz / dist;
      const ang = (Math.atan2(ux, -uz) * 180) / Math.PI;
      gpsEdgeArrow = {
        x: px + ux * clampedR,
        z: pz + uz * clampedR,
        angleDeg: ang,
      };
    }
  }

  // Active chore / contract target vector & edge indicator
  let taskMeta: {
    endX: number;
    endZ: number;
    angleDeg: number;
    inBounds: boolean;
    distM: number;
    color: string;
  } | null = null;
  if (isOw && minimap.taskTarget) {
    const dx = minimap.taskTarget.x - px;
    const dz = minimap.taskTarget.z - pz;
    const dist = Math.hypot(dx, dz);
    const color =
      minimap.taskTarget.phase === 'deliver'
        ? '#22c55e'
        : minimap.taskTarget.phase === 'contract'
          ? '#38bdf8'
          : '#f59e0b';
    const inBounds = dist <= halfSpan - 6;
    const ux = dist > 0.01 ? dx / dist : 0;
    const uz = dist > 0.01 ? dz / dist : -1;
    const clampedR = Math.min(dist, halfSpan - 7);
    taskMeta = {
      endX: inBounds ? minimap.taskTarget.x : px + ux * clampedR,
      endZ: inBounds ? minimap.taskTarget.z : pz + uz * clampedR,
      angleDeg: (Math.atan2(ux, -uz) * 180) / Math.PI,
      inBounds,
      distM: Math.round(dist),
      color,
    };
  }

  return (
    <button
      type="button"
      tabIndex={-1}
      data-testid="town-minimap"
      aria-label="Town radar minimap (tap to minimize)"
      onClick={(e) => {
        e.currentTarget.blur();
        onToggleMinimized();
      }}
      className="pointer-events-auto bg-[#172638]/92 border-2 border-[#344b66] rounded-xl p-1 sm:p-1.5 shadow-[0_4px_12px_rgba(14,24,38,0.35)] flex flex-col items-center cursor-pointer"
    >
      <div className="w-16 h-16 sm:w-[98px] sm:h-[98px] rounded-lg bg-[#0d1824] border border-[#283d55] overflow-hidden relative">
        <svg
          viewBox={`${vbX} ${vbZ} ${vbSize} ${vbSize}`}
          className="w-full h-full"
          style={{
            transform: `rotate(${viewDeg}deg)`,
            transition: 'transform 260ms ease-out',
          }}
        >
          {layout.waterStrip && (
            <rect
              x={layout.waterStrip.x - layout.waterStrip.w * 0.5}
              y={layout.waterStrip.z - layout.waterStrip.d * 0.5}
              width={layout.waterStrip.w}
              height={layout.waterStrip.d}
              fill="#0ea5e9"
              opacity={0.28}
            />
          )}

          {layout.roadSegments.map(([minX, maxX, minZ, maxZ], idx) => (
            <rect
              key={idx}
              x={minX}
              y={minZ}
              width={maxX - minX}
              height={maxZ - minZ}
              fill="#263b52"
              rx={1.5}
            />
          ))}

          <circle
            cx={layout.shortcutZone.x}
            cy={layout.shortcutZone.z}
            r={layout.shortcutZone.radius}
            fill="#0284c7"
            opacity={0.45}
          />

          <circle
            cx={layout.landmark.x}
            cy={layout.landmark.z}
            r={Math.max(2.6, layout.landmark.radius)}
            fill="#38bdf8"
            opacity={0.65}
          />

          <rect
            x={layout.garageZone.x - 2.8}
            y={layout.garageZone.z - 2.8}
            width={5.6}
            height={5.6}
            rx={1.1}
            fill="#f4b23c"
            opacity={0.8}
          />

          {layout.buildings
            .filter((b) => b.id === 'shuu-home')
            .map((home) => (
              <g key={home.id} transform={`translate(${home.x}, ${home.z})`}>
                <rect x={-3.4} y={-3.0} width={6.8} height={6.0} rx={1.2} fill="#10b981" stroke="#ffffff" strokeWidth={0.9} />
                <polygon points="0,-5.4 -4.1,-1.8 4.1,-1.8" fill="#fef3c7" stroke="#065f46" strokeWidth={0.7} />
              </g>
            ))}

          {minimap.remainingCells.map((pt, i) => (
            <circle
              key={i}
              cx={pt.x}
              cy={pt.z}
              r={1.5}
              fill={minimap.debrisColor}
              opacity={0.92}
            />
          ))}

          {minimap.pickups.map((p, i) => (
            <circle
              key={`p-${i}`}
              cx={p.x}
              cy={p.z}
              r={2.2}
              fill={p.kind === 'cocoa' ? '#fb923c' : '#facc15'}
              stroke="#0d1824"
              strokeWidth={0.75}
            />
          ))}

          {minimap.mission && (
            <g transform={`translate(${minimap.mission.x}, ${minimap.mission.z})`}>
              <circle r={6.0} fill="#fbbf24" opacity={0.32} />
              <polygon
                points="0,-4.4 4.4,0 0,4.4 -4.4,0"
                fill="#fbbf24"
                stroke="#ffffff"
                strokeWidth={0.9}
              />
            </g>
          )}

          {taskMeta && (
            <g>
              <line
                x1={px}
                y1={pz}
                x2={taskMeta.endX}
                y2={taskMeta.endZ}
                stroke={taskMeta.color}
                strokeWidth={1.7}
                strokeDasharray="3.2 2.4"
                strokeLinecap="round"
                opacity={0.95}
              />
              {taskMeta.inBounds ? (
                <g transform={`translate(${taskMeta.endX}, ${taskMeta.endZ})`}>
                  <circle r={5.4} fill={taskMeta.color} opacity={0.32} />
                  <polygon
                    points="0,-4.0 4.0,0 0,4.0 -4.0,0"
                    fill={taskMeta.color}
                    stroke="#ffffff"
                    strokeWidth={0.95}
                  />
                </g>
              ) : (
                <g transform={`translate(${taskMeta.endX}, ${taskMeta.endZ}) rotate(${taskMeta.angleDeg})`}>
                  <polygon
                    points="0,-5.4 4.1,3.8 0,1.6 -4.1,3.8"
                    fill={taskMeta.color}
                    stroke="#ffffff"
                    strokeWidth={0.95}
                  />
                </g>
              )}
            </g>
          )}

          {gpsEdgeArrow && (
            <g transform={`translate(${gpsEdgeArrow.x}, ${gpsEdgeArrow.z}) rotate(${gpsEdgeArrow.angleDeg})`}>
              <polygon
                points="0,-5.5 4.2,4.0 0,1.8 -4.2,4.0"
                fill="#22c55e"
                stroke="#ffffff"
                strokeWidth={0.9}
              />
            </g>
          )}

          {minimap.rival && (
            <g transform={`translate(${minimap.rival.x}, ${minimap.rival.z}) rotate(${rivalDeg})`}>
              <polygon
                points="0,4.2 -3.1,-3.1 0,-1.5 3.1,-3.1"
                fill="#2dd4bf"
                stroke="#0d1824"
                strokeWidth={0.8}
                strokeLinejoin="round"
              />
            </g>
          )}

          {/* Truck pin when on foot */}
          {isOw && (minimap.playerX !== minimap.truckX || minimap.playerZ !== minimap.truckZ) && (
            <g transform={`translate(${minimap.truckX}, ${minimap.truckZ}) rotate(${truckDeg})`}>
              <rect x={-2.6} y={-3.4} width={5.2} height={6.8} rx={1.2} fill="#f4b23c" stroke="#0d1824" strokeWidth={0.8} />
            </g>
          )}

          {/* Active Shuu / Truck player arrow */}
          <g transform={`translate(${px}, ${pz}) rotate(${playerDeg})`}>
            <polygon
              points="0,5.2 -3.8,-3.8 0,-2.0 3.8,-3.8"
              fill="#5ec8f2"
              stroke="#ffffff"
              strokeWidth={0.95}
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </div>
      {/* Text footer only on keyboard/mouse screens; phones keep the radar picture alone */}
      {!isTouchDevice && (
        <div className="mt-1 w-full flex items-center justify-between gap-2 px-0.5 text-[8px] sm:text-[9px] font-bold uppercase tracking-wider text-[#9fc2e3]">
          <span>
            {isOw
              ? taskMeta
                ? 'Task'
                : minimap.gpsTarget
                  ? 'GPS'
                  : 'World'
              : minimap.mission
                ? 'SOS!'
                : 'Radar'}
          </span>
          <span className="text-[#ffd470] tabular-nums">
            {isOw && taskMeta
              ? `${taskMeta.distM}m`
              : isOw && minimap.gpsTarget
                ? minimap.gpsTarget.name.split(' ')[0]
                : `${minimap.pickups.length} Loot`}
          </span>
        </div>
      )}
    </button>
  );
};

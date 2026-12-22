import { getTownLayout } from './townLayout';
import { RescueMission, SnowCell } from './types';

export function spawnRescueMission(
  missionSeq: number,
  truckX: number,
  truckZ: number,
  townId = 1,
): RescueMission {
  const sites = getTownLayout(townId).missionSites;
  let bestIdx = missionSeq % sites.length;
  let bestDistSq = -1;

  for (let offset = 0; offset < sites.length; offset++) {
    const idx = (missionSeq + offset) % sites.length;
    const site = sites[idx];
    const dSq = (site.x - truckX) ** 2 + (site.z - truckZ) ** 2;
    if (dSq > 196) {
      bestIdx = idx;
      break;
    }
    if (dSq > bestDistSq) {
      bestDistSq = dSq;
      bestIdx = idx;
    }
  }

  const chosen = sites[bestIdx];
  return {
    id: missionSeq,
    title: chosen.title,
    x: chosen.x,
    z: chosen.z,
    facing: chosen.facing,
    vehicleColor: chosen.vehicleColor,
    rewardCoins: 12,
    rewardScore: 400,
  };
}

export interface RescueEvaluation {
  progressPct: number;
  completed: boolean;
  autoClearedCells: SnowCell[];
}

export function evaluateRescueMission(
  mission: RescueMission,
  snowCells: SnowCell[],
  truckX: number,
  truckZ: number,
): RescueEvaluation {
  const zoneRadiusSq = 5.4 * 5.4;
  let totalNear = 0;
  let clearedNear = 0;
  const remainingNear: SnowCell[] = [];

  for (let i = 0; i < snowCells.length; i++) {
    const c = snowCells[i];
    const dSq = (c.x - mission.x) ** 2 + (c.z - mission.z) ** 2;
    if (dSq <= zoneRadiusSq) {
      totalNear++;
      if (c.cleared) {
        clearedNear++;
      } else {
        remainingNear.push(c);
      }
    }
  }

  const ratio = totalNear > 0 ? clearedNear / totalNear : 1;
  const progressPct = Math.min(100, Math.round(ratio * 100));

  const truckDistSq = (truckX - mission.x) ** 2 + (truckZ - mission.z) ** 2;
  const truckAtScene = truckDistSq <= 4.7 * 4.7;
  const completed = truckAtScene && (ratio >= 0.68 || remainingNear.length <= 4);

  const autoClearedCells: SnowCell[] = [];
  if (completed) {
    for (const c of remainingNear) {
      c.cleared = true;
      c.clearAnim = 0.01;
      autoClearedCells.push(c);
    }
  }

  return {
    progressPct: completed ? 100 : progressPct,
    completed,
    autoClearedCells,
  };
}

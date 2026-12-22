import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyUpgradePurchase,
  canBuyUpgrade,
  computeTruckStats,
  DEFAULT_UPGRADES,
  getUpgradeCost,
  getUpgradeRequiredLevel,
} from './upgrades';
import {
  buildObstacleBoxes,
  buildWaterObstacleBoxesForLayout,
  generateLevelPickups,
  generateShiftSnowCells,
  getTownLayout,
  ICE_PATCHES,
  isPointOnRoad,
  SHORTCUT_ZONE,
  SPAWN_POINT,
  TOWN_LAYOUTS,
  TOWN_RAMPS,
  WORLD_PLAY_RADIUS,
} from './townLayout';
import { createInitialTruckState, getPlowBladeCenter, stepTruckPhysics } from './physics';
import {
  computeLevelCompletionReward,
  createInitialComboState,
  sweepPickups,
  sweepSnowCells,
  tickComboState,
} from './scoring';
import { LEVEL_CHAPTERS, LEVELS, WEATHERS, getLevelSpec, getNextWeather } from './levels';
import { purchaseOrEquipSkin } from './skins';
import {
  computeJoystickInput,
  computePointerSteering,
  mergeTruckInputs,
} from './controls';
import { purchaseOrEquipGadget } from './gadgets';
import { evaluateRescueMission, spawnRescueMission } from './missions';
import { createInitialRivalState, stepRivalAI } from './rival';
import {
  createDestructibleProps,
  createInitialApologyState,
  createInteractiveProps,
  createVillagerStates,
  finishApologyEncounter,
  getSeasonalWardrobeSpec,
  stepApologyEncounter,
  stepDestructibleProps,
  stepInteractiveProps,
  stepVillagerInteractions,
  triggerHornInteractions,
} from './interactions';
import { PROPS, VILLAGERS } from './townLayout';
import {
  computeBridgeColliderCircles,
  findShortestWorldRoute,
  getOpenWorldTerrainY,
  OPEN_WORLD_TOWNS,
  WORLD_ROAD_LINKS,
  WORLD_SIGNPOSTS,
  worldToMapPercent,
} from './openWorld';
import {
  calculateSliderMoodPreview,
  createTownChoreBargain,
  submitBargainOffer,
} from './chores';
import {
  applyCafeWarmup,
  applyEatAction,
  applyFuelCanCollect,
  applyRefuelTruckFromCan,
  applySleepAction,
  buildHighwayDitchRescues,
  findClearBazaarSpots,
  findClearNoticeBoardSpot,
  findClearStreetVehicleSpots,
  findLampBuntingPairs,
  generateNoticeContractsForTown,
  getDayNightLighting,
  getGarageRefuelCost,
  getRegionPerks,
  lerpHexColor,
  stepFuelAndWarmth,
  stepPlayerVitals,
  stepTrailerKinematics,
  stepWinchPull,
  WINCH_SNAP_RANGE_M,
} from './worldSystems';
import { pickBuildingVisualVariant } from './models';
import {
  canEnterTruck,
  computeWalkKeyMove,
  computeWalkMouseLookDelta,
  createInitialShuuWalkState,
  getRampSurfaceY,
  getSnowSurfaceY,
  stepShuuWalk,
  tryEnterTruck,
  tryExitTruck,
} from './playerWalk';
import { getShortcutPondSpec } from './models';

test('all 8 towns have valid on-road spawns, off-road villagers, snow cells, pickups, and expanded world boundary', () => {
  assert.ok(WORLD_PLAY_RADIUS >= 56, `expected expanded world radius >= 56, got ${WORLD_PLAY_RADIUS}`);
  assert.equal(LEVELS.length, 8);
  assert.equal(Object.keys(TOWN_LAYOUTS).length, 8);

  const uniqueLandmarks = new Set(LEVELS.map((l) => l.landmark));
  assert.equal(uniqueLandmarks.size, 8, 'each town should feature a unique signature landmark');

  for (const lvl of LEVELS) {
    const layout = getTownLayout(lvl.id);
    assert.equal(
      isPointOnRoad(layout.spawnPoint.x, layout.spawnPoint.z, 0, lvl.id),
      true,
      `Town ${lvl.id} spawn should sit on road`,
    );

    const obstacles = buildObstacleBoxes(lvl.id);
    for (const box of obstacles) {
      const dx = Math.abs(layout.spawnPoint.x - box.x);
      const dz = Math.abs(layout.spawnPoint.z - box.z);
      assert.equal(
        dx < box.halfW + 1.5 && dz < box.halfD + 1.5,
        false,
        `Town ${lvl.id} spawn overlaps obstacle`,
      );
    }

    for (const v of layout.villagers) {
      assert.equal(
        isPointOnRoad(v.x, v.z, 0, lvl.id),
        false,
        `Town ${lvl.id} villager ${v.id} at (${v.x}, ${v.z}) should sit off road`,
      );
      for (const b of layout.buildings) {
        const insideBuilding =
          Math.abs(v.x - b.x) < b.w * 0.5 && Math.abs(v.z - b.z) < b.d * 0.5;
        assert.equal(
          insideBuilding,
          false,
          `Town ${lvl.id} villager ${v.id} overlaps building ${b.id}`,
        );
      }
    }

    const cells = generateShiftSnowCells(lvl.id);
    assert.ok(cells.length > 250, `Town ${lvl.id} should spawn >250 snow cells, got ${cells.length}`);
    const pickups = generateLevelPickups(lvl.id);
    assert.ok(pickups.length >= 5, `Town ${lvl.id} should spawn >=5 pickups`);
  }
});

test('progressive 4-speed gear system accelerates smoothly from G1 through G4 and uses R in reverse', () => {
  const truck = createInitialTruckState(1);
  const stats = computeTruckStats(DEFAULT_UPGRADES);
  const obstacles = buildObstacleBoxes(1);

  assert.equal(truck.gearIndex, 1);

  // Brief start -> still in Gear 1 and gentle launch speed
  for (let i = 0; i < 6; i++) {
    stepTruckPhysics(truck, { throttle: 1, steer: 0, drift: false, boost: false }, stats, obstacles, 0.033);
  }
  assert.equal(truck.gearIndex, 1);
  assert.ok(truck.speed < 8, `early Gear 1 launch should be smooth, got ${truck.speed}`);

  // Sustain full throttle -> shifts progressively through G2, G3, G4
  const seenGears = new Set<number>([truck.gearIndex]);
  let sawShiftPause = false;
  for (let i = 0; i < 95; i++) {
    const res = stepTruckPhysics(
      truck,
      { throttle: 1, steer: 0, drift: false, boost: false },
      stats,
      obstacles,
      0.033,
    );
    if (res.gearChangedTo) seenGears.add(res.gearChangedTo);
    seenGears.add(truck.gearIndex);
    if (truck.shiftPauseTimer > 0) sawShiftPause = true;
  }

  assert.ok(seenGears.has(1));
  assert.ok(seenGears.has(2));
  assert.ok(seenGears.has(3));
  assert.ok(seenGears.has(4));
  assert.equal(sawShiftPause, true, 'gear upshift should trigger brief clutch pause');
  assert.ok(truck.z < SPAWN_POINT.z - 8, 'truck should advance north (-Z)');

  // Reverse input switches to R (-1)
  const revTruck = createInitialTruckState(1);
  for (let i = 0; i < 15; i++) {
    stepTruckPhysics(
      revTruck,
      { throttle: -1, steer: 0, drift: false, boost: false },
      stats,
      obstacles,
      0.033,
    );
  }
  assert.equal(revTruck.gearIndex, -1);
});

test('steering sensitivity scales trackpad pointer steering and yaw turn speed smoothly', () => {
  const lowSteer = computePointerSteering(0, 16, Math.PI, 12, 4, false, false, false, 0.3);
  const highSteer = computePointerSteering(0, 16, Math.PI, 12, 4, false, false, false, 1.3);
  assert.ok(
    Math.abs(lowSteer.steer) < Math.abs(highSteer.steer),
    `lower sensitivity (${lowSteer.steer}) should steer gentler than high (${highSteer.steer})`,
  );

  // Also test yaw difference in physics
  const gentleTruck = createInitialTruckState(1);
  const crispTruck = createInitialTruckState(1);
  const stats = computeTruckStats(DEFAULT_UPGRADES);
  const obstacles = buildObstacleBoxes(1);

  for (let i = 0; i < 20; i++) {
    stepTruckPhysics(gentleTruck, { throttle: 1, steer: 1, drift: false, boost: false }, stats, obstacles, 0.033, 1.15, [], null, false, 0.35);
    stepTruckPhysics(crispTruck, { throttle: 1, steer: 1, drift: false, boost: false }, stats, obstacles, 0.033, 1.15, [], null, false, 1.25);
  }
  const gentleYawDelta = Math.abs(gentleTruck.heading - Math.PI);
  const crispYawDelta = Math.abs(crispTruck.heading - Math.PI);
  assert.ok(
    gentleYawDelta < crispYawDelta * 0.75,
    `gentle sensitivity yaw (${gentleYawDelta}) should be substantially calmer than crisp (${crispYawDelta})`,
  );
});

test('snow sweeping clears nearby cells and drift boosts combo multiplier', () => {
  const stats = computeTruckStats(DEFAULT_UPGRADES);
  const combo = createInitialComboState();
  const cells = generateShiftSnowCells(1).slice(0, 12);
  const truck = createInitialTruckState(1);
  const blade = getPlowBladeCenter(truck);
  cells.forEach((c, idx) => {
    c.x = blade.x + (idx % 3) * 0.4;
    c.z = blade.z + Math.floor(idx / 3) * 0.4;
    c.cleared = false;
  });

  const res = sweepSnowCells(cells, blade.x, blade.z, stats.bladeRadius, true, combo, stats);
  assert.equal(res.newlyCleared.length, 12);
  assert.ok(combo.multiplier >= 3, 'drift + 12 cells should raise combo multiplier');
  assert.equal(res.coinsEarned, 0, 'snow clearing grants score/progress without flooding coins');
  assert.ok(res.scoreEarned > 0, 'snow clearing grants score points');

  const bank = tickComboState(combo, false, 3.0);
  assert.ok(bank.bankedPoints > 0);
  assert.equal(combo.multiplier, 1);
});

test('shop upgrade purchases deduct coins, enforce level-gated 5-tier cap, and improve stats', () => {
  const baseStats = computeTruckStats(DEFAULT_UPGRADES);
  const cost0 = getUpgradeCost('blade', 0);
  assert.equal(cost0, 100);
  assert.equal(getUpgradeCost('blade', 1), 180);
  assert.equal(getUpgradeCost('blade', 2), 280);
  assert.equal(getUpgradeCost('blade', 3), 420);
  assert.equal(getUpgradeCost('blade', 4), 600);
  assert.equal(getUpgradeCost('blade', 5), Infinity);

  assert.equal(getUpgradeRequiredLevel(0), 1);
  assert.equal(getUpgradeRequiredLevel(1), 2);
  assert.equal(getUpgradeRequiredLevel(2), 3);
  assert.equal(getUpgradeRequiredLevel(3), 5);
  assert.equal(getUpgradeRequiredLevel(4), 7);

  assert.equal(canBuyUpgrade(cost0 - 1, 'blade', DEFAULT_UPGRADES, 1), false);
  assert.equal(canBuyUpgrade(cost0, 'blade', DEFAULT_UPGRADES, 1), true);

  const bought = applyUpgradePurchase(cost0 + 500, DEFAULT_UPGRADES, 'blade', 1);
  assert.equal(bought.success, true);
  assert.equal(bought.coins, 500);
  assert.equal(bought.levels.blade, 1);

  // Tier 2 cannot be unlocked while highestUnlockedLevel is still 1 (prevents over-upgrading early)
  assert.equal(canBuyUpgrade(500, 'blade', bought.levels, 1), false);
  assert.equal(canBuyUpgrade(500, 'blade', bought.levels, 2), true);

  const upgradedStats = computeTruckStats(bought.levels);
  assert.ok(upgradedStats.bladeRadius > baseStats.bladeRadius);
});

test('level completion coin rewards scale by 1-3 stars and pace upgrades cleanly across levels', () => {
  const l1ThreeStar = computeLevelCompletionReward({
    levelId: 1,
    clearedPct: 90,
    targetPct: 74,
    timeRemaining: 50,
    previousStars: 0,
    rivalEnabled: false,
    beatRival: false,
  });
  assert.equal(l1ThreeStar.stars, 3);
  assert.equal(l1ThreeStar.isFirstClear, true);
  assert.equal(l1ThreeStar.coinsEarned, 156);

  const l2OneStar = computeLevelCompletionReward({
    levelId: 2,
    clearedPct: 74,
    targetPct: 74,
    timeRemaining: 5,
    previousStars: 0,
    rivalEnabled: false,
    beatRival: false,
  });
  assert.equal(l2OneStar.stars, 1);
  assert.ok(l2OneStar.coinsEarned < 190);

  const l2ThreeStar = computeLevelCompletionReward({
    levelId: 2,
    clearedPct: 88,
    targetPct: 74,
    timeRemaining: 45,
    previousStars: 0,
    rivalEnabled: false,
    beatRival: false,
  });

  // Even maxing 3-star clears on Level 1 + Level 2 (~403 coins) cannot unlock all 4 Tier-1+Tier-2 upgrades (4*280 = 1120)
  const earlyTotal = l1ThreeStar.coinsEarned + l2ThreeStar.coinsEarned;
  assert.ok(earlyTotal < 450, `early L1+L2 payout (${earlyTotal}) should prevent early maxing`);

  // Replaying an already 3-starred level pays modest replay bonus rather than full payout
  const l1Replay = computeLevelCompletionReward({
    levelId: 1,
    clearedPct: 90,
    targetPct: 74,
    timeRemaining: 50,
    previousStars: 3,
    rivalEnabled: false,
    beatRival: false,
  });
  assert.equal(l1Replay.isFirstClear, false);
  assert.ok(l1Replay.coinsEarned < 40);
});

test('towns span distinct seasons and hazards across 8 towns', () => {
  assert.equal(LEVEL_CHAPTERS.length, 4);
  assert.equal(getLevelSpec(2).weather, 'blizzard');
  assert.equal(getLevelSpec(3).weather, 'autumn');
  assert.equal(getLevelSpec(4).weather, 'spring');
  assert.equal(getLevelSpec(5).weather, 'summer');
  assert.equal(getLevelSpec(6).weather, 'aurora');
  assert.equal(WEATHERS.autumn.debrisLabel, 'Leaves');
  assert.equal(WEATHERS.autumn.hazardLabel, 'Mud Puddle');
  assert.equal(WEATHERS.spring.debrisLabel, 'Petals');
  assert.equal(WEATHERS.summer.debrisLabel, 'Sand');
  assert.equal(WEATHERS.winter.debrisLabel, 'Snow');
  assert.equal(getNextWeather('winter'), 'blizzard');
  assert.equal(getNextWeather('aurora'), 'winter');
});

test('car skins and gadgets unlock, deduct coins, and equip cleanly', () => {
  const buySkin = purchaseOrEquipSkin(120, ['crimson'], 'crimson', 'glacier');
  assert.equal(buySkin.success, true);
  assert.equal(buySkin.coins, 40);
  assert.equal(buySkin.equippedSkin, 'glacier');

  const buyGadget = purchaseOrEquipGadget(200, ['salt'], 'salt', 'magnet');
  assert.equal(buyGadget.success, true);
  assert.equal(buyGadget.coins, 50);
  assert.equal(buyGadget.equippedGadget, 'magnet');
});

test('pickups, rescue missions across towns, and rival AI operate cleanly', () => {
  const pickups = generateLevelPickups(3);
  assert.ok(pickups.length >= 5);
  const first = pickups[0];
  const res = sweepPickups(pickups, first.x, first.z);
  assert.equal(res.collected.length, 1);
  assert.ok(res.bonusCoins >= 3);

  const mission = spawnRescueMission(1, 0, 12, 2);
  const cells2 = generateShiftSnowCells(2);
  let kept = 0;
  for (const c of cells2) {
    const dSq = (c.x - mission.x) ** 2 + (c.z - mission.z) ** 2;
    if (dSq <= 5.4 * 5.4) {
      if (kept < 2) {
        c.cleared = false;
        kept++;
      } else {
        c.cleared = true;
      }
    }
  }
  const nearRes = evaluateRescueMission(mission, cells2, mission.x + 1.0, mission.z);
  assert.equal(nearRes.completed, true);

  const rival = createInitialRivalState(2);
  const obstacles2 = buildObstacleBoxes(2);
  for (let i = 0; i < 90; i++) {
    stepRivalAI(rival, cells2, obstacles2, 0.033);
  }
  assert.ok(rival.speed > 5, 'rival should accelerate in Town 2');
});

test('stunt ramps launch airborne arc, shortcut flags speed zone, and salt neutralizes hazards', () => {
  const truck = createInitialTruckState(1);
  const stats = computeTruckStats(DEFAULT_UPGRADES);
  const obstacles = buildObstacleBoxes(1);

  const ramp = TOWN_RAMPS[0];
  truck.x = ramp.x;
  truck.z = ramp.z;
  truck.vx = 0;
  truck.vz = -12;
  truck.speed = 12;

  const launch = stepTruckPhysics(
    truck,
    { throttle: 1, steer: 0, drift: false, boost: false },
    stats,
    obstacles,
    0.033,
    1.15,
    TOWN_RAMPS,
    SHORTCUT_ZONE,
    false,
  );
  assert.equal(launch.launchedStunt, true);
  assert.equal(truck.airborne, true);

  // Check frozen shortcut detection
  truck.airborne = false;
  truck.y = 0;
  truck.x = SHORTCUT_ZONE.x;
  truck.z = SHORTCUT_ZONE.z;
  const sc = stepTruckPhysics(
    truck,
    { throttle: 1, steer: 0, drift: false, boost: false },
    stats,
    obstacles,
    0.033,
    1.15,
    TOWN_RAMPS,
    SHORTCUT_ZONE,
    false,
  );
  assert.equal(sc.onShortcut, true);

  // Check salt neutralizes ice
  truck.x = ICE_PATCHES[0].x;
  truck.z = ICE_PATCHES[0].z;
  const iced = stepTruckPhysics(truck, { throttle: 0, steer: 0, drift: false, boost: false }, stats, obstacles, 0.033, 1.15, TOWN_RAMPS, SHORTCUT_ZONE, false);
  assert.equal(iced.onIce, true);
  const salted = stepTruckPhysics(truck, { throttle: 0, steer: 0, drift: false, boost: false }, stats, obstacles, 0.033, 1.15, TOWN_RAMPS, SHORTCUT_ZONE, true);
  assert.equal(salted.onIce, false);
});

test('joystick input merges safely and pointer steering tracks targets', () => {
  const forward = computeJoystickInput(0.15, -0.95, false, true);
  assert.ok(forward.throttle > 0.9);
  const merged = mergeTruckInputs([
    { throttle: 0, steer: 0, drift: false, boost: false },
    { throttle: 0.8, steer: -0.5, drift: false, boost: true },
  ]);
  assert.equal(merged.throttle, 0.8);
  assert.equal(merged.boost, true);
});

test('interactive cones knock tumbling and horn splashes fountain', () => {
  const layout1 = getTownLayout(1);
  const props = createInteractiveProps(layout1.landmark.x, layout1.landmark.z, layout1.bellSpots);
  const cone = props.find((p) => p.kind === 'cone')!;
  const stepCone = stepInteractiveProps(props, cone.x, cone.z + 1.0, 0, -10, 10, 0.033);
  assert.equal(stepCone.conesKnocked, 1);
  assert.equal(cone.knocked, true);

  const cheerTimers = new Float32Array(VILLAGERS.length);
  const hornFountain = triggerHornInteractions(
    props,
    VILLAGERS,
    cheerTimers,
    layout1.landmark.x + 2.5,
    layout1.landmark.z,
    9.5,
  );
  assert.equal(hornFountain.fountainSplashed, true);
});

test('hitting a villager applies knockback fall, driver apology timeline, and recovery', () => {
  const villagers = createVillagerStates(VILLAGERS);
  const apology = createInitialApologyState();
  const target = villagers[0];
  const origX = target.x;
  const origZ = target.z;

  const hit = stepVillagerInteractions(
    villagers,
    VILLAGERS,
    apology,
    target.x,
    target.z + 1.5,
    Math.PI,
    12.5,
    target.x,
    target.z + 0.1,
    0.033,
    1.0,
  );
  assert.equal(hit.triggeredApology, true);
  assert.equal(apology.active, true);
  assert.equal(apology.phase, 'exiting');
  assert.ok(target.knockVelY > 3.5, 'knockback should launch villager upward');
  assert.ok(Math.hypot(target.knockVelX, target.knockVelZ) > 4, 'knockback should push villager back');

  let maxY = 0;
  let maxFall = 0;
  const seenPhases = new Set<string>([apology.phase]);
  for (let i = 0; i < 140; i++) {
    stepApologyEncounter(apology, villagers, 0.033);
    seenPhases.add(apology.phase);
    maxY = Math.max(maxY, target.y);
    maxFall = Math.max(maxFall, target.fallProgress);
    if (!apology.active) break;
  }

  assert.ok(maxY > 0.35, `villager should bounce into the air during knockback, got maxY=${maxY}`);
  assert.ok(maxFall > 0.85, `villager should fall onto ground before getting helped up, got maxFall=${maxFall}`);
  assert.ok(Math.hypot(target.x - origX, target.z - origZ) > 0.5, 'villager should shift from knockback');
  assert.ok(seenPhases.has('apologizing'));
  assert.ok(seenPhases.has('forgiven'));
  assert.equal(apology.active, false);
  assert.equal(target.fallProgress, 0, 'villager should stand back up on forgiveness');

  apology.active = true;
  finishApologyEncounter(apology, villagers);
  assert.equal(apology.active, false);
});

test('trees and snowmen bend on light hit and snap on strong hit', () => {
  const destructibles = createDestructibleProps(PROPS);
  const pine = destructibles.find((d) => d.kind === 'pine')!;
  const truck = createInitialTruckState(1);
  truck.x = pine.x;
  truck.z = pine.z + 1.4;
  truck.vz = -5.5;
  truck.speed = 5.5;

  const lightHit = stepDestructibleProps(destructibles, truck, pine.x, pine.z + 0.3, 0.033);
  assert.equal(lightHit.bentCount, 1);
  assert.equal(pine.broken, false);

  for (let i = 0; i < 20; i++) {
    stepDestructibleProps(destructibles, { ...truck, x: 99, z: 99, vx: 0, vz: 0, speed: 0 }, 99, 99, 0.033);
  }

  truck.x = pine.x;
  truck.z = pine.z + 1.4;
  truck.vz = -18.5;
  truck.speed = 18.5;
  truck.isBoosting = true;

  const strongHit = stepDestructibleProps(destructibles, truck, pine.x, pine.z + 0.3, 0.033);
  assert.equal(strongHit.brokeCount, 1);
  assert.equal(pine.broken, true);
});

test('speed limit governor caps forward speed smoothly across boost and scaled gears', () => {
  const truck = createInitialTruckState(1);
  truck.x = -34;
  truck.z = 40;
  truck.heading = Math.PI / 2;
  const stats = computeTruckStats({ blade: 3, engine: 4, tires: 2, boost: 3 });
  const obstacles = buildObstacleBoxes(1);

  for (let i = 0; i < 120; i++) {
    stepTruckPhysics(
      truck,
      { throttle: 1, steer: 0, drift: false, boost: true },
      stats,
      obstacles,
      0.033,
      1.15,
      [],
      null,
      false,
      0.65,
      ICE_PATCHES,
      WORLD_PLAY_RADIUS,
      35,
    );
  }

  const speedKmh = truck.speed * 3.2;
  assert.ok(speedKmh <= 35.5, `expected capped speed <= 35.5 km/h, got ${speedKmh}`);
  assert.ok(speedKmh >= 33.0, `expected truck to accelerate near limit 35 km/h, got ${speedKmh}`);
  assert.equal(truck.gearIndex, 4, 'scaled transmission should smoothly reach G4 even under speed cap');
});

test('villagers move autonomously along town pathways and wear weather-appropriate seasonal outfits', () => {
  const layout1 = getTownLayout(1);
  const states = createVillagerStates(layout1.villagers);
  const apology = createInitialApologyState();

  const wanderers = states.filter((_, idx) => layout1.villagers[idx].activity === 'wander');
  assert.ok(wanderers.length >= 2, 'Town 1 should have wandering villagers');

  const initialPositions = wanderers.map((w) => ({ x: w.x, z: w.z }));
  const phaseSet = new Set(states.map((s) => Number(s.phaseOffset.toFixed(3))));
  assert.equal(phaseSet.size, states.length, 'villagers should have unique motion phase offsets');

  for (let i = 0; i < 160; i++) {
    stepVillagerInteractions(
      states,
      layout1.villagers,
      apology,
      0,
      16,
      Math.PI,
      0,
      0,
      14,
      0.05,
      i * 0.05,
      {
        roadSegments: layout1.roadSegments,
        buildings: layout1.buildings,
        worldRadius: layout1.worldRadius,
      },
    );
  }

  const movedCount = wanderers.filter((w, idx) => {
    const start = initialPositions[idx];
    return Math.hypot(w.x - start.x, w.z - start.z) > 1.2;
  }).length;
  assert.ok(movedCount >= 1, 'at least one wandering villager should roam along pathways');

  const activities = new Set(layout1.villagers.map((v) => v.activity));
  assert.ok(activities.has('cook'));
  assert.ok(activities.has('fish'));
  assert.ok(activities.has('build'));

  const winterWear = getSeasonalWardrobeSpec('winter');
  const blizzardWear = getSeasonalWardrobeSpec('blizzard');
  const springWear = getSeasonalWardrobeSpec('spring');
  const summerWear = getSeasonalWardrobeSpec('summer');
  const autumnWear = getSeasonalWardrobeSpec('autumn');

  assert.equal(winterWear.hasScarf, true);
  assert.equal(winterWear.hatKind, 'beanie');
  assert.equal(blizzardWear.hasFurTrim, true);
  assert.equal(springWear.hasScarf, false);
  assert.equal(springWear.shortSleeves, true);
  assert.equal(springWear.hatKind, 'cap');
  assert.equal(summerWear.shorts, true);
  assert.equal(summerWear.shortSleeves, true);
  assert.equal(summerWear.hasSunglasses, true);
  assert.equal(summerWear.hatKind, 'sunhat');
  assert.equal(autumnWear.hatKind, 'beret');
  assert.equal(autumnWear.hasMittens, false);
});

test('open world defines 20 varied connected towns, junction signposts, and flat road/town elevation', () => {
  assert.equal(OPEN_WORLD_TOWNS.length, 20);
  const uniqueNames = new Set(OPEN_WORLD_TOWNS.map((t) => t.name));
  assert.equal(uniqueNames.size, 20, 'all 20 open-world towns should have unique names');

  const visualStyles = new Set(OPEN_WORLD_TOWNS.map((t) => t.visualStyle));
  assert.ok(visualStyles.size >= 5, `expected diverse town visual styles, got ${visualStyles.size}`);

  const roadSurfaces = new Set(OPEN_WORLD_TOWNS.map((t) => t.roadSurface));
  assert.ok(roadSurfaces.size >= 5, `expected diverse town road surfaces, got ${roadSurfaces.size}`);

  assert.ok(WORLD_ROAD_LINKS.length >= 30, 'expected extensive inter-town road & footpath network');
  assert.ok(WORLD_SIGNPOSTS.length >= 18, 'expected junction signposts across towns');

  for (const town of OPEN_WORLD_TOWNS) {
    assert.equal(
      getOpenWorldTerrainY(town.worldX, town.worldZ),
      0,
      `town ${town.name} center must stay flat at y=0`,
    );
  }

  for (const link of WORLD_ROAD_LINKS) {
    const mid = link.points[Math.floor(link.points.length / 2)];
    assert.equal(
      getOpenWorldTerrainY(mid.x, mid.z),
      0,
      `road/footpath corridor ${link.id} should stay flat at y=0`,
    );
  }

  const walkRoute = findShortestWorldRoute(1, 20, true);
  const driveRoute = findShortestWorldRoute(1, 20, false);
  assert.equal(walkRoute.townIdsPath[0], 1);
  assert.equal(walkRoute.townIdsPath[walkRoute.townIdsPath.length - 1], 20);
  assert.ok(walkRoute.waypoints.length >= 3);
  assert.ok(driveRoute.totalDistanceM >= walkRoute.totalDistanceM * 0.5);
});

test('Shuu exits truck safely when slowed down, sprints on foot, and climbs back in', () => {
  const truck = createInitialTruckState(1);
  const shuu = createInitialShuuWalkState();
  const obstacles = buildObstacleBoxes(1);

  // Block exiting at high speed
  truck.speed = 11.2;
  const blocked = tryExitTruck(shuu, truck, obstacles, getOpenWorldTerrainY);
  assert.equal(blocked.exited, false);
  assert.equal(shuu.active, false);

  // Allow exiting when slowed/parked
  truck.speed = 1.4;
  const exited = tryExitTruck(shuu, truck, obstacles, getOpenWorldTerrainY);
  assert.equal(exited.exited, true);
  assert.equal(shuu.active, true);
  assert.equal(canEnterTruck(shuu, truck), true);

  const startX = shuu.x;
  const startZ = shuu.z;
  for (let i = 0; i < 40; i++) {
    stepShuuWalk(
      shuu,
      { forward: 1, strafe: 0, yawDelta: 0, pitchDelta: 0, sprint: true },
      obstacles,
      getOpenWorldTerrainY,
      true,
      0.04,
    );
  }
  const walkedDist = Math.hypot(shuu.x - startX, shuu.z - startZ);
  assert.ok(walkedDist > 6, `Shuu should walk & sprint away cleanly, moved ${walkedDist}`);
  assert.ok(shuu.stamina < 100, 'sprinting should drain stamina');
  assert.equal(canEnterTruck(shuu, truck), false, 'too far from truck to enter directly');

  // Walk back near truck and climb back in
  shuu.x = truck.x + 1.8;
  shuu.z = truck.z + 1.2;
  assert.equal(canEnterTruck(shuu, truck), true);
  assert.equal(tryEnterTruck(shuu, truck), true);
  assert.equal(shuu.active, false);
});

test('villager chore bargaining responds smoothly to slider mood and accepts fair or counters greedy asks', () => {
  const deal = createTownChoreBargain(1, 'v1', 'Baker Martha', 'cook', 45, 2, 1);
  assert.equal(deal.status, 'negotiating');
  assert.ok(deal.basePay > 20);
  assert.ok(deal.maxAskPay > deal.basePay);

  const fairPreview = calculateSliderMoodPreview(deal.basePay, deal.basePay, 72, 45);
  const greedyPreview = calculateSliderMoodPreview(deal.basePay, deal.maxAskPay, 72, 45);
  assert.ok(
    fairPreview.moodScore > greedyPreview.moodScore,
    `fair ask mood (${fairPreview.moodScore}) should exceed max ask mood (${greedyPreview.moodScore})`,
  );

  // Accepting fair pay succeeds immediately and increases villager trust
  const accepted = submitBargainOffer(deal, deal.basePay, 45);
  assert.equal(accepted.bargain.status, 'accepted');
  assert.ok(accepted.acceptedChore !== null);
  assert.ok(accepted.trustDelta > 0);

  // Pushing way over budget lowers mood and counters, then walks away after max attempts
  let pushState = createTownChoreBargain(2, 'v2', 'Angler Erik', 'fish', 20, 0, 2);
  for (let i = 0; i < pushState.maxAttempts; i++) {
    const out = submitBargainOffer(pushState, pushState.maxAskPay, 20);
    pushState = out.bargain;
    if (pushState.status === 'walked_away') break;
  }
  assert.equal(pushState.status, 'walked_away');
});

test('Shuu bodyHeading smoothly turns left/right/back into strafe travel direction when pressing A/D/S', () => {
  const shuu = createInitialShuuWalkState();
  shuu.active = true;
  shuu.pov = 'tpp';
  shuu.heading = Math.PI; // Camera facing North (-Z)
  shuu.bodyHeading = Math.PI;

  // Hold A (strafe = -1 -> moves screen-left / -X)
  for (let i = 0; i < 20; i++) {
    stepShuuWalk(
      shuu,
      { forward: 0, strafe: -1, yawDelta: 0, pitchDelta: 0, sprint: false },
      [],
      getOpenWorldTerrainY,
      false,
      0.04,
    );
  }
  const diffLeft = Math.atan2(
    Math.sin(shuu.bodyHeading - -Math.PI / 2),
    Math.cos(shuu.bodyHeading - -Math.PI / 2),
  );
  assert.ok(Math.abs(diffLeft) < 0.12, `expected bodyHeading near -PI/2 when pressing A, got ${shuu.bodyHeading}`);

  // Hold D (strafe = +1 -> moves screen-right / +X)
  for (let i = 0; i < 25; i++) {
    stepShuuWalk(
      shuu,
      { forward: 0, strafe: 1, yawDelta: 0, pitchDelta: 0, sprint: false },
      [],
      getOpenWorldTerrainY,
      false,
      0.04,
    );
  }
  const diffRight = Math.atan2(
    Math.sin(shuu.bodyHeading - Math.PI / 2),
    Math.cos(shuu.bodyHeading - Math.PI / 2),
  );
  assert.ok(Math.abs(diffRight) < 0.12, `expected bodyHeading near +PI/2 when pressing D, got ${shuu.bodyHeading}`);
  assert.ok(shuu.forwardLean > 0.04, 'walking should apply natural forward torso lean');
});

test('snowDragFactor strongly slows truck when driving through snow without front cleaner attached', () => {
  const truckClean = createInitialTruckState(1);
  const truckSnowBog = createInitialTruckState(1);
  const stats = computeTruckStats(DEFAULT_UPGRADES);
  const obstacles = buildObstacleBoxes(1);

  for (let i = 0; i < 50; i++) {
    stepTruckPhysics(
      truckClean,
      { throttle: 1, steer: 0, drift: false, boost: false },
      stats,
      obstacles,
      0.033,
      1.15,
      [],
      null,
      false,
      0.65,
      [],
      WORLD_PLAY_RADIUS,
      45,
      0,
      1.0,
    );
    stepTruckPhysics(
      truckSnowBog,
      { throttle: 1, steer: 0, drift: false, boost: false },
      stats,
      obstacles,
      0.033,
      1.15,
      [],
      null,
      false,
      0.65,
      [],
      WORLD_PLAY_RADIUS,
      45,
      0,
      0.34,
    );
  }

  assert.ok(
    truckSnowBog.speed < truckClean.speed * 0.45,
    `unplowed snow bog speed (${truckSnowBog.speed}) should be much slower than plowed (${truckClean.speed})`,
  );
});

test('water obstacle boxes block open harbor & canal water while keeping bridges and Town 2 piers clear', () => {
  // Town 2: Harbor sea along +X edge (x >= 37) with finger piers at z in [-2..6] and [20..28]
  const town2 = getTownLayout(2);
  const waterBoxes2 = buildWaterObstacleBoxesForLayout(town2);
  assert.ok(waterBoxes2.length >= 2, 'Town 2 harbor should create segmented sea blocker boxes');

  // Deep water midpoint between the two piers (z=12, x=48) must be blocked
  const seaMidBlocked = waterBoxes2.some(
    (b) => Math.abs(48 - b.x) < b.halfW && Math.abs(12 - b.z) < b.halfD,
  );
  assert.equal(seaMidBlocked, true, 'Town 2 open harbor sea at (48, 12) must be blocked');

  // Town 2 drivable pier decks (x = waterLeft2 + 2.5, z = 2 and z = 24) must remain drivable!
  const waterLeft2 = town2.waterStrip!.x - town2.waterStrip!.w * 0.5;
  for (const pierZ of [2, 24]) {
    const pierBlocked = waterBoxes2.some(
      (b) => Math.abs(waterLeft2 + 2.5 - b.x) < b.halfW && Math.abs(pierZ - b.z) < b.halfD,
    );
    assert.equal(pierBlocked, false, `Town 2 wooden pier deck at z=${pierZ} must remain clear`);
  }

  // Town 4: Canal with 3 bridges at z = -23.5, 0, +33
  const town4 = getTownLayout(4);
  const waterBoxes4 = buildWaterObstacleBoxesForLayout(town4);
  assert.ok(waterBoxes4.length >= 2, 'Town 4 canal should create water blockers between bridges');

  for (const bridgeZ of [-23.5, 0, 33]) {
    const blockedBridge = waterBoxes4.some(
      (b) => Math.abs(town4.waterStrip!.x - b.x) < b.halfW && Math.abs(bridgeZ - b.z) < b.halfD,
    );
    assert.equal(blockedBridge, false, `Town 4 canal bridge at z=${bridgeZ} must stay drivable`);
  }

  const canalGapBlocked = waterBoxes4.some(
    (b) => Math.abs(town4.waterStrip!.x - b.x) < b.halfW && Math.abs(12 - b.z) < b.halfD,
  );
  assert.equal(canalGapBlocked, true, 'Town 4 open canal water at z=12 (off bridge) must be blocked');
});

test('day/night lighting transitions, night shift +35% bonus, and manual headlight override', () => {
  const noon = getDayNightLighting(0.5, 'winter', null);
  assert.equal(noon.dayPhaseLabel, 'Day');
  assert.equal(noon.isNightShift, false);
  assert.equal(noon.nightBonusMult, 1.0);
  assert.equal(noon.headlightsOn, false);
  assert.ok(noon.lampGlowMult < 0.05);

  const night = getDayNightLighting(0.92, 'winter', null);
  assert.equal(night.dayPhaseLabel, 'Night');
  assert.equal(night.isNightShift, true);
  assert.equal(night.nightBonusMult, 1.35);
  assert.equal(night.headlightsOn, true);
  assert.ok(night.lampGlowMult > 0.9);

  // Manual toggle [L] overrides auto headlights in both day and night
  assert.equal(getDayNightLighting(0.5, 'winter', true).headlightsOn, true);
  assert.equal(getDayNightLighting(0.92, 'winter', false).headlightsOn, false);
});

test('fuel drain, reserve crawl, outdoors warmth chill, heated cab & cafe cocoa warmup', () => {
  const emptyDrive = stepFuelAndWarmth({
    fuelPct: 0,
    warmthPct: 50,
    throttle: 1,
    speed: 5,
    isBoosting: false,
    inGarageZone: false,
    driving: true,
    isWinterWeather: true,
    heatedCabUnlocked: false,
    dt: 1,
  });
  assert.equal(emptyDrive.fuelSpeedMult, 0);
  assert.equal(emptyDrive.lowFuelWarning, true);
  assert.ok(emptyDrive.warmthPct > 50, 'cab heater warms player when driving');

  const chillyWalk = stepFuelAndWarmth({
    fuelPct: 80,
    warmthPct: 18,
    throttle: 0,
    speed: 0,
    isBoosting: false,
    inGarageZone: false,
    driving: false,
    isWinterWeather: true,
    heatedCabUnlocked: false,
    dt: 1,
  });
  assert.equal(chillyWalk.sprintSpeedMult, 0.68, 'cold <20% caps sprint speed');
  assert.equal(chillyWalk.coldWarning, true);

  const heatedChill = stepFuelAndWarmth({
    fuelPct: 80,
    warmthPct: 50,
    throttle: 0,
    speed: 0,
    isBoosting: false,
    inGarageZone: false,
    driving: false,
    isWinterWeather: true,
    heatedCabUnlocked: true,
    dt: 1,
  });
  const unheatedChill = stepFuelAndWarmth({
    fuelPct: 80,
    warmthPct: 50,
    throttle: 0,
    speed: 0,
    isBoosting: false,
    inGarageZone: false,
    driving: false,
    isWinterWeather: true,
    heatedCabUnlocked: false,
    dt: 1,
  });
  assert.ok(heatedChill.warmthPct > unheatedChill.warmthPct, '65% trust perk halves chill rate');

  const paidWarm = applyCafeWarmup(30, 20, 25, false);
  assert.equal(paidWarm.warmed, true);
  assert.equal(paidWarm.cost, 10);
  assert.equal(paidWarm.coins, 15);
  assert.equal(paidWarm.warmthPct, 70);
  assert.equal(paidWarm.stamina, 65);

  const freeWarm = applyCafeWarmup(80, 70, 0, true);
  assert.equal(freeWarm.warmed, true);
  assert.equal(freeWarm.cost, 0);
  assert.equal(freeWarm.warmthPct, 100);
});

test('regional trust perks unlock tiers and discounted garage refuel', () => {
  const tier0 = getRegionPerks('Alpine Valley', 20, true);
  assert.equal(tier0.discountPct, 0);
  assert.equal(tier0.freeCafeWarmup, false);
  assert.equal(tier0.snowChainsUnlocked, false);
  assert.equal(tier0.chainsEquipped, false);

  const tier25 = getRegionPerks('Alpine Valley', 25, false);
  assert.equal(tier25.discountPct, 15);
  assert.equal(tier25.freeCafeWarmup, true);
  assert.ok(getGarageRefuelCost(0, tier25.discountPct) < getGarageRefuelCost(0, 0));

  const tier45 = getRegionPerks('Alpine Valley', 45, true);
  assert.equal(tier45.fogLampsUnlocked, true);
  assert.equal(tier45.snowChainsUnlocked, true);
  assert.equal(tier45.chainsEquipped, true);

  const tier85 = getRegionPerks('Alpine Valley', 85, true);
  assert.equal(tier85.heatedCabUnlocked, true);
  assert.equal(tier85.roadCaptainUnlocked, true);
});

test('notice boards sit on clear sidewalk spots across all 20 towns and generate 3 distinct contracts', () => {
  for (let townId = 1; townId <= 20; townId++) {
    const layout = getTownLayout(townId);
    const spot = findClearNoticeBoardSpot(layout);
    for (const [x0, x1, z0, z1] of layout.roadSegments) {
      const overlapsRoad =
        spot.x >= x0 - 1.0 && spot.x <= x1 + 1.0 && spot.z >= z0 - 1.0 && spot.z <= z1 + 1.0;
      assert.equal(overlapsRoad, false, `Town ${townId} notice board must not block roads`);
    }
    for (const b of layout.buildings) {
      const overlapsBuilding =
        Math.abs(spot.x - b.x) < b.w * 0.5 + 0.8 && Math.abs(spot.z - b.z) < b.d * 0.5 + 0.8;
      assert.equal(overlapsBuilding, false, `Town ${townId} notice board must clear buildings`);
    }
  }

  const rescues = buildHighwayDitchRescues();
  assert.equal(rescues.length, 8);
  for (const r of rescues) {
    assert.ok(Math.hypot(r.x - r.roadX, r.z - r.roadZ) > 5);
  }

  const contracts = generateNoticeContractsForTown(1, 30, 0, rescues);
  assert.equal(contracts.length, 3);
  assert.deepEqual(
    contracts.map((c) => c.kind),
    ['multi_freight', 'storm_plow', 'ditch_rescue'],
  );
  assert.equal(contracts[0].stops.length, 2);
  assert.equal(contracts[1].snowRequired, 18);
  assert.ok(contracts[2].rescueSiteId);
});

test('utility trailer jackknife articulation clamps at 72 deg and winch pulls ditch car onto road', () => {
  const trailer = {
    unlocked: true,
    hitched: true,
    x: 0,
    z: -4.5,
    heading: 0,
    wheelSpin: 0,
  };
  for (let i = 0; i < 60; i++) {
    stepTrailerKinematics(trailer, 6, 4, Math.PI * 0.75, 10, 0.05);
  }
  const relYaw = Math.abs(
    Math.atan2(
      Math.sin(trailer.heading - Math.PI * 0.75),
      Math.cos(trailer.heading - Math.PI * 0.75),
    ),
  );
  assert.ok(relYaw <= (73 * Math.PI) / 180, 'trailer hinge angle stays bounded');
  assert.ok(trailer.wheelSpin > 0);

  const site = {
    id: 'test-ditch',
    title: 'Test Pass',
    region: 'Alpine Valley',
    x: 8,
    z: 0,
    roadX: 0,
    roadZ: 0,
    facing: 0,
    vehicleColor: 0xff0000,
    pullProgressPct: 0,
    rescued: false,
    rewardCoins: 45,
  };

  const snapCheck = stepWinchPull(site, WINCH_SNAP_RANGE_M + 10, 0, 0, 5, 0.1);
  assert.equal(snapCheck.snapped, true);

  let completed = false;
  for (let i = 0; i < 120; i++) {
    const res = stepWinchPull(site, 14, 0, Math.PI * 0.5, 9, 0.1);
    if (res.completed) {
      completed = true;
      break;
    }
  }
  assert.equal(completed, true);
  assert.equal(site.rescued, true);
  assert.equal(site.x, site.roadX);
  assert.equal(site.z, site.roadZ);
});

test('on-foot arrow keys strafe like A/D and mouse-look rotates heading & pitch', () => {
  assert.deepEqual(computeWalkKeyMove(new Set(['ArrowLeft'])), { forward: 0, strafe: -1 });
  assert.deepEqual(computeWalkKeyMove(new Set(['ArrowRight'])), { forward: 0, strafe: 1 });
  assert.deepEqual(computeWalkKeyMove(new Set(['ArrowUp', 'ArrowRight'])), { forward: 1, strafe: 1 });
  assert.deepEqual(computeWalkKeyMove(new Set(['KeyW', 'KeyA'])), { forward: 1, strafe: -1 });

  const lookRightUp = computeWalkMouseLookDelta(120, -60, 0.65, true);
  assert.ok(lookRightUp.yawDelta < 0, 'moving mouse right rotates look heading right');
  assert.ok(lookRightUp.pitchDelta > 0, 'moving mouse up tilts look pitch upward');

  const shuu = createInitialShuuWalkState();
  shuu.active = true;
  const startHeading = shuu.heading;
  const startPitch = shuu.pitch;
  stepShuuWalk(
    shuu,
    {
      forward: 0,
      strafe: 0,
      yawDelta: lookRightUp.yawDelta,
      pitchDelta: lookRightUp.pitchDelta,
      sprint: false,
    },
    [],
    () => 0,
    false,
    0.016,
  );
  assert.ok(shuu.heading < startHeading, 'mouse look updates Shuu camera heading');
  assert.ok(shuu.pitch > startPitch, 'mouse look updates Shuu camera pitch');
});

test('on-foot Space jump launches airborne and gravity lands cleanly, and Shuu walks atop ramps & tramples snow mounds', () => {
  const ramp = { id: 'test-ramp', x: 0, z: 0, dirX: 0, dirZ: 1, width: 3.4, length: 4.8 };
  const edgeY = getRampSurfaceY(0, -2.3, [ramp]);
  const peakY = getRampSurfaceY(0, 0, [ramp]);
  assert.ok(edgeY !== null && edgeY < 0.25, `ramp edge should sit low, got ${edgeY}`);
  assert.ok(peakY !== null && peakY > 0.78, `ramp crest should sit near 0.81m, got ${peakY}`);
  assert.equal(getRampSurfaceY(10, 10, [ramp]), null);

  const shuu = createInitialShuuWalkState();
  shuu.active = true;
  shuu.x = 0;
  shuu.z = 0;
  shuu.heading = 0;
  shuu.bodyHeading = 0;

  // Walking on ramp sets Shuu cleanly atop deck
  stepShuuWalk(
    shuu,
    { forward: 0, strafe: 0, yawDelta: 0, pitchDelta: 0, sprint: false },
    [],
    () => 0,
    false,
    0.016,
    500,
    { ramps: [ramp] },
  );
  assert.ok(shuu.y > 0.75, `Shuu standing on ramp crest should sit atop ramp (~0.81m), got ${shuu.y}`);

  // Space jump launches airborne from ramp crest and lands back cleanly
  const jumpRes = stepShuuWalk(
    shuu,
    { forward: 0, strafe: 0, yawDelta: 0, pitchDelta: 0, sprint: false, jump: true },
    [],
    () => 0,
    false,
    0.016,
    500,
    { ramps: [ramp] },
  );
  assert.equal(jumpRes.tookOff, true);
  assert.equal(shuu.grounded, false);
  assert.ok(shuu.vy > 6.5);

  let maxJumpY = shuu.y;
  let landedOnce = false;
  for (let i = 0; i < 65; i++) {
    const stepRes = stepShuuWalk(
      shuu,
      { forward: 0, strafe: 0, yawDelta: 0, pitchDelta: 0, sprint: false },
      [],
      () => 0,
      false,
      0.033,
      500,
      { ramps: [ramp] },
    );
    maxJumpY = Math.max(maxJumpY, shuu.y);
    if (stepRes.landed) landedOnce = true;
  }
  assert.ok(maxJumpY > 1.7, `jump apex from ramp should exceed 1.7m, got ${maxJumpY}`);
  assert.equal(landedOnce, true, 'gravity should land Shuu back onto the ramp');
  assert.equal(shuu.grounded, true);

  // Stepping onto tall snow mound places feet above ground and compresses snow underfoot
  const snowCell = { id: 1, x: 20, z: 20, radius: 1.45, height: 0.9, isDeep: true, cleared: false, clearAnim: 0 };
  const snowSurf = getSnowSurfaceY(20, 20, [snowCell], true);
  assert.ok(snowSurf.height > 0.6, `expected winter snow mound height > 0.6m, got ${snowSurf.height}`);

  shuu.x = 20;
  shuu.z = 20;
  shuu.y = 0;
  let trampled = false;
  for (let i = 0; i < 25; i++) {
    const sRes = stepShuuWalk(
      shuu,
      { forward: 1, strafe: 0, yawDelta: 0, pitchDelta: 0, sprint: false },
      [],
      () => 0,
      false,
      0.033,
      500,
      { snowCells: [snowCell], isWinterWeather: true },
    );
    if (sRes.trampledSnow) trampled = true;
    shuu.x = 20;
    shuu.z = 20;
  }
  assert.equal(trampled, true, 'walking through snow mound should trample & compress cell height');
  assert.ok(snowCell.height < 0.85, `expected snow mound height to pack down below 0.85, got ${snowCell.height}`);
  assert.ok(shuu.y > 0.1, 'Shuu boots should rest atop snow crust rather than floor 0');

  // Horizontal collision prevents ghosting into parked truck chassis
  const truck = createInitialTruckState(1);
  truck.x = 40;
  truck.z = 40;
  truck.heading = 0;
  shuu.x = 40;
  shuu.z = 40.3;
  shuu.y = 0;
  stepShuuWalk(
    shuu,
    { forward: 0, strafe: 0, yawDelta: 0, pitchDelta: 0, sprint: false },
    [],
    () => 0,
    false,
    0.016,
    500,
    { truck, plowAttached: false },
  );
  assert.ok(Math.abs(shuu.x - 40) > 1.0 || Math.abs(shuu.z - 40) > 1.0, 'Shuu should be pushed out of parked truck chassis');

  // Walking wobbles snowmen/pines without breaking giant pine trees
  const destructibles = createDestructibleProps([{ x: 60, z: 60, kind: 'pine', scale: 1.0 }]);
  const pine = destructibles[0];
  const onFootProxy = { x: 60, z: 61.0, vx: 0, vz: -4.5, speed: 4.5, heading: Math.PI, isBoosting: false, bumpFlash: 0 };
  const dRes = stepDestructibleProps(destructibles, onFootProxy, 60, 61.0, 0.033, true);
  assert.equal(dRes.bentCount, 1);
  assert.equal(pine.broken, false);
});

test('pond shoreline keeps Shuu out of deep water while allowing walks onto the wooden fishing dock', () => {
  const pond = getShortcutPondSpec(SHORTCUT_ZONE);
  const shuu = createInitialShuuWalkState();
  shuu.active = true;

  // Attempt to stand inside center of town pond — shoreline should push Shuu back out onto shore
  shuu.x = pond.x + 1.0;
  shuu.z = pond.z + 0.5;
  const pushRes = stepShuuWalk(
    shuu,
    { forward: 0, strafe: 0, yawDelta: 0, pitchDelta: 0, sprint: false },
    [],
    () => 0,
    false,
    0.033,
    500,
    { waterPonds: [pond] },
  );
  assert.equal(pushRes.touchedWaterEdge, true);
  assert.ok(
    Math.hypot(shuu.x - pond.x, shuu.z - pond.z) >= pond.radius + 0.16,
    'Shuu must be blocked from standing inside deep pond water',
  );

  // Walking onto the wooden fishing dock elevates boots onto plank deck & blocks stepping off water tip
  assert.ok(pond.dock, 'town pond should include a wooden dock');
  shuu.x = (pond.dock!.minX + pond.dock!.maxX) * 0.5;
  shuu.z = pond.z;
  shuu.y = 0;
  stepShuuWalk(
    shuu,
    { forward: 0, strafe: 0, yawDelta: 0, pitchDelta: 0, sprint: false },
    [],
    () => 0,
    false,
    0.033,
    500,
    { waterPonds: [pond] },
  );
  assert.ok(
    Math.abs(shuu.y - pond.dock!.deckY) < 0.02,
    `Shuu on dock should stand at deck height ${pond.dock!.deckY}, got ${shuu.y}`,
  );
  assert.ok(
    shuu.x <= pond.dock!.maxX - 0.2,
    'Shuu must be stopped before stepping off the waterward tip of the wooden dock',
  );
});

test('all 37 inter-town road links stay clear of terrain elevation (0m corridor) and Person start exits cleanly', () => {
  for (const link of WORLD_ROAD_LINKS) {
    for (let s = 0; s < link.points.length - 1; s++) {
      const a = link.points[s];
      const b = link.points[s + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.max(1, Math.hypot(dx, dz));
      const nx = -dz / len;
      const nz = dx / len;
      for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) {
        const px = a.x + dx * t;
        const pz = a.z + dz * t;
        for (const lat of [-8, 0, 8]) {
          const y = getOpenWorldTerrainY(px + nx * lat, pz + nz * lat);
          assert.equal(
            y,
            0,
            `Road ${link.id} at t=${t}, lat=${lat} must sit at flat y=0 terrain, got ${y}`,
          );
        }
      }
    }
  }

  // Starting on foot beside the parked truck succeeds cleanly on town spawn
  const shuu = createInitialShuuWalkState();
  const truck = createInitialTruckState(1);
  const exitRes = tryExitTruck(shuu, truck, buildObstacleBoxes(1), getOpenWorldTerrainY);
  assert.equal(exitRes.exited, true);
  assert.equal(shuu.active, true);
});

test('jumping on a cleared winter road keeps inSnow=false while jumping in snow sets inSnow=true', () => {
  const shuu = createInitialShuuWalkState();
  shuu.active = true;
  shuu.x = 0;
  shuu.z = 0;
  shuu.y = 0;
  shuu.grounded = true;

  const roadJump = stepShuuWalk(
    shuu,
    { forward: 0, strafe: 0, yawDelta: 0, pitchDelta: 0, sprint: false, jump: true },
    [],
    () => 0,
    false,
    0.033,
    500,
    { snowCells: [], onRoad: true, isWinterWeather: true },
  );
  assert.equal(roadJump.tookOff, true);
  assert.equal(roadJump.inSnow, false, 'bare road jump must not emit snow particles');

  // Now stand inside an actual snow cell off-road
  shuu.y = 0;
  shuu.vy = 0;
  shuu.grounded = true;
  const driftJump = stepShuuWalk(
    shuu,
    { forward: 0, strafe: 0, yawDelta: 0, pitchDelta: 0, sprint: false, jump: true },
    [],
    () => 0,
    false,
    0.033,
    500,
    {
      snowCells: [{ id: 1, x: 0, z: 0, radius: 1.4, height: 0.6, isDeep: true, cleared: false, clearAnim: 0 }],
      onRoad: false,
      isWinterWeather: true,
    },
  );
  assert.equal(driftJump.tookOff, true);
  assert.equal(driftJump.inSnow, true, 'snow drift jump should detect snow underfoot');
});

test('solidCircles blocks walking through trees, snowmen, rocks, signposts, and villagers', () => {
  const shuu = createInitialShuuWalkState();
  shuu.active = true;
  shuu.x = 0;
  shuu.z = 2.0;
  shuu.heading = Math.PI; // Walk toward -Z (toward tree at z=0)

  const colliders = [
    { x: 0, z: 0, radius: 0.68, kind: 'tree' as const, id: 'pine-0' },
  ];

  let totalBumps = 0;
  for (let i = 0; i < 45; i++) {
    const res = stepShuuWalk(
      shuu,
      { forward: 1, strafe: 0, yawDelta: 0, pitchDelta: 0, sprint: false },
      [],
      () => 0,
      false,
      0.033,
      500,
      { solidCircles: colliders, onRoad: true, isWinterWeather: true },
    );
    totalBumps += res.bumpedCircles.length;
  }

  assert.ok(totalBumps > 0, 'walking toward pine trunk must register collider contact');
  assert.ok(
    Math.hypot(shuu.x - 0, shuu.z - 0) >= 0.45 + 0.68 - 0.02,
    `Shuu must stay outside tree trunk radius, got z=${shuu.z}`,
  );
});

test('day-night transition glides continuously with bounded RGB sky/sun deltas across 24 hours', () => {
  function maxChannelDiff(hexA: number, hexB: number): number {
    const r = Math.abs(((hexA >> 16) & 0xff) - ((hexB >> 16) & 0xff));
    const g = Math.abs(((hexA >> 8) & 0xff) - ((hexB >> 8) & 0xff));
    const b = Math.abs((hexA & 0xff) - (hexB & 0xff));
    return Math.max(r, g, b);
  }

  const baseSky = WEATHERS.winter.skyColor;
  const baseSun = WEATHERS.winter.keyColor;
  let prev = getDayNightLighting(0, 'winter', null);
  let prevFinalSky = lerpHexColor(baseSky, prev.skyMixColor, prev.skyMixWeight);
  let prevFinalSun = lerpHexColor(baseSun, prev.sunMixColor, prev.sunMixWeight);

  const steps = 400; // 0.0025 day = ~0.9s real time per step
  for (let i = 1; i <= steps; i++) {
    const curr = getDayNightLighting(i / steps, 'winter', null);
    const currFinalSky = lerpHexColor(baseSky, curr.skyMixColor, curr.skyMixWeight);
    const currFinalSun = lerpHexColor(baseSun, curr.sunMixColor, curr.sunMixWeight);
    const skyDelta = maxChannelDiff(prevFinalSky, currFinalSky);
    const sunDelta = maxChannelDiff(prevFinalSun, currFinalSun);
    const weightDelta = Math.abs(prev.skyMixWeight - curr.skyMixWeight);

    assert.ok(skyDelta <= 9, `final sky color jumped abruptly at ${i}/${steps}: delta=${skyDelta}`);
    assert.ok(sunDelta <= 9, `final sun color jumped abruptly at ${i}/${steps}: delta=${sunDelta}`);
    assert.ok(weightDelta <= 0.04, `sky mix weight jumped abruptly at ${i}/${steps}: delta=${weightDelta}`);
    prev = curr;
    prevFinalSky = currFinalSky;
    prevFinalSun = currFinalSun;
  }
});

test('worldToMapPercent matches all 20 town pins and keeps bridge decks free of riverbank blockers', () => {
  for (const town of OPEN_WORLD_TOWNS) {
    const mapped = worldToMapPercent(town.worldX, town.worldZ);
    assert.equal(town.mapX, mapped.mapX, `Town ${town.id} mapX must match worldToMapPercent`);
    assert.equal(town.mapY, mapped.mapY, `Town ${town.id} mapY must match worldToMapPercent`);
    assert.ok(mapped.mapX >= 5 && mapped.mapX <= 95, `Town ${town.id} mapX inside frame`);
    assert.ok(mapped.mapY >= 5 && mapped.mapY <= 95, `Town ${town.id} mapY inside frame`);
  }

  const bridges = WORLD_ROAD_LINKS.filter((l) => l.kind === 'bridge');
  assert.ok(bridges.length >= 2, 'expected bridge links in world road graph');
  for (const bridge of bridges) {
    const blockers = computeBridgeColliderCircles(bridge);
    assert.ok(blockers.length >= 16, `Bridge ${bridge.id} should create bank & rail colliders`);

    const a = bridge.points[0];
    const b = bridge.points[bridge.points.length - 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const nx = -dz / len;
    const nz = dx / len;

    // Sample centerline and +/-3m driving lanes across the entire span (including exact middle t=0.5)
    for (const t of [0.25, 0.4, 0.5, 0.6, 0.75]) {
      for (const lat of [-3.0, 0, 3.0]) {
        const px = a.x + dx * t + nx * lat;
        const pz = a.z + dz * t + nz * lat;
        for (const circle of blockers) {
          const dist = Math.hypot(px - circle.x, pz - circle.z);
          assert.ok(
            dist > circle.radius + 1.25,
            `Bridge ${bridge.id} lane at t=${t}, lat=${lat} overlaps collider (dist=${dist.toFixed(2)}, r=${circle.radius})`,
          );
        }
      }
    }
  }
});

test('Indian Dhaba street stalls and parked vehicles spawn on clear sidewalks off-road with zero repeats across all 20 towns', () => {
  for (let townId = 1; townId <= 20; townId++) {
    const layout = getTownLayout(townId);
    const boardPos = findClearNoticeBoardSpot(layout);
    const stalls = findClearBazaarSpots(layout, boardPos, 3);
    assert.ok(stalls.length >= 1, `Town ${townId} should place at least 1 clear Indian bazaar stall`);
    const stallVariants = new Set(stalls.map((s) => s.variant));
    assert.equal(stallVariants.size, stalls.length, `Town ${townId} bazaar stalls should not repeat variants`);

    for (const stall of stalls) {
      for (const [x0, x1, z0, z1] of layout.roadSegments) {
        const overlapsRoad =
          stall.x >= x0 - 1.5 && stall.x <= x1 + 1.5 && stall.z >= z0 - 1.5 && stall.z <= z1 + 1.5;
        assert.equal(overlapsRoad, false, `Town ${townId} Dhaba stall must not overlap road`);
      }
      for (const b of layout.buildings) {
        const overlapsBuilding =
          Math.abs(stall.x - b.x) < b.w * 0.5 + 1.2 && Math.abs(stall.z - b.z) < b.d * 0.5 + 1.2;
        assert.equal(overlapsBuilding, false, `Town ${townId} Dhaba stall must clear buildings`);
      }
    }

    const vehicles = findClearStreetVehicleSpots(layout, boardPos, stalls, 3);
    assert.ok(vehicles.length >= 1, `Town ${townId} should park at least 1 Indian street vehicle`);
    const vehKinds = new Set(vehicles.map((v) => v.kind));
    assert.equal(vehKinds.size, vehicles.length, `Town ${townId} parked street vehicles should not repeat kinds`);

    for (const veh of vehicles) {
      for (const [x0, x1, z0, z1] of layout.roadSegments) {
        const overlapsRoad =
          veh.x >= x0 - 1.2 && veh.x <= x1 + 1.2 && veh.z >= z0 - 1.2 && veh.z <= z1 + 1.2;
        assert.equal(overlapsRoad, false, `Town ${townId} parked ${veh.kind} must not block driving lanes`);
      }
      for (const b of layout.buildings) {
        const overlapsBuilding =
          Math.abs(veh.x - b.x) < b.w * 0.5 + 0.9 && Math.abs(veh.z - b.z) < b.d * 0.5 + 0.9;
        assert.equal(overlapsBuilding, false, `Town ${townId} parked ${veh.kind} must clear buildings`);
      }
      for (const st of stalls) {
        assert.ok(
          Math.hypot(veh.x - st.x, veh.z - st.z) >= 3.2,
          `Town ${townId} parked ${veh.kind} must clear bazaar stalls`,
        );
      }
    }
  }

  const town1Bunting = findLampBuntingPairs(getTownLayout(1).props);
  assert.ok(town1Bunting.length >= 1, 'Town 1 main street lamps should form overhead bunting spans');
});

test('every building in a town receives a unique shop headline and non-repeating facade palette', () => {
  for (let townId = 1; townId <= 20; townId++) {
    const layout = getTownLayout(townId);
    const headlines = new Set<string>();
    const palettes = new Set<string>();
    layout.buildings.forEach((b, idx) => {
      const variant = pickBuildingVisualVariant(b, idx, townId);
      assert.equal(
        headlines.has(variant.shop.headline),
        false,
        `Town ${townId} building #${idx} repeated shop headline "${variant.shop.headline}"`,
      );
      headlines.add(variant.shop.headline);
      palettes.add(variant.palette.id);
    });
    assert.ok(
      palettes.size >= Math.min(layout.buildings.length, 4),
      `Town ${townId} should vary facade color palettes across buildings`,
    );
  }
});

test('out-of-fuel truck stops completely even at full throttle and boost', () => {
  const truck = createInitialTruckState(1);
  truck.vx = 0;
  truck.vz = -6;
  truck.speed = 6;
  const stats = computeTruckStats(DEFAULT_UPGRADES);
  for (let i = 0; i < 40; i++) {
    stepTruckPhysics(
      truck,
      { throttle: 1, steer: 0, drift: false, boost: true },
      stats,
      [],
      0.05,
      1.15,
      [],
      null,
      false,
      0.65,
      [],
      56,
      null,
      0,
      1.0,
      true,
    );
  }
  assert.equal(truck.speed, 0, 'empty fuel tank must halt truck speed to 0');
  assert.equal(truck.isBoosting, false, 'empty fuel tank must disable boost');
});

test('player vitals, eat, sleep, and jerrycan refueling flows work cleanly', () => {
  const drained = stepPlayerVitals({
    hungerPct: 80,
    energyPct: 80,
    isMoving: true,
    isSprinting: true,
    driving: false,
    dt: 0.1,
  });
  assert.ok(drained.hungerPct < 80);
  assert.ok(drained.energyPct < 80);

  const brokeMeal = applyEatAction({ hungerPct: 30, energyPct: 30, warmthPct: 30, coins: 2, cost: 8 });
  assert.equal(brokeMeal.ate, false);

  const homeMeal = applyEatAction({ hungerPct: 30, energyPct: 30, warmthPct: 30, coins: 0, cost: 0 });
  assert.equal(homeMeal.ate, true);
  assert.equal(homeMeal.hungerPct, 85);

  const sleep = applySleepAction({ energyPct: 22, hungerPct: 60, warmthPct: 40, dayTimeNorm: 0.9, fullSleep: true });
  assert.equal(sleep.energyPct, 100);
  assert.equal(sleep.warmthPct, 100);
  assert.ok(Math.abs(sleep.dayTimeNorm - 7 / 24) < 0.001);

  const emergencyCan = applyFuelCanCollect({ hasFuelCan: false, coins: 0, cost: 10, allowEmergencyFree: true });
  assert.equal(emergencyCan.collected, true);
  assert.equal(emergencyCan.emergencyFree, true);
  assert.equal(emergencyCan.hasFuelCan, true);

  const refueled = applyRefuelTruckFromCan({ hasFuelCan: true, fuelPct: 0 });
  assert.equal(refueled.refueled, true);
  assert.equal(refueled.hasFuelCan, false);
  assert.equal(refueled.fuelPct, 55);
});

test('monsoon rain weather, wardrobe, town assignment, and My Home facing north onto road', () => {
  assert.equal(WEATHERS.monsoon.label, 'Monsoon Rain');
  assert.equal(WEATHERS.monsoon.isWinterScene, false);
  assert.equal(getSeasonalWardrobeSpec('monsoon').weather, 'monsoon');

  const monsoonTowns = OPEN_WORLD_TOWNS.filter((t) => t.weather === 'monsoon').map((t) => t.id);
  assert.deepEqual(monsoonTowns, [2, 10, 14, 17]);

  const home = getTownLayout(1).buildings.find((b) => b.id === 'shuu-home');
  assert.ok(home, 'Town 1 must include shuu-home');
  assert.equal(home.name, 'My Home');
  assert.equal(home.facing, Math.PI, 'My Home must face north toward main street');
});




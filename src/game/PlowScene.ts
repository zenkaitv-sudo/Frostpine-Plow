import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PlowAudioEngine } from './audio';
import {
  calculateSliderMoodPreview,
  createTownChoreBargain,
  submitBargainOffer,
} from './chores';
import {
  computePointerSteering,
  mergeTruckInputs,
  pollGamepadState,
} from './controls';
import { getGadgetSpec, purchaseOrEquipGadget } from './gadgets';
import { getLevelSpec, getNextWeather, LEVELS, WEATHERS } from './levels';
import {
  createProceduralTextures,
  ProceduralTextures,
} from './materials';
import {
  applySeasonalOutfitToParts,
  applyShuuCargoVisuals,
  applyTrailerCargoVisuals,
  applyTruckCargoVisuals,
  applyTruckGadgetVisuals,
  applyTruckSkinToRig,
  applyTruckUpgradesToRig,
  BellPostRig,
  BuildingInteriorRig,
  animateBuildingInteriorRig,
  createBuildingInteriorRoom,
  disposeBuildingInteriorRig,
  resolveInteriorObstacles,
  createBuildingMesh,
  createCactusMesh,
  createCargoCrateMesh,
  createDitchRescueCarMesh,
  createDriverMesh,
  createFppHandsRig,
  createHayBaleMesh,
  createIndianDhabaStallMesh,
  createPalmTreeMesh,
  createParkedIndianVehicleMesh,
  createPickupMesh,
  createPineTreeMesh,
  createRampMesh,
  createRescueVehicleMesh,
  createRivalPlowMesh,
  createShortcutPadMesh,
  createSnowmanMesh,
  createSnowplowTruck,
  createStreetBuntingSpanMesh,
  createStreetLampMesh,
  createTownBellMesh,
  createTownLandmarkMesh,
  createTrafficConeMesh,
  createUtilityTrailerMesh,
  createVillagerMesh,
  createWinchCableMesh,
  DestructibleRig,
  DitchRescueRig,
  DriverRig,
  FppHandsRig,
  getShortcutPondSpec,
  RescueVehicleRig,
  RivalPlowRig,
  ShortcutPadRig,
  TownLandmarkRig,
  TruckMeshRig,
  UtilityTrailerRig,
  VillagerRig,
} from './models';
import {
  findNearestSignpost,
  findNearestTown,
  findShortestWorldRoute,
  getOpenWorldTerrainY,
  getOpenWorldTown,
  getTownLayoutWorldPositioned,
  getTownsWithinRadius,
  OPEN_WORLD_HALF_EXTENT,
  OPEN_WORLD_TOWNS,
  OpenWorldRegion,
  sampleOpenWorldSurface,
  TOWN_STREAM_RADIUS,
} from './openWorld';
import {
  BuildingDoorAnchor,
  buildObstacleBoxesForLayout,
  buildOpenWorldBase,
  buildStreamedTownInstance,
  ChoreBeaconRig,
  createChoreBeaconRig,
  emitEngineeredTownRoads,
  generateTownSnowCellsWorld,
  OpenWorldBaseScene,
  StreamedTownInstance,
} from './openWorldBuilder';
import { isTouchDevice, keyHint } from './platform';
import {
  canEnterTruck,
  computeWalkKeyMove,
  computeWalkMouseLookDelta,
  createInitialShuuWalkState,
  ShuuWalkState,
  stepShuuWalk,
  tryEnterTruck,
  tryExitTruck,
} from './playerWalk';
import {
  ApologyEncounterState,
  createDestructibleProps,
  createInitialApologyState,
  createInteractiveProps,
  createVillagerStates,
  DestructiblePropState,
  finishApologyEncounter,
  InteractivePropState,
  stepApologyEncounter,
  stepDestructibleProps,
  stepInteractiveProps,
  stepVillagerInteractions,
  triggerHornInteractions,
  VillagerRuntimeState,
} from './interactions';
import {
  createInitialTruckState,
  getPlowBladeCenter,
  stepTruckPhysics,
} from './physics';
import { evaluateRescueMission, spawnRescueMission } from './missions';
import { createInitialRivalState, stepRivalAI } from './rival';
import {
  computeLevelCompletionReward,
  createInitialComboState,
  sweepPickups,
  sweepSnowCells,
  tickComboState,
} from './scoring';
import { getSkinSpec, purchaseOrEquipSkin } from './skins';
import {
  buildObstacleBoxes,
  generateLevelPickups,
  generateShiftSnowCells,
  getShiftDuration,
  getShiftTargetPct,
  getTownLayout,
  isPointOnRoad,
  TownLayoutConfig,
  WORLD_PLAY_RADIUS,
} from './townLayout';
import {
  ActiveChore,
  BargainModalState,
  CameraPov,
  CargoKind,
  CircleCollider,
  ComboState,
  ControlMode,
  DitchRescueSite,
  DriveGear,
  GadgetId,
  GameMode,
  GamePhase,
  GpsRouteHudState,
  HudSnapshot,
  IcePatch,
  InteriorState,
  InteriorStation,
  MinimapPoint,
  NearbyPromptState,
  NoticeBoardModalState,
  NoticeContract,
  ObstacleBox,
  PickupItem,
  PlayerMode,
  RampSpec,
  RegionPerksState,
  RescueMission,
  RivalState,
  SkinId,
  SnowCell,
  TaskGuideHudState,
  TrailerState,
  TruckInput,
  TruckState,
  TruckStats,
  UpgradeId,
  UpgradeLevels,
  WalkPov,
  WaterPondSpec,
  WeatherId,
  WinchState,
} from './types';
import {
  applyUpgradePurchase,
  computeTruckStats,
  DEFAULT_UPGRADES,
} from './upgrades';
import {
  ALL_OPEN_WORLD_REGIONS,
  applyCafeWarmup,
  applyEatAction,
  applyFuelCanCollect,
  applyRefuelTruckFromCan,
  applySleepAction,
  buildHighwayDitchRescues,
  CAFE_WARMUP_COST,
  createDefaultRegionTrust,
  DAY_CYCLE_SECONDS,
  DEFAULT_DAY_TIME_NORM,
  findClearBazaarSpots,
  findClearStreetVehicleSpots,
  findLampBuntingPairs,
  FUEL_CAN_GARAGE_COST,
  FUEL_CAN_SHOP_COST,
  generateNoticeContractsForTown,
  getDayNightLighting,
  getGarageRefuelCost,
  getRegionPerks,
  normalizeDayTime,
  SHOP_MEAL_COST,
  stepFuelAndWarmth,
  stepPlayerVitals,
  stepTrailerKinematics,
  stepWinchPull,
  TRAILER_UNLOCK_COST,
  WINCH_MAX_RANGE_M,
} from './worldSystems';

const MAX_SNOW_INSTANCES = 1400;
const MAX_PARTICLES = 320;
const MAX_TRACKS = 140;
const FLAKE_NEAR_COUNT = 420;
const FLAKE_FAR_COUNT = 480;

// Pre-allocated scratch math helpers (zero GC inside animation loop)
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _targetColor = new THREE.Color();
const _snowColorNormal = new THREE.Color(0xf6fafe);
const _snowColorDeep = new THREE.Color(0xdcf0ff);
const _particleDebrisA = new THREE.Color(0xf8fbff);
const _particleDebrisB = new THREE.Color(0xdcf0ff);
const _particleGold = new THREE.Color(0xffd266);
const _particleExhaust = new THREE.Color(0xd0dce6);
const _raycaster = new THREE.Raycaster();
const _ndcVec = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _rayHit = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _tiltAxis = new THREE.Vector3();
const _invQuat = new THREE.Quaternion();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export interface PersistedProgress {
  coins: number;
  bestScore: number;
  highestShift: number;
  completedLevels: number[];
  levelStars: Record<number, number>;
  upgrades: UpgradeLevels;
  equippedSkin: SkinId;
  unlockedSkins: SkinId[];
  equippedGadget: GadgetId;
  unlockedGadgets: GadgetId[];
  steerSensitivity: number;
  speedLimitKmh: number | null;
  completedChoreCount?: number;
  villagerTrust?: number;
  discoveredTowns?: number[];
  fuelPct?: number;
  hungerPct?: number;
  energyPct?: number;
  hasFuelCan?: boolean;
  dayTimeNorm?: number;
  regionTrust?: Partial<Record<OpenWorldRegion, number>>;
  trailerUnlocked?: boolean;
  trailerHitched?: boolean;
  chainsEquipped?: boolean;
  rescuedDitchIds?: string[];
  controlMode?: ControlMode;
  cameraPov?: CameraPov;
}

const STORAGE_KEY = 'frostpine_plow_save_v1';
const CONTROL_MODES: ControlMode[] = ['keyboard', 'buttons', 'pad', 'cursor'];
// Order of the View button / [X] key. Chase (behind the truck) is the default view.
const CAMERA_POVS: CameraPov[] = ['chase', 'hood', 'top', 'iso'];

export function loadProgress(): PersistedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        coins: 0,
        bestScore: 0,
        highestShift: 1,
        completedLevels: [],
        levelStars: {},
        upgrades: { ...DEFAULT_UPGRADES },
        equippedSkin: 'crimson',
        unlockedSkins: ['crimson'],
        equippedGadget: 'salt',
        unlockedGadgets: ['salt'],
        steerSensitivity: 0.65,
        speedLimitKmh: 45,
        completedChoreCount: 0,
        villagerTrust: 20,
        discoveredTowns: [1],
        fuelPct: 100,
        dayTimeNorm: DEFAULT_DAY_TIME_NORM,
        regionTrust: createDefaultRegionTrust(),
        trailerUnlocked: false,
        trailerHitched: false,
        chainsEquipped: false,
        rescuedDitchIds: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    const unlocked: SkinId[] = Array.isArray(parsed.unlockedSkins) && parsed.unlockedSkins.length > 0
      ? (parsed.unlockedSkins as SkinId[])
      : ['crimson'];
    const unlockedGadgets: GadgetId[] = Array.isArray(parsed.unlockedGadgets) && parsed.unlockedGadgets.length > 0
      ? (parsed.unlockedGadgets as GadgetId[])
      : ['salt'];
    const completed = Array.isArray(parsed.completedLevels)
      ? parsed.completedLevels.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= LEVELS.length)
      : [];
    const rawStars = parsed.levelStars && typeof parsed.levelStars === 'object' ? parsed.levelStars : {};
    const levelStars: Record<number, number> = {};
    for (const [k, v] of Object.entries(rawStars)) {
      const idNum = Number(k);
      if (idNum >= 1 && idNum <= LEVELS.length && typeof v === 'number' && v >= 1) {
        levelStars[idNum] = Math.min(3, Math.round(v));
      }
    }
    const parsedLimit =
      parsed.speedLimitKmh === null
        ? null
        : typeof parsed.speedLimitKmh === 'number'
          ? Math.max(20, Math.min(85, Math.round(parsed.speedLimitKmh)))
          : 45;
    const discovered = Array.isArray(parsed.discoveredTowns)
      ? parsed.discoveredTowns.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 20)
      : [1];
    if (!discovered.includes(1)) discovered.unshift(1);
    const regionTrust = createDefaultRegionTrust();
    if (parsed.regionTrust && typeof parsed.regionTrust === 'object') {
      for (const regionKey of ALL_OPEN_WORLD_REGIONS) {
        const val = parsed.regionTrust[regionKey];
        if (typeof val === 'number') {
          regionTrust[regionKey] = Math.max(0, Math.min(100, Math.round(val)));
        }
      }
    }
    const rescuedDitchIds = Array.isArray(parsed.rescuedDitchIds)
      ? parsed.rescuedDitchIds.filter((s): s is string => typeof s === 'string')
      : [];
    return {
      coins: typeof parsed.coins === 'number' ? Math.max(0, Math.floor(parsed.coins)) : 0,
      bestScore: typeof parsed.bestScore === 'number' ? Math.max(0, Math.floor(parsed.bestScore)) : 0,
      highestShift: typeof parsed.highestShift === 'number' ? Math.max(1, Math.min(LEVELS.length, Math.floor(parsed.highestShift))) : 1,
      completedLevels: completed,
      levelStars,
      upgrades: {
        blade: parsed.upgrades?.blade ?? 0,
        engine: parsed.upgrades?.engine ?? 0,
        tires: parsed.upgrades?.tires ?? 0,
        boost: parsed.upgrades?.boost ?? 0,
      },
      equippedSkin: parsed.equippedSkin ?? 'crimson',
      unlockedSkins: unlocked.includes('crimson') ? unlocked : ['crimson', ...unlocked],
      equippedGadget: parsed.equippedGadget ?? 'salt',
      unlockedGadgets: unlockedGadgets.includes('salt') ? unlockedGadgets : ['salt', ...unlockedGadgets],
      steerSensitivity:
        typeof parsed.steerSensitivity === 'number'
          ? Math.max(0.25, Math.min(1.5, parsed.steerSensitivity))
          : 0.65,
      speedLimitKmh: parsedLimit,
      completedChoreCount:
        typeof parsed.completedChoreCount === 'number' ? Math.max(0, Math.floor(parsed.completedChoreCount)) : 0,
      villagerTrust:
        typeof parsed.villagerTrust === 'number' ? Math.max(0, Math.min(100, Math.floor(parsed.villagerTrust))) : 20,
      discoveredTowns: discovered,
      fuelPct:
        typeof parsed.fuelPct === 'number' ? Math.max(0, Math.min(100, parsed.fuelPct)) : 100,
      hungerPct:
        typeof parsed.hungerPct === 'number' ? Math.max(0, Math.min(100, parsed.hungerPct)) : 100,
      energyPct:
        typeof parsed.energyPct === 'number' ? Math.max(0, Math.min(100, parsed.energyPct)) : 100,
      hasFuelCan: Boolean(parsed.hasFuelCan),
      dayTimeNorm:
        typeof parsed.dayTimeNorm === 'number' ? normalizeDayTime(parsed.dayTimeNorm) : DEFAULT_DAY_TIME_NORM,
      regionTrust,
      trailerUnlocked: Boolean(parsed.trailerUnlocked),
      trailerHitched: Boolean(parsed.trailerUnlocked && parsed.trailerHitched),
      chainsEquipped: Boolean(parsed.chainsEquipped),
      rescuedDitchIds,
      controlMode: CONTROL_MODES.includes(parsed.controlMode as ControlMode) ? parsed.controlMode : undefined,
      cameraPov: CAMERA_POVS.includes(parsed.cameraPov as CameraPov) ? parsed.cameraPov : undefined,
    };
  } catch {
    return {
      coins: 0,
      bestScore: 0,
      highestShift: 1,
      completedLevels: [],
      levelStars: {},
      upgrades: { ...DEFAULT_UPGRADES },
      equippedSkin: 'crimson',
      unlockedSkins: ['crimson'],
      equippedGadget: 'salt',
      unlockedGadgets: ['salt'],
      steerSensitivity: 0.65,
      speedLimitKmh: 45,
      completedChoreCount: 0,
      villagerTrust: 20,
      discoveredTowns: [1],
      fuelPct: 100,
      dayTimeNorm: DEFAULT_DAY_TIME_NORM,
      regionTrust: createDefaultRegionTrust(),
      trailerUnlocked: false,
      trailerHitched: false,
      chainsEquipped: false,
      rescuedDitchIds: [],
    };
  }
}

export function saveProgress(progress: PersistedProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage quota errors
  }
}

export class PlowGameController {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private perspCamera: THREE.PerspectiveCamera;
  private activeCamera: THREE.Camera;
  private hemiLight!: THREE.HemisphereLight;
  private keySun!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private fog!: THREE.FogExp2;
  private groundMat!: THREE.MeshStandardMaterial;
  private peakCapMat!: THREE.MeshStandardMaterial;
  private hazardMat!: THREE.MeshStandardMaterial;
  private classicGroundMesh!: THREE.Mesh;
  private classicPeaksGroup!: THREE.Group;
  private outerTrees!: THREE.InstancedMesh;
  private openWorldBase!: OpenWorldBaseScene;
  private openWorldBaseGroup!: THREE.Group;
  private streamedTownGroup!: THREE.Group;
  private streamedTownIds: number[] = [];
  private streamedTowns: StreamedTownInstance[] = [];
  private choreBeaconRig!: ChoreBeaconRig;
  private glowMaterials: THREE.MeshStandardMaterial[] = [];
  private winterOnlyObjs: THREE.Object3D[] = [];
  private treeFoliageMats: THREE.MeshStandardMaterial[] = [];
  private lastAppliedDebrisWeather: WeatherId | null = null;
  private textures: ProceduralTextures;
  private truckRig: TruckMeshRig;
  private fppHandsRig!: FppHandsRig;
  private snowInstanced: THREE.InstancedMesh;
  private particleInstanced: THREE.InstancedMesh;
  private trackInstanced: THREE.InstancedMesh;
  private flakeNearPoints!: THREE.Points;
  private flakeFarPoints!: THREE.Points;
  private pickupGroup: THREE.Group;
  private pickupMeshes: Map<number, THREE.Group> = new Map();
  private audio: PlowAudioEngine;

  // Game state
  private phase: GamePhase = 'title';
  private gameMode: GameMode = 'openworld';
  private survivalWave = 1;
  private survivalWaveTimer = 9.0;
  private shift = 1;
  private highestUnlockedLevel = 1;
  private completedLevels: number[] = [];
  private levelStars: Record<number, number> = {};
  private lastLevelReward: { stars: number; coinsEarned: number; isFirstClear: boolean } | null = null;
  private weather: WeatherId = 'winter';
  private score = 0;
  private bestScore = 0;
  private coins = 0;
  private upgrades: UpgradeLevels = { ...DEFAULT_UPGRADES };
  private equippedSkin: SkinId = 'crimson';
  private unlockedSkins: SkinId[] = ['crimson'];
  private equippedGadget: GadgetId = 'salt';
  private unlockedGadgets: GadgetId[] = ['salt'];
  private gadgetActiveTimer = 0;
  private gadgetCooldownTimer = 0;
  private blowerSweepAccum = 0;
  private stats: TruckStats = computeTruckStats(DEFAULT_UPGRADES);
  private truck: TruckState = createInitialTruckState();
  private combo: ComboState = createInitialComboState();
  private obstacles: ObstacleBox[] = buildObstacleBoxes();
  private snowCells: SnowCell[] = [];
  private pickups: PickupItem[] = [];
  private clearedCount = 0;
  private totalSnowCount = 0;
  private targetPct = 75;
  private timeRemaining = 105;
  private squallTimer = 14;
  private pickupToast: string | null = null;
  private pickupToastTimer = 0;
  private hitstopTimer = 0;
  private shakeTrauma = 0;
  private plowAttached = false;
  private snowDragActive = false;
  private snowDragToastCooldown = 0;

  // Town rescue missions, rival AI plow & shortcut pad
  private activeMission: RescueMission | null = null;
  private activeMissionProgressPct = 0;
  private missionSeq = 0;
  private missionSpawnTimer = 5.5;
  private missionsCompleted = 0;
  private rescueRig!: RescueVehicleRig;
  private rivalEnabled = false;
  private rival: RivalState = createInitialRivalState();
  private rivalRig!: RivalPlowRig;
  private shortcutRig!: ShortcutPadRig;

  // Dynamic town & inter-town highway container groups
  private townGroup!: THREE.Group;
  private builtTownId = 0;
  private travelGroup!: THREE.Group;
  private travelRoadMarkers: THREE.Mesh[] = [];
  private travelTrees: THREE.Group[] = [];
  private travelState: {
    active: boolean;
    fromTownId: number;
    toTownId: number;
    elapsed: number;
    duration: number;
    nextMode?: GameMode;
  } = {
    active: false,
    fromTownId: 1,
    toTownId: 1,
    elapsed: 0,
    duration: 2.8,
  };

  // Town Landmark, Villagers, Driver Apology & Interactive Cones/Bells
  private landmarkRig: TownLandmarkRig | null = null;
  private fountainSurgeTimer = 0;
  private driverRig!: DriverRig;
  private villagerRigs: VillagerRig[] = [];
  private villagerStates: VillagerRuntimeState[] = createVillagerStates(getTownLayout(1).villagers);
  private villagerCheerTimers = new Float32Array(getTownLayout(1).villagers.length);
  private apology: ApologyEncounterState = createInitialApologyState();
  private apologyVillagers: VillagerRuntimeState[] | null = null;
  private apologyTownId: number | null = null;
  private interactiveProps: InteractivePropState[] = createInteractiveProps(
    getTownLayout(1).landmark.x,
    getTownLayout(1).landmark.z,
    getTownLayout(1).bellSpots,
  );
  private coneMeshes: Map<string, THREE.Group> = new Map();
  private bellRigs: Map<string, BellPostRig> = new Map();
  private destructibleProps: DestructiblePropState[] = createDestructibleProps(getTownLayout(1).props);
  private destructibleRigs: Map<string, DestructibleRig> = new Map();
  private titleHasExplored = false;
  private titlePanX = 2;
  private titlePanZ = -8;
  private titleDragLastX = 0;
  private titleDragLastY = 0;

  // Interactive 3D feedback rings (cursor waypoint & horn sweep pulse)
  private cursorRingGroup!: THREE.Group;
  private cursorRingMat!: THREE.MeshBasicMaterial;
  private cursorDotMat!: THREE.MeshBasicMaterial;
  private pulseRingMesh!: THREE.Mesh;
  private pulseRingMat!: THREE.MeshBasicMaterial;

  // Open-World Shuu Walking, Bargaining & 20-Town GPS State
  private shuuWalk: ShuuWalkState = createInitialShuuWalkState();
  private walkMouseLook = true;
  private walkPointerHasLast = false;
  private walkDragLastX = 0;
  private walkDragLastY = 0;
  private walkMouseYawDelta = 0;
  private walkMousePitchDelta = 0;
  private walkJumpQueued = false;
  // Height of the ground Shuu last stood on; the TPP camera follows this instead of the jump arc.
  private walkCamGroundY = 0;
  private walkSnowSyncAccum = 0;
  private walkWaterToastCooldown = 0;
  private walkBumpFxCooldown = 0;
  private waterPonds: WaterPondSpec[] = [];
  private hadPointerLock = false;
  private activeOpenWorldTownId = 1;
  private activeChores: ActiveChore[] = [];
  private completedChoreCount = 0;
  private villagerTrust = 20;
  private truckCargo: CargoKind | null = null;
  private activeBargain: BargainModalState | null = null;
  private choreSeedCounter = 0;
  private gpsTargetTownId: number | null = null;
  private gpsRoute: GpsRouteHudState | null = null;
  private discoveredTowns: number[] = [1];
  private openWorldLocationLabel = 'Frostpine Hollow';
  private openWorldOnFootpath = false;
  private nearbyPrompt: NearbyPromptState | null = null;
  private nearbyVillagerRef: {
    townId: number;
    villagerId: string;
    name: string;
    activity: string;
    dist: number;
  } | null = null;
  private nearbySignpostText: string | null = null;

  // Day-Night Cycle, Fuel/Warmth Survival, Utility Trailer, Ditch Winch, Notice Board & Regional Perks
  private dayTimeNorm = DEFAULT_DAY_TIME_NORM;
  private manualHeadlights: boolean | null = null;
  private headlightsOn = false;
  private fuelPct = 100;
  private warmthPct = 100;
  private hungerPct = 100;
  private energyPct = 100;
  private hasFuelCan = false;
  private interior: InteriorState = {
    active: false,
    kind: 'home',
    townId: 1,
    buildingId: '',
    buildingName: '',
    returnX: 0,
    returnZ: 0,
    returnFacing: 0,
  };
  private interiorRig: BuildingInteriorRig | null = null;
  private nearbyDoorRef: BuildingDoorAnchor | null = null;
  private nearbyStationRef: InteriorStation | null = null;
  private fuelSpeedMult = 1.0;
  private sprintSpeedMult = 1.0;
  private lowFuelToastCooldown = 0;
  private coldToastCooldown = 0;
  private cargoHold: CargoKind[] = [];
  private trailerState: TrailerState = {
    unlocked: false,
    hitched: false,
    x: 0,
    z: 12,
    heading: Math.PI,
    wheelSpin: 0,
  };
  private trailerRig!: UtilityTrailerRig;
  private ditchRescues: DitchRescueSite[] = buildHighwayDitchRescues();
  private ditchRigs: Map<string, DitchRescueRig> = new Map();
  private ditchRescueGroup!: THREE.Group;
  private winchAttachedSiteId: string | null = null;
  private winchCableMesh!: THREE.Mesh;
  private activeNoticeBoard: NoticeBoardModalState | null = null;
  private activeContract: NoticeContract | null = null;
  private nearbyNoticeBoardTownId: number | null = null;
  private regionTrust: Record<OpenWorldRegion, number> = createDefaultRegionTrust();
  private chainsEquipped = false;

  // Input state
  private keys = new Set<string>();
  private input: TruckInput = { throttle: 0, steer: 0, drift: false, boost: false };
  // Phones and tablets start on the on-screen arrow buttons; desktops keep keyboard driving.
  private controlMode: ControlMode = isTouchDevice ? 'buttons' : 'keyboard';
  private driveGear: DriveGear = 'drive';
  private steerSensitivity = 0.65;
  private speedLimitKmh: number | null = 45;
  private touchInput: TruckInput = { throttle: 0, steer: 0, drift: false, boost: false };
  private pointerDown = false;
  private pointerRightDown = false;
  private pointerHasPos = false;
  private pointerNdcX = 0;
  private pointerNdcY = 0;
  private pointerWorldX = 0;
  private pointerWorldZ = 0;
  private gamepadConnected = false;
  private prevGamepadHorn = false;
  private prevGamepadWeather = false;
  private prevGamepadPause = false;
  private prevGamepadShop = false;
  private prevGamepadCamDelta = 0;

  // Camera & pulse state
  private cameraPov: CameraPov = 'chase';
  private camTargetX = 0;
  private camTargetZ = 0;
  private camFrustum = 27;
  private cameraYawIndex = 0;
  private camYawRad = Math.PI / 4;
  private zoomOffset = 0;
  private chasePosX = 0;
  private chasePosY = 5.4;
  private chasePosZ = 22;
  private chaseLookX = 0;
  private chaseLookY = 1.2;
  private chaseLookZ = 8;
  private pulseCooldown = 0;
  private readonly pulseMaxCooldown = 3.5;
  private pulseVisualTimer = 0;
  private pulseOriginX = 0;
  private pulseOriginZ = 0;
  private elapsedTitle = 0;
  private hudEmitAccum = 0;

  // Pooled particles & tracks
  private pCursor = 0;
  private px = new Float32Array(MAX_PARTICLES);
  private py = new Float32Array(MAX_PARTICLES);
  private pz = new Float32Array(MAX_PARTICLES);
  private pvx = new Float32Array(MAX_PARTICLES);
  private pvy = new Float32Array(MAX_PARTICLES);
  private pvz = new Float32Array(MAX_PARTICLES);
  private pLife = new Float32Array(MAX_PARTICLES);
  private pMaxLife = new Float32Array(MAX_PARTICLES);
  private pScale = new Float32Array(MAX_PARTICLES);
  private pKind = new Uint8Array(MAX_PARTICLES); // 0=snow, 1=gold, 2=exhaust

  private trackCursor = 0;
  private trackActive = new Uint8Array(MAX_TRACKS);
  private trackX = new Float32Array(MAX_TRACKS);
  private trackZ = new Float32Array(MAX_TRACKS);
  private trackRot = new Float32Array(MAX_TRACKS);
  private trackSpawnAccum = 0;

  // Ambient falling 2-layer snowflake crystals
  private flakeNearPos = new Float32Array(FLAKE_NEAR_COUNT * 3);
  private flakeFarPos = new Float32Array(FLAKE_FAR_COUNT * 3);
  private flakeNearSpeed = new Float32Array(FLAKE_NEAR_COUNT);
  private flakeFarSpeed = new Float32Array(FLAKE_FAR_COUNT);
  private flakeNearPhase = new Float32Array(FLAKE_NEAR_COUNT);
  private flakeFarPhase = new Float32Array(FLAKE_FAR_COUNT);

  // Loop handles
  private frameId = 0;
  private isTimeoutId = false;
  private lastTimestamp = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    autostart: boolean,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.audio = new PlowAudioEngine();

    const saved = loadProgress();
    this.coins = saved.coins;
    this.bestScore = saved.bestScore;
    this.highestUnlockedLevel = saved.highestShift;
    this.completedLevels = [...saved.completedLevels];
    this.levelStars = { ...saved.levelStars };
    this.upgrades = { ...saved.upgrades };
    this.equippedSkin = saved.equippedSkin;
    this.unlockedSkins = [...saved.unlockedSkins];
    this.equippedGadget = saved.equippedGadget;
    this.unlockedGadgets = [...saved.unlockedGadgets];
    this.steerSensitivity = saved.steerSensitivity;
    this.speedLimitKmh = saved.speedLimitKmh;
    // Keyboard-only mode would hide every on-screen control on a phone, so touch devices skip it.
    if (saved.controlMode && !(isTouchDevice && saved.controlMode === 'keyboard')) {
      this.controlMode = saved.controlMode;
    }
    this.cameraPov = saved.cameraPov ?? this.cameraPov;
    this.completedChoreCount = saved.completedChoreCount ?? 0;
    this.villagerTrust = saved.villagerTrust ?? 20;
    this.discoveredTowns = [...(saved.discoveredTowns ?? [1])];
    this.fuelPct = saved.fuelPct ?? 100;
    this.hungerPct = saved.hungerPct ?? 100;
    this.energyPct = saved.energyPct ?? 100;
    this.hasFuelCan = Boolean(saved.hasFuelCan);
    this.dayTimeNorm = saved.dayTimeNorm ?? DEFAULT_DAY_TIME_NORM;
    this.regionTrust = saved.regionTrust
      ? { ...createDefaultRegionTrust(), ...saved.regionTrust }
      : createDefaultRegionTrust();
    this.trailerState.unlocked = Boolean(saved.trailerUnlocked);
    this.trailerState.hitched = Boolean(saved.trailerUnlocked && saved.trailerHitched);
    this.chainsEquipped = Boolean(saved.chainsEquipped);
    const savedRescued = new Set(saved.rescuedDitchIds ?? []);
    for (const site of this.ditchRescues) {
      if (savedRescued.has(site.id)) {
        site.rescued = true;
        site.pullProgressPct = 100;
        site.x = site.roadX;
        site.z = site.roadZ;
      }
    }
    this.stats = computeTruckStats(this.upgrades);

    this.isSoftwareGl = detectSoftwareGl();

    // Renderer setup per Three.js directives
    const renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.shadowMap.enabled = !this.isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);
    this.renderer = renderer;

    // Scene & horizon-matched fog
    const scene = new THREE.Scene();
    const skyColor = 0xcfe2f2;
    scene.background = new THREE.Color(skyColor);
    this.fog = new THREE.FogExp2(skyColor, 0.0062);
    scene.fog = this.fog;
    this.scene = scene;

    // Studio Environment Map via RoomEnvironment (mandatory on every device)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Isometric OrthographicCamera + Chase/Cab/TPP/FPP PerspectiveCamera
    const aspect = width / Math.max(1, height);
    this.camera = new THREE.OrthographicCamera(
      (-this.camFrustum * aspect) / 2,
      (this.camFrustum * aspect) / 2,
      this.camFrustum / 2,
      -this.camFrustum / 2,
      0.5,
      340,
    );
    this.perspCamera = new THREE.PerspectiveCamera(56, aspect, 0.2, 340);
    scene.add(this.perspCamera);
    this.activeCamera = this.camera;

    this.fppHandsRig = createFppHandsRig();
    this.fppHandsRig.root.visible = false;
    this.perspCamera.add(this.fppHandsRig.root);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);

    // Build 3-point cozy golden-hour winter lighting
    this.setupLighting();

    // Build mountain terrain, roads, buildings, props
    this.buildEnvironment();

    // Pickup container & Open-World chore beacon
    this.pickupGroup = new THREE.Group();
    scene.add(this.pickupGroup);
    this.choreBeaconRig = createChoreBeaconRig();
    scene.add(this.choreBeaconRig.group);

    // Build player snowplow truck & apply persisted skin + upgrades + gadget
    this.truckRig = createSnowplowTruck(this.textures.contactShadow, !this.isSoftwareGl);
    applyTruckSkinToRig(this.truckRig, getSkinSpec(this.equippedSkin), this.upgrades);
    applyTruckGadgetVisuals(this.truckRig, this.equippedGadget, false, 0);
    this.plowAttached = this.gameMode !== 'openworld';
    this.truckRig.bladeGroup.visible = this.plowAttached;
    scene.add(this.truckRig.root);

    // Utility Cargo Trailer, Highway Ditch Rescue Vehicles & Winch Tow Cable
    this.trailerRig = createUtilityTrailerMesh(this.textures.contactShadow, !this.isSoftwareGl);
    scene.add(this.trailerRig.root);

    this.ditchRescueGroup = new THREE.Group();
    for (const site of this.ditchRescues) {
      const dr = createDitchRescueCarMesh(site, this.textures.contactShadow, !this.isSoftwareGl);
      const groundY = getOpenWorldTerrainY(site.x, site.z);
      dr.group.position.set(site.x, groundY, site.z);
      if (site.rescued) {
        dr.beaconGroup.visible = false;
        dr.carGroup.rotation.set(0, 0, 0);
      }
      this.ditchRigs.set(site.id, dr);
      this.ditchRescueGroup.add(dr.group);
    }
    scene.add(this.ditchRescueGroup);

    this.winchCableMesh = createWinchCableMesh();
    scene.add(this.winchCableMesh);

    // Driver character (Shuu when exploring towns on foot OR apologizing)
    this.driverRig = createDriverMesh(this.textures.contactShadow, !this.isSoftwareGl);
    this.driverRig.root.visible = false;
    scene.add(this.driverRig.root);

    // Build rival AI snowplow truck & rescue van (toggled visible per mode/mission)
    this.rivalRig = createRivalPlowMesh(this.textures.contactShadow, !this.isSoftwareGl);
    this.rivalRig.root.visible = false;
    scene.add(this.rivalRig.root);

    this.rescueRig = createRescueVehicleMesh(this.textures.contactShadow, !this.isSoftwareGl);
    this.rescueRig.group.visible = false;
    scene.add(this.rescueRig.group);

    // Instanced Sculpted Wind-Carved Snow Drifts with cool shadow-blue base & crisp ridge highlights
    const snowGeo = this.createRealisticSnowDriftGeo();
    const snowMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.85,
      metalness: 0.02,
      bumpMap: this.textures.snowBump,
      bumpScale: 0.05,
    });
    this.snowInstanced = new THREE.InstancedMesh(snowGeo, snowMat, MAX_SNOW_INSTANCES);
    this.snowInstanced.castShadow = !this.isSoftwareGl;
    this.snowInstanced.receiveShadow = true;
    this.snowInstanced.frustumCulled = false;
    scene.add(this.snowInstanced);

    // Pooled Snow / Gold / Exhaust Particles
    const partGeo = new THREE.DodecahedronGeometry(0.22, 0);
    const partMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.75,
      metalness: 0.05,
    });
    this.particleInstanced = new THREE.InstancedMesh(partGeo, partMat, MAX_PARTICLES);
    this.particleInstanced.frustumCulled = false;
    scene.add(this.particleInstanced);

    // Drift Tire Tracks
    const trackGeo = new THREE.PlaneGeometry(0.45, 0.72);
    trackGeo.rotateX(-Math.PI / 2);
    const trackMat = new THREE.MeshBasicMaterial({
      color: 0x334457,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    this.trackInstanced = new THREE.InstancedMesh(trackGeo, trackMat, MAX_TRACKS);
    this.trackInstanced.frustumCulled = false;
    scene.add(this.trackInstanced);

    // 2-Layer Soft Billboarded Falling Snow Crystal Points (near sharp crystals + distant haze flakes)
    const nearGeo = new THREE.BufferGeometry();
    nearGeo.setAttribute('position', new THREE.BufferAttribute(this.flakeNearPos, 3));
    const nearMat = new THREE.PointsMaterial({
      map: this.textures.flakeCrystalTex,
      color: 0xffffff,
      size: 0.62,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      alphaTest: 0.03,
    });
    this.flakeNearPoints = new THREE.Points(nearGeo, nearMat);
    this.flakeNearPoints.frustumCulled = false;
    scene.add(this.flakeNearPoints);

    const farGeo = new THREE.BufferGeometry();
    farGeo.setAttribute('position', new THREE.BufferAttribute(this.flakeFarPos, 3));
    const farMat = new THREE.PointsMaterial({
      map: this.textures.flakeCrystalTex,
      color: 0xe6f2ff,
      size: 0.44,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      alphaTest: 0.03,
    });
    this.flakeFarPoints = new THREE.Points(farGeo, farMat);
    this.flakeFarPoints.frustumCulled = false;
    scene.add(this.flakeFarPoints);
    this.initSnowflakes();

    // 3D Ground Waypoint Ring (mouse/trackpad steering target)
    this.cursorRingGroup = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(0.92, 1.22, 32);
    ringGeo.rotateX(-Math.PI / 2);
    this.cursorRingMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const dotGeo = new THREE.CircleGeometry(0.32, 16);
    dotGeo.rotateX(-Math.PI / 2);
    this.cursorDotMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.cursorRingGroup.add(new THREE.Mesh(ringGeo, this.cursorRingMat));
    this.cursorRingGroup.add(new THREE.Mesh(dotGeo, this.cursorDotMat));
    this.cursorRingGroup.position.y = 0.09;
    this.cursorRingGroup.visible = false;
    scene.add(this.cursorRingGroup);

    // 3D Horn Sweep Pulse Ring
    const pulseGeo = new THREE.RingGeometry(0.75, 1.25, 40);
    pulseGeo.rotateX(-Math.PI / 2);
    this.pulseRingMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    });
    this.pulseRingMesh = new THREE.Mesh(pulseGeo, this.pulseRingMat);
    this.pulseRingMesh.position.y = 0.14;
    this.pulseRingMesh.visible = false;
    scene.add(this.pulseRingMesh);

    // Load initial shift snow so the title screen showcases the snow-blanketed village!
    this.loadShiftData(1);

    // Pre-warm shaders on GPU
    if (!this.isSoftwareGl) {
      renderer.compile(scene, this.camera);
    }

    // Bind window input & resize listeners
    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    if (autostart) {
      this.startShift(1);
    } else {
      this.setPhase('title');
    }

    // Start loop
    this.lastTimestamp = performance.now();
    this.scheduleNextFrame();
  }

  private createRealisticSnowDriftGeo(): THREE.BufferGeometry {
    const geo = new THREE.SphereGeometry(0.95, 16, 10);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const baseShade = new THREE.Color(0xb9d3ee);
    const crestColor = new THREE.Color(0xffffff);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      if (y < 0) {
        y = Math.max(-0.07, y * 0.22);
      } else {
        const ridgeUndulate =
          Math.sin(x * 3.4 + z * 1.6) * 0.1 + Math.cos(z * 2.8 - x * 1.1) * 0.06;
        const n = y / 0.95;
        y = y * 0.58 + ridgeUndulate * n;
        // Subtle windward asymmetry so drifts look wind-carved rather than plain discs
        x += n * 0.18;
      }
      x *= 1.18;
      z *= 0.94;
      pos.setXYZ(i, x, y, z);

      const hNorm = Math.max(0, Math.min(1, (y + 0.04) / 0.56));
      c.copy(baseShade).lerp(crestColor, hNorm);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }

  private setupLighting(): void {
    this.hemiLight = new THREE.HemisphereLight(0xa7cef2, 0x45586e, 0.85);
    this.scene.add(this.hemiLight);

    this.keySun = new THREE.DirectionalLight(0xffcf99, 2.0);
    this.keySun.position.set(34, 48, 28);
    if (!this.isSoftwareGl) {
      this.keySun.castShadow = true;
      this.keySun.shadow.mapSize.width = 1024;
      this.keySun.shadow.mapSize.height = 1024;
      const d = 44;
      this.keySun.shadow.camera.left = -d;
      this.keySun.shadow.camera.right = d;
      this.keySun.shadow.camera.top = d;
      this.keySun.shadow.camera.bottom = -d;
      this.keySun.shadow.camera.near = 10;
      this.keySun.shadow.camera.far = 120;
      this.keySun.shadow.bias = -0.0005;
      this.keySun.shadow.normalBias = 0.02;
    }
    this.scene.add(this.keySun);

    this.rimLight = new THREE.DirectionalLight(0x9ec8f0, 0.55);
    this.rimLight.position.set(-28, 22, -32);
    this.scene.add(this.rimLight);
  }

  private buildEnvironment(): void {
    // 1. Classic arcade valley terrain extending well past 56-unit town radius
    const groundGeo = new THREE.PlaneGeometry(320, 320);
    groundGeo.rotateX(-Math.PI / 2);
    this.groundMat = new THREE.MeshStandardMaterial({
      color: 0xe6eff7,
      roughness: 0.88,
      metalness: 0.02,
      bumpMap: this.textures.snowBump,
      bumpScale: 0.06,
    });
    this.classicGroundMesh = new THREE.Mesh(groundGeo, this.groundMat);
    this.classicGroundMesh.receiveShadow = true;
    this.scene.add(this.classicGroundMesh);

    // 2. Sculpted outer alpine mountain ring (hidden during 20-town Open World)
    this.classicPeaksGroup = new THREE.Group();
    const peakGeo = new THREE.ConeGeometry(21, 32, 6);
    const peakMat = new THREE.MeshStandardMaterial({
      color: 0x7c93aa,
      roughness: 0.86,
      metalness: 0.04,
    });
    const peakCapGeo = new THREE.ConeGeometry(12.2, 17, 6);
    this.peakCapMat = new THREE.MeshStandardMaterial({
      color: 0xf0f6fb,
      roughness: 0.82,
    });
    const peakCapMat = this.peakCapMat;

    const peakCount = 26;
    for (let i = 0; i < peakCount; i++) {
      const ang = (i / peakCount) * Math.PI * 2;
      const dirX = Math.cos(ang);
      const dirZ = Math.sin(ang);
      const radius = 122 + (i % 3) * 15;
      const px = dirX * radius;
      const pz = dirZ * radius;
      const s = 1.15 + (i % 4) * 0.3;

      const peakGroup = new THREE.Group();
      const base = new THREE.Mesh(peakGeo, peakMat);
      base.position.y = 15;
      const cap = new THREE.Mesh(peakCapGeo, peakCapMat);
      cap.position.y = 23.5;
      peakGroup.add(base, cap);
      peakGroup.position.set(px, -0.5, pz);
      peakGroup.rotation.y = i * 0.7;
      peakGroup.scale.set(s, s * (0.9 + (i % 3) * 0.2), s);
      this.classicPeaksGroup.add(peakGroup);
    }
    this.scene.add(this.classicPeaksGroup);

    // 3. Outer forest ring outside playable boundary (classic modes only)
    const outerTreeCount = 60;
    const outerConeGeo = new THREE.ConeGeometry(1.6, 4.6, 7);
    outerConeGeo.translate(0, 2.5, 0);
    const outerConeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 });
    this.outerTrees = new THREE.InstancedMesh(outerConeGeo, outerConeMat, outerTreeCount);
    for (let i = 0; i < outerTreeCount; i++) {
      const ang = (i / outerTreeCount) * Math.PI * 2 + (i % 2) * 0.04;
      const r = 62 + (i % 4) * 3.4;
      const s = 0.85 + ((i * 19) % 30) / 100;
      _dummy.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
      _dummy.rotation.set(0, i * 1.1, 0);
      _dummy.scale.set(s, s * (0.9 + (i % 3) * 0.15), s);
      _dummy.updateMatrix();
      this.outerTrees.setMatrixAt(i, _dummy.matrix);
      _color.setHSL(0.41, 0.32, 0.22 + (i % 4) * 0.03);
      this.outerTrees.setColorAt(i, _color);
    }
    this.outerTrees.instanceMatrix.needsUpdate = true;
    if (this.outerTrees.instanceColor) this.outerTrees.instanceColor.needsUpdate = true;
    this.outerTrees.computeBoundingSphere();
    this.scene.add(this.outerTrees);

    // 4. Shared dynamic hazard material + Classic town group + Open-World base & streamed towns
    this.hazardMat = new THREE.MeshStandardMaterial({
      color: 0x9bd7f5,
      roughness: 0.14,
      metalness: 0.18,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.townGroup = new THREE.Group();
    this.scene.add(this.townGroup);

    this.openWorldBase = buildOpenWorldBase(this.textures, !this.isSoftwareGl);
    this.openWorldBaseGroup = this.openWorldBase.group;
    this.scene.add(this.openWorldBaseGroup);

    this.streamedTownGroup = new THREE.Group();
    this.scene.add(this.streamedTownGroup);

    this.buildTravelHighway();
    this.rebuildTownEnvironment(1);
    this.syncWorldModeVisibility();
  }

  private syncWorldModeVisibility(): void {
    const isOw = this.gameMode === 'openworld';
    if (this.classicGroundMesh) this.classicGroundMesh.visible = !isOw;
    if (this.classicPeaksGroup) this.classicPeaksGroup.visible = !isOw;
    if (this.outerTrees) this.outerTrees.visible = !isOw;
    if (this.townGroup) this.townGroup.visible = !isOw && this.phase !== 'traveling';
    if (this.openWorldBaseGroup) this.openWorldBaseGroup.visible = isOw;
    if (this.streamedTownGroup) this.streamedTownGroup.visible = isOw;
    if (this.choreBeaconRig) {
      const hasGoal = this.activeChores.length > 0 || Boolean(this.activeContract);
      this.choreBeaconRig.group.visible = isOw && hasGoal && this.phase === 'playing';
    }
    if (this.ditchRescueGroup) {
      this.ditchRescueGroup.visible = isOw;
    }
    if (this.trailerRig) {
      this.trailerRig.root.visible = isOw && this.trailerState.unlocked && this.trailerState.hitched;
    }
    if (this.winchCableMesh && (!isOw || !this.winchAttachedSiteId)) {
      this.winchCableMesh.visible = false;
    }
  }

  private buildTravelHighway(): void {
    this.travelGroup = new THREE.Group();
    this.travelGroup.visible = false;

    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      map: this.textures.roadAlbedo,
      roughnessMap: this.textures.roadRoughness,
      roughness: 0.8,
      metalness: 0.08,
    });
    const highway = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.08, 170), roadMat);
    highway.position.set(0, 0.02, 0);
    highway.receiveShadow = true;
    this.travelGroup.add(highway);

    const shoulderMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 });
    for (const sx of [-6.4, 6.4]) {
      const shoulder = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 170), shoulderMat);
      shoulder.position.set(sx, 0.05, 0);
      this.travelGroup.add(shoulder);
    }

    // Animated dashed center-line stripes scrolling past the driving truck
    this.travelRoadMarkers = [];
    const dashGeo = new THREE.BoxGeometry(0.32, 0.04, 3.2);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (let i = 0; i < 18; i++) {
      const dash = new THREE.Mesh(dashGeo, dashMat);
      dash.position.set(0, 0.075, -75 + i * 9.0);
      this.travelRoadMarkers.push(dash);
      this.travelGroup.add(dash);
    }

    // Roadside pine silhouettes scrolling past during the inter-town journey
    this.travelTrees = [];
    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tree = createPineTreeMesh(1.1 + (i % 3) * 0.15, !this.isSoftwareGl).root;
      tree.position.set(side * (9.5 + (i % 3) * 2.2), 0, -70 + Math.floor(i / 2) * 18);
      this.travelTrees.push(tree);
      this.travelGroup.add(tree);
    }

    this.scene.add(this.travelGroup);
  }

  private pickTownConeSpots(layout: TownLayoutConfig): Array<[number, number]> {
    if (layout.id === 1) {
      return [];
    }
    const candidates: Array<[number, number]> = [];
    for (const seg of layout.roadSegments) {
      const [minX, maxX, minZ, maxZ] = seg;
      const cx = (minX + maxX) * 0.5;
      const cz = (minZ + maxZ) * 0.5;
      const offsets: Array<[number, number]> =
        maxX - minX > maxZ - minZ
          ? [
              [cx - 6, minZ + 1.5],
              [cx + 6, maxZ - 1.5],
            ]
          : [
              [minX + 1.5, cz - 6],
              [maxX - 1.5, cz + 6],
            ];
      for (const [x, z] of offsets) {
        if (!isPointOnRoad(x, z, 0.6, layout.id)) continue;
        if (Math.hypot(x - layout.spawnPoint.x, z - layout.spawnPoint.z) < 5) continue;
        if (Math.hypot(x - layout.garageZone.x, z - layout.garageZone.z) < 4.5) continue;
        if (Math.hypot(x - layout.landmark.x, z - layout.landmark.z) < layout.landmark.radius + 1.5) continue;
        const nearRamp = layout.ramps.some((r) => Math.hypot(x - r.x, z - r.z) < 4.0);
        if (nearRamp) continue;
        candidates.push([x, z]);
        if (candidates.length >= 8) return candidates;
      }
    }
    return candidates;
  }

  private disposeGroupResources(group: THREE.Group): void {
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else if (mesh.material) {
          mesh.material.dispose();
        }
      }
    });
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
  }

  private rebuildTownEnvironment(townId: number): void {
    const layout = getTownLayout(townId);
    this.builtTownId = layout.id;
    this.obstacles = buildObstacleBoxes(layout.id);

    this.disposeGroupResources(this.townGroup);
    this.glowMaterials = [];
    this.winterOnlyObjs = [];
    this.treeFoliageMats = [];
    this.villagerRigs = [];
    this.coneMeshes.clear();
    this.bellRigs.clear();
    this.destructibleRigs.clear();
    this.landmarkRig = null;

    // 1. Optional Coastal / Canal Waterway with Shimmering Water, Seawall & Foam
    if (layout.waterStrip) {
      const waterMat = new THREE.MeshStandardMaterial({
        color: layout.waterStrip.color,
        map: this.textures.waterSurfaceTex,
        emissive: 0x0c4a6e,
        emissiveIntensity: 0.28,
        roughness: 0.1,
        metalness: 0.36,
      });
      const waterMesh = new THREE.Mesh(
        new THREE.BoxGeometry(layout.waterStrip.w, 0.1, layout.waterStrip.d),
        waterMat,
      );
      waterMesh.position.set(layout.waterStrip.x, -0.02, layout.waterStrip.z);
      waterMesh.receiveShadow = true;
      this.townGroup.add(waterMesh);

      const seaWallMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.86 });
      const foamEdgeMat = new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.72,
        roughness: 0.45,
      });
      if (layout.landmark.kind === 'canal') {
        for (const bankX of [-layout.waterStrip.w * 0.5, layout.waterStrip.w * 0.5]) {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, layout.waterStrip.d), seaWallMat);
          wall.position.set(layout.waterStrip.x + bankX, 0.08, layout.waterStrip.z);
          const foam = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.03, layout.waterStrip.d), foamEdgeMat);
          foam.position.set(layout.waterStrip.x + bankX * 0.86, 0.035, layout.waterStrip.z);
          this.townGroup.add(wall, foam);
        }
      } else {
        const bankX = layout.waterStrip.x - layout.waterStrip.w * 0.5;
        const seawall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.28, layout.waterStrip.d), seaWallMat);
        seawall.position.set(bankX, 0.09, layout.waterStrip.z);
        const foam = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.03, layout.waterStrip.d), foamEdgeMat);
        foam.position.set(bankX + 0.65, 0.035, layout.waterStrip.z);
        this.townGroup.add(seawall, foam);
      }
    }

    // 2. Engineered Town Street Network (Curbs, Markings & Winter Berms)
    const roadMat = new THREE.MeshStandardMaterial({
      color: layout.roadColor,
      map: this.textures.roadAlbedo,
      roughnessMap: this.textures.roadRoughness,
      roughness: 0.8,
      metalness: 0.06,
    });
    const townCurbMat = new THREE.MeshStandardMaterial({ color: 0x8f9aa6, roughness: 0.86 });
    const centerDashMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    const snowBermMat = new THREE.MeshStandardMaterial({
      color: 0xf4f8fc,
      roughness: 0.9,
      bumpMap: this.textures.snowBump,
      bumpScale: 0.04,
    });
    emitEngineeredTownRoads(
      layout.roadSegments,
      roadMat,
      townCurbMat,
      centerDashMat,
      snowBermMat,
      this.townGroup,
      this.winterOnlyObjs,
    );

    // 3. Seasonal Drift Hazard Patches (cleanly layered above road deck with slush edge)
    const frostRimMat = new THREE.MeshStandardMaterial({
      color: 0xe2eef8,
      roughness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    for (const patch of layout.icePatches) {
      const rimMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(patch.radius * 1.04, patch.radius * 1.09, 0.016, 22),
        frostRimMat,
      );
      rimMesh.position.set(patch.x, 0.052, patch.z);
      rimMesh.receiveShadow = true;
      const iceGeo = new THREE.CylinderGeometry(patch.radius * 0.94, patch.radius * 0.98, 0.018, 22);
      const iceMesh = new THREE.Mesh(iceGeo, this.hazardMat);
      iceMesh.position.set(patch.x, 0.058, patch.z);
      iceMesh.receiveShadow = true;
      this.townGroup.add(rimMesh, iceMesh);
    }

    // 4. Garage Service Pad & Safety Bollards
    const padMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 6.8),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: this.textures.garagePad,
        roughness: 0.65,
      }),
    );
    padMesh.rotation.x = -Math.PI / 2;
    padMesh.position.set(layout.garageZone.x, 0.052, layout.garageZone.z);
    padMesh.receiveShadow = true;
    this.townGroup.add(padMesh);

    const bollardPostMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
    const bollardCapMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.3,
      roughness: 0.25,
    });
    this.glowMaterials.push(bollardCapMat);
    for (const [bx, bz] of [
      [layout.garageZone.x - 3.3, layout.garageZone.z - 3.3],
      [layout.garageZone.x - 3.3, layout.garageZone.z + 3.3],
    ]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.85, 8), bollardPostMat);
      post.position.set(bx, 0.425, bz);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), bollardCapMat);
      cap.position.set(bx, 0.9, bz);
      this.townGroup.add(post, cap);
    }

    // 5. Stunt Jump Ramps & Speed Shortcut Pad
    for (const ramp of layout.ramps) {
      this.townGroup.add(createRampMesh(ramp, !this.isSoftwareGl));
    }
    this.shortcutRig = createShortcutPadMesh(layout.shortcutZone, this.textures.waterSurfaceTex);
    this.glowMaterials.push(...this.shortcutRig.glowMats);
    this.townGroup.add(this.shortcutRig.group);

    // 6. Signature Town Landmark
    this.landmarkRig = createTownLandmarkMesh(
      layout.landmark.kind,
      this.textures.contactShadow,
      !this.isSoftwareGl,
    );
    this.landmarkRig.group.position.set(layout.landmark.x, 0, layout.landmark.z);
    this.landmarkRig.group.traverse((child) => {
      if (child.userData.winterOnly) {
        this.winterOnlyObjs.push(child);
      }
      const mat = (child as THREE.Mesh).material;
      if (mat instanceof THREE.MeshStandardMaterial && mat.emissiveIntensity > 0.5 && !this.glowMaterials.includes(mat)) {
        this.glowMaterials.push(mat);
      }
    });
    this.townGroup.add(this.landmarkRig.group);

    // 7. Animated Town Residents & Activity Stations
    for (const v of layout.villagers) {
      const rig = createVillagerMesh(v, this.textures.contactShadow, !this.isSoftwareGl);
      this.villagerRigs.push(rig);
      this.townGroup.add(rig.root);
      if (rig.stationGroup) {
        this.townGroup.add(rig.stationGroup);
      }
    }

    // 8. Interactive Cones & Town Bell Posts
    const coneSpots = this.pickTownConeSpots(layout);
    this.interactiveProps = createInteractiveProps(
      layout.landmark.x,
      layout.landmark.z,
      layout.bellSpots,
      coneSpots,
    );
    for (const prop of this.interactiveProps) {
      if (prop.kind === 'cone') {
        const cone = createTrafficConeMesh(!this.isSoftwareGl);
        cone.position.set(prop.x, 0, prop.z);
        this.coneMeshes.set(prop.id, cone);
        this.townGroup.add(cone);
      } else if (prop.kind === 'bell') {
        const bellRig = createTownBellMesh(this.textures.contactShadow, !this.isSoftwareGl);
        bellRig.group.position.set(prop.x, 0, prop.z);
        this.bellRigs.set(prop.id, bellRig);
        this.townGroup.add(bellRig.group);
      }
    }

    // 9. Distinct Town Architecture & Non-Repeating Indian Street Facades
    layout.buildings.forEach((b, bIdx) => {
      const mesh = createBuildingMesh(
        b,
        this.textures.contactShadow,
        !this.isSoftwareGl,
        undefined,
        undefined,
        bIdx,
        townId,
      );
      mesh.traverse((child) => {
        if (child.userData.winterOnly) {
          this.winterOnlyObjs.push(child);
        }
        const mat = (child as THREE.Mesh).material;
        if (mat instanceof THREE.MeshStandardMaterial && mat.emissiveIntensity > 0.5 && !this.glowMaterials.includes(mat)) {
          this.glowMaterials.push(mat);
        }
      });
      this.townGroup.add(mesh);
    });

    // 10. Distinct Town Props (Pine, Palm, Cactus, Hay, Crate, Lamp, Snowman, Rock)
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x6f7b87, roughness: 0.9 });
    let pineIdx = 0;
    let snowmanIdx = 0;
    for (const p of layout.props) {
      if (p.kind === 'pine') {
        const treeRig = createPineTreeMesh(p.scale, !this.isSoftwareGl);
        treeRig.root.traverse((child) => {
          if (child.userData.winterOnly) {
            this.winterOnlyObjs.push(child);
          }
          const mat = (child as THREE.Mesh).material;
          if (mat instanceof THREE.MeshStandardMaterial && mat.userData.isTreeFoliage && !this.treeFoliageMats.includes(mat)) {
            this.treeFoliageMats.push(mat);
          }
        });
        treeRig.root.position.set(p.x, 0, p.z);
        this.destructibleRigs.set(`pine-${pineIdx++}`, treeRig);
        this.townGroup.add(treeRig.root);
      } else if (p.kind === 'palm') {
        const palm = createPalmTreeMesh(p.scale, !this.isSoftwareGl);
        palm.position.set(p.x, 0, p.z);
        palm.rotation.y = p.x * 0.4;
        this.townGroup.add(palm);
      } else if (p.kind === 'cactus') {
        const cactus = createCactusMesh(p.scale, !this.isSoftwareGl);
        cactus.position.set(p.x, 0, p.z);
        cactus.rotation.y = p.z * 0.5;
        this.townGroup.add(cactus);
      } else if (p.kind === 'hay') {
        const hay = createHayBaleMesh(p.scale, !this.isSoftwareGl);
        hay.position.set(p.x, 0, p.z);
        hay.rotation.y = (p.x + p.z) * 0.25;
        this.townGroup.add(hay);
      } else if (p.kind === 'crate') {
        const crate = createCargoCrateMesh(p.scale, !this.isSoftwareGl);
        crate.position.set(p.x, 0, p.z);
        crate.rotation.y = p.x * 0.2;
        this.townGroup.add(crate);
      } else if (p.kind === 'lamp') {
        const lamp = createStreetLampMesh(!this.isSoftwareGl);
        lamp.traverse((child) => {
          const mat = (child as THREE.Mesh).material;
          if (mat instanceof THREE.MeshStandardMaterial && mat.emissiveIntensity > 0.5 && !this.glowMaterials.includes(mat)) {
            this.glowMaterials.push(mat);
          }
        });
        lamp.position.set(p.x, 0, p.z);
        this.townGroup.add(lamp);
      } else if (p.kind === 'snowman') {
        const smRig = createSnowmanMesh(p.scale, !this.isSoftwareGl);
        smRig.root.position.set(p.x, 0, p.z);
        smRig.root.rotation.y = Math.atan2(-p.x, -p.z);
        this.winterOnlyObjs.push(smRig.root);
        this.destructibleRigs.set(`snowman-${snowmanIdx++}`, smRig);
        this.townGroup.add(smRig.root);
      } else if (p.kind === 'rock') {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), rockMat);
        rock.position.set(p.x, 0.65 * p.scale, p.z);
        rock.scale.set(p.scale * 1.2, p.scale * 0.85, p.scale);
        rock.rotation.set(0.3, p.x, 0.2);
        rock.castShadow = !this.isSoftwareGl;
        rock.receiveShadow = true;
        this.townGroup.add(rock);
      }
    }

    const bazaarStalls = findClearBazaarSpots(layout, layout.landmark, 3);
    bazaarStalls.forEach((stall, stallIdx) => {
      const stallMesh = createIndianDhabaStallMesh(stall.variant, !this.isSoftwareGl, stallIdx);
      stallMesh.position.set(stall.x, 0, stall.z);
      stallMesh.rotation.y = stall.facing;
      this.townGroup.add(stallMesh);
    });
    const streetVehicles = findClearStreetVehicleSpots(layout, layout.landmark, bazaarStalls, 3);
    streetVehicles.forEach((veh, vehIdx) => {
      const vehMesh = createParkedIndianVehicleMesh(veh.kind, !this.isSoftwareGl, townId + vehIdx);
      vehMesh.position.set(veh.x, 0, veh.z);
      vehMesh.rotation.y = veh.facing;
      this.townGroup.add(vehMesh);
    });
    for (const span of findLampBuntingPairs(layout.props)) {
      this.townGroup.add(createStreetBuntingSpanMesh(span.ax, span.az, span.bx, span.bz));
    }
  }

  private initSnowflakes(): void {
    for (let i = 0; i < FLAKE_NEAR_COUNT; i++) {
      this.flakeNearPos[i * 3] = (Math.random() - 0.5) * 96;
      this.flakeNearPos[i * 3 + 1] = Math.random() * 22 + 0.6;
      this.flakeNearPos[i * 3 + 2] = (Math.random() - 0.5) * 96;
      this.flakeNearSpeed[i] = 1.9 + Math.random() * 1.8;
      this.flakeNearPhase[i] = Math.random() * Math.PI * 2;
    }
    for (let i = 0; i < FLAKE_FAR_COUNT; i++) {
      this.flakeFarPos[i * 3] = (Math.random() - 0.5) * 140;
      this.flakeFarPos[i * 3 + 1] = Math.random() * 26 + 1.2;
      this.flakeFarPos[i * 3 + 2] = (Math.random() - 0.5) * 140;
      this.flakeFarSpeed[i] = 1.3 + Math.random() * 1.4;
      this.flakeFarPhase[i] = Math.random() * Math.PI * 2;
    }
  }

  private ensureOpenWorldTownStreamed(px: number, pz: number, forceRebuild = false): void {
    const targetSpecs = getTownsWithinRadius(px, pz, TOWN_STREAM_RADIUS, 2);
    if (targetSpecs.length === 0) {
      targetSpecs.push(findNearestTown(px, pz).town);
    }
    const targetIds = targetSpecs.map((t) => t.id).sort((a, b) => a - b);
    const same =
      !forceRebuild &&
      targetIds.length === this.streamedTownIds.length &&
      targetIds.every((id, idx) => id === this.streamedTownIds[idx]);
    if (same) return;

    this.disposeGroupResources(this.streamedTownGroup);
    this.streamedTowns = [];
    this.streamedTownIds = targetIds;

    const mergedObstacles: ObstacleBox[] = [...(this.openWorldBase?.waterObstacles ?? [])];
    const mergedPonds: WaterPondSpec[] = [...(this.openWorldBase?.waterPonds ?? [])];
    for (const spec of targetSpecs) {
      const layout = getTownLayoutWorldPositioned(spec.id);
      const instance = buildStreamedTownInstance(
        spec,
        layout,
        this.textures,
        this.hazardMat,
        !this.isSoftwareGl,
      );
      this.streamedTownGroup.add(instance.group);
      this.streamedTowns.push(instance);
      mergedObstacles.push(...instance.obstacles);
      mergedPonds.push(instance.pondSpec);
    }
    this.obstacles = mergedObstacles;
    this.waterPonds = mergedPonds;
    this.applyWeatherDebrisTheme(this.weather);
  }

  private getActiveOpenWorldActors(): StreamedTownInstance | null {
    if (this.streamedTowns.length === 0) return null;
    for (const st of this.streamedTowns) {
      if (st.townId === this.activeOpenWorldTownId) return st;
    }
    return this.streamedTowns[0];
  }

  private loadShiftData(levelId: number): void {
    if (this.gameMode === 'openworld') {
      const townSpec = getOpenWorldTown(levelId);
      const layout = getTownLayoutWorldPositioned(townSpec.id);
      this.shift = townSpec.id;
      this.activeOpenWorldTownId = townSpec.id;
      this.weather = townSpec.weather;

      if (!this.discoveredTowns.includes(townSpec.id)) {
        this.discoveredTowns.push(townSpec.id);
      }

      this.shuuWalk = createInitialShuuWalkState();
      this.truckCargo = null;
      this.cargoHold = [];
      this.activeBargain = null;
      this.activeNoticeBoard = null;
      this.nearbyPrompt = null;
      this.nearbyVillagerRef = null;
      this.nearbyNoticeBoardTownId = null;
      this.nearbySignpostText = null;
      this.winchAttachedSiteId = null;
      this.winchCableMesh.visible = false;
      this.syncCargoVisuals();
      applyShuuCargoVisuals(this.driverRig, null);

      this.truck = createInitialTruckState(townSpec.templateTownId);
      this.truck.x = layout.spawnPoint.x;
      this.truck.z = layout.spawnPoint.z;
      this.truck.heading = layout.spawnPoint.heading;
      this.trailerState.x = this.truck.x - Math.sin(this.truck.heading) * 4.5;
      this.trailerState.z = this.truck.z - Math.cos(this.truck.heading) * 4.5;
      this.trailerState.heading = this.truck.heading;
      this.camTargetX = this.truck.x;
      this.camTargetZ = this.truck.z;

      this.ensureOpenWorldTownStreamed(this.truck.x, this.truck.z, true);
      this.snowCells = generateTownSnowCellsWorld(townSpec.id, 88);
      this.totalSnowCount = this.snowCells.length;
      this.clearedCount = 0;
      this.targetPct = 100;
      this.timeRemaining = 0;
      this.plowAttached = false;
      this.snowDragActive = false;
      if (this.truckRig) this.truckRig.bladeGroup.visible = false;
      this.combo = createInitialComboState();
      this.rivalEnabled = false;
      if (this.rivalRig) this.rivalRig.root.visible = false;
      if (this.rescueRig) this.rescueRig.group.visible = false;
      this.activeMission = null;
      this.activeMissionProgressPct = 0;

      while (this.pickupGroup.children.length > 0) {
        this.pickupGroup.remove(this.pickupGroup.children[0]);
      }
      this.pickupMeshes.clear();
      this.pickups = layout.pickups.slice(0, 4).map(([px, pz], idx) => ({
        id: idx,
        x: px,
        z: pz,
        kind: idx % 2 === 0 ? 'cocoa' : 'coin_crate',
        collected: false,
      }));
      for (const p of this.pickups) {
        const mesh = createPickupMesh(p.kind, this.textures.contactShadow);
        mesh.position.set(p.x, 0, p.z);
        this.pickupGroup.add(mesh);
        this.pickupMeshes.set(p.id, mesh);
      }

      this.apology = createInitialApologyState();
      this.apologyVillagers = null;
      this.apologyTownId = null;
      document.body.dataset.apology = 'none';
      if (this.driverRig) this.driverRig.root.visible = false;
      if (this.truckRig) this.truckRig.doorPivot.rotation.y = 0;
      if (this.fppHandsRig) this.fppHandsRig.root.visible = false;

      this.trackActive.fill(0);
      this.pLife.fill(0);
      this.syncTracksToGpu();
      this.applyWeatherDebrisTheme(this.weather);
      this.syncSnowToGpu();
      this.syncWorldModeVisibility();
      this.refreshGpsRoute();
      return;
    }

    const levelSpec = getLevelSpec(levelId);
    const layout = getTownLayout(levelSpec.id);
    this.shift = levelSpec.id;
    this.weather = levelSpec.weather;
    this.shuuWalk.active = false;
    this.activeBargain = null;
    this.truckCargo = null;
    applyTruckCargoVisuals(this.truckRig, null);
    if (this.fppHandsRig) this.fppHandsRig.root.visible = false;

    if (this.builtTownId !== levelSpec.id) {
      this.rebuildTownEnvironment(levelSpec.id);
    }
    this.obstacles = buildObstacleBoxes(layout.id);
    const classicBazaarStalls = findClearBazaarSpots(layout, layout.landmark, 3);
    for (const stall of classicBazaarStalls) {
      this.obstacles.push({
        x: stall.x,
        z: stall.z,
        halfW: 1.2,
        halfD: 0.9,
        kind: 'prop',
      });
    }
    for (const veh of findClearStreetVehicleSpots(layout, layout.landmark, classicBazaarStalls, 3)) {
      this.obstacles.push({
        x: veh.x,
        z: veh.z,
        halfW: veh.kind === 'auto' ? 1.05 : 0.72,
        halfD: veh.kind === 'auto' ? 0.95 : 0.58,
        kind: 'prop',
      });
    }
    this.waterPonds = [getShortcutPondSpec(layout.shortcutZone)];
    this.snowCells = generateShiftSnowCells(levelSpec.id);
    this.totalSnowCount = this.snowCells.length;
    this.clearedCount = 0;
    this.targetPct = getShiftTargetPct(levelSpec.id);
    this.timeRemaining = getShiftDuration(levelSpec.id);
    this.squallTimer = 14;
    this.pickupToast = null;
    this.pickupToastTimer = 0;
    this.plowAttached = true;
    this.snowDragActive = false;
    if (this.truckRig) this.truckRig.bladeGroup.visible = true;
    this.truck = createInitialTruckState(levelSpec.id);
    this.combo = createInitialComboState();
    this.camTargetX = this.truck.x;
    this.camTargetZ = this.truck.z;

    // Reset gadgets, survival waves, rescue missions & rival state
    this.gadgetActiveTimer = 0;
    this.gadgetCooldownTimer = 0;
    this.blowerSweepAccum = 0;
    this.activeMission = null;
    this.activeMissionProgressPct = 0;
    this.missionSpawnTimer = 3.0;
    this.missionsCompleted = 0;
    if (this.rescueRig) {
      this.rescueRig.group.visible = false;
    }

    this.survivalWave = 1;
    this.survivalWaveTimer = 9.0;
    if (this.gameMode === 'survival') {
      this.timeRemaining = 60;
      this.targetPct = 100;
    } else if (this.gameMode === 'explore') {
      this.timeRemaining = 0;
      this.targetPct = 100;
    }

    this.rivalEnabled =
      this.gameMode !== 'explore' &&
      (this.gameMode === 'rival' ||
        (this.gameMode === 'career' && levelSpec.id % 4 === 0));
    this.rival = createInitialRivalState(levelSpec.id);
    if (this.rivalRig) {
      this.rivalRig.root.visible = this.rivalEnabled;
      this.rivalRig.root.position.set(this.rival.x, 0, this.rival.z);
      this.rivalRig.root.rotation.y = this.rival.heading;
    }

    // Rebuild floating interactive pickups for this town
    while (this.pickupGroup.children.length > 0) {
      this.pickupGroup.remove(this.pickupGroup.children[0]);
    }
    this.pickupMeshes.clear();
    this.pickups = generateLevelPickups(levelSpec.id);
    for (const p of this.pickups) {
      const mesh = createPickupMesh(p.kind, this.textures.contactShadow);
      mesh.position.set(p.x, 0, p.z);
      this.pickupGroup.add(mesh);
      this.pickupMeshes.set(p.id, mesh);
    }

    // Reset interactive props, destructible trees/snowmen, landmark surge, apology cutscene & villagers
    const coneSpots = this.pickTownConeSpots(layout);
    this.interactiveProps = createInteractiveProps(
      layout.landmark.x,
      layout.landmark.z,
      layout.bellSpots,
      coneSpots,
    );
    this.destructibleProps = createDestructibleProps(layout.props);
    this.syncDestructibleMeshes();
    this.fountainSurgeTimer = 0;
    this.villagerStates = createVillagerStates(layout.villagers);
    this.villagerCheerTimers = new Float32Array(layout.villagers.length);
    this.apology = createInitialApologyState();
    this.apologyVillagers = null;
    this.apologyTownId = null;
    document.body.dataset.apology = 'none';
    if (this.driverRig) {
      this.driverRig.root.visible = false;
    }
    if (this.truckRig) {
      this.truckRig.doorPivot.rotation.y = 0;
    }
    for (let i = 0; i < layout.villagers.length && i < this.villagerRigs.length; i++) {
      this.villagerRigs[i].root.position.set(layout.villagers[i].x, 0, layout.villagers[i].z);
      this.villagerRigs[i].root.rotation.y = layout.villagers[i].facing;
    }
    for (const prop of this.interactiveProps) {
      if (prop.kind === 'cone') {
        const mesh = this.coneMeshes.get(prop.id);
        if (mesh) {
          mesh.position.set(prop.homeX, 0, prop.homeZ);
          mesh.rotation.set(0, 0, 0);
        }
      } else if (prop.kind === 'bell') {
        const rig = this.bellRigs.get(prop.id);
        if (rig) rig.bellPivot.rotation.set(0, 0, 0);
      }
    }

    // Clear tracks & particles
    this.trackActive.fill(0);
    this.pLife.fill(0);
    this.syncTracksToGpu();
    this.applyWeatherDebrisTheme(this.weather);
    this.syncSnowToGpu();
    this.syncWorldModeVisibility();
  }

  private applyWeatherDebrisTheme(weatherId: WeatherId): void {
    this.lastAppliedDebrisWeather = weatherId;
    const w = WEATHERS[weatherId];

    // Toggle winter-only snow caps on roofs, pine tips & snowmen (both classic & streamed towns)
    for (let i = 0; i < this.winterOnlyObjs.length; i++) {
      this.winterOnlyObjs[i].visible = w.isWinterScene;
    }
    for (const st of this.streamedTowns) {
      const tw = WEATHERS[st.spec.weather];
      for (const obj of st.winterOnlyObjs) {
        obj.visible = tw.isWinterScene;
      }
      for (let i = 0; i < st.treeFoliageMats.length; i++) {
        st.treeFoliageMats[i].color.setHex(tw.treePalette[i % tw.treePalette.length]);
      }
      for (const vr of st.villagerRigs) {
        applySeasonalOutfitToParts(vr.outfit, st.spec.weather);
      }
    }

    // Recolor classic town pine trees to match season
    for (let i = 0; i < this.treeFoliageMats.length; i++) {
      this.treeFoliageMats[i].color.setHex(w.treePalette[i % w.treePalette.length]);
    }

    // Recolor outer forest ring
    if (this.outerTrees) {
      for (let i = 0; i < this.outerTrees.count; i++) {
        _color.setHex(w.treePalette[i % w.treePalette.length]);
        this.outerTrees.setColorAt(i, _color);
      }
      if (this.outerTrees.instanceColor) {
        this.outerTrees.instanceColor.needsUpdate = true;
      }
    }

    // Update falling snow crystals / rain droplets / autumn leaves / spring petals textures & palette
    const nearMat = this.flakeNearPoints.material as THREE.PointsMaterial;
    const farMat = this.flakeFarPoints.material as THREE.PointsMaterial;
    const snowTex =
      weatherId === 'monsoon'
        ? this.textures.rainDropTex
        : weatherId === 'autumn'
          ? this.textures.autumnLeafTex
          : weatherId === 'spring'
            ? this.textures.springPetalTex
            : this.textures.flakeCrystalTex;
    nearMat.map = snowTex;
    farMat.map = snowTex;
    nearMat.color.setHex(w.debrisPalette[0]);
    farMat.color.setHex(w.debrisPalette[1] ?? w.debrisPalette[0]);
    const showPrecip = weatherId !== 'summer' && !this.interior.active;
    this.flakeNearPoints.visible = showPrecip;
    this.flakeFarPoints.visible = showPrecip;
    nearMat.opacity = weatherId === 'blizzard' ? 0.94 : weatherId === 'monsoon' ? 0.78 : 0.85;
    farMat.opacity = weatherId === 'blizzard' ? 0.56 : weatherId === 'monsoon' ? 0.52 : 0.45;
    nearMat.needsUpdate = true;
    farMat.needsUpdate = true;

    // Update villager & driver clothing to match the active season/weather
    for (let i = 0; i < this.villagerRigs.length; i++) {
      applySeasonalOutfitToParts(this.villagerRigs[i].outfit, weatherId);
    }
    if (this.driverRig) {
      applySeasonalOutfitToParts(this.driverRig.outfit, weatherId);
    }

    // Recolor spray particles for plow sweeps
    _particleDebrisA.setHex(w.debrisPalette[0]);
    _particleDebrisB.setHex(w.debrisPalette[2]);

    this.syncSnowToGpu();
  }

  private syncSnowToGpu(): void {
    const count = Math.min(this.snowCells.length, MAX_SNOW_INSTANCES);
    this.snowInstanced.count = count;
    const w = WEATHERS[this.weather];
    const isWinter = w.isWinterScene;

    for (let i = 0; i < count; i++) {
      const cell = this.snowCells[i];
      const hash = (Math.imul(cell.id + 1, 2654435761) >>> 0);
      const scaleJitter = isWinter ? 1.0 : 0.88 + (hash % 28) / 100;
      const heightMult = isWinter ? 1.45 : w.season === 'summer' ? 1.12 : 0.7;
      const radMult = (isWinter ? 1.0 : 1.12) * scaleJitter;

      if (cell.cleared && cell.clearAnim >= 1) {
        _dummy.position.set(cell.x, -5, cell.z);
        _dummy.scale.setScalar(0.001);
      } else if (cell.cleared) {
        const s = Math.max(0.01, 1 - cell.clearAnim);
        const hopY = Math.sin(cell.clearAnim * Math.PI) * 0.65;
        _dummy.position.set(cell.x, hopY, cell.z);
        _dummy.scale.set(
          cell.radius * radMult * s,
          cell.height * heightMult * s,
          cell.radius * radMult * s,
        );
      } else {
        _dummy.position.set(cell.x, 0.04, cell.z);
        _dummy.scale.set(cell.radius * radMult, cell.height * heightMult, cell.radius * radMult);
      }
      _dummy.rotation.set(0, ((hash % 360) * Math.PI) / 180, 0);
      _dummy.updateMatrix();
      this.snowInstanced.setMatrixAt(i, _dummy.matrix);

      if (isWinter) {
        this.snowInstanced.setColorAt(
          i,
          cell.isDeep ? _snowColorDeep : _snowColorNormal,
        );
      } else {
        const paletteIdx = (hash >>> 3) % w.debrisPalette.length;
        _color.setHex(w.debrisPalette[paletteIdx]);
        this.snowInstanced.setColorAt(i, _color);
      }
    }

    this.snowInstanced.instanceMatrix.needsUpdate = true;
    if (this.snowInstanced.instanceColor) {
      this.snowInstanced.instanceColor.needsUpdate = true;
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    scale: number,
    kind: number,
  ): void {
    const idx = this.pCursor;
    this.pCursor = (this.pCursor + 1) % MAX_PARTICLES;
    this.px[idx] = x;
    this.py[idx] = y;
    this.pz[idx] = z;
    this.pvx[idx] = vx;
    this.pvy[idx] = vy;
    this.pvz[idx] = vz;
    this.pLife[idx] = life;
    this.pMaxLife[idx] = life;
    this.pScale[idx] = scale;
    this.pKind[idx] = kind;
  }

  private addDriftTrack(x: number, z: number, heading: number): void {
    const idx = this.trackCursor;
    this.trackCursor = (this.trackCursor + 1) % MAX_TRACKS;
    this.trackActive[idx] = 1;
    this.trackX[idx] = x;
    this.trackZ[idx] = z;
    this.trackRot[idx] = heading;
  }

  private syncTracksToGpu(): void {
    for (let i = 0; i < MAX_TRACKS; i++) {
      if (this.trackActive[i] === 0) {
        _dummy.position.set(0, -10, 0);
        _dummy.scale.setScalar(0.001);
      } else {
        _dummy.position.set(this.trackX[i], 0.048, this.trackZ[i]);
        _dummy.rotation.set(0, this.trackRot[i], 0);
        _dummy.scale.set(1, 1, 1);
      }
      _dummy.updateMatrix();
      this.trackInstanced.setMatrixAt(i, _dummy.matrix);
    }
    this.trackInstanced.instanceMatrix.needsUpdate = true;
  }

  // ---- Public Lifecycle & Controls ----

  public setGameMode(mode: GameMode): void {
    const changed = this.gameMode !== mode;
    this.gameMode = mode;
    if (changed) {
      this.loadShiftData(mode === 'openworld' ? 1 : Math.min(this.shift, LEVELS.length));
      this.updateWeatherAtmosphere(0.4);
    }
    this.syncWorldModeVisibility();
    this.emitHud();
  }

  public startShift(
    levelNumber?: number,
    mode?: GameMode,
    initialPlayerMode: PlayerMode = 'driving',
  ): void {
    this.audio.unlock();
    if (mode) {
      this.gameMode = mode;
    }
    this.titleHasExplored = false;
    const targetLevel = levelNumber ?? (this.gameMode === 'openworld' ? this.activeOpenWorldTownId : this.shift);
    if (this.phase === 'title') {
      this.score = 0;
    }
    this.loadShiftData(targetLevel);
    if (this.cameraPov === 'chase') {
      this.cameraYawIndex = 0;
    }
    this.snapChaseCamera();
    this.updateWeatherAtmosphere(0.4);
    this.keys.clear();
    this.setPhase('playing');
    if (this.gameMode === 'openworld' && initialPlayerMode === 'walking' && !this.shuuWalk.active) {
      if (this.toggleExitEnterTruck()) {
        this.camTargetX = this.shuuWalk.x;
        this.camTargetZ = this.shuuWalk.z;
        this.updateActiveCamera(0, 0.016);
      }
    }
  }

  public togglePlowAttached(): boolean {
    if (this.phase === 'traveling') return this.plowAttached;
    this.audio.unlock();
    this.plowAttached = !this.plowAttached;
    this.truckRig.bladeGroup.visible = this.plowAttached;
    if (this.plowAttached) {
      this.snowDragActive = false;
      this.pickupToast = 'FRONT SNOW CLEANER ATTACHED!';
    } else {
      this.pickupToast = 'FRONT CLEANER DETACHED — HEAVY SNOW WILL SLOW YOU';
    }
    this.pickupToastTimer = 2.0;
    this.audio.playGearShift(this.plowAttached ? 2 : 0);
    this.emitHud();
    return this.plowAttached;
  }

  public skipApology(): void {
    if (!this.apology.active) return;
    finishApologyEncounter(this.apology, this.apologyVillagers ?? this.villagerStates);
    this.apologyVillagers = null;
    this.apologyTownId = null;
    this.truckRig.doorPivot.rotation.y = 0;
    this.driverRig.root.visible = false;
    document.body.dataset.apology = 'none';
    this.emitHud();
  }

  public resetTitleCamera(): void {
    this.titleHasExplored = false;
    this.zoomOffset = 0;
    this.emitHud();
  }

  public nextShift(): void {
    const nextLvl = this.shift >= LEVELS.length ? 1 : this.shift + 1;
    this.travelToTown(nextLvl);
  }

  public travelToTown(targetTownId: number, nextMode?: GameMode): void {
    this.audio.unlock();
    const clampedTarget = Math.max(1, Math.min(LEVELS.length, targetTownId));
    const fromTownId = this.shift;
    this.travelState = {
      active: true,
      fromTownId,
      toTownId: clampedTarget,
      elapsed: 0,
      duration: 2.8,
      nextMode,
    };

    // Hide town props/drifts and show the scenic country highway for the drive cutscene
    this.weather = getLevelSpec(clampedTarget).weather;
    this.updateWeatherAtmosphere(0.35);
    this.townGroup.visible = false;
    this.snowInstanced.visible = false;
    this.pickupGroup.visible = false;
    this.trackInstanced.visible = false;
    this.rivalRig.root.visible = false;
    this.rescueRig.group.visible = false;
    this.driverRig.root.visible = false;
    this.cursorRingGroup.visible = false;
    this.pulseRingMesh.visible = false;
    this.travelGroup.visible = true;

    this.truck.x = 0;
    this.truck.y = 0;
    this.truck.z = 8;
    this.truck.heading = Math.PI;
    this.truck.speed = 18;
    this.camTargetX = 0;
    this.camTargetZ = 4;
    this.setPhase('traveling');
  }

  public skipTravel(): void {
    if (this.phase === 'traveling') {
      this.completeTravelTransition();
    }
  }

  private completeTravelTransition(): void {
    const { toTownId, nextMode } = this.travelState;
    this.travelState.active = false;
    this.travelGroup.visible = false;
    this.townGroup.visible = true;
    this.snowInstanced.visible = true;
    this.pickupGroup.visible = true;
    this.trackInstanced.visible = true;
    this.startShift(toTownId, nextMode);
  }

  public keepExploringCurrentTown(): void {
    this.startShift(this.shift, 'explore');
  }

  public selectLevel(levelId: number): void {
    this.loadShiftData(levelId);
    this.updateWeatherAtmosphere(0.35);
    this.emitHud();
  }

  public setWeather(weatherId: WeatherId): void {
    this.weather = weatherId;
    this.updateWeatherAtmosphere(0.35);
    this.emitHud();
  }

  public cycleWeather(): WeatherId {
    const next = getNextWeather(this.weather);
    this.setWeather(next);
    return next;
  }

  public selectOrBuySkin(skinId: SkinId): boolean {
    this.audio.unlock();
    const res = purchaseOrEquipSkin(
      this.coins,
      this.unlockedSkins,
      this.equippedSkin,
      skinId,
    );
    if (!res.success) return false;

    const boughtNew = res.coins !== this.coins;
    this.coins = res.coins;
    this.unlockedSkins = res.unlockedSkins;
    this.equippedSkin = res.equippedSkin;
    applyTruckSkinToRig(this.truckRig, getSkinSpec(this.equippedSkin), this.upgrades);
    if (boughtNew) {
      this.audio.playUpgradePurchase();
    } else {
      this.audio.playSnowPop(3, false);
    }

    this.persistSave();
    this.emitHud();
    return true;
  }

  public selectOrBuyGadget(gadgetId: GadgetId): boolean {
    this.audio.unlock();
    const res = purchaseOrEquipGadget(
      this.coins,
      this.unlockedGadgets,
      this.equippedGadget,
      gadgetId,
    );
    if (!res.success) return false;

    const boughtNew = res.coins !== this.coins;
    this.coins = res.coins;
    this.unlockedGadgets = res.unlockedGadgets;
    this.equippedGadget = res.equippedGadget;
    applyTruckGadgetVisuals(
      this.truckRig,
      this.equippedGadget,
      this.gadgetActiveTimer > 0,
      performance.now() * 0.001,
    );
    if (boughtNew) {
      this.audio.playUpgradePurchase();
    } else {
      this.audio.playSnowPop(3, false);
    }

    this.persistSave();
    this.emitHud();
    return true;
  }

  public activateGadget(): boolean {
    if (this.phase !== 'playing') return false;
    if (this.gadgetActiveTimer > 0 || this.gadgetCooldownTimer > 0) return false;
    this.audio.unlock();
    const spec = getGadgetSpec(this.equippedGadget);
    this.gadgetActiveTimer = spec.durationSec;
    this.gadgetCooldownTimer = spec.durationSec + spec.cooldownSec;
    this.blowerSweepAccum = 0;
    this.audio.playGadgetActivate();
    this.pickupToast = `${spec.name.toUpperCase()} ACTIVE!`;
    this.pickupToastTimer = 2.0;
    this.emitHud();
    return true;
  }

  public setPhase(next: GamePhase): void {
    this.phase = next;
    if (next !== 'traveling') {
      this.travelState.active = false;
      if (this.travelGroup) this.travelGroup.visible = false;
      if (this.snowInstanced) this.snowInstanced.visible = true;
      if (this.pickupGroup) this.pickupGroup.visible = true;
      if (this.trackInstanced) this.trackInstanced.visible = true;
      this.syncWorldModeVisibility();
    }
    if (next === 'playing') {
      this.lastLevelReward = null;
    }
    if (next === 'title') {
      this.titleHasExplored = false;
      this.activeBargain = null;
      if (this.apology.active) {
        finishApologyEncounter(this.apology, this.apologyVillagers ?? this.villagerStates);
        this.apologyVillagers = null;
        this.apologyTownId = null;
        this.driverRig.root.visible = false;
        this.truckRig.doorPivot.rotation.y = 0;
      }
      document.body.dataset.apology = 'none';
    }
    if (next !== 'playing') {
      this.keys.clear();
      this.pointerDown = false;
      this.pointerRightDown = false;
      this.pointerHasPos = false;
      // The HUD (and any on-screen button still held) unmounts here, so its release would never arrive.
      this.touchInput = { throttle: 0, steer: 0, drift: false, boost: false };
      this.releaseWalkPointerLock();
      this.audio.updateContinuous(false, 0, false, false, 0);
    } else if (this.gameMode === 'openworld' && this.shuuWalk.active && this.walkMouseLook && !this.activeBargain?.active && !this.activeNoticeBoard?.active) {
      this.walkPointerHasLast = false;
      this.requestWalkPointerLock();
    }

    // Mirror state machine to document.body.dataset.state ('title'|'playing'|'paused'|'gameover')
    const mappedState =
      next === 'shop'
        ? 'paused'
        : next === 'victory'
          ? 'gameover'
          : next === 'traveling'
            ? 'playing'
            : next;
    document.body.dataset.state = mappedState;

    this.emitHud();
  }

  public purchaseUpgrade(id: UpgradeId): boolean {
    this.audio.unlock();
    const result = applyUpgradePurchase(
      this.coins,
      this.upgrades,
      id,
      this.highestUnlockedLevel,
    );
    if (!result.success) return false;

    this.coins = result.coins;
    this.upgrades = result.levels;
    this.stats = computeTruckStats(this.upgrades);
    applyTruckUpgradesToRig(
      this.truckRig,
      this.upgrades,
      getSkinSpec(this.equippedSkin),
    );
    this.audio.playUpgradePurchase();

    this.persistSave();
    this.emitHud();
    return true;
  }

  private persistSave(): void {
    saveProgress({
      coins: this.coins,
      bestScore: this.bestScore,
      highestShift: this.highestUnlockedLevel,
      completedLevels: this.completedLevels,
      levelStars: this.levelStars,
      upgrades: this.upgrades,
      equippedSkin: this.equippedSkin,
      unlockedSkins: this.unlockedSkins,
      equippedGadget: this.equippedGadget,
      unlockedGadgets: this.unlockedGadgets,
      steerSensitivity: this.steerSensitivity,
      speedLimitKmh: this.speedLimitKmh,
      completedChoreCount: this.completedChoreCount,
      villagerTrust: this.villagerTrust,
      discoveredTowns: this.discoveredTowns,
      fuelPct: Number(this.fuelPct.toFixed(1)),
      hungerPct: Number(this.hungerPct.toFixed(1)),
      energyPct: Number(this.energyPct.toFixed(1)),
      hasFuelCan: this.hasFuelCan,
      dayTimeNorm: Number(this.dayTimeNorm.toFixed(4)),
      regionTrust: this.regionTrust,
      trailerUnlocked: this.trailerState.unlocked,
      trailerHitched: this.trailerState.hitched,
      chainsEquipped: this.chainsEquipped,
      rescuedDitchIds: this.ditchRescues.filter((s) => s.rescued).map((s) => s.id),
      controlMode: this.controlMode,
      cameraPov: this.cameraPov,
    });
  }

  private getCurrentRegionPerks(): RegionPerksState {
    const town = getOpenWorldTown(this.activeOpenWorldTownId);
    const trust = this.regionTrust[town.region] ?? 20;
    const perks = getRegionPerks(town.region, trust, this.chainsEquipped);
    if (perks.roadCaptainUnlocked && !this.trailerState.unlocked) {
      this.trailerState.unlocked = true;
    }
    return perks;
  }

  private getMaxCargoCapacity(): number {
    return this.gameMode === 'openworld' && this.trailerState.unlocked && this.trailerState.hitched
      ? 3
      : 1;
  }

  private syncCargoVisuals(): void {
    const primary = this.cargoHold[0] ?? this.truckCargo ?? null;
    this.truckCargo = primary;
    applyTruckCargoVisuals(this.truckRig, primary);
    if (this.trailerRig) {
      this.trailerRig.root.visible =
        this.gameMode === 'openworld' && this.trailerState.unlocked && this.trailerState.hitched;
      applyTrailerCargoVisuals(this.trailerRig, this.cargoHold.slice(1, 3));
    }
  }

  private pushCargoToHold(cargo: CargoKind): boolean {
    const cap = this.getMaxCargoCapacity();
    if (this.cargoHold.length < cap) {
      this.cargoHold.push(cargo);
    } else if (cap === 1) {
      this.cargoHold = [cargo];
    } else {
      this.cargoHold[cap - 1] = cargo;
    }
    this.syncCargoVisuals();
    return true;
  }

  private removeCargoFromHold(cargo: CargoKind | null): void {
    if (!cargo) return;
    const idx = this.cargoHold.indexOf(cargo);
    if (idx >= 0) {
      this.cargoHold.splice(idx, 1);
    }
    if (this.truckCargo === cargo) {
      this.truckCargo = this.cargoHold[0] ?? null;
    }
    this.syncCargoVisuals();
  }

  private awardRegionTrust(region: OpenWorldRegion, delta: number): void {
    const prev = this.regionTrust[region] ?? 20;
    const next = Math.max(0, Math.min(100, prev + delta));
    this.regionTrust[region] = next;
    if (next >= 85 && !this.trailerState.unlocked) {
      this.trailerState.unlocked = true;
      this.pickupToast = 'ROAD CAPTAIN! FREE UTILITY TRAILER UNLOCKED!';
      this.pickupToastTimer = 3.2;
    }
  }

  public toggleHeadlights(): boolean {
    this.audio.unlock();
    this.manualHeadlights = !this.headlightsOn;
    this.headlightsOn = this.manualHeadlights;
    const perks = this.getCurrentRegionPerks();
    this.truckRig.beamGroup.visible = this.headlightsOn;
    this.truckRig.fogLampGroup.visible = this.headlightsOn && perks.fogLampsUnlocked;
    this.pickupToast = `${this.headlightsOn ? 'LIGHTS ON' : 'LIGHTS OFF'}${keyHint('L')}`;
    this.pickupToastTimer = 1.6;
    this.audio.playGearShift(this.headlightsOn ? 2 : 0);
    this.emitHud();
    return this.headlightsOn;
  }

  public refuelAtGarage(forceShopAllow = false): boolean {
    if (this.phase !== 'playing' && !forceShopAllow) return false;
    this.audio.unlock();
    const perks = this.getCurrentRegionPerks();
    const cost = getGarageRefuelCost(this.fuelPct, perks.discountPct);
    if (cost <= 0) {
      this.fuelPct = 100;
      this.pickupToast = 'DIESEL TANK ALREADY FULL!';
      this.pickupToastTimer = 1.6;
      this.emitHud();
      return true;
    }
    if (this.coins < cost) {
      this.pickupToast = `NEED ${cost} COINS FOR DIESEL REFILL`;
      this.pickupToastTimer = 2.0;
      this.emitHud();
      return false;
    }
    this.coins -= cost;
    this.fuelPct = 100;
    this.fuelSpeedMult = 1.0;
    this.pickupToast = `DIESEL TOPPED UP! (-${cost} COINS)`;
    this.pickupToastTimer = 2.2;
    this.audio.playUpgradePurchase();
    this.persistSave();
    this.emitHud();
    return true;
  }

  public warmupAtCafeChef(): boolean {
    if (this.phase !== 'playing') return false;
    this.audio.unlock();
    const perks = this.getCurrentRegionPerks();
    const res = applyCafeWarmup(
      this.warmthPct,
      this.shuuWalk.stamina,
      this.coins,
      perks.freeCafeWarmup,
    );
    if (!res.warmed) {
      this.pickupToast = res.reason ?? `Need ${CAFE_WARMUP_COST} Coins for warm cocoa!`;
      this.pickupToastTimer = 2.4;
      this.emitHud();
      return false;
    }
    this.coins = res.coins;
    this.warmthPct = res.warmthPct;
    this.shuuWalk.stamina = res.stamina;
    this.pickupToast =
      res.cost === 0
        ? 'FREE CAFÉ COCOA! +40% WARMTH & STAMINA'
        : `HOT COCOA! +40% WARMTH (-${res.cost} COINS)`;
    this.pickupToastTimer = 2.5;
    this.audio.playComboBank();
    this.persistSave();
    this.emitHud();
    return true;
  }

  public unlockOrToggleTrailer(): boolean {
    this.audio.unlock();
    const perks = this.getCurrentRegionPerks();
    if (!this.trailerState.unlocked) {
      const cost = perks.roadCaptainUnlocked ? 0 : TRAILER_UNLOCK_COST;
      if (this.coins < cost) {
        this.pickupToast = `NEED ${cost} COINS TO UNLOCK UTILITY TRAILER`;
        this.pickupToastTimer = 2.2;
        this.emitHud();
        return false;
      }
      this.coins -= cost;
      this.trailerState.unlocked = true;
      this.trailerState.hitched = true;
      this.trailerState.x = this.truck.x - Math.sin(this.truck.heading) * 4.5;
      this.trailerState.z = this.truck.z - Math.cos(this.truck.heading) * 4.5;
      this.trailerState.heading = this.truck.heading;
      this.syncCargoVisuals();
      this.pickupToast = 'UTILITY TRAILER HITCHED! 3X CARGO CAPACITY';
      this.pickupToastTimer = 2.8;
      this.audio.playUpgradePurchase();
      this.persistSave();
      this.emitHud();
      return true;
    }

    this.trailerState.hitched = !this.trailerState.hitched;
    if (this.trailerState.hitched) {
      this.trailerState.x = this.truck.x - Math.sin(this.truck.heading) * 4.5;
      this.trailerState.z = this.truck.z - Math.cos(this.truck.heading) * 4.5;
      this.trailerState.heading = this.truck.heading;
    }
    this.syncCargoVisuals();
    this.pickupToast = this.trailerState.hitched
      ? 'TRAILER HITCHED! 3 CARGO SLOTS'
      : 'TRAILER UNHITCHED';
    this.pickupToastTimer = 2.0;
    this.audio.playGearShift(this.trailerState.hitched ? 2 : 0);
    this.persistSave();
    this.emitHud();
    return this.trailerState.hitched;
  }

  public toggleSnowChains(): boolean {
    this.audio.unlock();
    const perks = this.getCurrentRegionPerks();
    if (!perks.snowChainsUnlocked) {
      this.pickupToast = 'EARN 45% REGION TRUST TO UNLOCK SPIKED CHAINS';
      this.pickupToastTimer = 2.4;
      this.emitHud();
      return false;
    }
    this.chainsEquipped = !this.chainsEquipped;
    this.truckRig.tireChainGroups.forEach((cg) => {
      cg.visible = this.upgrades.tires >= 1 || this.chainsEquipped;
    });
    this.pickupToast = this.chainsEquipped
      ? 'SPIKED SNOW CHAINS ON! +35% ICE GRIP'
      : 'SPIKED SNOW CHAINS OFF';
    this.pickupToastTimer = 2.2;
    this.audio.playGearShift(this.chainsEquipped ? 2 : 0);
    this.persistSave();
    this.emitHud();
    return this.chainsEquipped;
  }

  public openNoticeBoard(townId = this.activeOpenWorldTownId): boolean {
    if (this.phase !== 'playing' || this.gameMode !== 'openworld') return false;
    this.audio.unlock();
    const town = getOpenWorldTown(townId);
    const trust = this.regionTrust[town.region] ?? 20;
    const contracts = generateNoticeContractsForTown(
      town.id,
      trust,
      this.completedChoreCount,
      this.ditchRescues,
    );
    this.activeNoticeBoard = {
      active: true,
      townId: town.id,
      townName: town.name,
      regionName: town.region,
      contracts,
    };
    this.keys.clear();
    this.pointerDown = false;
    this.releaseWalkPointerLock();
    this.audio.playApologyChime('sorry');
    this.emitHud();
    return true;
  }

  public closeNoticeBoard(): void {
    this.activeNoticeBoard = null;
    this.emitHud();
  }

  public acceptNoticeContract(contractId: string): boolean {
    if (!this.activeNoticeBoard) return false;
    const picked = this.activeNoticeBoard.contracts.find((c) => c.id === contractId);
    if (!picked) return false;
    this.audio.unlock();

    this.activeContract = {
      ...picked,
      stops: picked.stops.map((s) => ({ ...s })),
    };
    this.activeNoticeBoard = null;

    if (picked.cargoKind) {
      if (this.shuuWalk.active && !this.shuuWalk.carryingCargo) {
        this.shuuWalk.carryingCargo = picked.cargoKind;
        applyShuuCargoVisuals(this.driverRig, picked.cargoKind);
      } else {
        this.pushCargoToHold(picked.cargoKind);
      }
    }

    if (picked.kind === 'storm_plow') {
      const uncleared = this.snowCells.filter((c) => !c.cleared).length;
      if (uncleared < picked.snowRequired) {
        this.snowCells = generateTownSnowCellsWorld(picked.originTownId, 44);
        this.totalSnowCount = this.snowCells.length;
        this.clearedCount = 0;
        this.syncSnowToGpu();
      }
    }

    if (picked.stops.length > 0) {
      this.gpsTargetTownId = picked.stops[0].townId;
      this.refreshGpsRoute();
    }

    this.audio.playMissionComplete();
    this.pickupToast = `CONTRACT ACTIVE: ${picked.title.toUpperCase()}`;
    this.pickupToastTimer = 2.6;
    this.emitHud();
    return true;
  }

  public abandonNoticeContract(): void {
    if (!this.activeContract) return;
    if (this.activeContract.cargoKind) {
      this.removeCargoFromHold(this.activeContract.cargoKind);
    }
    this.activeContract = null;
    this.pickupToast = 'CONTRACT CANCELLED';
    this.pickupToastTimer = 1.6;
    this.emitHud();
  }

  private findNearbyDitchSite(maxDist = WINCH_MAX_RANGE_M): DitchRescueSite | null {
    let best: DitchRescueSite | null = null;
    let bestD = maxDist;
    for (const site of this.ditchRescues) {
      if (site.rescued) continue;
      const d = Math.hypot(this.truck.x - site.x, this.truck.z - site.z);
      if (d <= bestD) {
        bestD = d;
        best = site;
      }
    }
    return best;
  }

  public toggleWinchTow(): boolean {
    if (this.phase !== 'playing' || this.gameMode !== 'openworld' || this.shuuWalk.active) {
      return false;
    }
    this.audio.unlock();
    if (this.winchAttachedSiteId) {
      this.winchAttachedSiteId = null;
      this.winchCableMesh.visible = false;
      this.pickupToast = 'WINCH STRAP UNHOOKED';
      this.pickupToastTimer = 1.6;
      this.audio.playGearShift(0);
      this.emitHud();
      return false;
    }
    const target = this.findNearbyDitchSite(WINCH_MAX_RANGE_M);
    if (!target) {
      this.pickupToast = `GET WITHIN 12m OF THE STUCK CAR${keyHint('U')}`;
      this.pickupToastTimer = 2.0;
      this.emitHud();
      return false;
    }
    this.winchAttachedSiteId = target.id;
    this.pickupToast = `WINCH HOOKED TO ${target.title.toUpperCase()}! DRIVE TO PULL OUT`;
    this.pickupToastTimer = 2.8;
    this.audio.playGearShift(2);
    this.emitHud();
    return true;
  }

  private completeActiveContract(): void {
    if (!this.activeContract) return;
    const c = this.activeContract;
    this.activeContract = null;
    const perks = this.getCurrentRegionPerks();
    const dn = getDayNightLighting(this.dayTimeNorm, this.weather, this.manualHeadlights);
    const captainMult = perks.roadCaptainUnlocked ? 1.25 : 1.0;
    const finalReward = Math.round(c.rewardCoins * dn.nightBonusMult * captainMult);
    this.coins += finalReward;
    this.score += finalReward * 14;
    if (this.score > this.bestScore) this.bestScore = this.score;

    const town = getOpenWorldTown(c.originTownId);
    this.awardRegionTrust(town.region, c.trustReward);
    this.villagerTrust = Math.min(100, this.villagerTrust + 5);

    if (c.cargoKind) {
      this.removeCargoFromHold(c.cargoKind);
      if (this.shuuWalk.carryingCargo === c.cargoKind) {
        this.shuuWalk.carryingCargo = null;
        applyShuuCargoVisuals(this.driverRig, null);
      }
    }
    this.audio.playMissionComplete();
    this.pickupToast = `CONTRACT COMPLETE! +${finalReward} COINS${dn.isNightShift ? ' (NIGHT BONUS)' : ''}`;
    this.pickupToastTimer = 3.2;
    this.persistSave();
    this.emitHud();
  }

  // ---- Open-World Shuu Explorer, Bargaining & Manual GPS APIs ----

  public toggleExitEnterTruck(): boolean {
    if (this.phase !== 'playing') return false;
    this.audio.unlock();
    if (!this.shuuWalk.active) {
      if (this.truck.speed > 5.2 && this.truck.speed <= 9.0) {
        this.truck.vx = 0;
        this.truck.vz = 0;
        this.truck.speed = 0;
      }
      const res = tryExitTruck(
        this.shuuWalk,
        this.truck,
        this.obstacles,
        getOpenWorldTerrainY,
        OPEN_WORLD_HALF_EXTENT - 4,
      );
      if (!res.exited) {
        this.pickupToast = res.reason ?? 'Slow down to park before stepping out!';
        this.pickupToastTimer = 1.8;
        this.emitHud();
        return false;
      }
      if (this.truckCargo && this.truckCargo !== 'passenger') {
        this.shuuWalk.carryingCargo = this.truckCargo;
        this.removeCargoFromHold(this.truckCargo);
      }
      applySeasonalOutfitToParts(this.driverRig.outfit, this.weather);
      applyShuuCargoVisuals(this.driverRig, this.shuuWalk.carryingCargo);
      this.driverRig.fuelCanGroup.visible = this.hasFuelCan;
      this.driverRig.root.position.set(this.shuuWalk.x, this.shuuWalk.y, this.shuuWalk.z);
      this.driverRig.root.rotation.y = this.shuuWalk.heading;
      this.driverRig.root.visible = this.shuuWalk.pov === 'tpp';
      this.fppHandsRig.root.visible = this.shuuWalk.pov === 'fpp';
      this.pointerDown = false;
      this.pointerRightDown = false;
      this.pointerHasPos = false;
      this.walkMouseLook = true;
      this.walkPointerHasLast = false;
      this.walkMouseYawDelta = 0;
      this.walkMousePitchDelta = 0;
      this.requestWalkPointerLock();
      // Phones already show the on-foot buttons, so only keyboard players get the how-to line.
      this.pickupToast = isTouchDevice ? null : 'On foot · [E] doors & interactions · [C] toggle cursor';
      this.pickupToastTimer = 2.6;
      this.audio.playGearShift(0);
      this.refreshGpsRoute();
      this.updateOpenWorldContext(this.shuuWalk.x, this.shuuWalk.z, performance.now() * 0.001);
      this.emitHud();
      return true;
    }

    if (this.interior.active) {
      this.exitBuildingInterior();
      return true;
    }

    if (!canEnterTruck(this.shuuWalk, this.truck)) {
      this.pickupToast = 'Walk closer to your truck to climb inside!';
      this.pickupToastTimer = 1.8;
      this.emitHud();
      return false;
    }

    tryEnterTruck(this.shuuWalk, this.truck);
    this.releaseWalkPointerLock();
    this.pointerDown = false;
    this.pointerRightDown = false;
    this.pointerHasPos = false;
    this.walkPointerHasLast = false;
    this.walkMouseYawDelta = 0;
    this.walkMousePitchDelta = 0;
    if (this.shuuWalk.carryingCargo) {
      this.pushCargoToHold(this.shuuWalk.carryingCargo);
      this.shuuWalk.carryingCargo = null;
      applyShuuCargoVisuals(this.driverRig, null);
    }
    this.driverRig.fuelCanGroup.visible = false;
    this.driverRig.root.visible = false;
    this.fppHandsRig.root.visible = false;
    this.audio.playGearShift(1);
    this.refreshGpsRoute();
    this.updateOpenWorldContext(this.truck.x, this.truck.z, performance.now() * 0.001);
    this.emitHud();
    return true;
  }

  public setWalkPov(pov: WalkPov): void {
    this.shuuWalk.pov = pov;
    if (this.shuuWalk.active) {
      this.driverRig.root.visible = pov === 'tpp';
      this.fppHandsRig.root.visible = pov === 'fpp';
    }
    this.emitHud();
  }

  public toggleWalkPov(): WalkPov {
    const next: WalkPov = this.shuuWalk.pov === 'tpp' ? 'fpp' : 'tpp';
    this.setWalkPov(next);
    return next;
  }

  private requestWalkPointerLock(): void {
    const canvas = this.renderer?.domElement;
    if (!canvas || document.pointerLockElement === canvas) return;
    try {
      const res = canvas.requestPointerLock?.() as unknown;
      if (res && typeof (res as Promise<void>).catch === 'function') {
        (res as Promise<void>).catch(() => {});
      }
    } catch {
      // Sandboxed iframe fallback relies on cursor-none + relative mouse-move tracking
    }
  }

  private releaseWalkPointerLock(): void {
    this.hadPointerLock = false;
    try {
      if (document.pointerLockElement === this.renderer?.domElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore if pointer lock already exited
    }
  }

  public setWalkMouseLook(enabled: boolean): void {
    this.walkMouseLook = enabled;
    this.walkPointerHasLast = false;
    this.walkMouseYawDelta = 0;
    this.walkMousePitchDelta = 0;
    if (
      enabled &&
      this.phase === 'playing' &&
      this.gameMode === 'openworld' &&
      this.shuuWalk.active &&
      !this.activeBargain?.active &&
      !this.activeNoticeBoard?.active
    ) {
      this.requestWalkPointerLock();
    } else {
      this.releaseWalkPointerLock();
    }
    this.emitHud();
  }

  public toggleWalkMouseLook(): boolean {
    const next = !this.walkMouseLook;
    this.setWalkMouseLook(next);
    return next;
  }

  public triggerWalkJump(): boolean {
    if (
      this.phase !== 'playing' ||
      this.gameMode !== 'openworld' ||
      !this.shuuWalk.active ||
      this.apology.active ||
      this.activeBargain?.active ||
      this.activeNoticeBoard?.active
    ) {
      return false;
    }
    this.audio.unlock();
    this.walkJumpQueued = true;
    return true;
  }

  public talkToNearbyVillager(): boolean {
    if (this.phase !== 'playing' || !this.nearbyVillagerRef) return false;
    this.audio.unlock();
    this.choreSeedCounter++;
    const ref = this.nearbyVillagerRef;
    this.activeBargain = createTownChoreBargain(
      ref.townId,
      ref.villagerId,
      ref.name,
      ref.activity,
      this.villagerTrust,
      this.completedChoreCount,
      this.choreSeedCounter,
    );
    this.keys.clear();
    this.pointerDown = false;
    this.releaseWalkPointerLock();
    this.audio.playApologyChime('sorry');
    this.emitHud();
    return true;
  }

  public setBargainSliderPay(pay: number): void {
    if (!this.activeBargain || this.activeBargain.status !== 'negotiating') return;
    const clamped = Math.max(
      this.activeBargain.minAskPay,
      Math.min(this.activeBargain.maxAskPay, Math.round(pay)),
    );
    const attemptBaselineMood = Math.max(
      36,
      72 + Math.round(this.villagerTrust * 0.2) - this.activeBargain.attempts * 15,
    );
    const preview = calculateSliderMoodPreview(
      this.activeBargain.basePay,
      clamped,
      attemptBaselineMood,
      this.villagerTrust,
    );
    this.activeBargain = {
      ...this.activeBargain,
      sliderPay: clamped,
      moodScore: preview.moodScore,
      moodLabel: preview.moodLabel,
    };
    this.emitHud();
  }

  public submitBargainOffer(pay?: number): boolean {
    if (!this.activeBargain) return false;
    this.audio.unlock();
    const offerPay = pay ?? this.activeBargain.sliderPay;
    const outcome = submitBargainOffer(this.activeBargain, offerPay, this.villagerTrust);
    this.activeBargain = outcome.bargain;
    this.villagerTrust = Math.max(0, Math.min(100, this.villagerTrust + outcome.trustDelta));

    if (outcome.acceptedChore) {
      const chore = outcome.acceptedChore;
      const cap = this.getMaxCargoCapacity();
      this.activeChores = [...this.activeChores.slice(-(cap - 1)), chore];

      // Immediate pickup if job starts in Shuu's current town
      if (chore.stage === 'to_deliver' && chore.cargoKind) {
        if (this.shuuWalk.active && chore.cargoKind !== 'passenger' && !this.shuuWalk.carryingCargo) {
          this.shuuWalk.carryingCargo = chore.cargoKind;
          applyShuuCargoVisuals(this.driverRig, chore.cargoKind);
        } else {
          this.pushCargoToHold(chore.cargoKind);
        }
      }

      // If snow_clear chore, seed drifts in that town cleanly if mostly empty
      if (chore.kind === 'snow_clear') {
        const unclearedNearby = this.snowCells.filter((c) => !c.cleared).length;
        if (unclearedNearby < chore.snowClearRequired) {
          this.snowCells = generateTownSnowCellsWorld(chore.originTownId, 44);
          this.totalSnowCount = this.snowCells.length;
          this.clearedCount = 0;
          this.syncSnowToGpu();
        }
      }

      // Set manual GPS pin to destination town without any auto-drive
      const destTownId =
        chore.stage === 'to_pickup' ? chore.pickupTownId : chore.deliveryTownId;
      this.gpsTargetTownId = destTownId;
      this.refreshGpsRoute();
      this.audio.playMissionComplete();
      this.pickupToast = `CHORE ACCEPTED: ${chore.title.toUpperCase()}`;
      this.pickupToastTimer = 2.6;
      this.persistSave();
    } else if (outcome.bargain.status === 'walked_away') {
      this.audio.playBump(0.5);
      this.persistSave();
    } else {
      this.audio.playGearShift(1);
    }

    this.emitHud();
    return Boolean(outcome.acceptedChore);
  }

  public closeBargain(): void {
    this.activeBargain = null;
    this.emitHud();
  }

  public setGpsTargetTown(townId: number | null): void {
    this.gpsTargetTownId = townId;
    this.refreshGpsRoute();
    if (townId !== null) {
      const t = getOpenWorldTown(townId);
      this.pickupToast = `GPS PIN SET → ${t.name.toUpperCase()}`;
      this.pickupToastTimer = 2.2;
    } else {
      this.pickupToast = 'GPS ROUTE CLEARED';
      this.pickupToastTimer = 1.4;
    }
    this.emitHud();
  }

  private refreshGpsRoute(): void {
    if (this.gpsTargetTownId === null || this.gameMode !== 'openworld') {
      this.gpsRoute = null;
      return;
    }
    const px = this.shuuWalk.active ? this.shuuWalk.x : this.truck.x;
    const pz = this.shuuWalk.active ? this.shuuWalk.z : this.truck.z;
    const nearest = findNearestTown(px, pz);
    const targetTown = getOpenWorldTown(this.gpsTargetTownId);
    const route = findShortestWorldRoute(
      nearest.town.id,
      targetTown.id,
      this.shuuWalk.active,
    );
    const dx = targetTown.worldX - px;
    const dz = targetTown.worldZ - pz;
    const distM = Math.round(Math.hypot(dx, dz));
    // Compass bearing in degrees (0 = North/-Z, 90 = East/+X, 180 = South/+Z, 270 = West/-X)
    const bearingRad = Math.atan2(dx, -dz);
    const bearingDeg = ((bearingRad * 180) / Math.PI + 360) % 360;

    this.gpsRoute = {
      targetTownId: targetTown.id,
      targetTownName: targetTown.name,
      distanceM: distM,
      bearingDeg: Math.round(bearingDeg),
      townIdsPath: route.townIdsPath,
      waypoints: route.waypoints,
    };
  }

  private completeOrPickupNearbyChore(px: number, pz: number, manualTrigger: boolean): boolean {
    const reach = this.shuuWalk.active ? 5.2 : 6.4;
    for (let i = 0; i < this.activeChores.length; i++) {
      const chore = this.activeChores[i];
      if (chore.stage === 'to_pickup') {
        const d = Math.hypot(px - chore.pickupX, pz - chore.pickupZ);
        if (d <= reach) {
          chore.stage = 'to_deliver';
          if (chore.cargoKind) {
            if (this.shuuWalk.active && chore.cargoKind !== 'passenger' && !this.shuuWalk.carryingCargo) {
              this.shuuWalk.carryingCargo = chore.cargoKind;
              applyShuuCargoVisuals(this.driverRig, chore.cargoKind);
            } else {
              this.pushCargoToHold(chore.cargoKind);
            }
          }
          this.gpsTargetTownId = chore.deliveryTownId;
          this.refreshGpsRoute();
          this.audio.playComboBank();
          this.pickupToast = `PICKED UP CARGO! HEAD TO ${chore.deliveryTownName.toUpperCase()}`;
          this.pickupToastTimer = 2.6;
          this.emitHud();
          return true;
        }
      } else if (chore.stage === 'to_deliver') {
        const d = Math.hypot(px - chore.deliveryX, pz - chore.deliveryZ);
        if (d <= reach) {
          this.finishActiveChore(i);
          return true;
        }
      }
    }
    if (manualTrigger) return false;
    return false;
  }

  private finishActiveChore(index: number): void {
    const chore = this.activeChores[index];
    if (!chore) return;
    this.activeChores.splice(index, 1);

    const dn = getDayNightLighting(this.dayTimeNorm, this.weather, this.manualHeadlights);
    const town = getOpenWorldTown(chore.deliveryTownId);
    const perks = this.getCurrentRegionPerks();
    const captainMult = perks.roadCaptainUnlocked ? 1.15 : 1.0;
    const totalPay = Math.round(chore.agreedPay * dn.nightBonusMult * captainMult);

    this.coins += totalPay;
    this.score += totalPay * 12;
    if (this.score > this.bestScore) this.bestScore = this.score;
    this.completedChoreCount++;
    this.villagerTrust = Math.min(100, this.villagerTrust + 6);
    this.awardRegionTrust(town.region, 7);

    // Clear delivered cargo cleanly from trailer/hand hold
    if (chore.cargoKind) {
      if (this.shuuWalk.carryingCargo === chore.cargoKind) {
        this.shuuWalk.carryingCargo = null;
        applyShuuCargoVisuals(this.driverRig, null);
      } else {
        this.removeCargoFromHold(chore.cargoKind);
      }
    }

    if (this.gpsTargetTownId === chore.deliveryTownId && this.activeChores.length === 0) {
      this.gpsTargetTownId = null;
      this.gpsRoute = null;
    } else {
      this.refreshGpsRoute();
    }

    for (let k = 0; k < 16; k++) {
      const ang = (k / 16) * Math.PI * 2;
      this.spawnParticle(
        chore.deliveryX,
        1.0,
        chore.deliveryZ,
        Math.cos(ang) * 5.0,
        4.2 + Math.random() * 2.0,
        Math.sin(ang) * 5.0,
        0.6,
        1.1,
        1,
      );
    }

    this.audio.playMissionComplete();
    this.pickupToast = `CHORE COMPLETE! +${totalPay} COINS${dn.isNightShift ? ' (+35% NIGHT)' : ''}`;
    this.pickupToastTimer = 2.8;
    this.persistSave();
    this.emitHud();
  }

  public interactContext(): boolean {
    if (
      this.phase !== 'playing' ||
      this.activeBargain?.active ||
      this.activeNoticeBoard?.active
    ) {
      return false;
    }
    const px = this.shuuWalk.active ? this.shuuWalk.x : this.truck.x;
    const pz = this.shuuWalk.active ? this.shuuWalk.z : this.truck.z;

    if (this.interior.active && this.nearbyStationRef) {
      return this.activateInteriorStation(this.nearbyStationRef);
    }
    // The winch and garage-pump prompts (shown while driving) do what they say instead of stepping out.
    if (this.nearbyPrompt?.kind === 'winch_rescue') {
      return this.toggleWinchTow();
    }
    if (this.nearbyPrompt?.kind === 'fuel_pump') {
      return this.refuelAtGarage();
    }
    if (this.completeOrPickupNearbyChore(px, pz, true)) {
      return true;
    }
    if (this.nearbyNoticeBoardTownId !== null) {
      return this.openNoticeBoard(this.nearbyNoticeBoardTownId);
    }
    if (this.shuuWalk.active) {
      if (this.hasFuelCan && this.fuelPct < 99 && canEnterTruck(this.shuuWalk, this.truck)) {
        const res = applyRefuelTruckFromCan({ hasFuelCan: this.hasFuelCan, fuelPct: this.fuelPct });
        if (res.refueled) {
          this.hasFuelCan = res.hasFuelCan;
          this.fuelPct = res.fuelPct;
          this.driverRig.fuelCanGroup.visible = false;
          this.audio.playComboBank();
          this.pickupToast = `Refueled truck! +${res.addedPct}% diesel`;
          this.pickupToastTimer = 2.6;
          this.persistSave();
          this.emitHud();
          return true;
        }
      }
      if (this.nearbyDoorRef) {
        return this.enterBuildingDoor(this.nearbyDoorRef);
      }
      if (this.nearbyVillagerRef) {
        return this.talkToNearbyVillager();
      }
      if (canEnterTruck(this.shuuWalk, this.truck)) {
        return this.toggleExitEnterTruck();
      }
      if (this.nearbySignpostText) {
        this.pickupToast = this.nearbySignpostText;
        this.pickupToastTimer = 2.6;
        this.emitHud();
        return true;
      }
      return false;
    }
    return this.toggleExitEnterTruck();
  }

  public enterBuildingDoor(door: BuildingDoorAnchor): boolean {
    if (this.phase !== 'playing' || this.gameMode !== 'openworld') return false;
    if (!this.shuuWalk.active) {
      if (!this.toggleExitEnterTruck()) return false;
    }
    if (this.interiorRig) {
      disposeBuildingInteriorRig(this.interiorRig);
      this.scene.remove(this.interiorRig.group);
      this.interiorRig = null;
    }
    const rig = createBuildingInteriorRoom(door.kind, door.buildingName);
    this.interiorRig = rig;
    this.scene.add(rig.group);
    this.interior = {
      active: true,
      kind: door.kind,
      townId: this.activeOpenWorldTownId,
      buildingId: door.buildingId,
      buildingName: door.buildingName,
      returnX: door.worldX,
      returnZ: door.worldZ,
      returnFacing: door.facing,
    };
    this.shuuWalk.x = rig.spawnX;
    this.shuuWalk.z = rig.spawnZ;
    this.shuuWalk.y = 0;
    this.shuuWalk.heading = Math.PI;
    this.shuuWalk.bodyHeading = Math.PI;
    this.shuuWalk.pitch = -0.06;
    this.shuuWalk.speed = 0;
    this.pointerDown = false;
    this.pointerRightDown = false;
    this.pointerHasPos = false;
    this.driverRig.root.position.set(this.shuuWalk.x, 0, this.shuuWalk.z);
    this.driverRig.root.rotation.y = this.shuuWalk.bodyHeading;
    this.driverRig.fuelCanGroup.visible = this.hasFuelCan;
    this.flakeNearPoints.visible = false;
    this.flakeFarPoints.visible = false;
    // Snap both iso target and TPP chase camera inside the room so there is zero void fly-through
    const oz = rig.group.position.z;
    this.camTargetX = this.shuuWalk.x;
    this.camTargetZ = this.shuuWalk.z;
    this.chasePosX = this.shuuWalk.x;
    this.chasePosY = 2.55;
    this.chasePosZ = Math.min(oz + rig.halfD - 0.15, this.shuuWalk.z + 3.6);
    this.chaseLookX = this.shuuWalk.x;
    this.chaseLookY = 1.35;
    this.chaseLookZ = this.shuuWalk.z - 2.6;
    this.fog.density = 0.0018;
    this.updateActiveCamera(16, 1 / 60);
    this.audio.playGearShift(1);
    this.pickupToast = isTouchDevice
      ? door.buildingName
      : `Entered ${door.buildingName} · Explore with WASD, [X] FPP, [E] interact`;
    this.pickupToastTimer = 2.8;
    this.updateOpenWorldContext(this.shuuWalk.x, this.shuuWalk.z, performance.now() * 0.001);
    this.emitHud();
    return true;
  }

  public enterMyHome(): boolean {
    if (this.gameMode !== 'openworld') return false;
    if (this.phase !== 'playing') {
      this.setPhase('playing');
    }
    const home = getTownLayout(1).buildings.find((b) => b.id === 'shuu-home');
    if (!home) return false;
    const doorFromStream = this.streamedTowns
      .find((s) => s.townId === 1)
      ?.buildingDoors.find((d) => d.buildingId === 'shuu-home');
    const door: BuildingDoorAnchor = doorFromStream ?? {
      buildingId: home.id,
      buildingName: home.name,
      kind: 'home',
      worldX: home.x,
      worldZ: home.z - (home.d * 0.5 + 1.05),
      facing: home.facing,
      doorPivot: null,
      openAmount: 1,
    };
    return this.enterBuildingDoor(door);
  }

  public exitBuildingInterior(): void {
    if (!this.interior.active) return;
    if (this.interiorRig) {
      disposeBuildingInteriorRig(this.interiorRig);
      this.scene.remove(this.interiorRig.group);
      this.interiorRig = null;
    }
    const retX = this.interior.returnX;
    const retZ = this.interior.returnZ;
    const retFacing = this.interior.returnFacing;
    const buildingName = this.interior.buildingName;
    this.interior.active = false;
    this.nearbyStationRef = null;
    this.shuuWalk.x = retX;
    this.shuuWalk.z = retZ;
    this.shuuWalk.y = getOpenWorldTerrainY(retX, retZ);
    this.shuuWalk.heading = retFacing;
    this.shuuWalk.bodyHeading = retFacing;
    this.shuuWalk.pitch = 0;
    this.shuuWalk.speed = 0;
    this.pointerDown = false;
    this.pointerRightDown = false;
    this.pointerHasPos = false;
    this.driverRig.root.position.set(retX, this.shuuWalk.y, retZ);
    this.driverRig.root.rotation.y = retFacing;
    this.driverRig.fuelCanGroup.visible = this.hasFuelCan;
    const outFx = Math.sin(retFacing);
    const outFz = Math.cos(retFacing);
    this.camTargetX = retX;
    this.camTargetZ = retZ;
    this.chasePosX = retX - outFx * 5.4;
    this.chasePosY = this.shuuWalk.y + 2.75;
    this.chasePosZ = retZ - outFz * 5.4;
    this.chaseLookX = retX + outFx * 2.4;
    this.chaseLookY = this.shuuWalk.y + 1.25;
    this.chaseLookZ = retZ + outFz * 2.4;
    this.updateActiveCamera(16, 1 / 60);
    this.applyWeatherDebrisTheme(this.weather);
    this.audio.playGearShift(0);
    this.pickupToast = `Stepped outside ${buildingName}`;
    this.pickupToastTimer = 1.8;
    this.updateOpenWorldContext(retX, retZ, performance.now() * 0.001);
    this.emitHud();
  }

  private activateInteriorStation(station: InteriorStation): boolean {
    if (station.kind === 'exit_door') {
      this.exitBuildingInterior();
      return true;
    }
    if (station.kind === 'eat') {
      const cost = this.interior.kind === 'home' ? 0 : SHOP_MEAL_COST;
      const res = applyEatAction({
        hungerPct: this.hungerPct,
        energyPct: this.energyPct,
        warmthPct: this.warmthPct,
        coins: this.coins,
        cost,
      });
      if (!res.ate) {
        this.pickupToast = res.reason ?? 'Not enough coins';
        this.pickupToastTimer = 2.4;
        this.emitHud();
        return false;
      }
      this.coins = res.coins;
      this.hungerPct = res.hungerPct;
      this.energyPct = res.energyPct;
      this.warmthPct = res.warmthPct;
      this.audio.playComboBank();
      this.pickupToast = cost === 0 ? 'Ate home meal & chai!' : `Ate samosa & chai (-${cost}c)`;
      this.pickupToastTimer = 2.4;
      this.persistSave();
      this.emitHud();
      return true;
    }
    if (station.kind === 'sleep' || station.kind === 'rest') {
      const fullSleep = station.kind === 'sleep';
      const res = applySleepAction({
        energyPct: this.energyPct,
        hungerPct: this.hungerPct,
        warmthPct: this.warmthPct,
        dayTimeNorm: this.dayTimeNorm,
        fullSleep,
      });
      this.energyPct = res.energyPct;
      this.hungerPct = res.hungerPct;
      this.warmthPct = res.warmthPct;
      this.dayTimeNorm = res.dayTimeNorm;
      this.audio.playComboBank();
      this.pickupToast = fullSleep ? 'Slept well! Good morning (7:00 AM)' : 'Rested up! +38% Energy';
      this.pickupToastTimer = 2.6;
      this.persistSave();
      this.emitHud();
      return true;
    }
    if (station.kind === 'fuel_can') {
      const isGarage = this.interior.kind === 'garage';
      const res = applyFuelCanCollect({
        hasFuelCan: this.hasFuelCan,
        coins: this.coins,
        cost: isGarage ? FUEL_CAN_GARAGE_COST : FUEL_CAN_SHOP_COST,
        allowEmergencyFree: isGarage,
      });
      if (!res.collected) {
        this.pickupToast = res.reason ?? 'Cannot pick up fuel can right now';
        this.pickupToastTimer = 2.6;
        this.emitHud();
        return false;
      }
      this.hasFuelCan = res.hasFuelCan;
      this.coins = res.coins;
      this.driverRig.fuelCanGroup.visible = true;
      this.audio.playComboBank();
      this.pickupToast = res.emergencyFree
        ? 'Grabbed free reserve fuel can! Carry it to your truck.'
        : `Got fuel jerrycan (-${res.costPaid}c)! Carry it to your truck.`;
      this.pickupToastTimer = 2.8;
      this.persistSave();
      this.emitHud();
      return true;
    }
    if (station.kind === 'garage_shop') {
      this.setPhase('shop');
      return true;
    }
    if (station.kind === 'open_map') {
      window.dispatchEvent(new CustomEvent('frostpine:open-map'));
      return true;
    }
    return false;
  }

  private getActiveInteriorZoneLabel(): string {
    const base = this.interior.buildingName;
    if (!this.interiorRig || this.interiorRig.zones.length === 0) return base;
    const px = this.shuuWalk.x;
    const pz = this.shuuWalk.z;
    for (const z of this.interiorRig.zones) {
      if (px >= z.minX && px <= z.maxX && pz >= z.minZ && pz <= z.maxZ) {
        return `${base} · ${z.label}`;
      }
    }
    return base;
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    this.emitHud();
    return muted;
  }

  public setControlMode(mode: ControlMode): void {
    this.controlMode = mode;
    // The arrow buttons and the stick have their own reverse, so a leftover Cursor reverse gear can't flip them.
    if (mode === 'buttons' || mode === 'pad') {
      this.driveGear = 'drive';
    }
    this.pointerDown = false;
    this.pointerRightDown = false;
    this.pointerHasPos = false;
    this.touchInput = { throttle: 0, steer: 0, drift: false, boost: false };
    this.persistSave();
    this.emitHud();
  }

  public cycleControlMode(): ControlMode {
    // Keyboard-only mode hides every on-screen control, so touch devices cycle between buttons, stick and cursor.
    const order: ControlMode[] = isTouchDevice
      ? ['buttons', 'pad', 'cursor']
      : ['keyboard', 'cursor', 'pad', 'buttons'];
    const idx = order.indexOf(this.controlMode);
    const next = order[(idx + 1) % order.length];
    this.setControlMode(next);
    return next;
  }

  public setDriveGear(gear: DriveGear): void {
    this.driveGear = gear;
    this.emitHud();
  }

  public toggleDriveGear(): DriveGear {
    const next: DriveGear = this.driveGear === 'drive' ? 'reverse' : 'drive';
    this.setDriveGear(next);
    return next;
  }

  public setSteerSensitivity(val: number): void {
    this.steerSensitivity = Math.max(0.25, Math.min(1.5, Number(val.toFixed(2))));
    this.persistSave();
    this.emitHud();
  }

  public setSpeedLimit(kmh: number | null): void {
    this.speedLimitKmh = kmh === null ? null : Math.max(20, Math.min(85, Math.round(kmh)));
    this.persistSave();
    this.emitHud();
  }

  public cycleSpeedLimit(): number | null {
    const order: Array<number | null> = [25, 35, 45, 60, null];
    const idx = order.indexOf(this.speedLimitKmh);
    const next = order[(idx + 1) % order.length];
    this.setSpeedLimit(next);
    return next;
  }

  public setCameraPov(pov: CameraPov): void {
    this.cameraPov = pov;
    if (pov === 'chase') {
      // Chase always starts straight behind the truck, so "forward" on the controls is "up" on screen.
      this.cameraYawIndex = 0;
    }
    this.snapChaseCamera();
    this.updateActiveCamera(this.phase === 'title' ? 31 : this.camFrustum, 0.016);
    this.persistSave();
    this.emitHud();
  }

  public cycleCameraPov(): CameraPov {
    const idx = CAMERA_POVS.indexOf(this.cameraPov);
    const next = CAMERA_POVS[(idx + 1) % CAMERA_POVS.length];
    this.setCameraPov(next);
    return next;
  }

  /** Places the chase / cab camera at the truck right away instead of gliding there from its last spot. */
  private snapChaseCamera(): void {
    if (this.cameraPov !== 'chase' && this.cameraPov !== 'hood') return;
    const fx = Math.sin(this.truck.heading);
    const fz = Math.cos(this.truck.heading);
    if (this.cameraPov === 'chase') {
      const angle = this.truck.heading + Math.PI + this.cameraYawIndex * (Math.PI / 2);
      this.chasePosX = this.truck.x + Math.sin(angle) * 10.5;
      this.chasePosY = 5.2;
      this.chasePosZ = this.truck.z + Math.cos(angle) * 10.5;
      this.chaseLookX = this.truck.x + fx * 3.4;
      this.chaseLookY = 1.35;
      this.chaseLookZ = this.truck.z + fz * 3.4;
    } else {
      const dir = this.driveGear === 'reverse' ? -1 : 1;
      this.chasePosX = this.truck.x + fx * 0.85 * dir;
      this.chasePosY = 2.02;
      this.chasePosZ = this.truck.z + fz * 0.85 * dir;
      this.chaseLookX = this.truck.x + fx * 11.5 * dir;
      this.chaseLookY = 0.72;
      this.chaseLookZ = this.truck.z + fz * 11.5 * dir;
    }
  }

  public setTouchInput(partial: Partial<TruckInput>): void {
    this.audio.unlock();
    this.touchInput = { ...this.touchInput, ...partial };
  }

  public rotateCamera(delta: -1 | 1): void {
    this.cameraYawIndex = (this.cameraYawIndex + delta + 4) % 4;
    this.emitHud();
  }

  public adjustZoom(delta: number): void {
    this.zoomOffset = Math.max(-7, Math.min(11, this.zoomOffset + delta));
  }

  public triggerHornPulse(): boolean {
    if (this.phase !== 'playing' || this.pulseCooldown > 0) return false;
    this.audio.unlock();
    this.audio.playHornPulse();
    this.pulseCooldown = this.pulseMaxCooldown;
    this.pulseVisualTimer = 0.55;
    this.pulseOriginX = this.truck.x;
    this.pulseOriginZ = this.truck.z;

    // Radial shockwave clears drifts around the truck & pops combo
    const pulseRadius = Math.max(5.4, this.stats.bladeRadius * 2.15);
    const levelSpec = getLevelSpec(this.shift);
    const sweep = sweepSnowCells(
      this.snowCells,
      this.truck.x,
      this.truck.z,
      pulseRadius,
      true,
      this.combo,
      this.stats,
      levelSpec.coinMult,
    );

    if (sweep.newlyCleared.length > 0) {
      this.clearedCount += sweep.newlyCleared.length;
      this.coins += sweep.coinsEarned;
      this.score += sweep.scoreEarned;
      if (this.score > this.bestScore) this.bestScore = this.score;
      this.syncSnowToGpu();
      this.audio.playSnowPop(this.combo.multiplier, true);
    }

    for (let k = 0; k < 16; k++) {
      const ang = (k / 16) * Math.PI * 2;
      this.spawnParticle(
        this.truck.x + Math.cos(ang) * 1.6,
        0.55,
        this.truck.z + Math.sin(ang) * 1.6,
        Math.cos(ang) * 7.5,
        3.2 + Math.random() * 2.2,
        Math.sin(ang) * 7.5,
        0.5,
        1.15,
        k % 2 === 0 ? 1 : 0,
      );
    }

    // Trigger Horn interactions with Fountain, Town Bells & nearby Villagers
    for (let i = 0; i < this.villagerStates.length; i++) {
      this.villagerCheerTimers[i] = this.villagerStates[i].cheerTimer;
    }
    const hornRes = triggerHornInteractions(
      this.interactiveProps,
      this.villagerStates,
      this.villagerCheerTimers,
      this.truck.x,
      this.truck.z,
      9.8,
    );
    for (let i = 0; i < this.villagerStates.length; i++) {
      this.villagerStates[i].cheerTimer = this.villagerCheerTimers[i];
    }
    if (hornRes.coinsEarned > 0) {
      this.coins += hornRes.coinsEarned;
      this.score += hornRes.scoreEarned;
      if (this.score > this.bestScore) this.bestScore = this.score;
      this.persistSave();
    }
    const layout = getTownLayout(this.shift);
    if (hornRes.fountainSplashed) {
      if (layout.landmark.kind === 'fountain') {
        this.fountainSurgeTimer = 3.2;
      }
      this.audio.playFountainSplash();
      for (let k = 0; k < 18; k++) {
        const ang = (k / 18) * Math.PI * 2;
        this.spawnParticle(
          layout.landmark.x + Math.cos(ang) * 0.7,
          3.2,
          layout.landmark.z + Math.sin(ang) * 0.7,
          Math.cos(ang) * 3.8,
          6.8 + Math.random() * 2.5,
          Math.sin(ang) * 3.8,
          0.75,
          1.2,
          k % 2 === 0 ? 1 : 0,
        );
      }
    }
    if (hornRes.bellsRung > 0) {
      this.audio.playBellChime();
    }
    if (hornRes.toast) {
      this.pickupToast = hornRes.toast;
      this.pickupToastTimer = 2.4;
    }

    this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.26);
    this.emitHud();
    return true;
  }

  private emitHud(): void {
    const layout = getTownLayout(this.shift);
    const clearedPct =
      this.totalSnowCount > 0
        ? Math.round((this.clearedCount / this.totalSnowCount) * 100)
        : 0;
    const dxGarage = this.truck.x - layout.garageZone.x;
    const dzGarage = this.truck.z - layout.garageZone.z;
    const nearGarage =
      dxGarage * dxGarage + dzGarage * dzGarage <=
      layout.garageZone.radius * layout.garageZone.radius;
    const levelSpec = getLevelSpec(this.shift);
    const weatherSpec = WEATHERS[this.weather];

    // Sample up to 64 remaining unplowed drifts + uncollected pickups for the minimap
    const remainingCells: MinimapPoint[] = [];
    const remainingTotal = Math.max(0, this.totalSnowCount - this.clearedCount);
    const sampleStep = Math.max(1, Math.floor(remainingTotal / 64));
    let seen = 0;
    for (let i = 0; i < this.snowCells.length; i++) {
      const c = this.snowCells[i];
      if (!c.cleared) {
        if (seen % sampleStep === 0 && remainingCells.length < 64) {
          remainingCells.push({ x: c.x, z: c.z });
        }
        seen++;
      }
    }

    const pickups: MinimapPoint[] = [];
    for (const p of this.pickups) {
      if (!p.collected) {
        pickups.push({ x: p.x, z: p.z, kind: p.kind });
      }
    }

    const debrisColor = `#${weatherSpec.debrisPalette[0].toString(16).padStart(6, '0')}`;
    const pulseCooldownPct =
      this.pulseCooldown <= 0
        ? 100
        : Math.max(0, Math.round((1 - this.pulseCooldown / this.pulseMaxCooldown) * 100));

    const gSpec = getGadgetSpec(this.equippedGadget);
    const gadgetActivePct =
      this.gadgetActiveTimer > 0
        ? Math.min(100, Math.round((this.gadgetActiveTimer / gSpec.durationSec) * 100))
        : 0;
    const gadgetCooldownPct =
      this.gadgetActiveTimer > 0
        ? 0
        : this.gadgetCooldownTimer <= 0
          ? 100
          : Math.max(0, Math.round((1 - this.gadgetCooldownTimer / gSpec.cooldownSec) * 100));

    const rivalPct =
      this.rivalEnabled && this.totalSnowCount > 0
        ? Math.round((this.rival.clearedCount / this.totalSnowCount) * 100)
        : 0;

    // Project driver & villager head screen coordinates during active apology cutscene
    let driverScreenX: number | null = null;
    let driverScreenY: number | null = null;
    let villagerScreenX: number | null = null;
    let villagerScreenY: number | null = null;
    if (this.apology.active) {
      const cw = this.container.clientWidth || window.innerWidth;
      const ch = this.container.clientHeight || window.innerHeight;
      this.activeCamera.updateMatrixWorld();

      _projVec.set(this.apology.driverX, this.apology.driverY + 2.05, this.apology.driverZ);
      _projVec.project(this.activeCamera);
      if (_projVec.z >= -1 && _projVec.z <= 1) {
        driverScreenX = Math.round((_projVec.x * 0.5 + 0.5) * cw);
        driverScreenY = Math.round((-_projVec.y * 0.5 + 0.5) * ch);
      }

      const activeApologyList = this.apologyVillagers ?? this.villagerStates;
      const targetV = activeApologyList[this.apology.villagerIndex];
      if (targetV) {
        _projVec.set(targetV.x, targetV.y + 2.05, targetV.z);
        _projVec.project(this.activeCamera);
        if (_projVec.z >= -1 && _projVec.z <= 1) {
          villagerScreenX = Math.round((_projVec.x * 0.5 + 0.5) * cw);
          villagerScreenY = Math.round((-_projVec.y * 0.5 + 0.5) * ch);
        }
      }
    }

    const fromTownSpec = getLevelSpec(this.travelState.fromTownId);
    const toTownSpec = getLevelSpec(this.travelState.toTownId);
    const toWeatherSpec = WEATHERS[toTownSpec.weather];

    const isOw = this.gameMode === 'openworld';
    const owTown = getOpenWorldTown(this.activeOpenWorldTownId);
    const activePx = this.shuuWalk.active ? this.shuuWalk.x : this.truck.x;
    const activePz = this.shuuWalk.active ? this.shuuWalk.z : this.truck.z;
    const canExitNow = isOw && !this.shuuWalk.active && !this.truck.airborne && this.truck.speed <= 5.5;
    const canEnterNow = isOw && this.shuuWalk.active && canEnterTruck(this.shuuWalk, this.truck);

    const activeTargetChore = this.activeChores[0] ?? null;
    const activeMissionDisplay =
      isOw && activeTargetChore
        ? {
            title: activeTargetChore.title,
            progressPct:
              activeTargetChore.kind === 'snow_clear'
                ? Math.min(
                    100,
                    Math.round(
                      (activeTargetChore.snowClearedDone /
                        Math.max(1, activeTargetChore.snowClearRequired)) *
                        100,
                    ),
                  )
                : activeTargetChore.stage === 'to_pickup'
                  ? 25
                  : 75,
          }
        : this.activeMission
          ? { title: this.activeMission.title, progressPct: this.activeMissionProgressPct }
          : null;

    const gpsPin =
      this.gpsTargetTownId !== null
        ? (() => {
            const gt = getOpenWorldTown(this.gpsTargetTownId);
            return { x: gt.worldX, z: gt.worldZ, name: gt.name };
          })()
        : null;

    const dn = getDayNightLighting(this.dayTimeNorm, this.weather, this.manualHeadlights);
    const perks = this.getCurrentRegionPerks();
    const nearCafeChef = Boolean(
      isOw &&
        this.nearbyVillagerRef &&
        (this.nearbyVillagerRef.activity === 'cook' ||
          this.nearbyVillagerRef.activity === 'cocoa'),
    );
    const winchSite =
      this.winchAttachedSiteId
        ? this.ditchRescues.find((s) => s.id === this.winchAttachedSiteId) ?? null
        : isOw
          ? this.findNearbyDitchSite(WINCH_MAX_RANGE_M)
          : null;
    const winchHud: WinchState | null = winchSite
      ? {
          attached: this.winchAttachedSiteId === winchSite.id,
          targetSiteId: winchSite.id,
          targetTitle: winchSite.title,
          progressPct: Math.round(winchSite.pullProgressPct),
          distanceM: Number(Math.hypot(this.truck.x - winchSite.x, this.truck.z - winchSite.z).toFixed(1)),
        }
      : null;

    const taskGuide = isOw ? this.computeTaskGuide(activePx, activePz) : null;

    document.body.dataset.playerMode = this.shuuWalk.active ? 'walking' : 'driving';
    document.body.dataset.playerGrounded = this.shuuWalk.grounded ? 'true' : 'false';
    document.body.dataset.playerY = this.shuuWalk.y.toFixed(2);

    this.onHudUpdate({
      phase: this.phase,
      gameMode: this.gameMode,
      playerMode: this.shuuWalk.active ? 'walking' : 'driving',
      walkPov: this.shuuWalk.pov,
      walkMouseLook: this.walkMouseLook,
      survivalWave: this.survivalWave,
      level: isOw ? owTown.id : this.shift,
      levelName: isOw ? owTown.name : levelSpec.name,
      townSubtitle: isOw ? owTown.subtitle : levelSpec.subtitle,
      currentLocationLabel: isOw ? this.openWorldLocationLabel : levelSpec.name,
      onFootpath: isOw ? this.openWorldOnFootpath : false,
      highestUnlockedLevel: this.highestUnlockedLevel,
      completedLevels: [...this.completedLevels],
      levelStars: { ...this.levelStars },
      lastLevelReward: this.lastLevelReward ? { ...this.lastLevelReward } : null,
      weather: this.weather,
      weatherLabel: weatherSpec.label,
      debrisLabel: weatherSpec.debrisLabel,
      hazardLabel: weatherSpec.hazardLabel,
      clearedCount: this.clearedCount,
      totalSnowCount: this.totalSnowCount,
      clearedPct,
      targetPct: this.targetPct,
      timeRemaining: Math.max(0, Math.ceil(this.timeRemaining)),
      score: Math.round(this.score),
      bestScore: Math.round(this.bestScore),
      coins: Math.round(this.coins),
      speedKmh: Math.round((this.shuuWalk.active ? this.shuuWalk.speed : this.truck.speed) * 3.2),
      gearIndex: this.truck.gearIndex,
      boostPct: Math.round(this.shuuWalk.active ? this.shuuWalk.stamina : this.truck.boostEnergy),
      staminaWinded: this.shuuWalk.active && this.shuuWalk.winded,
      frenzyActive: this.truck.frenzyTimer > 0,
      comboMultiplier: this.combo.multiplier,
      comboPoints: Math.round(this.combo.points),
      comboTimerPct:
        this.combo.streakCount > 0
          ? Math.max(0, Math.min(100, Math.round((this.combo.timer / this.combo.maxTimer) * 100)))
          : 0,
      isDriftCombo: this.combo.isDriftCombo,
      bankedToast:
        this.combo.bankFlashTimer > 0 && this.combo.lastBankedPoints > 0
          ? `+${Math.round(this.combo.lastBankedPoints)} BANKED!`
          : null,
      pickupToast: this.pickupToastTimer > 0 ? this.pickupToast : null,
      upgrades: { ...this.upgrades },
      equippedSkin: this.equippedSkin,
      unlockedSkins: [...this.unlockedSkins],
      equippedGadget: this.equippedGadget,
      unlockedGadgets: [...this.unlockedGadgets],
      gadgetActivePct,
      gadgetCooldownPct,
      activeMission: activeMissionDisplay,
      missionsCompleted: this.missionsCompleted,
      rivalEnabled: this.rivalEnabled,
      rivalPct,
      muted: this.audio.isMuted(),
      nearGarage,
      canExitTruck: canExitNow,
      canEnterTruck: canEnterNow,
      nearbyPrompt: isOw ? this.nearbyPrompt : null,
      nearbySignpost: isOw ? this.nearbySignpostText : null,
      bargain: this.activeBargain ? { ...this.activeBargain } : null,
      activeChores: [...this.activeChores],
      completedChoreCount: this.completedChoreCount,
      villagerTrust: this.villagerTrust,
      shuuCargo: this.shuuWalk.carryingCargo,
      truckCargo: this.truckCargo,
      gpsRoute: this.gpsRoute ? { ...this.gpsRoute } : null,
      taskGuide,
      discoveredTowns: [...this.discoveredTowns],
      controlMode: this.controlMode,
      driveGear: this.driveGear,
      steerSensitivity: this.steerSensitivity,
      speedLimitKmh: this.speedLimitKmh,
      plowAttached: this.plowAttached,
      snowDragActive: this.snowDragActive,
      dayTimeNorm: dn.dayTimeNorm,
      clockLabel: dn.clockLabel,
      dayPhaseLabel: dn.dayPhaseLabel,
      isNightShift: dn.isNightShift,
      headlightsOn: this.headlightsOn,
      fogLampsOn: this.headlightsOn && perks.fogLampsUnlocked,
      fuelPct: Math.round(this.fuelPct),
      warmthPct: Math.round(this.warmthPct),
      hungerPct: Math.round(this.hungerPct),
      energyPct: Math.round(this.energyPct),
      hasFuelCan: this.hasFuelCan,
      isInsideBuilding: this.interior.active,
      currentBuildingName: this.interior.active ? this.getActiveInteriorZoneLabel() : null,
      lowFuelWarning: isOw && this.fuelPct < 22,
      coldWarning: isOw && this.warmthPct < 25,
      nearCafeChef,
      cargoHold: [...this.cargoHold],
      maxCargoCapacity: this.getMaxCargoCapacity(),
      trailerUnlocked: this.trailerState.unlocked,
      trailerHitched: this.trailerState.hitched,
      winch: winchHud,
      noticeBoard: this.activeNoticeBoard ? { ...this.activeNoticeBoard } : null,
      activeContract: this.activeContract ? { ...this.activeContract } : null,
      regionTrust: perks.trust,
      regionName: perks.regionName,
      perks,
      cameraPov: this.cameraPov,
      pointerDriving:
        this.phase === 'playing' &&
        !this.shuuWalk.active &&
        this.controlMode === 'cursor' &&
        this.pointerDown &&
        this.pointerHasPos,
      gamepadConnected: this.gamepadConnected,
      pulseCooldownPct,
      cameraYawIndex: this.cameraYawIndex,
      apology: {
        active: this.apology.active,
        phase: this.apology.phase,
        villagerName: this.apology.villagerName,
        driverLine: this.apology.driverLine,
        villagerLine: this.apology.villagerLine,
        driverScreenX,
        driverScreenY,
        villagerScreenX,
        villagerScreenY,
      },
      travel: {
        active: this.travelState.active,
        fromTownId: this.travelState.fromTownId,
        fromTownName: fromTownSpec.name,
        toTownId: this.travelState.toTownId,
        toTownName: toTownSpec.name,
        toWeatherLabel: toWeatherSpec.label,
        progressPct: this.travelState.active
          ? Math.min(100, Math.round((this.travelState.elapsed / this.travelState.duration) * 100))
          : 0,
      },
      minimap: {
        truckX: this.truck.x,
        truckZ: this.truck.z,
        truckHeading: this.truck.heading,
        playerX: activePx,
        playerZ: activePz,
        playerHeading: this.shuuWalk.active ? this.shuuWalk.heading : this.truck.heading,
        remainingCells,
        pickups,
        debrisColor,
        worldRadius: isOw ? 140 : layout.worldRadius,
        mission: isOw && this.activeContract && this.activeContract.stops[this.activeContract.currentStopIdx]
          ? {
              x: this.activeContract.stops[this.activeContract.currentStopIdx].x,
              z: this.activeContract.stops[this.activeContract.currentStopIdx].z,
            }
          : isOw && activeTargetChore
            ? {
                x: activeTargetChore.stage === 'to_pickup' ? activeTargetChore.pickupX : activeTargetChore.deliveryX,
                z: activeTargetChore.stage === 'to_pickup' ? activeTargetChore.pickupZ : activeTargetChore.deliveryZ,
              }
            : this.activeMission
              ? { x: this.activeMission.x, z: this.activeMission.z }
              : null,
        taskTarget: taskGuide
          ? {
              x: taskGuide.x,
              z: taskGuide.z,
              phase: taskGuide.phase,
              label: taskGuide.targetLabel,
            }
          : null,
        rival: this.rivalEnabled
          ? { x: this.rival.x, z: this.rival.z, heading: this.rival.heading }
          : null,
        gpsTarget: gpsPin,
      },
    });
  }

  private collectWalkSolidCircles(): CircleCollider[] {
    const out: CircleCollider[] = [];
    if (this.openWorldBase?.worldCircles) {
      out.push(...this.openWorldBase.worldCircles);
    }
    for (let i = 0; i < this.streamedTowns.length; i++) {
      const st = this.streamedTowns[i];
      const tw = WEATHERS[st.spec.weather];
      for (const item of st.destructibleProps) {
        if (item.broken) continue;
        if (item.kind === 'snowman' && !tw.isWinterScene) continue;
        out.push({
          x: item.x,
          z: item.z,
          radius: (item.kind === 'pine' ? 0.68 : 0.6) * item.scale,
          kind: item.kind === 'pine' ? 'tree' : 'snowman',
          id: item.id,
        });
      }
      for (const v of st.villagerStates) {
        out.push({
          x: v.x,
          z: v.z,
          radius: 0.44,
          kind: 'villager',
          id: v.id,
        });
      }
    }
    return out;
  }

  private computeTaskGuide(activePx: number, activePz: number): TaskGuideHudState | null {
    let phase: TaskGuideHudState['phase'];
    let title = '';
    let targetLabel = '';
    let targetTownId = this.activeOpenWorldTownId;
    let tx = activePx;
    let tz = activePz;

    if (this.activeContract) {
      const stop = this.activeContract.stops[this.activeContract.currentStopIdx] ?? null;
      phase = 'contract';
      title = this.activeContract.title;
      if (stop) {
        targetTownId = stop.townId;
        targetLabel = stop.label;
        tx = stop.x;
        tz = stop.z;
      } else {
        const tw = getOpenWorldTown(this.activeContract.originTownId);
        targetTownId = tw.id;
        targetLabel = `Clear ${this.activeContract.snowDone}/${this.activeContract.snowRequired} Drifts`;
        tx = tw.worldX;
        tz = tw.worldZ;
      }
    } else if (this.activeChores[0]) {
      const c = this.activeChores[0];
      title = c.title;
      if (c.kind === 'snow_clear') {
        const tw = getOpenWorldTown(c.originTownId);
        phase = 'clear_snow';
        targetTownId = c.originTownId;
        targetLabel = `${c.snowClearedDone}/${c.snowClearRequired} Snow Drifts in ${tw.name.split(' ')[0]}`;
        tx = tw.worldX;
        tz = tw.worldZ;
      } else if (c.stage === 'to_pickup') {
        phase = 'pickup';
        targetTownId = c.pickupTownId;
        targetLabel = `Pick Up at ${c.pickupTownName}`;
        tx = c.pickupX;
        tz = c.pickupZ;
      } else {
        phase = 'deliver';
        targetTownId = c.deliveryTownId;
        targetLabel = `Deliver to ${c.deliveryVillagerName}`;
        tx = c.deliveryX;
        tz = c.deliveryZ;
      }
    } else {
      return null;
    }

    const dx = tx - activePx;
    const dz = tz - activePz;
    const dist = Math.hypot(dx, dz);
    const distanceM = Math.max(0, Math.round(dist));
    const worldDeg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
    const cardinals = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const cardinal = cardinals[Math.round(worldDeg / 45) % 8];

    this.activeCamera.getWorldDirection(_camDir);
    const hLen = Math.hypot(_camDir.x, _camDir.z);
    const camFx = hLen > 0.001 ? _camDir.x / hLen : 0;
    const camFz = hLen > 0.001 ? _camDir.z / hLen : -1;
    const camRx = -camFz;
    const camRz = camFx;
    const projF = dx * camFx + dz * camFz;
    const projR = dx * camRx + dz * camRz;
    const screenArrowDeg = dist < 0.8 ? 0 : Math.round((Math.atan2(projR, projF) * 180) / Math.PI);

    return {
      phase,
      title,
      targetLabel,
      targetTownId,
      targetTownName: getOpenWorldTown(targetTownId).name,
      x: tx,
      z: tz,
      distanceM,
      cardinal,
      screenArrowDeg,
    };
  }

  // ---- Input & Resize ----

  private updatePointerNdc(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.pointerNdcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.pointerHasPos = true;
  }

  private onCanvasPointerDown = (e: PointerEvent): void => {
    this.audio.unlock();
    this.updatePointerNdc(e.clientX, e.clientY);
    if (this.phase === 'title') {
      if (e.button === 0) {
        this.pointerDown = true;
        this.titleDragLastX = e.clientX;
        this.titleDragLastY = e.clientY;
      }
      return;
    }
    if (this.phase === 'playing' && this.shuuWalk.active) {
      if (e.button === 2) {
        e.preventDefault();
        if (this.walkMouseLook) {
          this.setWalkMouseLook(false);
        }
        return;
      }
      if (e.button === 0) {
        this.pointerDown = true;
        this.walkDragLastX = e.clientX;
        this.walkDragLastY = e.clientY;
        this.walkPointerHasLast = true;
        if (this.walkMouseLook && !this.activeBargain?.active && !this.activeNoticeBoard?.active) {
          this.requestWalkPointerLock();
        }
      }
      return;
    }
    if (this.controlMode !== 'cursor') {
      return;
    }
    if (e.button === 1 && this.phase === 'playing') {
      e.preventDefault();
      this.toggleDriveGear();
    } else if (e.button === 2) {
      this.pointerRightDown = true;
    } else if (e.button === 0) {
      this.pointerDown = true;
    }
  };

  private onCanvasPointerMove = (e: PointerEvent): void => {
    this.updatePointerNdc(e.clientX, e.clientY);
    if (
      this.phase === 'playing' &&
      this.shuuWalk.active &&
      !this.activeBargain?.active &&
      !this.activeNoticeBoard?.active
    ) {
      const canvas = this.renderer.domElement;
      const locked = document.pointerLockElement === canvas;
      if (locked || this.walkMouseLook || this.pointerDown) {
        let dx = 0;
        let dy = 0;
        if (locked) {
          dx = e.movementX || 0;
          dy = e.movementY || 0;
        } else if (this.walkPointerHasLast) {
          dx = e.clientX - this.walkDragLastX;
          dy = e.clientY - this.walkDragLastY;
        }
        this.walkDragLastX = e.clientX;
        this.walkDragLastY = e.clientY;
        this.walkPointerHasLast = true;
        if (dx !== 0 || dy !== 0) {
          const look = computeWalkMouseLookDelta(dx, dy, this.steerSensitivity, locked);
          this.walkMouseYawDelta += look.yawDelta;
          this.walkMousePitchDelta += look.pitchDelta;
        }
      }
      return;
    }
    if (this.phase === 'title' && this.pointerDown) {
      const dx = e.clientX - this.titleDragLastX;
      const dy = e.clientY - this.titleDragLastY;
      this.titleDragLastX = e.clientX;
      this.titleDragLastY = e.clientY;

      const worldScale = 0.045 * (this.camFrustum / 27);
      const rightX = Math.sin(this.camYawRad);
      const rightZ = -Math.cos(this.camYawRad);
      const upX = -Math.cos(this.camYawRad);
      const upZ = -Math.sin(this.camYawRad);

      this.titlePanX = Math.max(
        -46,
        Math.min(46, this.titlePanX - dx * worldScale * rightX + dy * worldScale * upX),
      );
      this.titlePanZ = Math.max(
        -46,
        Math.min(46, this.titlePanZ - dx * worldScale * rightZ + dy * worldScale * upZ),
      );
      this.titleHasExplored = true;
    }
  };

  private onWindowPointerUp = (e: PointerEvent): void => {
    if (e.button === 2) {
      this.pointerRightDown = false;
    } else {
      this.pointerDown = false;
      if (e.buttons === 0) {
        this.pointerRightDown = false;
      }
    }
  };

  private onCanvasPointerLeave = (): void => {
    this.pointerDown = false;
    this.pointerRightDown = false;
    this.walkPointerHasLast = false;
  };

  private onCanvasContextMenu = (e: MouseEvent): void => {
    if (this.phase === 'playing') {
      e.preventDefault();
    }
  };

  private onCanvasWheel = (e: WheelEvent): void => {
    if (this.phase !== 'playing' && this.phase !== 'title') return;
    e.preventDefault();
    this.adjustZoom(e.deltaY * 0.01);
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (code === 'KeyV' && (this.phase === 'playing' || this.phase === 'title')) {
      this.cycleWeather();
      return;
    }

    if (code === 'KeyQ' && (this.phase === 'playing' || this.phase === 'title')) {
      this.rotateCamera(-1);
      return;
    }

    if ((code === 'KeyU' || code === 'BracketRight') && (this.phase === 'playing' || this.phase === 'title')) {
      if (
        code === 'KeyU' &&
        this.phase === 'playing' &&
        this.gameMode === 'openworld' &&
        !this.shuuWalk.active &&
        (this.winchAttachedSiteId !== null || this.findNearbyDitchSite(WINCH_MAX_RANGE_M) !== null)
      ) {
        e.preventDefault();
        this.toggleWinchTow();
        return;
      }
      this.rotateCamera(1);
      return;
    }

    if (code === 'KeyL' && this.phase === 'playing') {
      e.preventDefault();
      this.toggleHeadlights();
      return;
    }

    if (code === 'KeyK' && this.phase === 'playing' && this.gameMode === 'openworld') {
      e.preventDefault();
      this.toggleSnowChains();
      return;
    }

    if (code === 'KeyY' && this.phase === 'playing' && this.gameMode === 'openworld') {
      e.preventDefault();
      this.unlockOrToggleTrailer();
      return;
    }

    if (code === 'KeyE') {
      if (this.phase === 'playing' && this.gameMode === 'openworld') {
        e.preventDefault();
        this.interactContext();
        return;
      }
      if (this.phase === 'playing' || this.phase === 'title') {
        this.rotateCamera(1);
        return;
      }
    }

    if (code === 'KeyX' && (this.phase === 'playing' || this.phase === 'title')) {
      e.preventDefault();
      if (this.phase === 'playing' && this.gameMode === 'openworld' && this.shuuWalk.active) {
        this.toggleWalkPov();
      } else {
        this.cycleCameraPov();
      }
      return;
    }

    if (this.phase === 'title') {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.startShift(this.shift);
        return;
      }
      if (
        code === 'KeyW' ||
        code === 'KeyA' ||
        code === 'KeyS' ||
        code === 'KeyD' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        e.preventDefault();
        this.keys.add(code);
        this.titleHasExplored = true;
      }
      return;
    }

    if (code === 'KeyB' || code === 'Tab') {
      if (this.phase === 'playing') {
        e.preventDefault();
        this.setPhase('shop');
      } else if (this.phase === 'shop') {
        e.preventDefault();
        this.setPhase('playing');
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.activeNoticeBoard?.active) {
        e.preventDefault();
        this.closeNoticeBoard();
        return;
      }
      if (this.phase === 'playing') {
        if (
          code === 'Escape' &&
          this.gameMode === 'openworld' &&
          this.shuuWalk.active &&
          this.walkMouseLook
        ) {
          e.preventDefault();
          this.setWalkMouseLook(false);
          return;
        }
        e.preventDefault();
        this.setPhase('paused');
      } else if (this.phase === 'paused' || this.phase === 'shop') {
        e.preventDefault();
        this.setPhase('playing');
      }
      return;
    }

    if (code === 'KeyR' && (this.phase === 'playing' || this.phase === 'paused')) {
      e.preventDefault();
      if (this.phase === 'playing' && this.gameMode === 'openworld') {
        const owLayout = getTownLayoutWorldPositioned(this.activeOpenWorldTownId);
        const nearGarage =
          Math.hypot(this.truck.x - owLayout.garageZone.x, this.truck.z - owLayout.garageZone.z) <=
          owLayout.garageZone.radius + 3.5;
        if (nearGarage) {
          this.refuelAtGarage();
        }
        return;
      }
      this.startShift(this.shift);
      return;
    }

    if (this.phase === 'playing') {
      if (
        this.apology.active &&
        code === 'Space' &&
        (this.apology.phase === 'forgiven' || this.apology.phase === 'returning')
      ) {
        e.preventDefault();
        this.skipApology();
        return;
      }
      if (code === 'KeyC') {
        e.preventDefault();
        if (this.gameMode === 'openworld' && this.shuuWalk.active) {
          this.toggleWalkMouseLook();
        } else {
          this.cycleControlMode();
        }
        return;
      }
      if (code === 'KeyF') {
        e.preventDefault();
        this.toggleDriveGear();
        return;
      }
      if (code === 'KeyH') {
        e.preventDefault();
        if (
          this.gameMode === 'openworld' &&
          this.nearbyVillagerRef &&
          (this.nearbyVillagerRef.activity === 'cook' ||
            this.nearbyVillagerRef.activity === 'cocoa')
        ) {
          this.warmupAtCafeChef();
        } else {
          this.triggerHornPulse();
        }
        return;
      }
      if (code === 'KeyG') {
        e.preventDefault();
        this.activateGadget();
        return;
      }
      if (code === 'KeyT') {
        e.preventDefault();
        this.togglePlowAttached();
        return;
      }
      if (
        code === 'Space' &&
        this.gameMode === 'openworld' &&
        this.shuuWalk.active &&
        !this.apology.active &&
        !this.activeBargain?.active &&
        !this.activeNoticeBoard?.active
      ) {
        e.preventDefault();
        if (!e.repeat) {
          this.triggerWalkJump();
        }
        return;
      }
      if (
        code === 'Space' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        e.preventDefault();
      }
      if (
        !this.shuuWalk.active &&
        this.controlMode === 'cursor' &&
        (code === 'KeyW' ||
          code === 'KeyA' ||
          code === 'KeyS' ||
          code === 'KeyD' ||
          code === 'ArrowUp' ||
          code === 'ArrowDown' ||
          code === 'ArrowLeft' ||
          code === 'ArrowRight')
      ) {
        this.setControlMode('keyboard');
        this.pickupToast = 'Keyboard controls active · Press [C] for Cursor';
        this.pickupToastTimer = 2.0;
      }
      this.audio.unlock();
      this.keys.add(code);
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onWindowBlur = (): void => {
    this.keys.clear();
    this.pointerDown = false;
    this.pointerRightDown = false;
    this.touchInput = { throttle: 0, steer: 0, drift: false, boost: false };
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.keys.clear();
      this.pointerDown = false;
      this.pointerRightDown = false;
      this.touchInput = { throttle: 0, steer: 0, drift: false, boost: false };
      // App sent to the background / tab hidden: pause the shift and stop the engine & snow loops.
      if (this.phase === 'playing') {
        this.setPhase('paused');
      }
      this.audio.suspend();
    } else {
      this.audio.resume();
    }
  };

  private onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.renderer?.domElement;
    if (locked) {
      this.hadPointerLock = true;
      this.walkMouseLook = true;
      this.walkPointerHasLast = false;
      this.emitHud();
    } else if (this.hadPointerLock) {
      this.hadPointerLock = false;
      if (this.phase === 'playing' && this.shuuWalk.active && this.walkMouseLook) {
        this.walkMouseLook = false;
        this.walkPointerHasLast = false;
        this.emitHud();
      }
    }
  };

  private bindEvents(): void {
    const canvas = this.renderer.domElement;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('pointerup', this.onWindowPointerUp);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    canvas.addEventListener('pointerdown', this.onCanvasPointerDown);
    canvas.addEventListener('pointermove', this.onCanvasPointerMove);
    canvas.addEventListener('pointerleave', this.onCanvasPointerLeave);
    canvas.addEventListener('contextmenu', this.onCanvasContextMenu);
    canvas.addEventListener('wheel', this.onCanvasWheel, { passive: false });
  }

  private handleResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.updateActiveCamera(this.phase === 'title' ? 31 : this.camFrustum, 0.016);
    this.renderer.render(this.scene, this.activeCamera);
  }

  // ---- Main Simulation & Render Loop ----

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.isTimeoutId = false;
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.isTimeoutId = true;
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.isTimeoutId = true;
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.isTimeoutId = true;
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick(): void {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.updateScene(dt, rawDt);
    this.renderer.render(this.scene, this.activeCamera);
    this.scheduleNextFrame();
  }

  private updateWeatherAtmosphere(dt: number): void {
    const w = WEATHERS[this.weather];
    if (this.lastAppliedDebrisWeather !== this.weather) {
      this.applyWeatherDebrisTheme(this.weather);
    }

    if (this.phase === 'playing' && !this.activeBargain?.active && !this.activeNoticeBoard?.active) {
      this.dayTimeNorm = normalizeDayTime(this.dayTimeNorm + dt / DAY_CYCLE_SECONDS);
    }
    const dn = getDayNightLighting(this.dayTimeNorm, this.weather, this.manualHeadlights);
    this.headlightsOn = dn.headlightsOn;
    const perks = this.getCurrentRegionPerks();

    const atmosDt = this.isSoftwareGl ? Math.min(0.14, Math.max(dt, 0.03)) : dt;
    const lerpRate = 1 - Math.exp(-3.4 * atmosDt);

    _targetColor.setHex(w.skyColor);
    if (dn.skyMixWeight > 0) {
      _color.setHex(dn.skyMixColor);
      _targetColor.lerp(_color, dn.skyMixWeight);
    }
    (this.scene.background as THREE.Color).lerp(_targetColor, lerpRate);
    this.fog.color.lerp(_targetColor, lerpRate);
    const targetFogDensity = this.interior.active
      ? 0.0018
      : this.gameMode === 'openworld'
        ? w.fogDensity * 0.52
        : w.fogDensity;
    this.fog.density += (targetFogDensity - this.fog.density) * lerpRate;

    _targetColor.setHex(w.keyColor);
    if (dn.sunMixWeight > 0) {
      _color.setHex(dn.sunMixColor);
      _targetColor.lerp(_color, dn.sunMixWeight);
    }
    this.keySun.color.lerp(_targetColor, lerpRate);
    this.keySun.intensity += (w.keyIntensity * dn.sunIntensityMult - this.keySun.intensity) * lerpRate;
    if (this.gameMode === 'openworld') {
      this.keySun.position.set(
        Math.cos(dn.sunAngleRad) * 42,
        dn.sunElevationY,
        Math.sin(dn.sunAngleRad) * 32,
      );
    }

    _targetColor.setHex(w.hemiSky);
    if (dn.hemiSkyMixWeight > 0) {
      _color.setHex(dn.hemiSkyMixColor);
      _targetColor.lerp(_color, dn.hemiSkyMixWeight);
    }
    this.hemiLight.color.lerp(_targetColor, lerpRate);
    _targetColor.setHex(w.hemiGround);
    this.hemiLight.groundColor.lerp(_targetColor, lerpRate);
    this.hemiLight.intensity += (w.hemiIntensity * dn.hemiIntensityMult - this.hemiLight.intensity) * lerpRate;

    this.scene.environmentIntensity += (w.envIntensity * dn.envIntensityMult - this.scene.environmentIntensity) * lerpRate;

    // Terrain, mountain peak caps & seasonal road hazard patches
    _targetColor.setHex(w.groundColor);
    this.groundMat.color.lerp(_targetColor, lerpRate);
    _targetColor.setHex(w.peakCapColor);
    this.peakCapMat.color.lerp(_targetColor, lerpRate);
    _targetColor.setHex(w.hazardColor);
    this.hazardMat.color.lerp(_targetColor, lerpRate);
    this.hazardMat.roughness += (w.hazardRoughness - this.hazardMat.roughness) * lerpRate;
    this.hazardMat.metalness += (w.hazardMetalness - this.hazardMat.metalness) * lerpRate;

    const rimTargetHex =
      this.weather === 'aurora'
        ? 0x4ee8be
        : this.weather === 'autumn'
          ? 0xff9b54
          : this.weather === 'summer'
            ? 0xffe082
            : this.weather === 'spring'
              ? 0xb3e5fc
              : 0x9ec8f0;
    _targetColor.setHex(rimTargetHex);
    this.rimLight.color.lerp(_targetColor, lerpRate);
    const targetRimInt = this.weather === 'aurora' ? 0.55 : this.weather === 'autumn' ? 0.45 : 0.55;
    this.rimLight.intensity += (targetRimInt - this.rimLight.intensity) * lerpRate;

    const targetGlow = 0.8 + Math.max(w.nightGlow, dn.lampGlowMult) * 2.1;
    for (let i = 0; i < this.glowMaterials.length; i++) {
      const m = this.glowMaterials[i];
      m.emissiveIntensity += (targetGlow - m.emissiveIntensity) * lerpRate;
    }

    this.truckRig.beamGroup.visible = this.headlightsOn;
    this.truckRig.fogLampGroup.visible = this.headlightsOn && perks.fogLampsUnlocked;
    this.truckRig.tireChainGroups.forEach((cg) => {
      cg.visible = this.upgrades.tires >= 1 || perks.chainsEquipped;
    });
  }

  private updateScene(dt: number, rawDt = dt): void {
    this.updateWeatherAtmosphere(dt);

    // Animate bobbing/spinning pickups
    const nowSec = performance.now() * 0.001;
    for (const p of this.pickups) {
      const mesh = this.pickupMeshes.get(p.id);
      if (!mesh) continue;
      if (p.collected) {
        mesh.visible = false;
      } else {
        mesh.visible = true;
        const bob = mesh.getObjectByName('bob');
        if (bob) {
          bob.position.y = Math.sin(nowSec * 3.2 + p.id) * 0.16;
          bob.rotation.y = nowSec * 1.8 + p.id;
        }
      }
    }

    // Rotate beacons, shortcut ring, truck gadget visuals, landmarks & villagers
    if (this.phase === 'title' || this.phase === 'playing') {
      this.truckRig.beaconGroup.rotation.y += dt * 7.5;
      applyTruckGadgetVisuals(
        this.truckRig,
        this.equippedGadget,
        this.gadgetActiveTimer > 0,
        nowSec,
      );
      if (this.gameMode === 'openworld') {
        if (!this.interior.active) {
          const px = this.shuuWalk.active ? this.shuuWalk.x : this.truck.x;
          const pz = this.shuuWalk.active ? this.shuuWalk.z : this.truck.z;
          this.ensureOpenWorldTownStreamed(px, pz);
          this.updateOpenWorldActors(dt, nowSec);
        }
      } else {
        if (this.shortcutRig) {
          const ripplePulse = 1 + Math.sin(nowSec * 1.8) * 0.018;
          this.shortcutRig.ring.scale.set(ripplePulse, 1, ripplePulse);
        }
        if (this.rivalEnabled && this.rivalRig) {
          this.rivalRig.beaconGroup.rotation.y += dt * 8.5;
        }
        this.updateWorldActors(dt, nowSec);
        this.syncDestructibleMeshes();
      }
    }

    // Gently scroll shimmering water texture & update ambient snowfall particles
    this.textures.waterSurfaceTex.offset.x = (this.textures.waterSurfaceTex.offset.x + dt * 0.04) % 1;
    this.textures.waterSurfaceTex.offset.y = (this.textures.waterSurfaceTex.offset.y + dt * 0.025) % 1;
    this.updateSnowflakes(dt);

    // Update pooled snow spray & exhaust particles
    this.updateParticles(dt);

    if (this.phase === 'title') {
      this.elapsedTitle += dt;
      this.cursorRingGroup.visible = false;
      this.pulseRingMesh.visible = false;
      this.fppHandsRig.root.visible = false;

      // Keyboard WASD / Arrows also pan the village camera freely on Title/Home
      const panFwd =
        (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
        (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
      const panSide =
        (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
        (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
      if (panFwd !== 0 || panSide !== 0) {
        this.titleHasExplored = true;
        const speed = 26 * dt;
        const rightX = Math.sin(this.camYawRad);
        const rightZ = -Math.cos(this.camYawRad);
        const upX = -Math.cos(this.camYawRad);
        const upZ = -Math.sin(this.camYawRad);
        this.titlePanX = Math.max(
          -46,
          Math.min(46, this.titlePanX + (rightX * panSide + upX * panFwd) * speed),
        );
        this.titlePanZ = Math.max(
          -46,
          Math.min(46, this.titlePanZ + (rightZ * panSide + upZ * panFwd) * speed),
        );
      }

      if (!this.titleHasExplored) {
        this.titlePanX = 2 + Math.sin(this.elapsedTitle * 0.16) * 8;
        this.titlePanZ = -8 + Math.cos(this.elapsedTitle * 0.13) * 6;
      }

      this.camTargetX += (this.titlePanX - this.camTargetX) * (1 - Math.exp(-5.5 * dt));
      this.camTargetZ += (this.titlePanZ - this.camTargetZ) * (1 - Math.exp(-5.5 * dt));
      this.updateActiveCamera(31, dt);
      this.syncTruckVisuals(dt);
      return;
    }

    if (this.phase === 'traveling') {
      this.cursorRingGroup.visible = false;
      this.pulseRingMesh.visible = false;
      this.travelState.elapsed += Math.min(Math.max(rawDt, 0.001), 0.35);

      // Animate truck driving steadily along the scenic highway between towns
      const highwaySpeed = 28;
      this.truck.x = Math.sin(this.travelState.elapsed * 2.2) * 0.65;
      this.truck.z = 8 - Math.sin(this.travelState.elapsed * 1.4) * 1.2;
      this.truck.y = 0;
      this.truck.heading = Math.PI - Math.cos(this.travelState.elapsed * 2.2) * 0.04;
      this.truck.speed = 18;
      this.truck.wheelSpin += (highwaySpeed / 0.48) * dt;
      this.truckRig.beaconGroup.rotation.y += dt * 9;

      for (const dash of this.travelRoadMarkers) {
        dash.position.z += highwaySpeed * dt;
        if (dash.position.z > 82) {
          dash.position.z -= 162;
        }
      }
      for (const tree of this.travelTrees) {
        tree.position.z += highwaySpeed * dt;
        if (tree.position.z > 76) {
          tree.position.z -= 144;
        }
      }

      if (Math.random() < 0.65) {
        this.spawnParticle(
          this.truck.x - 0.72,
          2.05,
          this.truck.z + 0.2,
          (Math.random() - 0.5) * 0.6,
          1.4 + Math.random() * 0.8,
          highwaySpeed * 0.3,
          0.55,
          0.72,
          2,
        );
      }

      this.audio.updateContinuous(true, 0.75, false, false, 0);
      this.camTargetX = this.truck.x;
      this.camTargetZ = this.truck.z - 2.5;
      this.updateActiveCamera(24, dt);
      this.syncTruckVisuals(dt);

      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.06) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }

      if (this.travelState.elapsed >= this.travelState.duration) {
        this.completeTravelTransition();
      }
      return;
    }

    if (this.phase !== 'playing') {
      this.cursorRingGroup.visible = false;
      this.pulseRingMesh.visible = false;
      this.updateActiveCamera(this.camFrustum, dt);
      return;
    }

    // Active Villager Apology Cutscene: car stays stopped, driver steps outside & apologizes
    if (this.apology.active) {
      this.cursorRingGroup.visible = false;
      this.pulseRingMesh.visible = false;
      this.snowDragActive = false;
      this.truck.vx = 0;
      this.truck.vz = 0;
      this.truck.speed = 0;
      this.truck.isDrifting = false;
      this.truck.isBoosting = false;
      this.audio.updateContinuous(false, 0, false, false, 0);

      const activeApologyVillagers = this.apologyVillagers ?? this.villagerStates;
      const apRes = stepApologyEncounter(this.apology, activeApologyVillagers, dt);
      if (apRes.phaseChangedTo === 'apologizing') {
        this.audio.playApologyChime('sorry');
      } else if (apRes.phaseChangedTo === 'forgiven') {
        this.audio.playApologyChime('forgive');
      }

      document.body.dataset.apology = this.apology.active ? this.apology.phase : 'none';
      this.syncApologyActorVisuals(dt, nowSec);
      if (this.gameMode === 'openworld') {
        this.syncOpenWorldApologyVillagerVisuals(nowSec);
      }

      if (apRes.finished) {
        this.apologyVillagers = null;
        this.apologyTownId = null;
      }

      const focusX = this.apology.active ? (this.truck.x + this.apology.driverX) * 0.5 : this.truck.x;
      const focusZ = this.apology.active ? (this.truck.z + this.apology.driverZ) * 0.5 : this.truck.z;
      const camLerp = 1 - Math.exp(-6.5 * dt);
      this.camTargetX += (focusX - this.camTargetX) * camLerp;
      this.camTargetZ += (focusZ - this.camTargetZ) * camLerp;
      this.camFrustum += (23 - this.camFrustum) * (1 - Math.exp(-4 * dt));
      this.updateActiveCamera(this.camFrustum, dt);
      this.syncTruckVisuals(dt);

      this.hudEmitAccum += dt;
      if (apRes.finished || apRes.phaseChangedTo || this.hudEmitAccum >= 0.065) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
      return;
    }

    if (this.snowDragToastCooldown > 0) {
      this.snowDragToastCooldown = Math.max(0, this.snowDragToastCooldown - dt);
    }

    if (this.pickupToastTimer > 0) {
      this.pickupToastTimer = Math.max(0, this.pickupToastTimer - dt);
    }
    if (this.gadgetActiveTimer > 0) {
      this.gadgetActiveTimer = Math.max(0, this.gadgetActiveTimer - dt);
    }
    if (this.gadgetCooldownTimer > 0) {
      this.gadgetCooldownTimer = Math.max(0, this.gadgetCooldownTimer - dt);
    }
    if (this.pulseCooldown > 0) {
      this.pulseCooldown = Math.max(0, this.pulseCooldown - dt);
    }
    if (this.pulseVisualTimer > 0) {
      this.pulseVisualTimer = Math.max(0, this.pulseVisualTimer - dt);
      const t = 1 - this.pulseVisualTimer / 0.55;
      const pulseMax = Math.max(5.4, this.stats.bladeRadius * 2.15);
      const s = 0.8 + t * pulseMax;
      this.pulseRingMesh.visible = true;
      this.pulseRingMesh.position.set(this.pulseOriginX, 0.14, this.pulseOriginZ);
      this.pulseRingMesh.scale.setScalar(s);
      this.pulseRingMat.opacity = Math.max(0, (1 - t) * 0.85);
    } else {
      this.pulseRingMesh.visible = false;
    }

    // Open-World Fuel/Warmth survival & Active Notice Contract countdown
    if (this.gameMode === 'openworld') {
      if (this.lowFuelToastCooldown > 0) this.lowFuelToastCooldown = Math.max(0, this.lowFuelToastCooldown - dt);
      if (this.coldToastCooldown > 0) this.coldToastCooldown = Math.max(0, this.coldToastCooldown - dt);

      const owLayout = getTownLayoutWorldPositioned(this.activeOpenWorldTownId);
      const inGarageZone =
        Math.hypot(this.truck.x - owLayout.garageZone.x, this.truck.z - owLayout.garageZone.z) <=
        owLayout.garageZone.radius + 1.5;
      const perks = this.getCurrentRegionPerks();
      const fw = stepFuelAndWarmth({
        fuelPct: this.fuelPct,
        warmthPct: this.warmthPct,
        throttle: this.shuuWalk.active ? 0 : this.input.throttle,
        speed: this.shuuWalk.active ? 0 : this.truck.speed,
        isBoosting: this.truck.isBoosting,
        inGarageZone,
        driving: !this.shuuWalk.active,
        isWinterWeather: !this.interior.active && WEATHERS[this.weather].isWinterScene,
        heatedCabUnlocked: perks.heatedCabUnlocked,
        dt,
      });
      this.fuelPct = fw.fuelPct;
      this.warmthPct = this.interior.active ? Math.min(100, fw.warmthPct + dt * 5.0) : fw.warmthPct;
      this.fuelSpeedMult = fw.fuelSpeedMult;
      this.sprintSpeedMult = fw.sprintSpeedMult;

      const vitals = stepPlayerVitals({
        hungerPct: this.hungerPct,
        energyPct: this.energyPct,
        isMoving: this.shuuWalk.active ? this.shuuWalk.speed > 0.25 : this.truck.speed > 0.4,
        isSprinting: this.shuuWalk.active && this.shuuWalk.isSprinting,
        driving: !this.shuuWalk.active,
        dt,
      });
      this.hungerPct = vitals.hungerPct;
      this.energyPct = vitals.energyPct;

      if (fw.lowFuelWarning && !this.shuuWalk.active && this.lowFuelToastCooldown <= 0) {
        this.pickupToast = `LOW DIESEL! REFUEL AT A GARAGE${keyHint('R')}`;
        this.pickupToastTimer = 2.4;
        this.lowFuelToastCooldown = 10;
      }
      if (fw.coldWarning && this.shuuWalk.active && this.coldToastCooldown <= 0) {
        this.pickupToast = `FREEZING! GET IN THE TRUCK OR VISIT A CAFÉ${keyHint('H')}`;
        this.pickupToastTimer = 2.4;
        this.coldToastCooldown = 10;
      }

      if (this.activeContract && !this.activeNoticeBoard?.active) {
        this.activeContract.timeRemainingSec -= dt;
        if (this.activeContract.timeRemainingSec <= 0) {
          if (this.activeContract.cargoKind) {
            this.removeCargoFromHold(this.activeContract.cargoKind);
          }
          this.activeContract = null;
          this.pickupToast = 'NOTICE CONTRACT EXPIRED!';
          this.pickupToastTimer = 2.6;
        }
      }
    }

    // Open-World Shuu On-Foot Explorer branch (TPP / FPP walking, bargaining, pickups)
    if (this.gameMode === 'openworld' && this.shuuWalk.active) {
      this.cursorRingGroup.visible = false;
      this.snowDragActive = false;
      this.audio.updateContinuous(false, 0, false, false, 0);

      const keyMove = computeWalkKeyMove(this.keys);
      const walkFwd = keyMove.forward + this.touchInput.throttle;
      const walkStrafe = keyMove.strafe;
      const yawDelta = this.walkMouseYawDelta - this.touchInput.steer * 2.15 * dt;
      const pitchDelta = this.walkMousePitchDelta;
      this.walkMouseYawDelta = 0;
      this.walkMousePitchDelta = 0;

      const surfaceNow = sampleOpenWorldSurface(this.shuuWalk.x, this.shuuWalk.z);
      const jumpWanted = this.walkJumpQueued;
      this.walkJumpQueued = false;

      if (this.interior.active && this.interiorRig) {
        const moveLen = Math.hypot(walkFwd, walkStrafe);
        const speed = moveLen > 0.05 ? 4.4 : 0;
        const fx = Math.sin(this.shuuWalk.heading);
        const fz = Math.cos(this.shuuWalk.heading);
        const rx = -Math.cos(this.shuuWalk.heading);
        const rz = Math.sin(this.shuuWalk.heading);
        let mx = fx * walkFwd + rx * walkStrafe;
        let mz = fz * walkFwd + rz * walkStrafe;
        if (moveLen > 1) {
          mx /= moveLen;
          mz /= moveLen;
        }
        this.shuuWalk.heading += yawDelta;
        this.shuuWalk.speed = speed;
        const proposedX = Math.max(
          -this.interiorRig.halfW,
          Math.min(this.interiorRig.halfW, this.shuuWalk.x + mx * speed * dt),
        );
        const proposedZ = Math.max(
          this.interiorRig.group.position.z - this.interiorRig.halfD,
          Math.min(this.interiorRig.group.position.z + this.interiorRig.halfD, this.shuuWalk.z + mz * speed * dt),
        );
        const resolved = resolveInteriorObstacles(
          proposedX,
          proposedZ,
          0.42,
          this.interiorRig.obstacles,
        );
        this.shuuWalk.x = Math.max(-this.interiorRig.halfW, Math.min(this.interiorRig.halfW, resolved.x));
        this.shuuWalk.z = Math.max(
          this.interiorRig.group.position.z - this.interiorRig.halfD,
          Math.min(this.interiorRig.group.position.z + this.interiorRig.halfD, resolved.z),
        );
        this.shuuWalk.y = 0;
        this.shuuWalk.grounded = true;
        if (speed > 0.1) {
          this.shuuWalk.bodyHeading = Math.atan2(mx, mz);
          this.shuuWalk.walkPhase += dt * 7.2;
        }
        animateBuildingInteriorRig(this.interiorRig, nowSec, dt);
        this.syncShuuWalkVisuals(nowSec);
        this.updateOpenWorldContext(this.shuuWalk.x, this.shuuWalk.z, nowSec);
        const camLerp = 1 - Math.exp(-8.5 * dt);
        this.camTargetX += (this.shuuWalk.x - this.camTargetX) * camLerp;
        this.camTargetZ += (this.shuuWalk.z - this.camTargetZ) * camLerp;
        this.updateActiveCamera(16, dt);
        this.hudEmitAccum += dt;
        if (this.hudEmitAccum >= 0.09) {
          this.hudEmitAccum = 0;
          this.emitHud();
        }
        return;
      }

      if (!this.activeBargain?.active && !this.activeNoticeBoard?.active) {
        const streamedRamps: RampSpec[] = [];
        const streamedIce: IcePatch[] = [];
        for (let i = 0; i < this.streamedTowns.length; i++) {
          const st = this.streamedTowns[i];
          if (st.layout.ramps.length > 0) streamedRamps.push(...st.layout.ramps);
          if (st.layout.icePatches.length > 0) streamedIce.push(...st.layout.icePatches);
        }

        const walkRes = stepShuuWalk(
          this.shuuWalk,
          {
            forward: Math.max(-1, Math.min(1, walkFwd)),
            strafe: Math.max(-1, Math.min(1, walkStrafe)),
            yawDelta,
            pitchDelta,
            sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchInput.boost,
            jump: jumpWanted,
            // Freezing slows the sprint (still faster than walking).
            sprintSpeedMult: this.sprintSpeedMult,
          },
          this.obstacles,
          getOpenWorldTerrainY,
          surfaceNow.onFootpath,
          dt,
          OPEN_WORLD_HALF_EXTENT - 4,
          {
            ramps: streamedRamps,
            snowCells: this.snowCells,
            icePatches: streamedIce,
            truck: this.truck,
            plowAttached: this.plowAttached,
            trailer: this.trailerState,
            ditchRescues: this.ditchRescues,
            waterPonds: this.waterPonds,
            solidCircles: this.collectWalkSolidCircles(),
            onRoad: surfaceNow.onRoad,
            isWinterWeather: WEATHERS[this.weather].isWinterScene,
          },
        );

        if (this.walkWaterToastCooldown > 0) {
          this.walkWaterToastCooldown = Math.max(0, this.walkWaterToastCooldown - dt);
        }
        if (this.walkBumpFxCooldown > 0) {
          this.walkBumpFxCooldown = Math.max(0, this.walkBumpFxCooldown - dt);
        }
        if (walkRes.bumpedCircles.length > 0 && this.shuuWalk.speed > 0.35 && this.walkBumpFxCooldown <= 0) {
          const hit = walkRes.bumpedCircles[0];
          this.walkBumpFxCooldown = 0.45;
          if (hit.kind === 'tree' || hit.kind === 'snowman') {
            this.audio.playTreeHit(false);
            if (WEATHERS[this.weather].isWinterScene) {
              for (let k = 0; k < 4; k++) {
                const ang = (k / 4) * Math.PI * 2;
                this.spawnParticle(
                  hit.x + Math.cos(ang) * 0.45,
                  this.shuuWalk.y + (hit.kind === 'tree' ? 2.1 : 1.0),
                  hit.z + Math.sin(ang) * 0.45,
                  Math.cos(ang) * 1.3,
                  0.9 + Math.random() * 0.8,
                  Math.sin(ang) * 1.3,
                  0.45,
                  0.7,
                  0,
                );
              }
            }
          } else if (hit.kind === 'villager') {
            for (const st of this.streamedTowns) {
              const vIdx = st.villagerStates.findIndex((vs) => vs.id === hit.id);
              if (vIdx >= 0) {
                const vs = st.villagerStates[vIdx];
                vs.facing = Math.atan2(this.shuuWalk.x - vs.x, this.shuuWalk.z - vs.z);
                vs.cheerTimer = 1.6;
                break;
              }
            }
          } else {
            this.audio.playBump(0.22);
          }
        }
        if (walkRes.touchedWaterEdge && this.walkWaterToastCooldown <= 0) {
          this.walkWaterToastCooldown = 2.6;
          this.pickupToast = 'POND WATER — STEP ONTO THE WOODEN DOCK!';
          this.pickupToastTimer = 2.1;
          for (let k = 0; k < 5; k++) {
            const ang = (k / 5) * Math.PI * 2;
            this.spawnParticle(
              this.shuuWalk.x + Math.cos(ang) * 0.24,
              this.shuuWalk.y + 0.14,
              this.shuuWalk.z + Math.sin(ang) * 0.24,
              Math.cos(ang) * 1.4,
              1.3 + Math.random() * 0.8,
              Math.sin(ang) * 1.4,
              0.38,
              0.55,
              2,
            );
          }
        }

        if (walkRes.tookOff) {
          this.audio.playWalkJump();
          // Only spray snow from Shuu's boots when jumping out of actual snow drifts or winter snowfields (never on bare paved roads/docks)
          if (walkRes.inSnow) {
            for (let k = 0; k < 6; k++) {
              const ang = (k / 6) * Math.PI * 2;
              this.spawnParticle(
                this.shuuWalk.x + Math.cos(ang) * 0.22,
                this.shuuWalk.y + 0.12,
                this.shuuWalk.z + Math.sin(ang) * 0.22,
                Math.cos(ang) * 1.4,
                1.1 + Math.random() * 0.9,
                Math.sin(ang) * 1.4,
                0.38,
                0.55,
                0,
              );
            }
          }
        }

        if (walkRes.landed) {
          this.audio.playWalkLand(walkRes.impactVy);
          if (walkRes.inSnow) {
            for (let k = 0; k < 10; k++) {
              const ang = (k / 10) * Math.PI * 2;
              this.spawnParticle(
                this.shuuWalk.x + Math.cos(ang) * 0.28,
                this.shuuWalk.y + 0.12,
                this.shuuWalk.z + Math.sin(ang) * 0.28,
                Math.cos(ang) * (1.8 + Math.random() * 0.9),
                1.4 + Math.random() * 1.2,
                Math.sin(ang) * (1.8 + Math.random() * 0.9),
                0.46,
                0.72,
                0,
              );
            }
          }
        }

        if (walkRes.trampledSnow) {
          this.walkSnowSyncAccum += dt;
          if (walkRes.landed || this.walkSnowSyncAccum >= 0.045) {
            this.walkSnowSyncAccum = 0;
            this.syncSnowToGpu();
          }
          if (Math.random() < 0.45) {
            this.spawnParticle(
              walkRes.snowPuffX + (Math.random() - 0.5) * 0.35,
              this.shuuWalk.y + 0.1,
              walkRes.snowPuffZ + (Math.random() - 0.5) * 0.35,
              (Math.random() - 0.5) * 1.4,
              1.0 + Math.random() * 1.0,
              (Math.random() - 0.5) * 1.4,
              0.4,
              0.56,
              0,
            );
          }
        }

        // Physical interactive prop & obstacle reaction on foot (cones flip, bells ring, snowmen wobble)
        const ux = Math.sin(this.shuuWalk.bodyHeading);
        const uz = Math.cos(this.shuuWalk.bodyHeading);
        this.syncOpenWorldPropsOnFoot(
          this.shuuWalk.x,
          this.shuuWalk.z,
          ux * this.shuuWalk.speed,
          uz * this.shuuWalk.speed,
          this.shuuWalk.speed,
          this.shuuWalk.bodyHeading,
          dt,
        );
      }

      this.syncShuuWalkVisuals(nowSec);
      this.updateOpenWorldContext(this.shuuWalk.x, this.shuuWalk.z, nowSec);
      this.syncTruckVisuals(dt);
      document.body.dataset.playerMode = 'walking';
      document.body.dataset.playerGrounded = this.shuuWalk.grounded ? 'true' : 'false';
      document.body.dataset.playerY = this.shuuWalk.y.toFixed(2);
      document.body.dataset.controlMode = this.controlMode;
      document.body.dataset.insideBuilding = this.interior.active ? 'true' : 'false';
      document.body.dataset.hasFuelCan = this.hasFuelCan ? 'true' : 'false';

      const camLerp = 1 - Math.exp(-8.5 * dt);
      this.camTargetX += (this.shuuWalk.x - this.camTargetX) * camLerp;
      this.camTargetZ += (this.shuuWalk.z - this.camTargetZ) * camLerp;
      this.updateActiveCamera(24, dt);

      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.09) {
        this.hudEmitAccum = 0;
        this.refreshGpsRoute();
        this.emitHud();
      }
      return;
    }

    this.fppHandsRig.root.visible = false;

    // Read continuous keyboard inputs
    const fwd =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const turn =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const kbInput: TruckInput = {
      throttle: fwd,
      steer: turn,
      drift: this.keys.has('Space'),
      boost: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
    };

    // Poll physical gamepad if connected
    const padState = pollGamepadState();
    this.gamepadConnected = Boolean(padState?.connected);
    if (padState) {
      if (padState.hornPressed && !this.prevGamepadHorn) {
        this.triggerHornPulse();
      }
      if (padState.weatherPressed && !this.prevGamepadWeather) {
        this.cycleWeather();
      }
      if (padState.pausePressed && !this.prevGamepadPause) {
        this.setPhase('paused');
      }
      if (padState.shopPressed && !this.prevGamepadShop) {
        this.setPhase('shop');
      }
      if (padState.rotateCamDelta !== 0 && this.prevGamepadCamDelta === 0) {
        this.rotateCamera(padState.rotateCamDelta);
      }
      this.prevGamepadHorn = padState.hornPressed;
      this.prevGamepadWeather = padState.weatherPressed;
      this.prevGamepadPause = padState.pausePressed;
      this.prevGamepadShop = padState.shopPressed;
      this.prevGamepadCamDelta = padState.rotateCamDelta;
    } else {
      this.prevGamepadHorn = false;
      this.prevGamepadWeather = false;
      this.prevGamepadPause = false;
      this.prevGamepadShop = false;
      this.prevGamepadCamDelta = 0;
    }

    // Raycast mouse/trackpad coordinates onto town ground plane ONLY when Cursor mode is active and held
    const wantPointerDrive =
      this.controlMode === 'cursor' && this.pointerDown && this.pointerHasPos;
    let pointerInput: TruckInput | null = null;
    if (wantPointerDrive) {
      // Aim on the ground the truck stands on (open-world hills rise above y = 0).
      _groundPlane.constant =
        this.gameMode === 'openworld' ? -getOpenWorldTerrainY(this.truck.x, this.truck.z) : 0;
      _ndcVec.set(this.pointerNdcX, this.pointerNdcY);
      _raycaster.setFromCamera(_ndcVec, this.activeCamera);
      if (_raycaster.ray.intersectPlane(_groundPlane, _rayHit)) {
        this.pointerWorldX = _rayHit.x;
        this.pointerWorldZ = _rayHit.z;
        const isReverse = this.driveGear === 'reverse';
        const boostWanted = !isReverse && (this.pointerRightDown || kbInput.boost);
        pointerInput = computePointerSteering(
          this.truck.x,
          this.truck.z,
          this.truck.heading,
          this.pointerWorldX,
          this.pointerWorldZ,
          kbInput.drift,
          boostWanted,
          isReverse,
          this.steerSensitivity,
        );

        this.cursorRingGroup.visible = true;
        this.cursorRingGroup.position.set(this.pointerWorldX, 0.09, this.pointerWorldZ);
        const pulseScale = 1 + Math.sin(nowSec * 6.5) * 0.08;
        this.cursorRingGroup.scale.setScalar(pulseScale);
        if (isReverse) {
          this.cursorRingMat.color.setHex(0xc084fc);
        } else if (boostWanted) {
          this.cursorRingMat.color.setHex(0x38bdf8);
        } else if (pointerInput.drift) {
          this.cursorRingMat.color.setHex(0xf97316);
        } else {
          this.cursorRingMat.color.setHex(0xfbbf24);
        }
      } else {
        this.cursorRingGroup.visible = false;
      }
    } else {
      this.cursorRingGroup.visible = false;
    }

    this.input = mergeTruckInputs([kbInput, pointerInput, this.touchInput, padState?.input]);

    // Sim-level hitstop freeze on heavy deep-drift or impact
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.2);
      this.updateActiveCamera(this.camFrustum, dt);
      return;
    }

    // 1. Step Truck Physics with active town or 1680m open-world layout, gears & sensitivity
    const isOw = this.gameMode === 'openworld';
    const owStreamed = isOw ? this.getActiveOpenWorldActors() : null;
    const layout = isOw
      ? owStreamed?.layout ?? getTownLayoutWorldPositioned(this.activeOpenWorldTownId)
      : getTownLayout(this.shift);
    const activeWeather = WEATHERS[this.weather];
    const saltActive = this.gadgetActiveTimer > 0 && this.equippedGadget === 'salt';
    const magnetActive = this.gadgetActiveTimer > 0 && this.equippedGadget === 'magnet';
    const blowerActive = this.gadgetActiveTimer > 0 && this.equippedGadget === 'blower';
    const truckGroundY = isOw ? getOpenWorldTerrainY(this.truck.x, this.truck.z) : 0;

    // Realistic Snow Resistance + Regional Spiked Snow Chains Grip/Drag
    const activePerks = this.getCurrentRegionPerks();
    let snowDragFactor = 1.0;
    this.snowDragActive = false;
    if (!this.plowAttached) {
      let hitSnow = false;
      let hitDeepSnow = false;
      for (let i = 0; i < this.snowCells.length; i++) {
        const sc = this.snowCells[i];
        if (sc.cleared) continue;
        const dx = this.truck.x - sc.x;
        const dz = this.truck.z - sc.z;
        const reach = sc.radius + 1.55;
        if (dx * dx + dz * dz <= reach * reach) {
          hitSnow = true;
          if (sc.isDeep) {
            hitDeepSnow = true;
            break;
          }
        }
      }
      if (hitSnow) {
        snowDragFactor = hitDeepSnow ? 0.34 : 0.44;
        this.snowDragActive = true;
      } else if (isOw && activeWeather.isWinterScene) {
        const owSurf = sampleOpenWorldSurface(this.truck.x, this.truck.z);
        if (!owSurf.onRoad && !owSurf.onFootpath) {
          snowDragFactor = 0.42;
          this.snowDragActive = true;
        }
      }
    }
    if (isOw && activePerks.chainsEquipped && snowDragFactor < 1.0) {
      snowDragFactor = 1.0 - (1.0 - snowDragFactor) * 0.5;
    }
    const combinedSnowAndFuelDrag = snowDragFactor * (isOw ? this.fuelSpeedMult : 1.0);
    const effectiveHazardGrip =
      isOw && activePerks.chainsEquipped
        ? activeWeather.hazardGrip * 1.35
        : activeWeather.hazardGrip;

    const phys = stepTruckPhysics(
      this.truck,
      this.input,
      this.stats,
      this.obstacles,
      dt,
      effectiveHazardGrip,
      layout.ramps,
      layout.shortcutZone,
      saltActive,
      this.steerSensitivity,
      layout.icePatches,
      isOw ? OPEN_WORLD_HALF_EXTENT - 4 : layout.worldRadius,
      this.speedLimitKmh,
      truckGroundY,
      combinedSnowAndFuelDrag,
      isOw && this.fuelPct <= 0,
    );
    document.body.dataset.controlMode = this.controlMode;
    document.body.dataset.insideBuilding = this.interior.active ? 'true' : 'false';
    document.body.dataset.hasFuelCan = this.hasFuelCan ? 'true' : 'false';

    // Circular pond shoreline & countryside forest/rock/signpost barrier for the truck
    if (!this.truck.airborne && this.waterPonds.length > 0) {
      for (let i = 0; i < this.waterPonds.length; i++) {
        const pond = this.waterPonds[i];
        const dx = this.truck.x - pond.x;
        const dz = this.truck.z - pond.z;
        const dist = Math.hypot(dx, dz);
        const minTruckDist = pond.radius + 1.05;
        if (dist < minTruckDist) {
          const nx = dist > 0.001 ? dx / dist : -1;
          const nz = dist > 0.001 ? dz / dist : 0;
          this.truck.x = pond.x + nx * minTruckDist;
          this.truck.z = pond.z + nz * minTruckDist;
          const vn = this.truck.vx * nx + this.truck.vz * nz;
          if (vn < 0) {
            this.truck.vx -= vn * 1.15 * nx;
            this.truck.vz -= vn * 1.15 * nz;
            this.truck.speed = Math.hypot(this.truck.vx, this.truck.vz);
            if (vn < -1.8) {
              this.truck.bumpFlash = 0.65;
              this.audio.playBump(Math.min(1, Math.abs(vn) / 8));
              for (let k = 0; k < 5; k++) {
                this.spawnParticle(
                  pond.x + nx * (pond.radius - 0.15),
                  0.22,
                  pond.z + nz * (pond.radius - 0.15),
                  nx * (1.5 + Math.random() * 1.2) + (Math.random() - 0.5) * 1.4,
                  1.8 + Math.random() * 1.1,
                  nz * (1.5 + Math.random() * 1.2) + (Math.random() - 0.5) * 1.4,
                  0.45,
                  0.7,
                  2,
                );
              }
            }
          }
        }
      }
    }
    if (isOw && !this.truck.airborne && this.openWorldBase?.worldCircles) {
      const circles = this.openWorldBase.worldCircles;
      for (let i = 0; i < circles.length; i++) {
        const c = circles[i];
        const minTruckDist = c.radius + 1.18;
        const dx = this.truck.x - c.x;
        const dz = this.truck.z - c.z;
        if (Math.abs(dx) >= minTruckDist || Math.abs(dz) >= minTruckDist) continue;
        const dist = Math.hypot(dx, dz);
        if (dist < minTruckDist) {
          const nx = dist > 0.001 ? dx / dist : -1;
          const nz = dist > 0.001 ? dz / dist : 0;
          this.truck.x = c.x + nx * minTruckDist;
          this.truck.z = c.z + nz * minTruckDist;
          const vn = this.truck.vx * nx + this.truck.vz * nz;
          if (vn < 0) {
            this.truck.vx -= vn * 1.15 * nx;
            this.truck.vz -= vn * 1.15 * nz;
            this.truck.speed = Math.hypot(this.truck.vx, this.truck.vz);
            if (vn < -1.8) {
              this.truck.bumpFlash = 0.65;
              this.audio.playBump(Math.min(1, Math.abs(vn) / 8));
              this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.18);
            }
          }
        }
      }
    }

    // Step Trailer Kinematics & Highway Ditch Winch Pull in Open World
    if (isOw) {
      if (this.trailerState.unlocked && this.trailerState.hitched) {
        stepTrailerKinematics(
          this.trailerState,
          this.truck.x,
          this.truck.z,
          this.truck.heading,
          this.truck.speed,
          dt,
        );
      }

      if (this.winchAttachedSiteId) {
        const site = this.ditchRescues.find((s) => s.id === this.winchAttachedSiteId) ?? null;
        if (!site || site.rescued) {
          this.winchAttachedSiteId = null;
          this.winchCableMesh.visible = false;
        } else {
          const wRes = stepWinchPull(
            site,
            this.truck.x,
            this.truck.z,
            this.truck.heading,
            this.truck.speed,
            dt,
          );
          const rig = this.ditchRigs.get(site.id);
          if (rig) {
            const sy = getOpenWorldTerrainY(site.x, site.z);
            rig.group.position.set(site.x, sy, site.z);
            rig.carGroup.rotation.z = 0.16 * (1 - site.pullProgressPct / 100);
            rig.carGroup.rotation.x = -0.07 * (1 - site.pullProgressPct / 100);
          }

          if (wRes.snapped) {
            this.winchAttachedSiteId = null;
            this.winchCableMesh.visible = false;
            this.pickupToast = 'WINCH CABLE SLACKED! STAY WITHIN 14m';
            this.pickupToastTimer = 2.0;
          } else if (wRes.completed) {
            this.winchAttachedSiteId = null;
            this.winchCableMesh.visible = false;
            if (rig) {
              rig.beaconGroup.visible = false;
              rig.carGroup.rotation.set(0, 0, 0);
            }
            const reward = Math.round(
              site.rewardCoins *
                getDayNightLighting(this.dayTimeNorm, this.weather, this.manualHeadlights).nightBonusMult,
            );
            this.coins += reward;
            this.score += reward * 12;
            if (this.score > this.bestScore) this.bestScore = this.score;
            this.awardRegionTrust(site.region as OpenWorldRegion, 12);
            this.audio.playMissionComplete();
            this.pickupToast = `DITCH RESCUE COMPLETE! +${reward} COINS (+12 TRUST)`;
            this.pickupToastTimer = 3.0;
            this.persistSave();

            if (
              this.activeContract?.kind === 'ditch_rescue' &&
              this.activeContract.rescueSiteId === site.id
            ) {
              this.completeActiveContract();
            }
          }
        }
      }
    }

    if (this.snowDragActive && Math.abs(this.input.throttle) > 0.1) {
      if (this.truck.speed > 0.8 && Math.random() < 0.45) {
        this.spawnParticle(
          this.truck.x + (Math.random() - 0.5) * 1.4,
          truckGroundY + 0.28,
          this.truck.z + (Math.random() - 0.5) * 1.4,
          (Math.random() - 0.5) * 2.2,
          1.4 + Math.random() * 1.2,
          (Math.random() - 0.5) * 2.2,
          0.38,
          0.8,
          0,
        );
      }
      if (this.snowDragToastCooldown <= 0) {
        this.pickupToast = `Deep snow! Attach the plow${keyHint('T')}`;
        this.pickupToastTimer = 2.0;
        this.snowDragToastCooldown = 4.2;
      }
    }

    if (phys.gearChangedTo !== null) {
      this.audio.playGearShift(phys.gearChangedTo);
    }
    if (phys.bumped) {
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.35 + phys.bumpIntensity * 0.35);
      this.audio.playBump(phys.bumpIntensity);
      this.hitstopTimer = 0.035;
    }
    if (phys.launchedStunt) {
      this.audio.playJumpLaunch();
      this.pickupToast = 'AIR TIME!';
      this.pickupToastTimer = 1.2;
    }

    // 1b. Step Independent Villager AI & Check Collision -> Knockback Fall + Driver Exits & Apologizes
    const hitBlade = getPlowBladeCenter(this.truck, 1.85);
    if (!isOw) {
      const vStep = stepVillagerInteractions(
        this.villagerStates,
        layout.villagers,
        this.apology,
        this.truck.x,
        this.truck.z,
        this.truck.heading,
        this.truck.speed,
        hitBlade.x,
        hitBlade.z,
        dt,
        nowSec,
        {
          roadSegments: layout.roadSegments,
          buildings: layout.buildings,
          worldRadius: layout.worldRadius,
        },
      );
      if (vStep.triggeredApology) {
        this.truck.vx = 0;
        this.truck.vz = 0;
        this.truck.speed = 0;
        this.truck.isDrifting = false;
        this.truck.isBoosting = false;
        this.audio.updateContinuous(false, 0, false, false, 0);
        this.audio.playVillagerBumpNotice();
        this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.32);
        this.hitstopTimer = 0.04;
        document.body.dataset.apology = this.apology.phase;
        this.syncApologyActorVisuals(dt, nowSec);
        this.emitHud();
        return;
      }
    } else {
      this.updateOpenWorldContext(this.truck.x, this.truck.z, nowSec);
      this.syncOpenWorldPropsAndCollision(hitBlade.x, hitBlade.z, dt, nowSec);
    }

    // 2. Magnet pickup attraction & Sweep Interactive Pickups
    if (magnetActive) {
      for (const p of this.pickups) {
        if (p.collected) continue;
        const dx = this.truck.x - p.x;
        const dz = this.truck.z - p.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.4 && d < 13.5) {
          const pull = Math.min(d, 14 * dt);
          p.x += (dx / d) * pull;
          p.z += (dz / d) * pull;
          const mesh = this.pickupMeshes.get(p.id);
          mesh?.position.set(p.x, 0, p.z);
        }
      }
    }

    const pRes = sweepPickups(this.pickups, this.truck.x, this.truck.z);
    if (pRes.collected.length > 0) {
      this.coins += pRes.bonusCoins;
      this.score += pRes.bonusScore;
      if (this.score > this.bestScore) this.bestScore = this.score;
      if (pRes.triggeredFrenzy) {
        this.truck.frenzyTimer = 5.5;
        this.pickupToast = `COCOA FRENZY! +${pRes.bonusCoins} COINS`;
      } else {
        this.pickupToast = `COIN CRATE! +${pRes.bonusCoins} COINS`;
      }
      this.pickupToastTimer = 2.4;
      this.audio.playComboBank();
      for (const item of pRes.collected) {
        for (let k = 0; k < 12; k++) {
          const ang = (k / 12) * Math.PI * 2;
          this.spawnParticle(
            item.x,
            0.9,
            item.z,
            Math.cos(ang) * 4.5,
            3.8 + Math.random() * 2.5,
            Math.sin(ang) * 4.5,
            0.55,
            1.1,
            1,
          );
        }
      }
      this.persistSave();
    }

    // 2b. Step Interactive Knockable Cones, Town Bells & Destructible Trees (classic mode; openworld handles streamed towns)
    if (!isOw) {
      const propRes = stepInteractiveProps(
        this.interactiveProps,
        this.truck.x,
        this.truck.z,
        this.truck.vx,
        this.truck.vz,
        this.truck.speed,
        dt,
      );
      if (propRes.coinsEarned > 0) {
        this.coins += propRes.coinsEarned;
        this.score += propRes.scoreEarned;
        if (this.score > this.bestScore) this.bestScore = this.score;
        if (propRes.conesKnocked > 0) this.audio.playConeKnock();
        if (propRes.bellsRung > 0) this.audio.playBellChime();
        if (propRes.toast) {
          this.pickupToast = propRes.toast;
          this.pickupToastTimer = 1.9;
        }
        for (const ev of propRes.events) {
          for (let k = 0; k < 10; k++) {
            const ang = (k / 10) * Math.PI * 2;
            this.spawnParticle(
              ev.x,
              0.7,
              ev.z,
              Math.cos(ang) * 4.2,
              3.5 + Math.random() * 2.0,
              Math.sin(ang) * 4.2,
              0.45,
              0.9,
              1,
            );
          }
        }
        this.persistSave();
      }
      this.syncInteractivePropMeshes();

      const activeDestructibles = activeWeather.isWinterScene
        ? this.destructibleProps
        : this.destructibleProps.filter((d) => d.kind !== 'snowman');
      const treeBlade = getPlowBladeCenter(this.truck, 1.9);
      const dRes = stepDestructibleProps(
        activeDestructibles,
        this.truck,
        treeBlade.x,
        treeBlade.z,
        dt,
      );
      if (dRes.bentCount > 0 || dRes.brokeCount > 0) {
        this.audio.playTreeHit(dRes.brokeCount > 0);
        this.shakeTrauma = Math.min(1, this.shakeTrauma + (dRes.brokeCount > 0 ? 0.36 : 0.16));
        if (dRes.brokeCount > 0) {
          this.hitstopTimer = 0.03;
        }
        if (dRes.coinsEarned > 0) {
          this.coins += dRes.coinsEarned;
          this.score += dRes.scoreEarned;
          if (this.score > this.bestScore) this.bestScore = this.score;
          this.persistSave();
        }
        if (dRes.toast) {
          this.pickupToast = dRes.toast;
          this.pickupToastTimer = 2.0;
        }
        for (const ev of dRes.events) {
          const count = ev.broken ? 14 : 6;
          for (let k = 0; k < count; k++) {
            const ang = (k / count) * Math.PI * 2;
            this.spawnParticle(
              ev.x + Math.cos(ang) * 0.45,
              ev.kind === 'pine' ? 1.8 : 1.1,
              ev.z + Math.sin(ang) * 0.45,
              Math.cos(ang) * (ev.broken ? 5.5 : 3.2),
              (ev.broken ? 4.4 : 2.6) + Math.random() * 2.2,
              Math.sin(ang) * (ev.broken ? 5.5 : 3.2),
              0.55,
              ev.broken ? 1.15 : 0.85,
              ev.broken ? 1 : 0,
            );
          }
        }
        this.syncDestructibleMeshes();
      }
    }

    // 3. Sweep Snow Cells with Plow Blade (requires Front Snow Cleaner attached) + Gadget Effects
    const levelSpec = getLevelSpec(this.shift);
    const bladeCenter = getPlowBladeCenter(this.truck, 2.05);
    const effectiveRadius = magnetActive ? this.stats.bladeRadius * 1.55 : this.stats.bladeRadius;
    const sweep = this.plowAttached
      ? sweepSnowCells(
          this.snowCells,
          bladeCenter.x,
          bladeCenter.z,
          effectiveRadius,
          this.truck.isDrifting,
          this.combo,
          this.stats,
          levelSpec.coinMult,
        )
      : { newlyCleared: [], deepClearedCount: 0, coinsEarned: 0, scoreEarned: 0 };

    let extraClearedCount = 0;

    if (this.plowAttached && saltActive) {
      const wake = getPlowBladeCenter(this.truck, -0.9);
      const wakeSweep = sweepSnowCells(
        this.snowCells,
        wake.x,
        wake.z,
        this.stats.bladeRadius * 1.15,
        this.truck.isDrifting,
        this.combo,
        this.stats,
        levelSpec.coinMult,
      );
      if (wakeSweep.newlyCleared.length > 0) {
        extraClearedCount += wakeSweep.newlyCleared.length;
        this.coins += wakeSweep.coinsEarned;
        this.score += wakeSweep.scoreEarned;
      }
    }

    if (this.plowAttached && blowerActive) {
      this.blowerSweepAccum += dt;
      if (this.blowerSweepAccum >= 0.16) {
        this.blowerSweepAccum = 0;
        const conePos = getPlowBladeCenter(this.truck, 5.2);
        const coneSweep = sweepSnowCells(
          this.snowCells,
          conePos.x,
          conePos.z,
          3.4,
          this.truck.isDrifting,
          this.combo,
          this.stats,
          levelSpec.coinMult,
        );
        if (coneSweep.newlyCleared.length > 0) {
          extraClearedCount += coneSweep.newlyCleared.length;
          this.coins += coneSweep.coinsEarned;
          this.score += coneSweep.scoreEarned;
        }
        const fx = Math.sin(this.truck.heading);
        const fz = Math.cos(this.truck.heading);
        for (let k = 0; k < 4; k++) {
          this.spawnParticle(
            bladeCenter.x + (Math.random() - 0.5) * 1.5,
            0.7,
            bladeCenter.z + (Math.random() - 0.5) * 1.5,
            fx * (12 + Math.random() * 5) + (Math.random() - 0.5) * 4,
            4.2 + Math.random() * 2.5,
            fz * (12 + Math.random() * 5) + (Math.random() - 0.5) * 4,
            0.55,
            1.1,
            k % 2 === 0 ? 0 : 3,
          );
        }
      }
    }

    if (phys.landedStunt) {
      const stuntSweep = sweepSnowCells(
        this.snowCells,
        this.truck.x,
        this.truck.z,
        this.stats.bladeRadius * 1.75,
        true,
        this.combo,
        this.stats,
        levelSpec.coinMult,
      );
      extraClearedCount += stuntSweep.newlyCleared.length;
      this.coins += 3;
      this.score += 250 + stuntSweep.scoreEarned;
      if (this.score > this.bestScore) this.bestScore = this.score;
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.28);
      this.audio.playSnowPop(this.combo.multiplier, true);
      this.pickupToast = 'AIR STUNT! +3 COINS';
      this.pickupToastTimer = 2.0;
      for (let k = 0; k < 14; k++) {
        const ang = (k / 14) * Math.PI * 2;
        this.spawnParticle(
          this.truck.x + Math.cos(ang) * 1.5,
          0.45,
          this.truck.z + Math.sin(ang) * 1.5,
          Math.cos(ang) * 6.5,
          3.4 + Math.random() * 2.0,
          Math.sin(ang) * 6.5,
          0.5,
          1.1,
          k % 2 === 0 ? 1 : 0,
        );
      }
    }

    const totalNewPlayerCleared = sweep.newlyCleared.length + extraClearedCount;
    if (totalNewPlayerCleared > 0) {
      this.clearedCount += totalNewPlayerCleared;
      this.coins += sweep.coinsEarned;
      this.score += sweep.scoreEarned;
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
      }
      if (this.gameMode === 'survival') {
        this.timeRemaining = Math.min(90, this.timeRemaining + totalNewPlayerCleared * 0.14);
      }

      const fx = Math.sin(this.truck.heading);
      const fz = Math.cos(this.truck.heading);
      const lx = Math.cos(this.truck.heading);
      const lz = -Math.sin(this.truck.heading);

      for (let i = 0; i < Math.min(sweep.newlyCleared.length, 6); i++) {
        const cell = sweep.newlyCleared[i];
        const side = i % 2 === 0 ? 1 : -1;
        const spraySpeed = 3.2 + Math.random() * 4.2 + (this.truck.isDrifting ? 2.5 : 0);
        this.spawnParticle(
          cell.x,
          0.45,
          cell.z,
          lx * side * spraySpeed + fx * 1.5,
          3.4 + Math.random() * 2.8,
          lz * side * spraySpeed + fz * 1.5,
          0.48 + Math.random() * 0.25,
          cell.isDeep ? 1.35 : 0.95,
          cell.isDeep ? 1 : i % 2 === 0 ? 0 : 3,
        );
      }

      if (sweep.newlyCleared.length > 0) {
        this.audio.playSnowPop(this.combo.multiplier, sweep.deepClearedCount > 0);
        if (sweep.deepClearedCount > 0) {
          this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.22);
        }
      }
    }

    let snowAnimDirty = totalNewPlayerCleared > 0 || phys.landedStunt;

    // Advance open-world snow_clear chores & storm_plow Notice Contracts whenever Shuu plows drifts
    if (isOw && totalNewPlayerCleared > 0) {
      for (let i = this.activeChores.length - 1; i >= 0; i--) {
        const c = this.activeChores[i];
        if (c.kind === 'snow_clear') {
          c.snowClearedDone += totalNewPlayerCleared;
          if (c.snowClearedDone >= c.snowClearRequired) {
            this.finishActiveChore(i);
          }
        }
      }
      if (this.activeContract?.kind === 'storm_plow') {
        this.activeContract.snowDone += totalNewPlayerCleared;
        if (this.activeContract.snowDone >= this.activeContract.snowRequired) {
          this.completeActiveContract();
        }
      }
    }

    // 3b. Town Rescue Missions (Classic Modes)
    if (!isOw) {
      if (!this.activeMission) {
      if (this.missionSpawnTimer <= 0) {
        this.missionSeq++;
        const mission = spawnRescueMission(this.missionSeq, this.truck.x, this.truck.z, this.shift);
        this.activeMission = mission;
        this.activeMissionProgressPct = 0;
        this.rescueRig.group.position.set(mission.x, 0, mission.z);
        this.rescueRig.group.rotation.y = mission.facing;
        this.rescueRig.bodyMat.color.setHex(mission.vehicleColor);
        this.rescueRig.group.visible = true;
        this.pickupToast = `RESCUE: ${mission.title.toUpperCase()}!`;
        this.pickupToastTimer = 2.4;
      }
    } else {
      this.rescueRig.hazardMat.emissiveIntensity = 1.2 + Math.abs(Math.sin(nowSec * 7.5)) * 2.2;
      this.rescueRig.beamMat.opacity = 0.14 + Math.sin(nowSec * 4) * 0.08;
      const mRes = evaluateRescueMission(
        this.activeMission,
        this.snowCells,
        this.truck.x,
        this.truck.z,
      );
      this.activeMissionProgressPct = mRes.progressPct;
      if (mRes.autoClearedCells.length > 0) {
        this.clearedCount += mRes.autoClearedCells.length;
        snowAnimDirty = true;
      }
      if (mRes.completed) {
        this.coins += this.activeMission.rewardCoins;
        this.score += this.activeMission.rewardScore;
        if (this.gameMode === 'survival') {
          this.timeRemaining = Math.min(90, this.timeRemaining + 12);
        }
        if (this.score > this.bestScore) this.bestScore = this.score;
        this.missionsCompleted++;
        for (let k = 0; k < 16; k++) {
          const ang = (k / 16) * Math.PI * 2;
          this.spawnParticle(
            this.activeMission.x,
            1.1,
            this.activeMission.z,
            Math.cos(ang) * 5.2,
            4.2 + Math.random() * 2.5,
            Math.sin(ang) * 5.2,
            0.6,
            1.15,
            1,
          );
        }
        this.audio.playMissionComplete();
        this.pickupToast =
          this.gameMode === 'survival'
            ? `RESCUED! +${this.activeMission.rewardCoins} COINS · +12s`
            : `RESCUED! +${this.activeMission.rewardCoins} COINS`;
        this.pickupToastTimer = 2.6;
        this.activeMission = null;
        this.activeMissionProgressPct = 0;
        this.rescueRig.group.visible = false;
        this.missionSpawnTimer = 7.0;
        this.persistSave();
      }
    }
    }

    // 3c. Rival AI Snowplow Truck
    if (this.rivalEnabled) {
      const rivalSpeedScale = 0.94 + Math.min(0.28, this.shift * 0.02);
      const rRes = stepRivalAI(
        this.rival,
        this.snowCells,
        this.obstacles,
        dt,
        rivalSpeedScale,
        layout.worldRadius,
      );
      if (rRes.newlyCleared.length > 0) {
        snowAnimDirty = true;
        const sample = rRes.newlyCleared[0];
        this.spawnParticle(
          sample.x,
          0.45,
          sample.z,
          (Math.random() - 0.5) * 4,
          3.2,
          (Math.random() - 0.5) * 4,
          0.42,
          0.9,
          0,
        );
      }
      this.rivalRig.root.position.set(this.rival.x, 0, this.rival.z);
      this.rivalRig.root.rotation.y = this.rival.heading;
      for (let i = 0; i < this.rivalRig.wheelGroups.length; i++) {
        this.rivalRig.wheelGroups[i].rotation.x = this.rival.wheelSpin;
      }
    }

    // 3d. Endless Survival Waves OR Seasonal Storm Squalls
    if (this.gameMode === 'survival') {
      this.survivalWaveTimer -= dt;
      if (this.survivalWaveTimer <= 0) {
        this.survivalWave++;
        this.survivalWaveTimer = Math.max(5.5, 9.2 - this.survivalWave * 0.35);
        let redusted = 0;
        const wantCount = Math.min(44, 22 + this.survivalWave * 3);
        const startOffset = (this.survivalWave * 13) % Math.max(1, this.snowCells.length);
        for (let step = 0; step < this.snowCells.length && redusted < wantCount; step++) {
          const idx = (startOffset + step * 7) % this.snowCells.length;
          const c = this.snowCells[idx];
          const dSq = (c.x - this.truck.x) ** 2 + (c.z - this.truck.z) ** 2;
          if (c.cleared && dSq > 100) {
            c.cleared = false;
            c.clearAnim = 0;
            c.isDeep = this.survivalWave % 2 === 0;
            this.clearedCount = Math.max(0, this.clearedCount - 1);
            redusted++;
            snowAnimDirty = true;
          }
        }
        // Replenish pickups if few remain during endless survival
        let activePickups = 0;
        for (const p of this.pickups) {
          if (!p.collected) activePickups++;
        }
        if (activePickups < 3) {
          for (let i = 0; i < this.pickups.length; i++) {
            const p = this.pickups[i];
            if (p.collected) {
              p.collected = false;
              const mesh = this.pickupMeshes.get(p.id);
              if (mesh) mesh.visible = true;
            }
          }
        }
        this.pickupToast = `WAVE ${this.survivalWave} STORM!`;
        this.pickupToastTimer = 2.2;
      }
    } else if (levelSpec.hasSnowSqualls) {
      this.squallTimer -= dt;
      if (this.squallTimer <= 0) {
        this.squallTimer = 14;
        let redusted = 0;
        for (let i = 0; i < this.snowCells.length && redusted < 10; i += 17) {
          const c = this.snowCells[i];
          const dSq = (c.x - this.truck.x) ** 2 + (c.z - this.truck.z) ** 2;
          if (c.cleared && dSq > 144) {
            c.cleared = false;
            c.clearAnim = 0;
            c.isDeep = true;
            this.clearedCount = Math.max(0, this.clearedCount - 1);
            redusted++;
            snowAnimDirty = true;
          }
        }
        if (redusted > 0) {
          const debrisUpper = activeWeather.debrisLabel.toUpperCase();
          this.pickupToast = `WIND GUST! FRESH ${debrisUpper} DRIFTS!`;
          this.pickupToastTimer = 2.0;
        }
      }
    }

    // Animate newly cleared snow cells popping out
    for (let i = 0; i < this.snowCells.length; i++) {
      const c = this.snowCells[i];
      if (c.cleared && c.clearAnim < 1) {
        c.clearAnim = Math.min(1, c.clearAnim + dt * 4.5);
        snowAnimDirty = true;
      }
    }
    if (snowAnimDirty) {
      this.syncSnowToGpu();
    }

    // 4. Combo Timer & Banking
    const bankRes = tickComboState(this.combo, this.truck.isDrifting, dt);
    if (bankRes.bankedPoints > 0) {
      this.audio.playComboBank();
      this.persistSave();
    }

    // 4. Drift Tire Tracks & Exhaust Smoke
    if (!this.truck.airborne && (this.truck.isDrifting || this.truck.isBoosting)) {
      this.trackSpawnAccum += dt;
      if (this.trackSpawnAccum >= 0.045) {
        this.trackSpawnAccum = 0;
        const lx = Math.cos(this.truck.heading) * 0.84;
        const lz = -Math.sin(this.truck.heading) * 0.84;
        const bx = -Math.sin(this.truck.heading) * 0.95;
        const bz = -Math.cos(this.truck.heading) * 0.95;
        this.addDriftTrack(this.truck.x + bx + lx, this.truck.z + bz + lz, this.truck.heading);
        this.addDriftTrack(this.truck.x + bx - lx, this.truck.z + bz - lz, this.truck.heading);
        this.syncTracksToGpu();
      }
    }

    if (this.truck.speed > 2 || this.truck.isBoosting) {
      if (Math.random() < (this.truck.isBoosting ? 0.8 : 0.25)) {
        const exX =
          this.truck.x -
          Math.cos(this.truck.heading) * 0.74 -
          Math.sin(this.truck.heading) * 0.25;
        const exZ =
          this.truck.z +
          Math.sin(this.truck.heading) * 0.74 -
          Math.cos(this.truck.heading) * 0.25;
        this.spawnParticle(
          exX,
          2.05 + this.truck.y,
          exZ,
          (Math.random() - 0.5) * 0.8,
          1.4 + Math.random() * 0.9,
          (Math.random() - 0.5) * 0.8,
          0.55,
          this.truck.isBoosting ? 0.9 : 0.55,
          2,
        );
      }
    }

    // 5. Continuous Engine / Snow / Drift Audio
    const speedNorm = Math.min(1, this.truck.speed / this.stats.maxSpeed);
    const snowActivity = totalNewPlayerCleared > 0 ? 1 : 0;
    this.audio.updateContinuous(
      true,
      speedNorm,
      this.truck.isDrifting,
      this.truck.isBoosting,
      snowActivity,
    );

    // 6. Shift Timer & Victory / Time-Up Check (Open-World & Explore run endlessly without timer)
    if (isOw || this.gameMode === 'explore') {
      const explorePct =
        this.totalSnowCount > 0
          ? Math.round((this.clearedCount / this.totalSnowCount) * 100)
          : 0;
      if (explorePct >= 95 && !isOw) {
        for (let i = 0; i < this.snowCells.length; i++) {
          const c = this.snowCells[i];
          const dSq = (c.x - this.truck.x) ** 2 + (c.z - this.truck.z) ** 2;
          if (c.cleared && dSq > 64) {
            c.cleared = false;
            c.clearAnim = 0;
            this.clearedCount = Math.max(0, this.clearedCount - 1);
          }
        }
        this.syncSnowToGpu();
        this.pickupToast = 'TOWN SPARKLING! FRESH DRIFTS!';
        this.pickupToastTimer = 2.4;
      }
    } else {
      this.timeRemaining -= dt;
      const clearedPct =
        this.totalSnowCount > 0
          ? Math.round((this.clearedCount / this.totalSnowCount) * 100)
          : 0;
      const rivalPct =
        this.rivalEnabled && this.totalSnowCount > 0
          ? Math.round((this.rival.clearedCount / this.totalSnowCount) * 100)
          : 0;
      const combinedPct = clearedPct + rivalPct;

      const wonShift =
        this.gameMode !== 'survival' &&
        (this.rivalEnabled
          ? clearedPct >= this.targetPct || combinedPct >= 92
          : clearedPct >= this.targetPct);

      if (wonShift) {
        // Level Complete! Award star-based level-wise coin reward
        const beatRival = this.rivalEnabled && this.clearedCount >= this.rival.clearedCount;
        const prevStars = this.levelStars[this.shift] ?? 0;
        const reward = computeLevelCompletionReward({
          levelId: this.shift,
          clearedPct,
          targetPct: this.targetPct,
          timeRemaining: this.timeRemaining,
          previousStars: prevStars,
          rivalEnabled: this.rivalEnabled,
          beatRival,
          coinBonusMult: this.stats.coinBonusMult,
        });
        this.coins += reward.coinsEarned;
        this.score += reward.coinsEarned * 10;
        this.levelStars[this.shift] = Math.max(prevStars, reward.stars);
        this.lastLevelReward = reward;
        if (this.score > this.bestScore) this.bestScore = this.score;
        this.highestUnlockedLevel = Math.min(
          LEVELS.length,
          Math.max(this.highestUnlockedLevel, this.shift + 1),
        );
        if (!this.completedLevels.includes(this.shift)) {
          this.completedLevels.push(this.shift);
        }
        this.persistSave();
        this.audio.playShiftFanfare(true);
        this.setPhase('victory');
        return;
      }

      if (this.timeRemaining <= 0) {
        this.timeRemaining = 0;
        if (this.score > this.bestScore) this.bestScore = this.score;
        this.persistSave();
        this.audio.playShiftFanfare(false);
        this.setPhase('gameover');
        return;
      }
    }

    // 7. Camera Follow & Trauma Shake
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 1.9);
    const lookAhead = 2.6;
    const desiredX = this.truck.x + Math.sin(this.truck.heading) * lookAhead;
    const desiredZ = this.truck.z + Math.cos(this.truck.heading) * lookAhead;
    const camLerp = 1 - Math.exp(-6.5 * dt);
    this.camTargetX += (desiredX - this.camTargetX) * camLerp;
    this.camTargetZ += (desiredZ - this.camTargetZ) * camLerp;

    const desiredFrustum = 26 + speedNorm * 3.5 + (this.truck.isBoosting ? 1.8 : 0);
    this.camFrustum += (desiredFrustum - this.camFrustum) * (1 - Math.exp(-4 * dt));
    this.updateActiveCamera(this.camFrustum, dt);

    // 8. Sync 3D Truck Mesh Transforms
    this.syncTruckVisuals(dt);

    // 9. Throttle React HUD updates (~10Hz)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.1) {
      this.hudEmitAccum = 0;
      if (isOw) this.refreshGpsRoute();
      this.emitHud();
    }
  }

  private updateActiveCamera(frustumSize: number, dt = 0.016): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const aspect = w / Math.max(1, h);

    // Smooth shortest-angle yaw interpolation across 4 quadrants
    const targetYaw = Math.PI / 4 + this.cameraYawIndex * (Math.PI / 2);
    const yawDiff = Math.atan2(
      Math.sin(targetYaw - this.camYawRad),
      Math.cos(targetYaw - this.camYawRad),
    );
    const yawLerp = 1 - Math.exp(-8 * Math.max(0.016, dt));
    this.camYawRad += yawDiff * yawLerp;

    const shakeAmt = this.shakeTrauma * this.shakeTrauma * 0.55;
    const sx = (Math.random() - 0.5) * shakeAmt;
    const sz = (Math.random() - 0.5) * shakeAmt;

    // Shuu On-Foot Explorer Perspective Cameras (TPP Third-Person or FPP First-Person)
    if (this.phase === 'playing' && this.gameMode === 'openworld' && this.shuuWalk.active) {
      this.activeCamera = this.perspCamera;
      const fx = Math.sin(this.shuuWalk.heading);
      const fz = Math.cos(this.shuuWalk.heading);

      if (this.shuuWalk.pov === 'fpp') {
        const eyeY = this.shuuWalk.y + 1.56;
        const bobY = Math.abs(Math.sin(this.shuuWalk.walkPhase)) * Math.min(1, this.shuuWalk.speed / 4.5) * 0.04;
        const lookDist = 10.5;
        const cosP = Math.cos(this.shuuWalk.pitch);
        const sinP = Math.sin(this.shuuWalk.pitch);
        this.perspCamera.fov = Math.max(58, Math.min(82, 68 + this.zoomOffset * 0.4));
        this.perspCamera.aspect = aspect;
        this.perspCamera.updateProjectionMatrix();
        this.perspCamera.position.set(this.shuuWalk.x + fx * 0.18, eyeY + bobY, this.shuuWalk.z + fz * 0.18);
        this.perspCamera.lookAt(
          this.shuuWalk.x + fx * lookDist * cosP,
          eyeY + lookDist * sinP,
          this.shuuWalk.z + fz * lookDist * cosP,
        );
      } else {
        const dist = this.interior.active
          ? Math.max(2.6, Math.min(4.6, 3.6 + this.zoomOffset * 0.2))
          : Math.max(3.8, Math.min(9.5, 5.4 + this.zoomOffset * 0.3));
        const camHeight = this.interior.active
          ? Math.max(1.85, Math.min(3.55, 2.55 + this.zoomOffset * 0.1 - this.shuuWalk.pitch * 1.1))
          : Math.max(2.0, Math.min(5.5, 2.75 + this.zoomOffset * 0.14 - this.shuuWalk.pitch * 1.4));
        // Follow the ground, not the jump arc: a camera that rises with Shuu makes a standing jump
        // look like nothing happened. Still follow him down when he drops below where he took off.
        if (this.shuuWalk.grounded) {
          this.walkCamGroundY = this.shuuWalk.y;
        }
        const camFollowY = this.shuuWalk.grounded
          ? this.shuuWalk.y
          : Math.min(this.shuuWalk.y, this.walkCamGroundY);
        let desX = this.shuuWalk.x - fx * dist;
        let desY = camFollowY + camHeight;
        let desZ = this.shuuWalk.z - fz * dist;
        if (this.interior.active && this.interiorRig) {
          const oz = this.interiorRig.group.position.z;
          const padW = this.interiorRig.halfW - 0.12;
          const padD = this.interiorRig.halfD - 0.12;
          desX = Math.max(-padW, Math.min(padW, desX));
          desZ = Math.max(oz - padD, Math.min(oz + padD, desZ));
          desY = Math.max(1.25, Math.min(this.interiorRig.wallH - 0.45, desY));
        }
        const chaseLerp = 1 - Math.exp(-16 * Math.max(0.016, dt));
        this.chasePosX += (desX - this.chasePosX) * chaseLerp;
        this.chasePosY += (desY - this.chasePosY) * chaseLerp;
        this.chasePosZ += (desZ - this.chasePosZ) * chaseLerp;
        this.chaseLookX += (this.shuuWalk.x + fx * 2.4 - this.chaseLookX) * chaseLerp;
        this.chaseLookY += (camFollowY + 1.25 - this.chaseLookY) * chaseLerp;
        this.chaseLookZ += (this.shuuWalk.z + fz * 2.4 - this.chaseLookZ) * chaseLerp;

        this.perspCamera.fov = this.interior.active ? 64 : 56;
        this.perspCamera.aspect = aspect;
        this.perspCamera.updateProjectionMatrix();
        this.perspCamera.position.set(this.chasePosX + sx, this.chasePosY, this.chasePosZ + sz);
        this.perspCamera.lookAt(this.chaseLookX, this.chaseLookY, this.chaseLookZ);
      }
      return;
    }

    if (this.phase === 'playing' && (this.cameraPov === 'chase' || this.cameraPov === 'hood')) {
      this.activeCamera = this.perspCamera;
      const fx = Math.sin(this.truck.heading);
      const fz = Math.cos(this.truck.heading);
      const speedNorm = Math.min(1, this.truck.speed / Math.max(1, this.stats.maxSpeed));

      if (this.cameraPov === 'chase' || this.apology.active) {
        const orbitAngle = this.truck.heading + Math.PI + this.cameraYawIndex * (Math.PI / 2);
        const dist = Math.max(5.8, Math.min(16, 8.6 + this.zoomOffset * 0.55));
        const height = Math.max(3.0, Math.min(9, 4.1 + this.zoomOffset * 0.25));
        const desX = this.truck.x + Math.sin(orbitAngle) * dist;
        const desZ = this.truck.z + Math.cos(orbitAngle) * dist;
        const lookBias = this.cameraYawIndex === 0 ? 2.6 : 0.4;
        const desLookX = this.truck.x + fx * lookBias;
        const desLookZ = this.truck.z + fz * lookBias;

        const chaseLerp = 1 - Math.exp(-8.5 * Math.max(0.016, dt));
        this.chasePosX += (desX - this.chasePosX) * chaseLerp;
        this.chasePosY += (height - this.chasePosY) * chaseLerp;
        this.chasePosZ += (desZ - this.chasePosZ) * chaseLerp;
        this.chaseLookX += (desLookX - this.chaseLookX) * chaseLerp;
        this.chaseLookY += (1.25 - this.chaseLookY) * chaseLerp;
        this.chaseLookZ += (desLookZ - this.chaseLookZ) * chaseLerp;

        this.perspCamera.fov = 52 + speedNorm * 6 + (this.truck.isBoosting ? 4 : 0);
      } else {
        // Cab / Plow Blade POV (automatically flips to rear backup view when Reverse gear active)
        const dir = this.driveGear === 'reverse' ? -1 : 1;
        const mountOffset = this.driveGear === 'reverse' ? -1.3 : 0.72;
        const mountHeight = this.driveGear === 'reverse' ? 2.25 : 2.18;
        this.chasePosX = this.truck.x + fx * mountOffset;
        this.chasePosY = mountHeight;
        this.chasePosZ = this.truck.z + fz * mountOffset;
        this.chaseLookX = this.truck.x + fx * 9.5 * dir;
        this.chaseLookY = 0.25;
        this.chaseLookZ = this.truck.z + fz * 9.5 * dir;

        this.perspCamera.fov = Math.max(
          48,
          Math.min(82, 65 + speedNorm * 5 + (this.truck.isBoosting ? 5 : 0) + this.zoomOffset * 0.6),
        );
      }

      this.perspCamera.aspect = aspect;
      this.perspCamera.updateProjectionMatrix();
      this.perspCamera.position.set(this.chasePosX + sx, this.chasePosY, this.chasePosZ + sz);
      this.perspCamera.lookAt(this.chaseLookX, this.chaseLookY, this.chaseLookZ);
      return;
    }

    // Orthographic cameras: Isometric ('iso') or Top-Down ('top')
    this.activeCamera = this.camera;
    const baseFrustum = aspect < 0.85 ? frustumSize * 1.4 : frustumSize;
    const isTopDown = this.phase === 'playing' && this.cameraPov === 'top';
    const effectiveFrustum = Math.max(
      15,
      (isTopDown ? baseFrustum * 1.28 : baseFrustum) + this.zoomOffset,
    );

    this.camera.left = (-effectiveFrustum * aspect) / 2;
    this.camera.right = (effectiveFrustum * aspect) / 2;
    this.camera.top = effectiveFrustum / 2;
    this.camera.bottom = -effectiveFrustum / 2;
    this.camera.updateProjectionMatrix();

    if (isTopDown) {
      // Slight radial offset along active yaw keeps camera orientation aligned cleanly without gimbal flip
      this.camera.position.set(
        this.camTargetX + Math.cos(this.camYawRad) * 0.35 + sx,
        58,
        this.camTargetZ + Math.sin(this.camYawRad) * 0.35 + sz,
      );
      this.camera.lookAt(this.camTargetX, 0, this.camTargetZ);
    } else {
      const orbitDist = 53.74;
      this.camera.position.set(
        this.camTargetX + Math.cos(this.camYawRad) * orbitDist + sx,
        36,
        this.camTargetZ + Math.sin(this.camYawRad) * orbitDist + sz,
      );
      this.camera.lookAt(this.camTargetX, 0.8, this.camTargetZ);
    }
  }

  private syncTruckVisuals(dt: number): void {
    this.truckRig.root.position.set(this.truck.x, this.truck.y, this.truck.z);
    this.truckRig.root.rotation.y = this.truck.heading;

    // Keep contact shadow anchored on terrain during ramp jumps
    this.truckRig.contactShadow.position.y = 0.03 - this.truck.y;
    const shadowScale = Math.max(0.45, 1 - this.truck.y * 0.14);
    this.truckRig.contactShadow.scale.set(shadowScale, 1, shadowScale * 1.35);

    // Suspension body lean during drift, acceleration & mid-air jumps
    const targetRoll = this.truck.isDrifting
      ? -this.input.steer * 0.11 * this.truck.driftFactor
      : -this.input.steer * 0.035;
    const airPitch = this.truck.airborne
      ? Math.max(-0.26, Math.min(0.24, -this.truck.vy * 0.024))
      : 0;
    const targetPitch = -this.input.throttle * 0.035 + airPitch;
    const bodyLerp = 1 - Math.exp(-12 * dt);
    this.truckRig.bodyGroup.rotation.z +=
      (targetRoll - this.truckRig.bodyGroup.rotation.z) * bodyLerp;
    this.truckRig.bodyGroup.rotation.x +=
      (targetPitch - this.truckRig.bodyGroup.rotation.x) * bodyLerp;

    // Bump hit flash tint
    if (this.truck.bumpFlash > 0.05) {
      this.truckRig.cabMat.emissive.setHex(0xffffff);
      this.truckRig.cabMat.emissiveIntensity = this.truck.bumpFlash * 0.55;
    } else {
      this.truckRig.cabMat.emissive.setHex(0x000000);
      this.truckRig.cabMat.emissiveIntensity = 0;
    }

    // Steer front wheels & spin all 4 full wheel assemblies (spokes, lugs, treads & chains)
    this.truckRig.frontLeftPivot.rotation.y = this.truck.steerAngle;
    this.truckRig.frontRightPivot.rotation.y = this.truck.steerAngle;
    for (let i = 0; i < this.truckRig.wheelGroups.length; i++) {
      this.truckRig.wheelGroups[i].rotation.x = this.truck.wheelSpin;
    }

    // Sync hitchable Utility Trailer position & spinning twin axles
    if (this.trailerRig && this.gameMode === 'openworld' && this.trailerState.unlocked && this.trailerState.hitched) {
      const trY = getOpenWorldTerrainY(this.trailerState.x, this.trailerState.z);
      this.trailerRig.root.visible = true;
      this.trailerRig.root.position.set(this.trailerState.x, trY, this.trailerState.z);
      this.trailerRig.root.rotation.y = this.trailerState.heading;
      for (let i = 0; i < this.trailerRig.wheelGroups.length; i++) {
        this.trailerRig.wheelGroups[i].rotation.x = this.trailerState.wheelSpin;
      }
    } else if (this.trailerRig) {
      this.trailerRig.root.visible = false;
    }

    // Sync stretched steel Winch Tow Cable between truck rear shackle & ditch vehicle tow hook
    if (this.winchCableMesh && this.gameMode === 'openworld' && this.winchAttachedSiteId) {
      const site = this.ditchRescues.find((s) => s.id === this.winchAttachedSiteId);
      if (site && !site.rescued) {
        const ax = this.truck.x - Math.sin(this.truck.heading) * 1.65;
        const az = this.truck.z - Math.cos(this.truck.heading) * 1.65;
        const ay = this.truck.y + 0.48;
        const bx = site.x + Math.sin(site.facing) * 1.45;
        const bz = site.z + Math.cos(site.facing) * 1.45;
        const by = getOpenWorldTerrainY(site.x, site.z) + 0.42;
        const segLen = Math.max(0.2, Math.hypot(bx - ax, by - ay, bz - az));
        this.winchCableMesh.visible = true;
        this.winchCableMesh.position.set((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
        this.winchCableMesh.scale.set(1, 1, segLen);
        this.winchCableMesh.lookAt(bx, by, bz);
      } else {
        this.winchCableMesh.visible = false;
      }
    } else if (this.winchCableMesh) {
      this.winchCableMesh.visible = false;
    }
  }

  private syncApologyActorVisuals(_dt: number, nowSec: number): void {
    this.truckRig.doorPivot.rotation.y = this.apology.doorOpen * 1.18;
    if (!this.apology.active) {
      if (!this.shuuWalk.active) {
        this.driverRig.root.visible = false;
      }
      return;
    }

    this.driverRig.root.visible = true;
    this.driverRig.root.position.set(
      this.apology.driverX,
      this.apology.driverY,
      this.apology.driverZ,
    );
    this.driverRig.root.rotation.y = this.apology.driverHeading;

    const stride = this.apology.driverWalkPhase > 0 ? Math.sin(this.apology.driverWalkPhase) * 0.55 : 0;
    this.driverRig.leftLegPivot.rotation.x = stride;
    this.driverRig.rightLegPivot.rotation.x = -stride;
    this.driverRig.leftKneePivot.rotation.x = 0.06;
    this.driverRig.rightKneePivot.rotation.x = 0.06;
    this.driverRig.leftElbowPivot.rotation.x = -0.25;
    this.driverRig.rightElbowPivot.rotation.x = -0.25;
    this.driverRig.bodyGroup.rotation.z = 0;
    this.driverRig.upperTorsoGroup.position.y = 0.86;
    this.driverRig.upperTorsoGroup.rotation.y = 0;
    this.driverRig.headGroup.rotation.y = 0;

    if (this.apology.driverBow > 0.05) {
      // Polite forward bow with hands clasped in apology
      this.driverRig.bodyGroup.rotation.x = this.apology.driverBow * 0.44;
      this.driverRig.bodyGroup.position.y = -this.apology.driverBow * 0.06;
      this.driverRig.leftArmPivot.rotation.x = -0.85 * this.apology.driverBow;
      this.driverRig.rightArmPivot.rotation.x = -0.85 * this.apology.driverBow;
      this.driverRig.leftArmPivot.rotation.z = -0.25 * this.apology.driverBow;
      this.driverRig.rightArmPivot.rotation.z = 0.25 * this.apology.driverBow;
      this.driverRig.headGroup.rotation.x = 0.18 * this.apology.driverBow + Math.sin(nowSec * 9) * 0.08;
    } else if (this.apology.driverWave > 0.05) {
      // Relieved friendly wave
      this.driverRig.bodyGroup.rotation.x = 0;
      this.driverRig.bodyGroup.position.y = Math.abs(Math.sin(nowSec * 7)) * 0.06;
      this.driverRig.rightArmPivot.rotation.x = -2.35 + Math.sin(nowSec * 11) * 0.4;
      this.driverRig.leftArmPivot.rotation.x = 0.1;
      this.driverRig.leftArmPivot.rotation.z = 0;
      this.driverRig.rightArmPivot.rotation.z = 0;
      this.driverRig.headGroup.rotation.x = 0;
    } else {
      // Brisk walk stride
      this.driverRig.bodyGroup.rotation.x = 0;
      this.driverRig.bodyGroup.position.y = this.apology.driverWalkPhase > 0 ? Math.abs(Math.sin(this.apology.driverWalkPhase)) * 0.06 : 0;
      this.driverRig.leftArmPivot.rotation.x = -stride * 0.8;
      this.driverRig.rightArmPivot.rotation.x = stride * 0.8;
      this.driverRig.leftArmPivot.rotation.z = 0;
      this.driverRig.rightArmPivot.rotation.z = 0;
      this.driverRig.headGroup.rotation.x = 0;
    }
  }

  private updateWorldActors(dt: number, nowSec: number): void {
    const layout = getTownLayout(this.shift);

    // 1. Animate Signature Landmark per Town
    if (this.fountainSurgeTimer > 0) {
      this.fountainSurgeTimer = Math.max(0, this.fountainSurgeTimer - dt);
    }
    if (this.landmarkRig) {
      this.animateLandmarkRig(this.landmarkRig, dt, nowSec);
    }

    // 2. Step Villager Autonomous Movement on Title too & Animate Varied Activities
    if (this.phase === 'title') {
      stepVillagerInteractions(
        this.villagerStates,
        layout.villagers,
        this.apology,
        this.truck.x,
        this.truck.z,
        this.truck.heading,
        0,
        this.truck.x,
        this.truck.z,
        dt,
        nowSec,
        {
          roadSegments: layout.roadSegments,
          buildings: layout.buildings,
          worldRadius: layout.worldRadius,
        },
      );
    }

    for (let i = 0; i < layout.villagers.length && i < this.villagerRigs.length; i++) {
      const spec = layout.villagers[i];
      const vState = this.villagerStates[i];
      const rig = this.villagerRigs[i];
      if (!vState) continue;

      const phase = vState.phaseOffset;

      // Animate station props continuously even if villager briefly waves
      if (rig.stationAnimTarget) {
        if (spec.activity === 'cook') {
          const steamKids = rig.stationAnimTarget.children;
          for (let s = 0; s < steamKids.length; s++) {
            const puffCycle = (nowSec * 0.65 + s * 0.33 + phase * 0.2) % 1;
            steamKids[s].position.y = puffCycle * 0.65;
            steamKids[s].position.x = Math.sin(nowSec * 2.2 + s + phase) * 0.09;
            steamKids[s].scale.setScalar(0.65 + Math.sin(puffCycle * Math.PI) * 0.65);
          }
          if (Math.random() < 0.04) {
            this.spawnParticle(
              spec.x + Math.sin(spec.facing) * 1.05,
              0.92,
              spec.z + Math.cos(spec.facing) * 1.05,
              (Math.random() - 0.5) * 0.3,
              0.8 + Math.random() * 0.4,
              (Math.random() - 0.5) * 0.3,
              0.7,
              0.42,
              2,
            );
          }
        } else if (spec.activity === 'fish') {
          const rip = (nowSec * 0.6 + phase * 0.15) % 1;
          rig.stationAnimTarget.scale.setScalar(0.6 + rip * 1.15);
        } else if (spec.activity === 'build') {
          const strike = Math.max(0, Math.sin(nowSec * 6.8 + phase));
          rig.stationAnimTarget.position.y = 0.74 - Math.pow(strike, 6) * 0.025;
        }
      }

      rig.root.position.set(vState.x, vState.y, vState.z);

      const dx = this.truck.x - vState.x;
      const dz = this.truck.z - vState.z;
      const nearTruck =
        this.phase === 'playing' &&
        !this.apology.active &&
        vState.apologyCooldown <= 0 &&
        dx * dx + dz * dz < 6.8 * 6.8;
      const cheering = vState.cheerTimer > 0 || nearTruck;

      if (vState.fallProgress > 0.05) {
        // Knocked backward / tumbled onto ground after truck bump
        rig.root.rotation.y = vState.knockAngle + vState.knockSpin * 0.25;
        rig.bodyGroup.rotation.x = -vState.fallProgress * 1.48;
        rig.bodyGroup.position.y = vState.fallProgress * 0.24;
        rig.leftArmPivot.rotation.x = -2.2 * vState.fallProgress;
        rig.rightArmPivot.rotation.x = -2.2 * vState.fallProgress;
        rig.leftLegPivot.rotation.x = 0.35 * vState.fallProgress;
        rig.rightLegPivot.rotation.x = -0.25 * vState.fallProgress;
        rig.headGroup.rotation.z = Math.sin(nowSec * 12) * 0.14;
      } else if (vState.startledTimer > 0) {
        rig.root.rotation.y = vState.facing;
        rig.bodyGroup.position.y = Math.abs(Math.sin(nowSec * 14)) * 0.2;
        rig.bodyGroup.rotation.x = -0.15;
        rig.leftArmPivot.rotation.x = -2.6;
        rig.rightArmPivot.rotation.x = -2.6;
        rig.leftLegPivot.rotation.x = 0.25;
        rig.rightLegPivot.rotation.x = -0.25;
        rig.headGroup.rotation.z = Math.sin(nowSec * 16) * 0.18;
      } else if (this.apology.active && this.apology.villagerIndex === i) {
        rig.root.rotation.y = vState.facing;
        rig.leftLegPivot.rotation.x = 0;
        rig.rightLegPivot.rotation.x = 0;
        rig.bodyGroup.rotation.x = 0;
        if (this.apology.phase === 'forgiven') {
          rig.bodyGroup.position.y = Math.abs(Math.sin(nowSec * 8)) * 0.1;
          rig.rightArmPivot.rotation.x = -2.35 + Math.sin(nowSec * 10) * 0.35;
          rig.leftArmPivot.rotation.x = -0.3;
        } else {
          rig.bodyGroup.position.y = 0;
          rig.rightArmPivot.rotation.x = -0.45 + Math.sin(nowSec * 4) * 0.15;
          rig.leftArmPivot.rotation.x = -0.3;
        }
        rig.headGroup.rotation.z = Math.sin(nowSec * 5) * 0.08;
      } else if (vState.isMoving) {
        // Independent random pathway walking stride with unique pace & arm swing
        rig.root.rotation.y = vState.facing;
        const freq = 4.6 + vState.walkSpeed * 1.45;
        const stride = Math.sin(nowSec * freq + phase) * 0.52;
        rig.leftLegPivot.rotation.x = stride;
        rig.rightLegPivot.rotation.x = -stride;
        rig.leftArmPivot.rotation.x = -stride * 0.78;
        rig.rightArmPivot.rotation.x = stride * 0.78;
        rig.rightArmPivot.rotation.z = 0;
        rig.bodyGroup.position.y = Math.abs(Math.sin(nowSec * freq + phase)) * 0.055;
        rig.bodyGroup.rotation.x = 0.04;
        rig.headGroup.rotation.z = Math.sin(nowSec * 2.1 + phase) * 0.06;
        rig.headGroup.rotation.x = 0;
      } else if (cheering) {
        rig.leftLegPivot.rotation.x = 0;
        rig.rightLegPivot.rotation.x = 0;
        rig.root.rotation.y = Math.atan2(dx, dz);
        rig.bodyGroup.position.y = Math.abs(Math.sin(nowSec * 8.5 + phase)) * 0.16;
        rig.bodyGroup.rotation.x = 0;
        rig.leftArmPivot.rotation.x = -2.45 + Math.sin(nowSec * 11 + phase) * 0.45;
        rig.rightArmPivot.rotation.x = -2.45 - Math.sin(nowSec * 11 + phase) * 0.45;
        rig.rightArmPivot.rotation.z = 0;
        rig.headGroup.rotation.z = Math.sin(nowSec * 6 + phase) * 0.12;
      } else if (spec.activity === 'cook') {
        // Stirring cauldron pot over glowing hearth embers
        rig.root.rotation.y = vState.facing;
        rig.leftLegPivot.rotation.x = 0;
        rig.rightLegPivot.rotation.x = 0;
        rig.bodyGroup.position.y = Math.sin(nowSec * 3.0 + phase) * 0.02;
        rig.bodyGroup.rotation.x = 0.12;
        rig.rightArmPivot.rotation.x = -0.82 + Math.sin(nowSec * 4.4 + phase) * 0.18;
        rig.rightArmPivot.rotation.z = Math.cos(nowSec * 4.4 + phase) * 0.24;
        rig.leftArmPivot.rotation.x = -0.35 + Math.sin(nowSec * 2.2 + phase) * 0.08;
        rig.headGroup.rotation.x = 0.12;
        rig.headGroup.rotation.z = Math.sin(nowSec * 1.9 + phase) * 0.06;
      } else if (spec.activity === 'fish') {
        // Holding fishing rod over water + periodic tug bite
        const bite = Math.max(0, Math.sin(nowSec * 0.9 + phase) - 0.85) * 6.5;
        rig.root.rotation.y = vState.facing;
        rig.leftLegPivot.rotation.x = 0;
        rig.rightLegPivot.rotation.x = 0;
        rig.bodyGroup.position.y = 0;
        rig.bodyGroup.rotation.x = -bite * 0.14;
        rig.rightArmPivot.rotation.x = -0.58 - bite * 0.48 + Math.sin(nowSec * 2.2 + phase) * 0.06;
        rig.rightArmPivot.rotation.z = 0;
        rig.leftArmPivot.rotation.x = -0.25 + Math.sin(nowSec * 1.6 + phase) * 0.06;
        rig.headGroup.rotation.x = 0.08 - bite * 0.12;
        rig.headGroup.rotation.z = 0;
      } else if (spec.activity === 'build') {
        // Rhythmic carpentry hammering on workbench
        const hammer = Math.sin(nowSec * 6.8 + phase);
        rig.root.rotation.y = vState.facing;
        rig.leftLegPivot.rotation.x = 0;
        rig.rightLegPivot.rotation.x = 0;
        rig.bodyGroup.position.y = Math.max(0, -hammer) * 0.03;
        rig.bodyGroup.rotation.x = 0.14 + Math.max(0, hammer) * 0.08;
        rig.rightArmPivot.rotation.x = -0.95 - hammer * 0.72;
        rig.rightArmPivot.rotation.z = 0.08;
        rig.leftArmPivot.rotation.x = -0.62;
        rig.headGroup.rotation.x = 0.18;
        rig.headGroup.rotation.z = 0;
      } else if (spec.activity === 'shovel') {
        const scoop = Math.sin(nowSec * 3.1 + phase);
        rig.root.rotation.y = vState.facing;
        rig.leftLegPivot.rotation.x = 0;
        rig.rightLegPivot.rotation.x = 0;
        rig.bodyGroup.position.y = 0;
        rig.bodyGroup.rotation.x = Math.max(0, scoop) * 0.18;
        rig.rightArmPivot.rotation.x = -0.65 + scoop * 0.55;
        rig.rightArmPivot.rotation.z = 0;
        rig.leftArmPivot.rotation.x = -0.45 + scoop * 0.35;
        rig.headGroup.rotation.z = 0;
      } else if (spec.activity === 'cocoa') {
        const sip = Math.max(0, Math.sin(nowSec * 1.4 + phase));
        rig.root.rotation.y = vState.facing;
        rig.leftLegPivot.rotation.x = 0;
        rig.rightLegPivot.rotation.x = 0;
        rig.bodyGroup.position.y = 0;
        rig.bodyGroup.rotation.x = 0;
        rig.rightArmPivot.rotation.x = -0.75 - sip * 0.55;
        rig.rightArmPivot.rotation.z = 0;
        rig.leftArmPivot.rotation.x = Math.sin(nowSec * 2 + phase) * 0.12;
        rig.headGroup.rotation.x = -sip * 0.12;
      } else {
        // Wave or relaxed idle pause while looking around the town
        rig.root.rotation.y = vState.facing;
        rig.leftLegPivot.rotation.x = 0;
        rig.rightLegPivot.rotation.x = 0;
        rig.bodyGroup.position.y = Math.sin(nowSec * 2.2 + phase) * 0.025;
        rig.bodyGroup.rotation.x = 0;
        rig.rightArmPivot.rotation.z = 0;
        rig.rightArmPivot.rotation.x =
          spec.activity === 'wave'
            ? -2.2 + Math.sin(nowSec * 5.2 + phase) * 0.4
            : Math.sin(nowSec * 1.4 + phase) * 0.1;
        rig.leftArmPivot.rotation.x = Math.cos(nowSec * 1.4 + phase) * 0.08;
        rig.headGroup.rotation.z = Math.sin(nowSec * 1.8 + phase) * 0.12;
        rig.headGroup.rotation.x = Math.cos(nowSec * 1.3 + phase) * 0.06;
      }
    }
  }

  private syncInteractivePropMeshes(): void {
    for (let i = 0; i < this.interactiveProps.length; i++) {
      const p = this.interactiveProps[i];
      if (p.kind === 'cone') {
        const mesh = this.coneMeshes.get(p.id);
        if (mesh) {
          mesh.position.set(p.x, p.y, p.z);
          mesh.rotation.set(p.rotX, 0, p.rotZ);
        }
      } else if (p.kind === 'bell') {
        const rig = this.bellRigs.get(p.id);
        if (rig) {
          rig.bellPivot.rotation.z = Math.sin(p.swingPhase) * p.swingAmp;
        }
      }
    }
  }

  private syncDestructibleMeshes(): void {
    for (let i = 0; i < this.destructibleProps.length; i++) {
      const item = this.destructibleProps[i];
      const rig = this.destructibleRigs.get(item.id);
      if (!rig) continue;

      const s = item.scale * item.regrowScale;
      rig.root.scale.setScalar(s);

      // Convert world impact direction into rig.root local space
      const rotY = rig.root.rotation.y;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      const lx = item.bendDirX * cosR - item.bendDirZ * sinR;
      const lz = item.bendDirX * sinR + item.bendDirZ * cosR;

      if (item.broken) {
        // Snap and topple 86 degrees in the impact direction
        const eased = 1 - Math.pow(1 - item.fallProgress, 2.2);
        const fallAngle = eased * 1.48;
        _tiltAxis.set(lz, 0, -lx).normalize();
        rig.pivot.quaternion.setFromAxisAngle(_tiltAxis, fallAngle);
        rig.hpBarGroup.visible = false;
      } else {
        // Elastic bend oscillation on non-fatal hits
        if (Math.abs(item.bendAngle) > 0.001) {
          _tiltAxis.set(lz, 0, -lx).normalize();
          rig.pivot.quaternion.setFromAxisAngle(_tiltAxis, item.bendAngle);
        } else {
          rig.pivot.quaternion.identity();
        }

        // Show crisp life level bar above tree/snowman when damaged
        const damaged = item.hp < item.maxHp;
        rig.hpBarGroup.visible = damaged;
        if (damaged) {
          const ratio = Math.max(0.02, item.hp / Math.max(1, item.maxHp));
          rig.hpFillMesh.scale.x = ratio;
          rig.hpFillMat.color.setHex(
            ratio > 0.55 ? 0x22c55e : ratio > 0.28 ? 0xf59e0b : 0xef4444,
          );
          _invQuat.copy(rig.root.quaternion).invert();
          rig.hpBarGroup.quaternion.copy(_invQuat).multiply(this.activeCamera.quaternion);
        }
      }
    }
  }

  private updateParticles(dt: number): void {
    let anyAlive = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      if (this.pLife[i] <= 0) {
        _dummy.position.set(0, -20, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.particleInstanced.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      anyAlive = true;
      this.pLife[i] -= dt;
      const isExhaust = this.pKind[i] === 2;
      if (!isExhaust) {
        this.pvy[i] -= 11.5 * dt; // Gravity on flying snow chunks
      }
      this.px[i] += this.pvx[i] * dt;
      this.py[i] += this.pvy[i] * dt;
      this.pz[i] += this.pvz[i] * dt;

      const t = Math.max(0, this.pLife[i] / this.pMaxLife[i]);
      const s = this.pScale[i] * (isExhaust ? 1.4 - t * 0.6 : t);

      _dummy.position.set(this.px[i], Math.max(0.08, this.py[i]), this.pz[i]);
      _dummy.rotation.set(i + t * 4, t * 3, 0);
      _dummy.scale.setScalar(Math.max(0.01, s));
      _dummy.updateMatrix();
      this.particleInstanced.setMatrixAt(i, _dummy.matrix);

      if (this.pKind[i] === 1) {
        this.particleInstanced.setColorAt(i, _particleGold);
      } else if (isExhaust) {
        this.particleInstanced.setColorAt(i, _particleExhaust);
      } else if (this.pKind[i] === 3) {
        this.particleInstanced.setColorAt(i, _particleDebrisB);
      } else {
        this.particleInstanced.setColorAt(i, _particleDebrisA);
      }
    }

    if (anyAlive || this.phase === 'playing') {
      this.particleInstanced.instanceMatrix.needsUpdate = true;
      if (this.particleInstanced.instanceColor) {
        this.particleInstanced.instanceColor.needsUpdate = true;
      }
    }
  }

  private animateLandmarkRig(rig: TownLandmarkRig, dt: number, nowSec: number): void {
    if (rig.kind === 'fountain' && rig.fountain) {
      const f = rig.fountain;
      const surge = this.fountainSurgeTimer > 0 ? 1 + Math.sin(nowSec * 12) * 0.14 + 0.85 : 1;
      const colScaleY = (0.9 + Math.sin(nowSec * 7.2) * 0.14) * surge;
      f.waterColumn.scale.set(1 + (surge - 1) * 0.35, colScaleY, 1 + (surge - 1) * 0.35);
      f.waterColumn.position.y = 2.85 + colScaleY * 0.52;

      const ripT = (nowSec * 0.85) % 1;
      f.rippleRing.scale.setScalar(0.55 + ripT * 1.65);

      const drops = f.droplets;
      for (let i = 0; i < drops.length; i++) {
        const half = i < 8;
        const phase = (nowSec * (half ? 1.35 : 1.05) + (i % 8) / 8) % 1;
        const ang = ((i % 8) / 8) * Math.PI * 2 + (half ? 0 : 0.38);
        if (half) {
          const r = 0.15 + phase * 0.72;
          const y = 2.86 + Math.sin(phase * Math.PI) * (0.65 * surge) - phase * 1.04;
          drops[i].position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
        } else {
          const r = 0.92 + phase * 0.74;
          const y = 1.88 + Math.sin(phase * Math.PI) * 0.28 - phase * 1.26;
          drops[i].position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
        }
      }
    } else if (rig.kind === 'lighthouse' && rig.spinTarget) {
      rig.spinTarget.rotation.y += dt * 1.45;
    } else if (rig.kind === 'windmill' && rig.spinTarget) {
      rig.spinTarget.rotation.z += dt * 1.25;
    } else if (rig.kind === 'canal' && rig.spinTarget) {
      rig.spinTarget.position.z = 15 + Math.sin(nowSec * 0.45) * 6.5;
      rig.spinTarget.rotation.z = Math.sin(nowSec * 2.2) * 0.04;
    } else if (rig.kind === 'hotsprings' && rig.steamOrbs) {
      const orbs = rig.steamOrbs;
      for (let i = 0; i < orbs.length; i++) {
        const p = (nowSec * 0.42 + i / orbs.length) % 1;
        orbs[i].position.y = 0.4 + p * 3.1;
        orbs[i].scale.setScalar(0.55 + Math.sin(p * Math.PI) * 0.85);
      }
    } else if (rig.kind === 'sawmill' && rig.spinTarget) {
      rig.spinTarget.rotation.x += dt * 2.6;
    } else if (rig.kind === 'observatory' && rig.spinTarget) {
      rig.spinTarget.rotation.y += dt * 0.42;
    }
  }

  private syncShuuWalkVisuals(nowSec: number): void {
    this.driverRig.root.position.set(this.shuuWalk.x, this.shuuWalk.y, this.shuuWalk.z);
    // Rotate Shuu's actual body toward movement travel direction (so A/D/S physically turn him)
    this.driverRig.root.rotation.y = this.shuuWalk.bodyHeading;
    this.driverRig.root.visible = this.shuuWalk.pov === 'tpp';
    this.fppHandsRig.root.visible = this.shuuWalk.pov === 'fpp';

    const airborne = !this.shuuWalk.grounded;
    const moveNorm = Math.min(1, this.shuuWalk.speed / 4.2);
    const stride = airborne ? 0 : Math.sin(this.shuuWalk.walkPhase) * 0.68 * moveNorm;

    if (airborne) {
      const jumpArc = Math.max(-1, Math.min(1, this.shuuWalk.vy / 7.5));
      this.driverRig.leftLegPivot.rotation.x = -0.34 - Math.max(0, jumpArc) * 0.28;
      this.driverRig.rightLegPivot.rotation.x = 0.22 - Math.max(0, jumpArc) * 0.16;
      this.driverRig.leftKneePivot.rotation.x = 0.58 + Math.max(0, jumpArc) * 0.28;
      this.driverRig.rightKneePivot.rotation.x = 0.34 + Math.max(0, jumpArc) * 0.22;
      this.driverRig.bodyGroup.rotation.z = this.shuuWalk.turnLean * 0.45;
      this.driverRig.bodyGroup.rotation.x = this.shuuWalk.forwardLean * 0.5 - jumpArc * 0.08;
      this.driverRig.bodyGroup.position.y = 0;
    } else {
      this.driverRig.leftLegPivot.rotation.x = stride;
      this.driverRig.rightLegPivot.rotation.x = -stride;
      this.driverRig.leftKneePivot.rotation.x = Math.max(0, -stride * 1.15) * moveNorm + 0.06;
      this.driverRig.rightKneePivot.rotation.x = Math.max(0, stride * 1.15) * moveNorm + 0.06;

      // Banking into turns + forward sprint lean + torso counter-twist + idle chest breath
      this.driverRig.bodyGroup.rotation.z = this.shuuWalk.turnLean;
      this.driverRig.bodyGroup.rotation.x = this.shuuWalk.forwardLean;
      this.driverRig.bodyGroup.position.y =
        Math.abs(Math.sin(this.shuuWalk.walkPhase)) * 0.055 * moveNorm;
    }

    const breatheY =
      !airborne && moveNorm < 0.12 ? Math.sin(this.shuuWalk.idleTime * 2.1) * 0.015 : 0;
    this.driverRig.upperTorsoGroup.position.y = 0.86 + breatheY;
    this.driverRig.upperTorsoGroup.rotation.y =
      !airborne && moveNorm > 0.05
        ? -Math.sin(this.shuuWalk.walkPhase) * 0.13 * moveNorm
        : Math.sin(this.shuuWalk.idleTime * 0.9) * 0.04;
    this.driverRig.headGroup.rotation.y = -this.driverRig.upperTorsoGroup.rotation.y * 0.55;

    if (this.shuuWalk.carryingCargo) {
      this.driverRig.leftArmPivot.rotation.x = -0.78;
      this.driverRig.rightArmPivot.rotation.x = -0.78;
      this.driverRig.leftElbowPivot.rotation.x = -0.82;
      this.driverRig.rightElbowPivot.rotation.x = -0.82;
      this.driverRig.leftArmPivot.rotation.z = -0.18;
      this.driverRig.rightArmPivot.rotation.z = 0.18;
    } else if (airborne) {
      this.driverRig.leftArmPivot.rotation.x = -0.48;
      this.driverRig.rightArmPivot.rotation.x = -0.34;
      this.driverRig.leftElbowPivot.rotation.x = -0.68;
      this.driverRig.rightElbowPivot.rotation.x = -0.68;
      this.driverRig.leftArmPivot.rotation.z = 0.28;
      this.driverRig.rightArmPivot.rotation.z = -0.28;
    } else {
      this.driverRig.leftArmPivot.rotation.x = -stride * 0.78;
      this.driverRig.rightArmPivot.rotation.x = stride * 0.78;
      this.driverRig.leftElbowPivot.rotation.x = -0.32 - Math.max(0, stride) * 0.45 * moveNorm;
      this.driverRig.rightElbowPivot.rotation.x = -0.32 - Math.max(0, -stride) * 0.45 * moveNorm;
      this.driverRig.leftArmPivot.rotation.z = 0.04;
      this.driverRig.rightArmPivot.rotation.z = -0.04;
    }

    if (this.shuuWalk.pov === 'fpp') {
      this.fppHandsRig.armsGroup.position.set(
        airborne ? 0 : Math.cos(this.shuuWalk.walkPhase * 0.5) * 0.015 * moveNorm,
        airborne
          ? Math.max(-0.04, Math.min(0.05, -this.shuuWalk.vy * 0.006))
          : -Math.abs(Math.sin(this.shuuWalk.walkPhase)) * 0.022 * moveNorm,
        0,
      );
      this.fppHandsRig.armsGroup.rotation.x =
        Math.sin(nowSec * 2.2) * 0.015 + (this.shuuWalk.carryingCargo ? 0.08 : 0);
      this.fppHandsRig.cargoGroceries.visible =
        this.shuuWalk.carryingCargo === 'groceries';
      this.fppHandsRig.cargoFirewood.visible =
        this.shuuWalk.carryingCargo === 'firewood';
      this.fppHandsRig.cargoParcel.visible =
        this.shuuWalk.carryingCargo === 'parcel';
    }
  }

  private syncOpenWorldApologyVillagerVisuals(nowSec: number): void {
    if (this.apologyTownId === null) return;
    const st = this.streamedTowns.find((t) => t.townId === this.apologyTownId);
    if (!st) return;
    const vState = st.villagerStates[this.apology.villagerIndex];
    const rig = st.villagerRigs[this.apology.villagerIndex];
    if (!vState || !rig) return;

    rig.root.position.set(vState.x, vState.y, vState.z);
    if (vState.fallProgress > 0.05) {
      rig.root.rotation.y = vState.knockAngle + vState.knockSpin * 0.25;
      rig.bodyGroup.rotation.x = -vState.fallProgress * 1.48;
      rig.bodyGroup.position.y = vState.fallProgress * 0.24;
      rig.leftArmPivot.rotation.x = -2.2 * vState.fallProgress;
      rig.rightArmPivot.rotation.x = -2.2 * vState.fallProgress;
      rig.headGroup.rotation.z = Math.sin(nowSec * 12) * 0.14;
    } else {
      rig.root.rotation.y = vState.facing;
      rig.leftLegPivot.rotation.x = 0;
      rig.rightLegPivot.rotation.x = 0;
      rig.bodyGroup.rotation.x = 0;
      if (this.apology.phase === 'forgiven') {
        rig.bodyGroup.position.y = Math.abs(Math.sin(nowSec * 8)) * 0.1;
        rig.rightArmPivot.rotation.x = -2.35 + Math.sin(nowSec * 10) * 0.35;
        rig.leftArmPivot.rotation.x = -0.3;
      } else {
        rig.bodyGroup.position.y = 0;
        rig.rightArmPivot.rotation.x = -0.45 + Math.sin(nowSec * 4) * 0.15;
        rig.leftArmPivot.rotation.x = -0.3;
      }
      rig.headGroup.rotation.z = Math.sin(nowSec * 5) * 0.08;
    }
  }

  private updateOpenWorldActors(dt: number, nowSec: number): void {
    const px = this.shuuWalk.active ? this.shuuWalk.x : this.truck.x;
    const pz = this.shuuWalk.active ? this.shuuWalk.z : this.truck.z;

    for (const st of this.streamedTowns) {
      const ripplePulse = 1 + Math.sin(nowSec * 1.8 + st.townId) * 0.018;
      st.shortcutRig.ring.scale.set(ripplePulse, 1, ripplePulse);
      if (st.landmarkRig) {
        this.animateLandmarkRig(st.landmarkRig, dt, nowSec);
      }
      // Smoothly swing doors open when Shuu walks near buildings or garage bay
      for (const door of st.buildingDoors) {
        if (!door.doorPivot) continue;
        const dist = Math.hypot(px - door.worldX, pz - door.worldZ);
        const targetOpen = dist <= 4.6 ? 1 : 0;
        door.openAmount += (targetOpen - door.openAmount) * (1 - Math.exp(-7.5 * dt));
        if (door.kind === 'garage') {
          door.doorPivot.rotation.x = -door.openAmount * 1.45;
        } else {
          door.doorPivot.rotation.y = door.openAmount * 1.38;
        }
      }

      const activeSpeedForBump =
        this.phase === 'playing' && !this.shuuWalk.active ? this.truck.speed : 0;
      const bladePt = getPlowBladeCenter(this.truck, 1.85);
      const vStep = stepVillagerInteractions(
        st.villagerStates,
        st.layout.villagers,
        this.apology,
        this.truck.x,
        this.truck.z,
        this.truck.heading,
        activeSpeedForBump,
        bladePt.x,
        bladePt.z,
        dt,
        nowSec,
        {
          roadSegments: st.layout.roadSegments,
          buildings: st.layout.buildings,
          worldRadius: st.layout.worldRadius,
          centerX: st.spec.worldX,
          centerZ: st.spec.worldZ,
        },
      );
      if (vStep.triggeredApology) {
        this.apologyVillagers = st.villagerStates;
        this.apologyTownId = st.townId;
        this.truck.vx = 0;
        this.truck.vz = 0;
        this.truck.speed = 0;
        this.truck.isDrifting = false;
        this.truck.isBoosting = false;
        this.audio.updateContinuous(false, 0, false, false, 0);
        this.audio.playVillagerBumpNotice();
        this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.32);
        this.hitstopTimer = 0.04;
        document.body.dataset.apology = this.apology.phase;
        this.syncApologyActorVisuals(dt, nowSec);
        this.emitHud();
      }

      for (let i = 0; i < st.layout.villagers.length && i < st.villagerRigs.length; i++) {
        const spec = st.layout.villagers[i];
        const vState = st.villagerStates[i];
        const rig = st.villagerRigs[i];
        if (!vState) continue;
        const phase = vState.phaseOffset;

        rig.root.position.set(vState.x, vState.y, vState.z);
        const dx = px - vState.x;
        const dz = pz - vState.z;
        const nearPlayer = this.phase === 'playing' && dx * dx + dz * dz < 6.4 * 6.4;

        if (vState.fallProgress > 0.05) {
          rig.root.rotation.y = vState.knockAngle + vState.knockSpin * 0.25;
          rig.bodyGroup.rotation.x = -vState.fallProgress * 1.48;
          rig.bodyGroup.position.y = vState.fallProgress * 0.24;
        } else if (vState.isMoving) {
          rig.root.rotation.y = vState.facing;
          const freq = 4.6 + vState.walkSpeed * 1.45;
          const stride = Math.sin(nowSec * freq + phase) * 0.52;
          rig.leftLegPivot.rotation.x = stride;
          rig.rightLegPivot.rotation.x = -stride;
          rig.leftArmPivot.rotation.x = -stride * 0.78;
          rig.rightArmPivot.rotation.x = stride * 0.78;
          rig.bodyGroup.position.y = Math.abs(Math.sin(nowSec * freq + phase)) * 0.055;
          rig.bodyGroup.rotation.x = 0.04;
        } else if (nearPlayer) {
          rig.root.rotation.y = Math.atan2(dx, dz);
          rig.leftLegPivot.rotation.x = 0;
          rig.rightLegPivot.rotation.x = 0;
          rig.bodyGroup.rotation.x = 0;
          rig.bodyGroup.position.y = 0;
          rig.rightArmPivot.rotation.x = -1.9 + Math.sin(nowSec * 6.5 + phase) * 0.28;
          rig.leftArmPivot.rotation.x = Math.sin(nowSec * 2 + phase) * 0.1;
        } else {
          rig.root.rotation.y = vState.facing;
          rig.leftLegPivot.rotation.x = 0;
          rig.rightLegPivot.rotation.x = 0;
          rig.bodyGroup.rotation.x = 0;
          rig.bodyGroup.position.y = Math.sin(nowSec * 2.1 + phase) * 0.025;
          rig.rightArmPivot.rotation.x =
            spec.activity === 'cook'
              ? -0.82 + Math.sin(nowSec * 4.4 + phase) * 0.18
              : spec.activity === 'build'
                ? -0.95 - Math.sin(nowSec * 6.8 + phase) * 0.65
                : spec.activity === 'fish'
                  ? -0.58 + Math.sin(nowSec * 2.2 + phase) * 0.06
                  : Math.sin(nowSec * 1.4 + phase) * 0.1;
          rig.leftArmPivot.rotation.x = Math.cos(nowSec * 1.4 + phase) * 0.08;
        }
      }
    }
  }

  private updateOpenWorldContext(px: number, pz: number, nowSec: number): void {
    if (this.interior.active && this.interiorRig) {
      let bestStation: InteriorStation | null = null;
      let bestDist = Infinity;
      for (const st of this.interiorRig.stations) {
        const d = Math.hypot(px - st.x, pz - st.z);
        if (d <= st.radius && d < bestDist) {
          bestDist = d;
          bestStation = st;
        }
      }
      this.nearbyStationRef = bestStation;
      this.nearbyDoorRef = null;
      this.nearbyVillagerRef = null;
      this.nearbyNoticeBoardTownId = null;
      this.nearbySignpostText = null;
      this.nearbyPrompt = bestStation
        ? {
            kind: bestStation.kind,
            label: bestStation.label,
            sublabel: bestStation.sublabel,
            actionHint: 'E',
          }
        : null;
      return;
    }

    this.nearbyStationRef = null;
    const sample = sampleOpenWorldSurface(px, pz);
    this.openWorldLocationLabel = sample.roadLabel;
    this.openWorldOnFootpath = sample.onFootpath;

    if (sample.insideTown && !this.discoveredTowns.includes(sample.nearestTown.id)) {
      this.discoveredTowns.push(sample.nearestTown.id);
      this.coins += 10;
      this.pickupToast = `DISCOVERED ${sample.nearestTown.name.toUpperCase()}! +10 COINS`;
      this.pickupToastTimer = 2.8;
      this.audio.playComboBank();
      this.persistSave();
    }

    if (sample.nearestTown.id !== this.activeOpenWorldTownId) {
      this.activeOpenWorldTownId = sample.nearestTown.id;
      this.shift = sample.nearestTown.id;
      if (this.weather !== sample.nearestTown.weather) {
        this.weather = sample.nearestTown.weather;
      }
    }

    const signpost = findNearestSignpost(px, pz, 11);
    this.nearbySignpostText = signpost
      ? signpost.arms.map((a) => `${a.toTownName} (${a.distanceM}m)`).join(' · ')
      : null;

    // Locate closest villager across streamed towns
    let bestVillager: {
      townId: number;
      villagerId: string;
      name: string;
      activity: string;
      dist: number;
    } | null = null;
    for (const st of this.streamedTowns) {
      for (let i = 0; i < st.villagerStates.length && i < st.layout.villagers.length; i++) {
        const vs = st.villagerStates[i];
        const spec = st.layout.villagers[i];
        const d = Math.hypot(px - vs.x, pz - vs.z);
        if (d <= 4.6 && (!bestVillager || d < bestVillager.dist)) {
          bestVillager = {
            townId: st.townId,
            villagerId: vs.id,
            name: vs.name,
            activity: spec.activity,
            dist: d,
          };
        }
      }
    }
    this.nearbyVillagerRef = bestVillager;

    // Animate unrescued highway ditch hazard lights near player
    for (const site of this.ditchRescues) {
      if (site.rescued) continue;
      const rig = this.ditchRigs.get(site.id);
      if (rig) {
        rig.hazardMat.emissiveIntensity = 1.0 + Math.abs(Math.sin(nowSec * 6.5)) * 2.2;
      }
    }

    // Check closest town Notice Board across streamed towns
    let bestBoardTownId: number | null = null;
    let bestBoardDist = 5.5;
    for (const st of this.streamedTowns) {
      const bd = Math.hypot(px - st.noticeBoardPos.x, pz - st.noticeBoardPos.z);
      if (bd <= bestBoardDist) {
        bestBoardDist = bd;
        bestBoardTownId = st.townId;
      }
    }
    this.nearbyNoticeBoardTownId = bestBoardTownId;

    // Auto-advance multi_freight Notice Contract stops when driving/walking near stop
    if (this.activeContract && this.activeContract.kind === 'multi_freight') {
      const stop = this.activeContract.stops[this.activeContract.currentStopIdx];
      if (stop && !stop.done && Math.hypot(px - stop.x, pz - stop.z) <= 5.8) {
        stop.done = true;
        this.activeContract.currentStopIdx++;
        if (this.activeContract.currentStopIdx >= this.activeContract.stops.length) {
          this.completeActiveContract();
        } else {
          const nextStop = this.activeContract.stops[this.activeContract.currentStopIdx];
          this.gpsTargetTownId = nextStop.townId;
          this.refreshGpsRoute();
          this.audio.playComboBank();
          this.pickupToast = `STOP CLEARED! NEXT → ${nextStop.townName.toUpperCase()}`;
          this.pickupToastTimer = 2.6;
        }
      }
    }

    // Update chore / contract beacon & contextual prompt
    const activeChore = this.activeChores[0] ?? null;
    const contractStop = this.activeContract?.stops[this.activeContract.currentStopIdx] ?? null;
    if (this.activeContract && contractStop) {
      const by = getOpenWorldTerrainY(contractStop.x, contractStop.z);
      this.choreBeaconRig.group.visible = true;
      this.choreBeaconRig.group.position.set(contractStop.x, by, contractStop.z);
      this.choreBeaconRig.ringMat.color.setHex(0x38bdf8);
      this.choreBeaconRig.pillarMat.color.setHex(0x38bdf8);
      this.choreBeaconRig.ring.scale.setScalar(1 + Math.sin(nowSec * 4.5) * 0.14);
      this.choreBeaconRig.pillar.position.y = 3.2 + Math.sin(nowSec * 3.0) * 0.35;
    } else if (activeChore) {
      const bx = activeChore.stage === 'to_pickup' ? activeChore.pickupX : activeChore.deliveryX;
      const bz = activeChore.stage === 'to_pickup' ? activeChore.pickupZ : activeChore.deliveryZ;
      const by = getOpenWorldTerrainY(bx, bz);
      this.choreBeaconRig.group.visible = true;
      this.choreBeaconRig.group.position.set(bx, by, bz);
      const beaconColor = activeChore.stage === 'to_pickup' ? 0xf59e0b : 0x22c55e;
      this.choreBeaconRig.ringMat.color.setHex(beaconColor);
      this.choreBeaconRig.pillarMat.color.setHex(beaconColor);
      this.choreBeaconRig.ring.scale.setScalar(1 + Math.sin(nowSec * 4.5) * 0.14);
      this.choreBeaconRig.pillar.position.y = 3.2 + Math.sin(nowSec * 3.0) * 0.35;
    } else {
      this.choreBeaconRig.group.visible = false;
    }

    // Auto-complete/pickup when close and mostly slowed down
    if (
      activeChore &&
      activeChore.kind !== 'snow_clear' &&
      (this.shuuWalk.active || this.truck.speed <= 6.5)
    ) {
      const tx = activeChore.stage === 'to_pickup' ? activeChore.pickupX : activeChore.deliveryX;
      const tz = activeChore.stage === 'to_pickup' ? activeChore.pickupZ : activeChore.deliveryZ;
      if (Math.hypot(px - tx, pz - tz) <= 4.0) {
        this.completeOrPickupNearbyChore(px, pz, false);
      }
    }

    // Contextual action chip for HUD
    const reach = this.shuuWalk.active ? 5.2 : 6.4;
    const nearChore = this.activeChores.find((c) => {
      const tx = c.stage === 'to_pickup' ? c.pickupX : c.deliveryX;
      const tz = c.stage === 'to_pickup' ? c.pickupZ : c.deliveryZ;
      return Math.hypot(px - tx, pz - tz) <= reach;
    });
    const nearDitch = !this.shuuWalk.active ? this.findNearbyDitchSite(WINCH_MAX_RANGE_M) : null;
    const owLayout = getTownLayoutWorldPositioned(this.activeOpenWorldTownId);
    const nearFuelPad =
      !this.shuuWalk.active &&
      this.fuelPct < 96 &&
      Math.hypot(this.truck.x - owLayout.garageZone.x, this.truck.z - owLayout.garageZone.z) <=
        owLayout.garageZone.radius + 3.0;

    // Closest enterable building / garage door when walking
    let bestDoor: BuildingDoorAnchor | null = null;
    let bestDoorDist = 4.2;
    if (this.shuuWalk.active) {
      for (const st of this.streamedTowns) {
        for (const door of st.buildingDoors) {
          const dd = Math.hypot(px - door.worldX, pz - door.worldZ);
          if (dd <= bestDoorDist) {
            bestDoorDist = dd;
            bestDoor = door;
          }
        }
      }
    }
    this.nearbyDoorRef = bestDoor;

    if (nearChore) {
      this.nearbyPrompt = {
        kind: nearChore.stage === 'to_pickup' ? 'pickup_spot' : 'delivery_spot',
        label: nearChore.stage === 'to_pickup' ? 'Pick Up Cargo' : 'Deliver Chore',
        sublabel: nearChore.title,
        actionHint: 'E',
      };
    } else if (this.shuuWalk.active && this.hasFuelCan && this.fuelPct < 99 && canEnterTruck(this.shuuWalk, this.truck)) {
      this.nearbyPrompt = {
        kind: 'refuel_truck',
        label: 'Refuel Truck (Fuel Can)',
        sublabel: 'Add +55% diesel from your jerrycan',
        actionHint: 'E',
      };
    } else if (nearDitch && !this.winchAttachedSiteId) {
      this.nearbyPrompt = {
        kind: 'winch_rescue',
        label: `Hook Winch (${nearDitch.title})`,
        sublabel: 'Pull stranded car back onto road (+Trust)',
        actionHint: 'U',
      };
    } else if (bestBoardTownId !== null) {
      const bt = getOpenWorldTown(bestBoardTownId);
      this.nearbyPrompt = {
        kind: 'notice_board',
        label: `${bt.name.split(' ')[0]} Notice Board`,
        sublabel: 'Accept timed rush & rescue contracts',
        actionHint: 'E',
      };
    } else if (this.shuuWalk.active && bestDoor) {
      this.nearbyPrompt = {
        kind: 'enter_door',
        label: `Enter ${bestDoor.buildingName}`,
        sublabel:
          bestDoor.kind === 'home'
            ? 'Eat home meal, sleep until morning'
            : bestDoor.kind === 'garage'
              ? 'Get fuel jerrycan & truck upgrades'
              : 'Samosa & chai, fuel can, rest',
        actionHint: 'E',
      };
    } else if (this.shuuWalk.active && bestVillager) {
      const isChef = bestVillager.activity === 'cook' || bestVillager.activity === 'cocoa';
      this.nearbyPrompt = {
        kind: isChef ? 'cafe_chef' : 'villager',
        label: `Talk to ${bestVillager.name}`,
        sublabel: isChef ? '[E] Chores · [H] Hot Cocoa & Warm-Up' : 'Ask about chores & bargain pay',
        actionHint: 'E',
      };
    } else if (nearFuelPad) {
      this.nearbyPrompt = {
        kind: 'fuel_pump',
        label: 'Garage Fuel Pump',
        sublabel: 'Top up diesel tank',
        actionHint: 'R',
      };
    } else if (this.shuuWalk.active && canEnterTruck(this.shuuWalk, this.truck)) {
      this.nearbyPrompt = {
        kind: 'truck',
        label: 'Climb In Truck',
        sublabel: 'Drive roads across 20 towns',
        actionHint: 'E',
      };
    } else if (!this.shuuWalk.active && !this.truck.airborne && this.truck.speed <= 5.5) {
      this.nearbyPrompt = {
        kind: 'truck',
        label: bestVillager ? `Step Out Near ${bestVillager.name}` : 'Step Out (Shuu)',
        sublabel: 'Walk in TPP or FPP & talk to locals',
        actionHint: 'E',
      };
    } else if (this.nearbySignpostText) {
      this.nearbyPrompt = {
        kind: 'signpost',
        label: 'Road Signpost',
        sublabel: this.nearbySignpostText,
        actionHint: 'E',
      };
    } else {
      this.nearbyPrompt = null;
    }
  }

  private syncOpenWorldPropsAndCollision(
    bladeX: number,
    bladeZ: number,
    dt: number,
    _nowSec: number,
  ): void {
    for (const st of this.streamedTowns) {
      const propRes = stepInteractiveProps(
        st.interactiveProps,
        this.truck.x,
        this.truck.z,
        this.truck.vx,
        this.truck.vz,
        this.truck.speed,
        dt,
      );
      if (propRes.coinsEarned > 0) {
        this.coins += propRes.coinsEarned;
        this.score += propRes.scoreEarned;
        if (this.score > this.bestScore) this.bestScore = this.score;
        if (propRes.conesKnocked > 0) this.audio.playConeKnock();
        if (propRes.bellsRung > 0) this.audio.playBellChime();
      }
      for (const p of st.interactiveProps) {
        if (p.kind === 'cone') {
          const mesh = st.coneMeshes.get(p.id);
          if (mesh) {
            mesh.position.set(p.x, p.y, p.z);
            mesh.rotation.set(p.rotX, 0, p.rotZ);
          }
        } else if (p.kind === 'bell') {
          const rig = st.bellRigs.get(p.id);
          if (rig) {
            rig.bellPivot.rotation.z = Math.sin(p.swingPhase) * p.swingAmp;
          }
        }
      }

      const tw = WEATHERS[st.spec.weather];
      const activeDestr = tw.isWinterScene
        ? st.destructibleProps
        : st.destructibleProps.filter((d) => d.kind !== 'snowman');
      const dRes = stepDestructibleProps(activeDestr, this.truck, bladeX, bladeZ, dt);
      if (dRes.bentCount > 0 || dRes.brokeCount > 0) {
        this.audio.playTreeHit(dRes.brokeCount > 0);
        this.shakeTrauma = Math.min(1, this.shakeTrauma + (dRes.brokeCount > 0 ? 0.25 : 0.12));
      }
      for (const item of st.destructibleProps) {
        const rig = st.destructibleRigs.get(item.id);
        if (!rig) continue;
        const s = item.scale * item.regrowScale;
        rig.root.scale.setScalar(s);
        const rotY = rig.root.rotation.y;
        const cosR = Math.cos(rotY);
        const sinR = Math.sin(rotY);
        const lx = item.bendDirX * cosR - item.bendDirZ * sinR;
        const lz = item.bendDirX * sinR + item.bendDirZ * cosR;
        if (item.broken) {
          const eased = 1 - Math.pow(1 - item.fallProgress, 2.2);
          _tiltAxis.set(lz, 0, -lx).normalize();
          rig.pivot.quaternion.setFromAxisAngle(_tiltAxis, eased * 1.48);
          rig.hpBarGroup.visible = false;
        } else if (Math.abs(item.bendAngle) > 0.001) {
          _tiltAxis.set(lz, 0, -lx).normalize();
          rig.pivot.quaternion.setFromAxisAngle(_tiltAxis, item.bendAngle);
          rig.hpBarGroup.visible = item.hp < item.maxHp;
        } else {
          rig.pivot.quaternion.identity();
          rig.hpBarGroup.visible = false;
        }
      }
    }
  }

  private syncOpenWorldPropsOnFoot(
    px: number,
    pz: number,
    pvx: number,
    pvz: number,
    pSpeed: number,
    heading: number,
    dt: number,
  ): void {
    const walkProxy = {
      x: px,
      z: pz,
      vx: pvx,
      vz: pvz,
      speed: pSpeed,
      heading,
      isBoosting: false,
      bumpFlash: 0,
    };

    for (const st of this.streamedTowns) {
      const propRes = stepInteractiveProps(
        st.interactiveProps,
        px,
        pz,
        pvx,
        pvz,
        pSpeed,
        dt,
        0.95,
      );
      if (propRes.conesKnocked > 0 || propRes.bellsRung > 0) {
        this.score += propRes.scoreEarned;
        if (this.score > this.bestScore) this.bestScore = this.score;
        if (propRes.conesKnocked > 0) this.audio.playConeKnock();
        if (propRes.bellsRung > 0) this.audio.playBellChime();
      }
      for (const p of st.interactiveProps) {
        if (p.kind === 'cone') {
          const mesh = st.coneMeshes.get(p.id);
          if (mesh) {
            mesh.position.set(p.x, p.y, p.z);
            mesh.rotation.set(p.rotX, 0, p.rotZ);
          }
        } else if (p.kind === 'bell') {
          const rig = st.bellRigs.get(p.id);
          if (rig) {
            rig.bellPivot.rotation.z = Math.sin(p.swingPhase) * p.swingAmp;
          }
        }
      }

      const tw = WEATHERS[st.spec.weather];
      const activeDestr = tw.isWinterScene
        ? st.destructibleProps
        : st.destructibleProps.filter((d) => d.kind !== 'snowman');
      const dRes = stepDestructibleProps(activeDestr, walkProxy, px, pz, dt, true);
      if (dRes.bentCount > 0) {
        this.audio.playTreeHit(false);
      }
      this.shuuWalk.x = walkProxy.x;
      this.shuuWalk.z = walkProxy.z;

      for (const item of st.destructibleProps) {
        const rig = st.destructibleRigs.get(item.id);
        if (!rig) continue;
        const s = item.scale * item.regrowScale;
        rig.root.scale.setScalar(s);
        const rotY = rig.root.rotation.y;
        const cosR = Math.cos(rotY);
        const sinR = Math.sin(rotY);
        const lx = item.bendDirX * cosR - item.bendDirZ * sinR;
        const lz = item.bendDirX * sinR + item.bendDirZ * cosR;
        if (item.broken) {
          const eased = 1 - Math.pow(1 - item.fallProgress, 2.2);
          _tiltAxis.set(lz, 0, -lx).normalize();
          rig.pivot.quaternion.setFromAxisAngle(_tiltAxis, eased * 1.48);
          rig.hpBarGroup.visible = false;
        } else if (Math.abs(item.bendAngle) > 0.001) {
          _tiltAxis.set(lz, 0, -lx).normalize();
          rig.pivot.quaternion.setFromAxisAngle(_tiltAxis, item.bendAngle);
          rig.hpBarGroup.visible = item.hp < item.maxHp;
        } else {
          rig.pivot.quaternion.identity();
          rig.hpBarGroup.visible = false;
        }
      }
    }
  }

  private updateSnowflakes(dt: number): void {
    const w = WEATHERS[this.weather];
    if (this.interior.active || (!this.flakeNearPoints.visible && !this.flakeFarPoints.visible)) return;
    const t = performance.now() * 0.001;
    const centerX = this.gameMode === 'openworld' ? this.camTargetX : 0;
    const centerZ = this.gameMode === 'openworld' ? this.camTargetZ : 0;
    const baseGroundY =
      this.gameMode === 'openworld' ? getOpenWorldTerrainY(centerX, centerZ) : 0;

    // Match particle scale cleanly across both Orthographic (pixel units) & Perspective (world units) cameras
    const isOrtho = this.activeCamera === this.camera;
    const nearMat = this.flakeNearPoints.material as THREE.PointsMaterial;
    const farMat = this.flakeFarPoints.material as THREE.PointsMaterial;
    const mult =
      this.weather === 'blizzard'
        ? 1.18
        : this.weather === 'autumn'
          ? 1.32
          : this.weather === 'monsoon'
            ? 0.92
            : 1.0;
    nearMat.size = (isOrtho ? 11.5 : 0.12) * mult;
    farMat.size = (isOrtho ? 7.5 : 0.08) * mult;
    const camPosX = this.perspCamera.position.x;
    const camPosY = this.perspCamera.position.y;
    const camPosZ = this.perspCamera.position.z;

    const spanNear = 96;
    const halfNear = spanNear * 0.5;
    for (let i = 0; i < FLAKE_NEAR_COUNT; i++) {
      const idx = i * 3;
      const swayX = Math.sin(t * 1.3 + this.flakeNearPhase[i]) * 0.65 * dt;
      const swayZ = Math.cos(t * 1.05 + this.flakeNearPhase[i]) * 0.65 * dt;
      this.flakeNearPos[idx] += w.windX * dt + swayX;
      this.flakeNearPos[idx + 1] -= this.flakeNearSpeed[i] * w.flakeSpeedMult * dt;
      this.flakeNearPos[idx + 2] += w.windZ * dt + swayZ;

      if (this.flakeNearPos[idx + 1] < baseGroundY + 0.15) {
        this.flakeNearPos[idx + 1] = baseGroundY + 21 + (i % 4);
      }
      if (this.flakeNearPos[idx] - centerX > halfNear) this.flakeNearPos[idx] -= spanNear;
      if (this.flakeNearPos[idx] - centerX < -halfNear) this.flakeNearPos[idx] += spanNear;
      if (this.flakeNearPos[idx + 2] - centerZ > halfNear) this.flakeNearPos[idx + 2] -= spanNear;
      if (this.flakeNearPos[idx + 2] - centerZ < -halfNear) this.flakeNearPos[idx + 2] += spanNear;

      // Prevent flakes from passing right in front of Perspective camera lens
      if (!isOrtho) {
        const dxC = this.flakeNearPos[idx] - camPosX;
        const dyC = this.flakeNearPos[idx + 1] - camPosY;
        const dzC = this.flakeNearPos[idx + 2] - camPosZ;
        if (dxC * dxC + dyC * dyC + dzC * dzC < 45) {
          this.flakeNearPos[idx] += dxC >= 0 ? 22 : -22;
          this.flakeNearPos[idx + 2] += dzC >= 0 ? 22 : -22;
        }
      }
    }
    (this.flakeNearPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    const spanFar = 140;
    const halfFar = spanFar * 0.5;
    for (let i = 0; i < FLAKE_FAR_COUNT; i++) {
      const idx = i * 3;
      const swayX = Math.cos(t * 0.9 + this.flakeFarPhase[i]) * 0.45 * dt;
      const swayZ = Math.sin(t * 0.8 + this.flakeFarPhase[i]) * 0.45 * dt;
      this.flakeFarPos[idx] += w.windX * 0.75 * dt + swayX;
      this.flakeFarPos[idx + 1] -= this.flakeFarSpeed[i] * w.flakeSpeedMult * dt;
      this.flakeFarPos[idx + 2] += w.windZ * 0.75 * dt + swayZ;

      if (this.flakeFarPos[idx + 1] < baseGroundY + 0.4) {
        this.flakeFarPos[idx + 1] = baseGroundY + 25 + (i % 5);
      }
      if (this.flakeFarPos[idx] - centerX > halfFar) this.flakeFarPos[idx] -= spanFar;
      if (this.flakeFarPos[idx] - centerX < -halfFar) this.flakeFarPos[idx] += spanFar;
      if (this.flakeFarPos[idx + 2] - centerZ > halfFar) this.flakeFarPos[idx + 2] -= spanFar;
      if (this.flakeFarPos[idx + 2] - centerZ < -halfFar) this.flakeFarPos[idx + 2] += spanFar;

      if (!isOrtho) {
        const dxC = this.flakeFarPos[idx] - camPosX;
        const dyC = this.flakeFarPos[idx + 1] - camPosY;
        const dzC = this.flakeFarPos[idx + 2] - camPosZ;
        if (dxC * dxC + dyC * dyC + dzC * dzC < 45) {
          this.flakeFarPos[idx] += dxC >= 0 ? 22 : -22;
          this.flakeFarPos[idx + 2] += dzC >= 0 ? 22 : -22;
        }
      }
    }
    (this.flakeFarPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  public dispose(): void {
    this.disposed = true;
    if (this.isTimeoutId) {
      clearTimeout(this.frameId);
    } else {
      cancelAnimationFrame(this.frameId);
    }
    const canvas = this.renderer.domElement;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('pointerup', this.onWindowPointerUp);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.releaseWalkPointerLock();
    canvas.removeEventListener('pointerdown', this.onCanvasPointerDown);
    canvas.removeEventListener('pointermove', this.onCanvasPointerMove);
    canvas.removeEventListener('pointerleave', this.onCanvasPointerLeave);
    canvas.removeEventListener('contextmenu', this.onCanvasContextMenu);
    canvas.removeEventListener('wheel', this.onCanvasWheel);
    this.resizeObserver.disconnect();

    this.audio.dispose();

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
        const renderObj = obj as THREE.Mesh | THREE.Points;
        renderObj.geometry?.dispose();
        if (Array.isArray(renderObj.material)) {
          renderObj.material.forEach((m) => m.dispose());
        } else if (renderObj.material) {
          renderObj.material.dispose();
        }
      }
    });

    this.textures.snowBump.dispose();
    this.textures.roadAlbedo.dispose();
    this.textures.roadRoughness.dispose();
    this.textures.asphaltAlbedo.dispose();
    this.textures.brickRoadAlbedo.dispose();
    this.textures.timberRoadAlbedo.dispose();
    this.textures.gravelRoadAlbedo.dispose();
    this.textures.sandRoadAlbedo.dispose();
    this.textures.wallBrickBump.dispose();
    this.textures.wallTimberBump.dispose();
    this.textures.contactShadow.dispose();
    this.textures.garagePad.dispose();
    this.textures.flakeCrystalTex.dispose();
    this.textures.autumnLeafTex.dispose();
    this.textures.springPetalTex.dispose();
    this.textures.waterSurfaceTex.dispose();

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

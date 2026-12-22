export type GamePhase =
  | 'title'
  | 'traveling'
  | 'playing'
  | 'paused'
  | 'shop'
  | 'victory'
  | 'gameover';

export type UpgradeId = 'blade' | 'engine' | 'tires' | 'boost';

export type UpgradeLevels = Record<UpgradeId, number>;

export type WeatherId =
  | 'winter'
  | 'autumn'
  | 'spring'
  | 'summer'
  | 'monsoon'
  | 'blizzard'
  | 'aurora';

export type SeasonId = 'winter' | 'autumn' | 'spring' | 'summer';

export type LandmarkKind =
  | 'fountain'
  | 'lighthouse'
  | 'windmill'
  | 'canal'
  | 'oasis'
  | 'hotsprings'
  | 'sawmill'
  | 'observatory';

export type SkinId =
  | 'crimson'
  | 'glacier'
  | 'gold'
  | 'aurora'
  | 'peppermint'
  | 'cobalt';

export interface TruckStats {
  bladeRadius: number;
  bladeVisualWidth: number;
  maxSpeed: number;
  accel: number;
  turnRate: number;
  driftGrip: number;
  boostPower: number;
  boostDrainRate: number;
  boostRegenRate: number;
  coinBonusMult: number;
}

export interface TruckInput {
  throttle: number; // -1..1
  steer: number; // -1..1
  drift: boolean;
  boost: boolean;
}

export type GameMode = 'openworld' | 'career' | 'rival' | 'survival' | 'explore';

export type PlayerMode = 'driving' | 'walking';

export type WalkPov = 'tpp' | 'fpp';

export type TownVisualStyle =
  | 'alpine_asphalt'
  | 'coastal_cobble'
  | 'autumn_timber'
  | 'blossom_brick'
  | 'canyon_sandstone'
  | 'aurora_slate';

export type RoadSurfaceKind =
  | 'asphalt'
  | 'cobble'
  | 'timber'
  | 'brick'
  | 'gravel'
  | 'sand'
  | 'footpath';

export type ChoreKind =
  | 'snow_clear'
  | 'groceries'
  | 'firewood'
  | 'parcel'
  | 'passenger_ride';

export type CargoKind = 'groceries' | 'firewood' | 'parcel' | 'passenger';

export interface ActiveChore {
  id: string;
  kind: ChoreKind;
  title: string;
  description: string;
  villagerId: string;
  villagerName: string;
  originTownId: number;
  originTownName: string;
  pickupTownId: number;
  pickupTownName: string;
  deliveryTownId: number;
  deliveryTownName: string;
  deliveryVillagerName: string;
  deliveryX: number;
  deliveryZ: number;
  pickupX: number;
  pickupZ: number;
  agreedPay: number;
  cargoKind: CargoKind | null;
  stage: 'to_pickup' | 'to_deliver' | 'clear_snow';
  snowClearRequired: number;
  snowClearedDone: number;
}

export interface BargainModalState {
  active: boolean;
  townId: number;
  villagerId: string;
  villagerName: string;
  villagerRole: string;
  kind: ChoreKind;
  title: string;
  summary: string;
  pickupTownId: number;
  pickupTownName: string;
  deliveryTownId: number;
  deliveryTownName: string;
  deliveryVillagerName: string;
  cargoKind: CargoKind | null;
  basePay: number;
  minAskPay: number;
  maxAskPay: number;
  sliderPay: number;
  moodScore: number; // 0..100
  moodLabel: 'Delighted' | 'Warm' | 'Fair' | 'Hesitant' | 'Impatient';
  attempts: number;
  maxAttempts: number;
  status: 'negotiating' | 'accepted' | 'walked_away';
  dialogLine: string;
}

export interface GpsRouteHudState {
  targetTownId: number;
  targetTownName: string;
  distanceM: number;
  bearingDeg: number;
  townIdsPath: number[];
  waypoints: Array<{ x: number; z: number }>;
}

export interface NearbyPromptState {
  kind:
    | 'villager'
    | 'pickup_spot'
    | 'delivery_spot'
    | 'truck'
    | 'signpost'
    | 'notice_board'
    | 'cafe_chef'
    | 'fuel_pump'
    | 'winch_rescue'
    | 'enter_door'
    | 'exit_door'
    | 'eat'
    | 'sleep'
    | 'rest'
    | 'fuel_can'
    | 'refuel_truck'
    | 'garage_shop'
    | 'open_map';
  label: string;
  sublabel: string;
  actionHint: string;
}

export type InteriorKind = 'home' | 'garage' | 'shop';

export interface InteriorStation {
  id: string;
  kind: 'eat' | 'sleep' | 'rest' | 'fuel_can' | 'garage_shop' | 'exit_door' | 'open_map';
  label: string;
  sublabel: string;
  x: number;
  z: number;
  radius: number;
}

export interface InteriorState {
  active: boolean;
  kind: InteriorKind;
  townId: number;
  buildingId: string;
  buildingName: string;
  returnX: number;
  returnZ: number;
  returnFacing: number;
}

export type NoticeContractKind = 'multi_freight' | 'storm_plow' | 'ditch_rescue';

export interface NoticeContractStop {
  townId: number;
  townName: string;
  x: number;
  z: number;
  label: string;
  done: boolean;
}

export interface NoticeContract {
  id: string;
  kind: NoticeContractKind;
  originTownId: number;
  originTownName: string;
  title: string;
  summary: string;
  stops: NoticeContractStop[];
  currentStopIdx: number;
  snowRequired: number;
  snowDone: number;
  rescueSiteId: string | null;
  timeLimitSec: number;
  timeRemainingSec: number;
  rewardCoins: number;
  trustReward: number;
  cargoKind: CargoKind | null;
}

export interface NoticeBoardModalState {
  active: boolean;
  townId: number;
  townName: string;
  regionName: string;
  contracts: NoticeContract[];
}

export interface DitchRescueSite {
  id: string;
  title: string;
  region: string;
  x: number;
  z: number;
  roadX: number;
  roadZ: number;
  facing: number;
  vehicleColor: number;
  pullProgressPct: number;
  rescued: boolean;
  rewardCoins: number;
}

export interface TrailerState {
  unlocked: boolean;
  hitched: boolean;
  x: number;
  z: number;
  heading: number;
  wheelSpin: number;
}

export interface WinchState {
  attached: boolean;
  targetSiteId: string;
  targetTitle: string;
  progressPct: number;
  distanceM: number;
}

export interface RegionPerksState {
  regionName: string;
  trust: number;
  discountPct: number;
  freeCafeWarmup: boolean;
  fogLampsUnlocked: boolean;
  snowChainsUnlocked: boolean;
  chainsEquipped: boolean;
  heatedCabUnlocked: boolean;
  roadCaptainUnlocked: boolean;
}

export type ApologyPhase = 'none' | 'exiting' | 'apologizing' | 'forgiven' | 'returning';

export interface ApologyHudState {
  active: boolean;
  phase: ApologyPhase;
  villagerName: string;
  driverLine: string;
  villagerLine: string;
  driverScreenX: number | null;
  driverScreenY: number | null;
  villagerScreenX: number | null;
  villagerScreenY: number | null;
}

export interface TravelHudState {
  active: boolean;
  fromTownId: number;
  fromTownName: string;
  toTownId: number;
  toTownName: string;
  toWeatherLabel: string;
  progressPct: number;
}

export type GadgetId = 'salt' | 'magnet' | 'blower';

export interface RampSpec {
  id: string;
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  width: number;
  length: number;
}

export interface ShortcutZone {
  x: number;
  z: number;
  radius: number;
}

export interface WaterPondDockSpec {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  deckY: number;
}

export interface WaterPondSpec {
  x: number;
  z: number;
  radius: number;
  dock?: WaterPondDockSpec;
}

export interface RescueMission {
  id: number;
  title: string;
  x: number;
  z: number;
  facing: number;
  vehicleColor: number;
  rewardCoins: number;
  rewardScore: number;
}

export interface RivalState {
  x: number;
  z: number;
  heading: number;
  speed: number;
  wheelSpin: number;
  clearedCount: number;
  targetX: number;
  targetZ: number;
  retargetTimer: number;
}

export interface TruckState {
  x: number;
  z: number;
  y: number;
  vy: number;
  airborne: boolean;
  onShortcut: boolean;
  heading: number; // radians, 0 = +Z, PI = -Z
  vx: number;
  vz: number;
  speed: number;
  steerAngle: number;
  gearIndex: number; // -1=Reverse, 0=Neutral, 1..4=Forward progressive gears
  shiftPauseTimer: number;
  driftFactor: number; // 0..1
  isDrifting: boolean;
  driftCharge: number;
  boostEnergy: number; // 0..100
  isBoosting: boolean;
  wheelSpin: number;
  bumpFlash: number; // 0..1
  frenzyTimer: number; // >0 when Cocoa Frenzy pickup active
}

export interface SnowCell {
  id: number;
  x: number;
  z: number;
  radius: number;
  height: number;
  isDeep: boolean;
  cleared: boolean;
  clearAnim: number;
}

export interface PickupItem {
  id: number;
  x: number;
  z: number;
  kind: 'cocoa' | 'coin_crate';
  collected: boolean;
}

export interface IcePatch {
  x: number;
  z: number;
  radius: number;
}

export interface ObstacleBox {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  kind: 'building' | 'tree' | 'prop';
}

export interface CircleCollider {
  x: number;
  z: number;
  radius: number;
  kind: 'tree' | 'rock' | 'snowman' | 'post' | 'villager';
  id?: string;
}

export interface ComboState {
  multiplier: number; // 1..5
  points: number;
  streakCount: number;
  timer: number;
  maxTimer: number;
  isDriftCombo: boolean;
  lastBankedPoints: number;
  bankFlashTimer: number;
}

/** 'buttons' = hold ◀ ▶ to steer and GAS / REV to drive; 'pad' = drag joystick; 'cursor' = drive toward the pointer. */
export type ControlMode = 'keyboard' | 'buttons' | 'pad' | 'cursor';

export type DriveGear = 'drive' | 'reverse';

export type CameraPov = 'iso' | 'chase' | 'hood' | 'top';

export interface MinimapPoint {
  x: number;
  z: number;
  kind?: 'cocoa' | 'coin_crate';
}

export interface TaskGuideHudState {
  phase: 'pickup' | 'deliver' | 'clear_snow' | 'contract';
  title: string;
  targetLabel: string;
  targetTownId: number;
  targetTownName: string;
  x: number;
  z: number;
  distanceM: number;
  cardinal: string;
  screenArrowDeg: number;
}

export interface MinimapSnapshot {
  truckX: number;
  truckZ: number;
  truckHeading: number;
  playerX?: number;
  playerZ?: number;
  playerHeading?: number;
  remainingCells: MinimapPoint[];
  pickups: MinimapPoint[];
  debrisColor: string;
  worldRadius?: number;
  mission?: { x: number; z: number } | null;
  taskTarget?: {
    x: number;
    z: number;
    phase: TaskGuideHudState['phase'];
    label: string;
  } | null;
  rival?: { x: number; z: number; heading: number } | null;
  gpsTarget?: { x: number; z: number; name: string } | null;
}

export interface HudSnapshot {
  phase: GamePhase;
  gameMode: GameMode;
  playerMode: PlayerMode;
  walkPov: WalkPov;
  walkMouseLook: boolean;
  survivalWave: number;
  level: number;
  levelName: string;
  townSubtitle: string;
  currentLocationLabel: string;
  onFootpath: boolean;
  highestUnlockedLevel: number;
  completedLevels: number[];
  levelStars: Record<number, number>;
  lastLevelReward: { stars: number; coinsEarned: number; isFirstClear: boolean } | null;
  weather: WeatherId;
  weatherLabel: string;
  debrisLabel: string;
  hazardLabel: string;
  clearedCount: number;
  totalSnowCount: number;
  clearedPct: number;
  targetPct: number;
  timeRemaining: number;
  score: number;
  bestScore: number;
  coins: number;
  speedKmh: number;
  gearIndex: number;
  boostPct: number;
  /** On foot: stamina ran out, so sprint is off until it refills. */
  staminaWinded: boolean;
  frenzyActive: boolean;
  comboMultiplier: number;
  comboPoints: number;
  comboTimerPct: number;
  isDriftCombo: boolean;
  bankedToast: string | null;
  pickupToast: string | null;
  upgrades: UpgradeLevels;
  equippedSkin: SkinId;
  unlockedSkins: SkinId[];
  equippedGadget: GadgetId;
  unlockedGadgets: GadgetId[];
  gadgetActivePct: number;
  gadgetCooldownPct: number;
  activeMission: { title: string; progressPct: number } | null;
  missionsCompleted: number;
  rivalEnabled: boolean;
  rivalPct: number;
  muted: boolean;
  nearGarage: boolean;
  canExitTruck: boolean;
  canEnterTruck: boolean;
  nearbyPrompt: NearbyPromptState | null;
  nearbySignpost: string | null;
  bargain: BargainModalState | null;
  activeChores: ActiveChore[];
  completedChoreCount: number;
  villagerTrust: number;
  shuuCargo: CargoKind | null;
  truckCargo: CargoKind | null;
  gpsRoute: GpsRouteHudState | null;
  taskGuide: TaskGuideHudState | null;
  discoveredTowns: number[];
  controlMode: ControlMode;
  driveGear: DriveGear;
  steerSensitivity: number;
  speedLimitKmh: number | null;
  cameraPov: CameraPov;
  pointerDriving: boolean;
  gamepadConnected: boolean;
  pulseCooldownPct: number;
  cameraYawIndex: number;
  plowAttached: boolean;
  snowDragActive: boolean;
  dayTimeNorm: number;
  clockLabel: string;
  dayPhaseLabel: string;
  isNightShift: boolean;
  headlightsOn: boolean;
  fogLampsOn: boolean;
  fuelPct: number;
  warmthPct: number;
  hungerPct: number;
  energyPct: number;
  hasFuelCan: boolean;
  isInsideBuilding: boolean;
  currentBuildingName: string | null;
  lowFuelWarning: boolean;
  coldWarning: boolean;
  nearCafeChef: boolean;
  cargoHold: CargoKind[];
  maxCargoCapacity: number;
  trailerUnlocked: boolean;
  trailerHitched: boolean;
  winch: WinchState | null;
  noticeBoard: NoticeBoardModalState | null;
  activeContract: NoticeContract | null;
  regionTrust: number;
  regionName: string;
  perks: RegionPerksState;
  apology: ApologyHudState;
  travel: TravelHudState;
  minimap: MinimapSnapshot;
}

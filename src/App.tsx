import React, { useEffect, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { BargainModal } from './components/BargainModal';
import { GameHud } from './components/GameHud';
import { NoticeBoardModal } from './components/NoticeBoardModal';
import { RotateDeviceOverlay } from './components/RotateDeviceOverlay';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { StatusModals } from './components/StatusModals';
import { TitleOverlay } from './components/TitleOverlay';
import { TownMapModal } from './components/TownMapModal';
import { PlowGameController } from './game/PlowScene';
import { isNativeApp, isTouchDevice } from './game/platform';
import {
  GadgetId,
  GameMode,
  GamePhase,
  HudSnapshot,
  PlayerMode,
  SkinId,
  UpgradeId,
} from './game/types';
import { DEFAULT_UPGRADES } from './game/upgrades';
import { DEFAULT_DAY_TIME_NORM, getRegionPerks } from './game/worldSystems';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  gameMode: 'openworld',
  playerMode: 'driving',
  walkPov: 'tpp',
  walkMouseLook: true,
  survivalWave: 1,
  level: 1,
  levelName: 'Frostpine Hollow',
  townSubtitle: 'Alpine plaza, stone fountain & clocktower avenues',
  currentLocationLabel: 'Frostpine Hollow',
  onFootpath: false,
  highestUnlockedLevel: 1,
  completedLevels: [],
  levelStars: {},
  lastLevelReward: null,
  weather: 'winter',
  weatherLabel: 'Winter Sun',
  debrisLabel: 'Snow',
  hazardLabel: 'Ice Patch',
  clearedCount: 0,
  totalSnowCount: 0,
  clearedPct: 0,
  targetPct: 100,
  timeRemaining: 0,
  score: 0,
  bestScore: 0,
  coins: 0,
  speedKmh: 0,
  gearIndex: 1,
  boostPct: 100,
  staminaWinded: false,
  frenzyActive: false,
  comboMultiplier: 1,
  comboPoints: 0,
  comboTimerPct: 0,
  isDriftCombo: false,
  bankedToast: null,
  pickupToast: null,
  upgrades: { ...DEFAULT_UPGRADES },
  equippedSkin: 'crimson',
  unlockedSkins: ['crimson'],
  equippedGadget: 'salt',
  unlockedGadgets: ['salt'],
  gadgetActivePct: 0,
  gadgetCooldownPct: 100,
  activeMission: null,
  missionsCompleted: 0,
  rivalEnabled: false,
  rivalPct: 0,
  muted: false,
  nearGarage: false,
  canExitTruck: true,
  canEnterTruck: false,
  nearbyPrompt: null,
  nearbySignpost: null,
  bargain: null,
  activeChores: [],
  completedChoreCount: 0,
  villagerTrust: 20,
  shuuCargo: null,
  truckCargo: null,
  gpsRoute: null,
  taskGuide: null,
  discoveredTowns: [1],
  controlMode: isTouchDevice ? 'buttons' : 'keyboard',
  driveGear: 'drive',
  steerSensitivity: 0.65,
  speedLimitKmh: 45,
  plowAttached: false,
  snowDragActive: false,
  dayTimeNorm: DEFAULT_DAY_TIME_NORM,
  clockLabel: '7:40 AM',
  dayPhaseLabel: 'Day',
  isNightShift: false,
  headlightsOn: false,
  fogLampsOn: false,
  fuelPct: 100,
  warmthPct: 100,
  hungerPct: 100,
  energyPct: 100,
  hasFuelCan: false,
  isInsideBuilding: false,
  currentBuildingName: null,
  lowFuelWarning: false,
  coldWarning: false,
  nearCafeChef: false,
  cargoHold: [],
  maxCargoCapacity: 1,
  trailerUnlocked: false,
  trailerHitched: false,
  winch: null,
  noticeBoard: null,
  activeContract: null,
  regionTrust: 20,
  regionName: 'Alpine Valley',
  perks: getRegionPerks('Alpine Valley', 20, false),
  cameraPov: 'chase',
  pointerDriving: false,
  gamepadConnected: false,
  pulseCooldownPct: 100,
  cameraYawIndex: 0,
  apology: {
    active: false,
    phase: 'none',
    villagerName: '',
    driverLine: '',
    villagerLine: '',
    driverScreenX: null,
    driverScreenY: null,
    villagerScreenX: null,
    villagerScreenY: null,
  },
  travel: {
    active: false,
    fromTownId: 1,
    fromTownName: 'Frostpine Hollow',
    toTownId: 1,
    toTownName: 'Frostpine Hollow',
    toWeatherLabel: 'Winter Sun',
    progressPct: 0,
  },
  minimap: {
    truckX: 0,
    truckZ: 16,
    truckHeading: Math.PI,
    playerX: 0,
    playerZ: 16,
    playerHeading: Math.PI,
    remainingCells: [],
    pickups: [],
    debrisColor: '#f6fafe',
    worldRadius: 140,
    mission: null,
    rival: null,
    gpsTarget: null,
  },
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<PlowGameController | null>(null);
  const returnPhaseRef = useRef<GamePhase>('playing');
  const settingsReturnPhaseRef = useRef<GamePhase>('title');
  const mapReturnPhaseRef = useRef<GamePhase>('title');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [selectedLevel, setSelectedLevel] = useState<number>(1);
  const [selectedMode, setSelectedMode] = useState<GameMode>('openworld');
  const [startPlayerMode, setStartPlayerMode] = useState<PlayerMode>('driving');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [portraitTouch, setPortraitTouch] = useState(false);

  // The game is laid out for landscape. The Android app is locked to it; a phone browser held upright
  // gets a "turn sideways" screen instead of a squashed HUD.
  useEffect(() => {
    if (!isTouchDevice || typeof window.matchMedia !== 'function') return;
    const portraitQuery = window.matchMedia('(orientation: portrait)');
    const update = () => setPortraitTouch(portraitQuery.matches);
    update();
    portraitQuery.addEventListener('change', update);
    return () => portraitQuery.removeEventListener('change', update);
  }, []);

  // Don't keep driving blind behind that screen.
  useEffect(() => {
    if (portraitTouch && hud.phase === 'playing') {
      controllerRef.current?.setPhase('paused');
    }
  }, [portraitTouch, hud.phase]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    const controller = new PlowGameController(
      mount,
      (snapshot) => {
        setHud(snapshot);
        setSelectedLevel(snapshot.level);
      },
      autostart,
    );
    controllerRef.current = controller;

    const onOpenMapEvent = () => {
      mapReturnPhaseRef.current = 'playing';
      setSettingsOpen(false);
      setMapOpen(true);
      controllerRef.current?.setPhase('paused');
    };
    window.addEventListener('frostpine:open-map', onOpenMapEvent);

    return () => {
      window.removeEventListener('frostpine:open-map', onOpenMapEvent);
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  const handleOpenShop = () => {
    if (hud.phase === 'victory' || hud.phase === 'gameover' || hud.phase === 'paused') {
      returnPhaseRef.current = hud.phase;
    } else {
      returnPhaseRef.current = 'playing';
    }
    setSettingsOpen(false);
    setMapOpen(false);
    controllerRef.current?.setPhase('shop');
  };

  const handleCloseShop = () => {
    controllerRef.current?.setPhase(returnPhaseRef.current);
  };

  const handleOpenSettings = (fromPhase?: GamePhase) => {
    const current = fromPhase ?? hud.phase;
    settingsReturnPhaseRef.current = current === 'title' ? 'title' : current === 'paused' ? 'paused' : 'playing';
    if (current === 'playing') {
      controllerRef.current?.setPhase('paused');
    }
    setMapOpen(false);
    setSettingsOpen(true);
  };

  const handleCloseSettings = () => {
    setSettingsOpen(false);
    if (settingsReturnPhaseRef.current === 'playing') {
      controllerRef.current?.setPhase('playing');
    }
  };

  const handleOpenMap = (fromPhase?: GamePhase) => {
    const current = fromPhase ?? hud.phase;
    mapReturnPhaseRef.current =
      current === 'title'
        ? 'title'
        : current === 'victory'
          ? 'victory'
          : current === 'gameover'
            ? 'gameover'
            : current === 'paused'
              ? 'paused'
              : 'playing';
    if (current === 'playing') {
      controllerRef.current?.setPhase('paused');
    }
    setSettingsOpen(false);
    setMapOpen(true);
  };

  const handleCloseMap = () => {
    setMapOpen(false);
    if (mapReturnPhaseRef.current === 'playing') {
      controllerRef.current?.setPhase('playing');
    }
  };

  const handleDriveToTown = (townId: number, mode?: GameMode) => {
    setMapOpen(false);
    setSettingsOpen(false);
    setSelectedLevel(townId);
    if (mode) setSelectedMode(mode);
    controllerRef.current?.travelToTown(townId, mode);
  };

  const handleBuyUpgrade = (id: UpgradeId) => {
    controllerRef.current?.purchaseUpgrade(id);
  };

  const handleSelectOrBuySkin = (id: SkinId) => {
    controllerRef.current?.selectOrBuySkin(id);
  };

  const handleSelectOrBuyGadget = (id: GadgetId) => {
    controllerRef.current?.selectOrBuyGadget(id);
  };

  const handleSelectLevel = (levelId: number) => {
    setSelectedLevel(levelId);
    controllerRef.current?.selectLevel(levelId);
  };

  const handleSelectMode = (mode: GameMode) => {
    setSelectedMode(mode);
    controllerRef.current?.setGameMode(mode);
  };

  const handleBackToHome = () => {
    setSettingsOpen(false);
    setMapOpen(false);
    controllerRef.current?.setPhase('title');
  };

  // Android back button / gesture: close the top-most panel first, then pause or resume the shift,
  // and from the title screen send the app to the background like other Android apps.
  const backHandlerRef = useRef<() => void>(() => {});
  backHandlerRef.current = () => {
    const controller = controllerRef.current;
    if (settingsOpen) {
      handleCloseSettings();
    } else if (mapOpen) {
      handleCloseMap();
    } else if (hud.phase === 'shop') {
      handleCloseShop();
    } else if (hud.phase === 'playing' && hud.bargain?.active) {
      controller?.closeBargain();
    } else if (hud.phase === 'playing' && hud.noticeBoard?.active) {
      controller?.closeNoticeBoard();
    } else if (hud.phase === 'playing') {
      controller?.setPhase('paused');
    } else if (hud.phase === 'paused') {
      controller?.setPhase('playing');
    } else if (hud.phase === 'victory' || hud.phase === 'gameover') {
      handleBackToHome();
    } else if (hud.phase === 'title') {
      void CapacitorApp.minimizeApp();
    }
  };

  useEffect(() => {
    if (!isNativeApp) return;
    const listener = CapacitorApp.addListener('backButton', () => backHandlerRef.current());
    return () => {
      void listener.then((handle) => handle.remove());
    };
  }, []);

  const hideCanvasCursor =
    hud.phase === 'playing' &&
    hud.gameMode === 'openworld' &&
    hud.playerMode === 'walking' &&
    hud.walkMouseLook &&
    !hud.bargain?.active &&
    !hud.noticeBoard?.active &&
    !settingsOpen &&
    !mapOpen;

  return (
    <main className="game-frame overflow-hidden bg-[#cfe2f2]">
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-container"
        className={`absolute inset-0 w-full h-full ${hideCanvasCursor ? 'cursor-none' : ''}`}
      />

      {hud.phase === 'title' && !settingsOpen && !mapOpen && (
        <TitleOverlay
          bestScore={hud.bestScore}
          coins={hud.coins}
          gameMode={selectedMode}
          startPlayerMode={startPlayerMode}
          selectedLevel={selectedLevel}
          highestUnlockedLevel={hud.highestUnlockedLevel}
          completedLevels={hud.completedLevels}
          levelStars={hud.levelStars}
          discoveredTownsCount={hud.discoveredTowns.length}
          weather={hud.weather}
          onSelectMode={handleSelectMode}
          onSelectStartPlayerMode={setStartPlayerMode}
          onSelectLevel={handleSelectLevel}
          onCycleWeather={() => controllerRef.current?.cycleWeather()}
          onOpenSettings={() => handleOpenSettings('title')}
          onOpenMap={() => handleOpenMap('title')}
          onStart={() =>
            controllerRef.current?.startShift(selectedLevel, selectedMode, startPlayerMode)
          }
        />
      )}

      {(hud.phase === 'playing' || hud.phase === 'traveling') && (
        <GameHud
          hud={hud}
          dockCollapsed={dockCollapsed}
          onToggleDockCollapsed={() => setDockCollapsed((c) => !c)}
          onOpenShop={handleOpenShop}
          onOpenSettings={() => handleOpenSettings('playing')}
          onOpenMap={() => handleOpenMap('playing')}
          onSkipTravel={() => controllerRef.current?.skipTravel()}
          onCycleWeather={() => controllerRef.current?.cycleWeather()}
          onToggleMute={() => controllerRef.current?.toggleMute()}
          onPause={() => controllerRef.current?.setPhase('paused')}
          onRestart={() => controllerRef.current?.startShift(hud.level, hud.gameMode)}
          onBackToHome={handleBackToHome}
          onSkipApology={() => controllerRef.current?.skipApology()}
          onCycleControlMode={() => controllerRef.current?.cycleControlMode()}
          onToggleDriveGear={() => controllerRef.current?.toggleDriveGear()}
          onCycleSpeedLimit={() => controllerRef.current?.cycleSpeedLimit()}
          onTogglePlow={() => controllerRef.current?.togglePlowAttached()}
          onCycleCameraPov={() => controllerRef.current?.cycleCameraPov()}
          onToggleWalkPov={() => controllerRef.current?.toggleWalkPov()}
          onToggleWalkMouseLook={() => controllerRef.current?.toggleWalkMouseLook()}
          onWalkJump={() => controllerRef.current?.triggerWalkJump()}
          onToggleExitEnterTruck={() => controllerRef.current?.toggleExitEnterTruck()}
          onInteractContext={() => controllerRef.current?.interactContext()}
          onClearGps={() => controllerRef.current?.setGpsTargetTown(null)}
          onTouchInput={(partial) => controllerRef.current?.setTouchInput(partial)}
          onRotateCamera={(delta) => controllerRef.current?.rotateCamera(delta)}
          onTriggerPulse={() => controllerRef.current?.triggerHornPulse()}
          onActivateGadget={() => controllerRef.current?.activateGadget()}
          onToggleHeadlights={() => controllerRef.current?.toggleHeadlights()}
          onRefuelGarage={() => controllerRef.current?.refuelAtGarage()}
          onWarmupCafe={() => controllerRef.current?.warmupAtCafeChef()}
          onToggleWinchTow={() => controllerRef.current?.toggleWinchTow()}
          onAbandonContract={() => controllerRef.current?.abandonNoticeContract()}
        />
      )}

      {hud.phase === 'playing' && hud.bargain?.active && (
        <BargainModal
          bargain={hud.bargain}
          villagerTrust={hud.villagerTrust}
          onChangeSliderPay={(pay) => controllerRef.current?.setBargainSliderPay(pay)}
          onSubmitOffer={(pay) => controllerRef.current?.submitBargainOffer(pay)}
          onClose={() => controllerRef.current?.closeBargain()}
        />
      )}

      {hud.phase === 'playing' && hud.noticeBoard?.active && (
        <NoticeBoardModal
          noticeBoard={hud.noticeBoard}
          activeContract={hud.activeContract}
          perks={hud.perks}
          isNightShift={hud.isNightShift}
          onAcceptContract={(contractId) =>
            controllerRef.current?.acceptNoticeContract(contractId)
          }
          onClose={() => controllerRef.current?.closeNoticeBoard()}
        />
      )}

      {hud.phase === 'shop' && (
        <ShopModal
          coins={hud.coins}
          highestUnlockedLevel={hud.highestUnlockedLevel}
          upgrades={hud.upgrades}
          equippedSkin={hud.equippedSkin}
          unlockedSkins={hud.unlockedSkins}
          equippedGadget={hud.equippedGadget}
          unlockedGadgets={hud.unlockedGadgets}
          isOpenWorld={hud.gameMode === 'openworld'}
          fuelPct={hud.fuelPct}
          nearGarage={hud.nearGarage}
          headlightsOn={hud.headlightsOn}
          trailerUnlocked={hud.trailerUnlocked}
          trailerHitched={hud.trailerHitched}
          perks={hud.perks}
          onBuyUpgrade={handleBuyUpgrade}
          onSelectOrBuySkin={handleSelectOrBuySkin}
          onSelectOrBuyGadget={handleSelectOrBuyGadget}
          onRefuel={() => controllerRef.current?.refuelAtGarage(true)}
          onUnlockOrToggleTrailer={() => controllerRef.current?.unlockOrToggleTrailer()}
          onToggleSnowChains={() => controllerRef.current?.toggleSnowChains()}
          onToggleHeadlights={() => controllerRef.current?.toggleHeadlights()}
          onClose={handleCloseShop}
        />
      )}

      {!settingsOpen && !mapOpen && (
        <StatusModals
          hud={hud}
          onResume={() => controllerRef.current?.setPhase('playing')}
          onOpenShop={handleOpenShop}
          onOpenSettings={() => handleOpenSettings('paused')}
          onOpenMap={() => handleOpenMap(hud.phase)}
          onCycleWeather={() => controllerRef.current?.cycleWeather()}
          onRestartShift={() => controllerRef.current?.startShift(hud.level, hud.gameMode)}
          onKeepExploring={() => controllerRef.current?.keepExploringCurrentTown()}
          onNextShift={() => controllerRef.current?.nextShift()}
          onBackToTitle={handleBackToHome}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          hud={hud}
          isTitleScreen={hud.phase === 'title'}
          dockCollapsed={dockCollapsed}
          onClose={handleCloseSettings}
          onSelectControlMode={(mode) => controllerRef.current?.setControlMode(mode)}
          onSelectDriveGear={(gear) => controllerRef.current?.setDriveGear(gear)}
          onChangeSteerSensitivity={(val) => controllerRef.current?.setSteerSensitivity(val)}
          onChangeSpeedLimit={(kmh) => controllerRef.current?.setSpeedLimit(kmh)}
          onSelectCameraPov={(pov) => controllerRef.current?.setCameraPov(pov)}
          onRotateCamera={(delta) => controllerRef.current?.rotateCamera(delta)}
          onResetTitleCamera={() => controllerRef.current?.resetTitleCamera()}
          onSelectWeather={(w) => controllerRef.current?.setWeather(w)}
          onToggleMute={() => controllerRef.current?.toggleMute()}
          onToggleDockCollapsed={() => setDockCollapsed((c) => !c)}
          onOpenGarage={() => {
            returnPhaseRef.current = settingsReturnPhaseRef.current === 'playing' ? 'playing' : 'paused';
            setSettingsOpen(false);
            controllerRef.current?.setPhase('shop');
          }}
          onOpenMap={() => {
            setSettingsOpen(false);
            setMapOpen(true);
          }}
          onRestartShift={() => {
            setSettingsOpen(false);
            controllerRef.current?.startShift(hud.level, hud.gameMode);
          }}
          onBackToHome={handleBackToHome}
        />
      )}

      {mapOpen && (
        <TownMapModal
          gameMode={hud.phase === 'title' ? selectedMode : hud.gameMode}
          currentTownId={hud.level}
          playerX={hud.minimap.playerX ?? hud.minimap.truckX}
          playerZ={hud.minimap.playerZ ?? hud.minimap.truckZ}
          discoveredTowns={hud.discoveredTowns}
          gpsRoute={hud.gpsRoute}
          activeTaskTarget={hud.taskGuide}
          highestUnlockedLevel={hud.highestUnlockedLevel}
          completedLevels={hud.completedLevels}
          levelStars={hud.levelStars}
          onSetGpsTarget={(townId) => controllerRef.current?.setGpsTargetTown(townId)}
          onDriveToTown={handleDriveToTown}
          onEnterMyHome={
            hud.phase !== 'title'
              ? () => {
                  setMapOpen(false);
                  controllerRef.current?.enterMyHome();
                }
              : undefined
          }
          onClose={handleCloseMap}
        />
      )}

      {portraitTouch && <RotateDeviceOverlay />}
    </main>
  );
}

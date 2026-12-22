import React from 'react';
import { Star } from 'lucide-react';
import { getLevelSpec, LEVELS, WEATHERS } from '../game/levels';
import { HudSnapshot } from '../game/types';

interface StatusModalsProps {
  hud: HudSnapshot;
  onResume: () => void;
  onOpenShop: () => void;
  onOpenSettings: () => void;
  onOpenMap: () => void;
  onCycleWeather: () => void;
  onRestartShift: () => void;
  onKeepExploring: () => void;
  onNextShift: () => void;
  onBackToTitle: () => void;
}

export const StatusModals: React.FC<StatusModalsProps> = ({
  hud,
  onResume,
  onOpenShop,
  onOpenSettings,
  onOpenMap,
  onCycleWeather,
  onRestartShift,
  onKeepExploring,
  onNextShift,
  onBackToTitle,
}) => {
  if (hud.phase === 'paused') {
    const isOw = hud.gameMode === 'openworld';
    const isSurvival = hud.gameMode === 'survival';
    const isExplore = hud.gameMode === 'explore';
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0f1b29]/70">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-modal-title"
          className="w-full max-w-sm max-h-[90vh] overflow-y-auto bg-[#f7f1e3] text-[#172638] border-4 border-[#172638] rounded-2xl shadow-[0_10px_0_#172638] p-5 sm:p-6 text-center"
        >
          <h2 id="pause-modal-title" className="font-display text-3xl font-bold">
            {isOw
              ? `${hud.levelName}`
              : isExplore
                ? `Free Play · ${hud.levelName.split(' ')[0]}`
                : isSurvival
                  ? `Wave ${hud.survivalWave} Paused`
                  : `Level ${hud.level} Paused`}
          </h2>
          <p className="mt-1 text-sm font-semibold text-[#4d6278] tabular-nums">
            {isOw
              ? `${hud.completedChoreCount} chores done · ${hud.discoveredTowns.length}/20 towns discovered`
              : isExplore
                ? `Cleared ${hud.clearedCount} spots in ${hud.levelName}`
                : isSurvival
                  ? `${hud.clearedCount} spots cleared · ${hud.missionsCompleted} rescues`
                  : `${hud.levelName} · Goal: ${hud.clearedPct}% / ${hud.targetPct}%`}
          </p>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onResume();
              }}
              className="font-display text-lg font-bold py-2.5 rounded-xl bg-[#d94436] hover:bg-[#c3372a] text-[#fffaf0] border-2 border-[#172638] shadow-[0_3px_0_#172638] cursor-pointer"
            >
              {isOw && hud.playerMode === 'walking' ? 'Resume Exploring' : 'Keep Driving'}
            </button>
            <button
              type="button"
              data-testid="pause-map-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMap();
              }}
              className="font-display text-base font-bold py-2 rounded-xl bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#082032] border-2 border-[#172638] shadow-[0_3px_0_#172638] cursor-pointer"
            >
              {isOw ? 'World Map (20 Towns)' : 'Level Map (8 Towns)'}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenShop();
              }}
              className="font-display text-base font-bold py-2.5 rounded-xl bg-[#f4b23c] hover:bg-[#e5a22b] text-[#172638] border-2 border-[#172638] shadow-[0_3px_0_#172638] cursor-pointer"
            >
              Truck Garage ({hud.coins} Coins)
            </button>
            <button
              type="button"
              data-testid="pause-settings-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSettings();
              }}
              className="font-display text-base font-bold py-2 rounded-xl bg-[#d9e9f5] hover:bg-[#c6ddf0] text-[#172638] border-2 border-[#172638] cursor-pointer"
            >
              Settings (Steering, Speed &amp; View)
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onCycleWeather();
              }}
              className="font-display text-base font-bold py-2 rounded-xl bg-[#e7decb] hover:bg-[#dcd0b8] text-[#172638] border-2 border-[#172638] cursor-pointer"
            >
              Weather: {WEATHERS[hud.weather].label}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestartShift();
              }}
              className="font-display text-base font-bold py-2 rounded-xl bg-[#e7decb] hover:bg-[#dcd0b8] text-[#172638] border-2 border-[#172638] cursor-pointer"
            >
              {isExplore ? 'Reset Town' : isSurvival ? 'Restart Endless' : `Replay Level ${hud.level}`}
            </button>
            <button
              type="button"
              data-testid="back-home-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onBackToTitle();
              }}
              className="text-sm font-bold py-1.5 text-[#4d6278] hover:text-[#172638] cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.phase === 'victory') {
    const isFinalLevel = hud.level >= LEVELS.length;
    const nextTownSpec = getLevelSpec(isFinalLevel ? 1 : hud.level + 1);
    const beatRival = hud.rivalEnabled && hud.clearedPct >= hud.rivalPct;
    const starsWon = hud.lastLevelReward?.stars ?? 1;
    const coinsWon = hud.lastLevelReward?.coinsEarned ?? 0;

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0f1b29]/70">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="victory-modal-title"
          className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-[#f7f1e3] text-[#172638] border-4 border-[#172638] rounded-2xl shadow-[0_12px_0_#172638] p-5 sm:p-6 text-center"
        >
          {/* Big Kid-Friendly 3-Star Rating */}
          <div
            data-testid="victory-stars"
            className="flex items-center justify-center gap-2 mb-2"
            aria-label={`Earned ${starsWon} of 3 stars`}
          >
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`w-10 h-10 transition-transform ${
                  s === 2 ? '-translate-y-1.5 scale-110' : ''
                } ${
                  s <= starsWon
                    ? 'fill-[#f59e0b] text-[#172638] drop-shadow-[0_3px_0_rgba(23,38,56,0.35)]'
                    : 'fill-[#ded4be] text-[#9b8f77]'
                }`}
              />
            ))}
          </div>

          <h2 id="victory-modal-title" className="font-display text-3xl font-bold text-[#2b6b4c]">
            Level {hud.level} Done!
          </h2>
          <p className="mt-1 text-sm font-semibold text-[#4d6278]">
            {hud.rivalEnabled
              ? beatRival
                ? `You won the race in ${hud.levelName} (${hud.clearedPct}% vs ${hud.rivalPct}%)!`
                : `Race finished in ${hud.levelName} (${hud.clearedPct}% vs ${hud.rivalPct}%).`
              : isFinalLevel
                ? `Awesome job! You cleared all 8 towns!`
                : `Awesome job! You cleared ${hud.levelName}! Ready for Level ${nextTownSpec.id}?`}
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <div className="p-2.5 rounded-xl bg-[#fffaf0] border-2 border-[#c9bea7]">
              <div className="text-[11px] font-bold uppercase text-[#5c6f82]">Cleaned</div>
              <div className="font-display text-xl font-bold tabular-nums">{hud.clearedPct}%</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#fff6dc] border-2 border-[#d98a1e]">
              <div className="text-[11px] font-bold uppercase text-[#925d0b]">Coins Won</div>
              <div
                data-testid="victory-coins-earned"
                className="font-display text-xl font-bold text-[#c47a11] tabular-nums"
              >
                +{coinsWon}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#fffaf0] border-2 border-[#c9bea7]">
              <div className="text-[11px] font-bold uppercase text-[#5c6f82]">Total Bank</div>
              <div className="font-display text-xl font-bold text-[#172638] tabular-nums">
                {hud.coins}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              data-start="true"
              data-testid="victory-next-town-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onNextShift();
              }}
              className="font-display text-base sm:text-lg font-bold py-2.5 px-3 rounded-xl bg-[#d94436] hover:bg-[#c3372a] text-[#fffaf0] border-2 border-[#172638] shadow-[0_4px_0_#172638] cursor-pointer"
            >
              {isFinalLevel
                ? `Play Again from Level 1`
                : `Next: Level ${nextTownSpec.id} (${nextTownSpec.name.split(' ')[0]})`}
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenShop();
              }}
              className="font-display text-base font-bold py-2.5 rounded-xl bg-[#f4b23c] hover:bg-[#e5a22b] text-[#172638] border-2 border-[#172638] shadow-[0_3px_0_#172638] cursor-pointer"
            >
              Upgrade Truck ({hud.coins} Coins)
            </button>

            <button
              type="button"
              data-testid="victory-keep-exploring-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onKeepExploring();
              }}
              className="font-display text-base font-bold py-2 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] text-[#082032] border-2 border-[#172638] shadow-[0_3px_0_#172638] cursor-pointer"
            >
              Keep Exploring Here
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="victory-restart-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRestartShift();
                }}
                className="font-display text-sm sm:text-base font-bold py-2 rounded-xl bg-[#e7decb] hover:bg-[#dcd0b8] text-[#172638] border-2 border-[#172638] cursor-pointer"
              >
                Replay Level
              </button>
              <button
                type="button"
                data-testid="victory-map-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenMap();
                }}
                className="font-display text-sm sm:text-base font-bold py-2 rounded-xl bg-[#d9e9f5] hover:bg-[#c6ddf0] text-[#172638] border-2 border-[#172638] cursor-pointer"
              >
                Level Map
              </button>
            </div>

            <button
              type="button"
              data-testid="back-home-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onBackToTitle();
              }}
              className="text-sm font-bold py-1 text-[#4d6278] hover:text-[#172638] cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.phase === 'gameover') {
    const isSurvival = hud.gameMode === 'survival';
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0f1b29]/70">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gameover-modal-title"
          className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-[#f7f1e3] text-[#172638] border-4 border-[#172638] rounded-2xl shadow-[0_12px_0_#172638] p-5 sm:p-6 text-center"
        >
          <h2 id="gameover-modal-title" className="font-display text-3xl font-bold text-[#b8372b]">
            {isSurvival ? 'Endless Run Done!' : "Time's Up!"}
          </h2>
          <p className="mt-1 text-sm font-semibold text-[#4d6278]">
            {isSurvival
              ? `Reached Wave ${hud.survivalWave} with ${hud.missionsCompleted} rescues!`
              : `Good try! Clean ${hud.targetPct}% to pass Level ${hud.level}.`}
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <div className="p-2.5 rounded-xl bg-[#fffaf0] border-2 border-[#c9bea7]">
              <div className="text-[11px] font-bold uppercase text-[#5c6f82]">
                {isSurvival ? 'Wave' : 'Cleaned'}
              </div>
              <div className="font-display text-xl font-bold tabular-nums">
                {isSurvival ? hud.survivalWave : `${hud.clearedPct}%/${hud.targetPct}%`}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#fffaf0] border-2 border-[#c9bea7]">
              <div className="text-[11px] font-bold uppercase text-[#5c6f82]">Best</div>
              <div className="font-display text-xl font-bold tabular-nums">{hud.bestScore}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#fffaf0] border-2 border-[#c9bea7]">
              <div className="text-[11px] font-bold uppercase text-[#5c6f82]">Coins</div>
              <div className="font-display text-xl font-bold text-[#c47a11] tabular-nums">{hud.coins}</div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestartShift();
              }}
              className="font-display text-lg font-bold py-2.5 rounded-xl bg-[#d94436] hover:bg-[#c3372a] text-[#fffaf0] border-2 border-[#172638] shadow-[0_4px_0_#172638] cursor-pointer"
            >
              {isSurvival ? 'Play Again' : `Try Level ${hud.level} Again`}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenMap();
                }}
                className="font-display text-sm sm:text-base font-bold py-2 rounded-xl bg-[#d9e9f5] hover:bg-[#c6ddf0] text-[#172638] border-2 border-[#172638] cursor-pointer"
              >
                Level Map
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenShop();
                }}
                className="font-display text-sm sm:text-base font-bold py-2 rounded-xl bg-[#f4b23c] hover:bg-[#e5a22b] text-[#172638] border-2 border-[#172638] cursor-pointer"
              >
                Garage ({hud.coins})
              </button>
            </div>
            <button
              type="button"
              data-testid="back-home-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onBackToTitle();
              }}
              className="text-sm font-bold py-1 text-[#4d6278] hover:text-[#172638] cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

import React, { useState } from 'react';
import { canUnlockOrEquipGadget, GADGET_SPECS } from '../game/gadgets';
import { CAR_SKINS, canUnlockOrEquipSkin, getSkinSpec } from '../game/skins';
import {
  GadgetId,
  RegionPerksState,
  SkinId,
  UpgradeId,
  UpgradeLevels,
} from '../game/types';
import {
  canBuyUpgrade,
  getUpgradeCost,
  getUpgradeRequiredLevel,
  UPGRADE_SPECS,
} from '../game/upgrades';
import {
  getGarageRefuelCost,
  TRAILER_UNLOCK_COST,
} from '../game/worldSystems';
import { keyHint } from '../game/platform';
import { SnowCoinIcon, UpgradeIcon } from './GameIcons';
import { GarageTruckPreview } from './GarageTruckPreview';

interface ShopModalProps {
  coins: number;
  highestUnlockedLevel: number;
  upgrades: UpgradeLevels;
  equippedSkin: SkinId;
  unlockedSkins: SkinId[];
  equippedGadget: GadgetId;
  unlockedGadgets: GadgetId[];
  isOpenWorld: boolean;
  fuelPct: number;
  nearGarage: boolean;
  headlightsOn: boolean;
  trailerUnlocked: boolean;
  trailerHitched: boolean;
  perks: RegionPerksState;
  onBuyUpgrade: (id: UpgradeId) => void;
  onSelectOrBuySkin: (id: SkinId) => void;
  onSelectOrBuyGadget: (id: GadgetId) => void;
  onRefuel: () => void;
  onUnlockOrToggleTrailer: () => void;
  onToggleSnowChains: () => void;
  onToggleHeadlights: () => void;
  onClose: () => void;
}

function hexCss(n: number): string {
  return `#${n.toString(16).padStart(6, '0')}`;
}

const UPGRADE_VISUAL_TAGS: Record<UpgradeId, string> = {
  blade: 'Adds: Side Wings, Snow Deflector & LED Strobes',
  engine: 'Adds: Twin Exhaust Stacks & Hood Supercharger',
  tires: 'Adds: Heavy Tread & Studded Snow Chains',
  boost: 'Adds: Rear Nitro/Cocoa Pressure Tanks',
};

const GADGET_VISUAL_TAGS: Record<GadgetId, string> = {
  salt: 'Mount: Rear Spin-Disc Spreader + Salt Wake',
  magnet: 'Mount: Roof Magnet Coil + Pulsing Aura Ring',
  blower: 'Mount: Front Twin-Turbine Snow Cannon',
};

export const ShopModal: React.FC<ShopModalProps> = ({
  coins,
  highestUnlockedLevel,
  upgrades,
  equippedSkin,
  unlockedSkins,
  equippedGadget,
  unlockedGadgets,
  isOpenWorld,
  fuelPct,
  nearGarage,
  headlightsOn,
  trailerUnlocked,
  trailerHitched,
  perks,
  onBuyUpgrade,
  onSelectOrBuySkin,
  onSelectOrBuyGadget,
  onRefuel,
  onUnlockOrToggleTrailer,
  onToggleSnowChains,
  onToggleHeadlights,
  onClose,
}) => {
  const [tab, setTab] = useState<'upgrades' | 'skins' | 'gadgets' | 'service'>('upgrades');
  const [hoverSkin, setHoverSkin] = useState<SkinId | null>(null);
  const [hoverUpgrade, setHoverUpgrade] = useState<UpgradeId | null>(null);
  const [hoverGadget, setHoverGadget] = useState<GadgetId | null>(null);
  const [gadgetActivePreview, setGadgetActivePreview] = useState(true);

  const fuelRounded = Math.round(fuelPct);
  const refuelCost = getGarageRefuelCost(fuelPct, perks.discountPct);
  const trailerCost = perks.roadCaptainUnlocked ? 0 : TRAILER_UNLOCK_COST;
  const canUnlockTrailer = trailerUnlocked || coins >= trailerCost;

  const previewSkin = hoverSkin ?? equippedSkin;
  const previewGadget = hoverGadget ?? equippedGadget;
  const previewUpgrades: UpgradeLevels = hoverUpgrade
    ? {
        ...upgrades,
        [hoverUpgrade]: Math.min(5, (upgrades[hoverUpgrade] ?? 0) + 1),
      }
    : upgrades;

  const activeSkinName = getSkinSpec(previewSkin).name;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0f1b29]/70">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="garage-shop-title"
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#f7f1e3] text-[#172638] border-4 border-[#172638] rounded-2xl shadow-[0_12px_0_#172638] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#dcd2be] pb-3.5">
          <div>
            <h2
              id="garage-shop-title"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight"
            >
              Alpine Plow Garage
            </h2>
            <p className="text-sm font-semibold text-[#4d6278]">
              Hover or select items to preview live upgrades, paint, and gadget mounts!
            </p>
          </div>

          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#172638] text-[#ffd978] border-2 border-[#172638]">
            <SnowCoinIcon className="w-5 h-5" />
            <span className="font-display text-xl font-bold tabular-nums">
              {coins}
            </span>
          </div>
        </div>

        {/* Live 3D Turntable Truck Preview */}
        <div className="mt-3.5 relative">
          <GarageTruckPreview
            skinId={previewSkin}
            upgrades={previewUpgrades}
            gadgetId={previewGadget}
            gadgetActivePreview={gadgetActivePreview}
          />
          <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-[#0f1b29]/85 text-[#fffaf0] text-xs font-bold border border-[#334155]">
            {hoverSkin ? `Preview Paint: ${activeSkinName}` : `Paint: ${activeSkinName}`}
            {hoverUpgrade ? ` · +1 ${hoverUpgrade.toUpperCase()}` : ''}
          </div>
          <button
            type="button"
            data-testid="preview-gadget-toggle"
            onClick={(e) => {
              e.currentTarget.blur();
              setGadgetActivePreview((v) => !v);
            }}
            className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg text-xs font-display font-bold border cursor-pointer transition-colors ${
              gadgetActivePreview
                ? 'bg-[#f59e0b] text-[#172638] border-[#172638]'
                : 'bg-[#0f1b29]/85 text-[#cbd5e1] border-[#475569]'
            }`}
          >
            {gadgetActivePreview ? 'Gadget Active: ON' : 'Gadget Active: OFF'}
          </button>
        </div>

        {/* Garage Tabs */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              setTab('upgrades');
            }}
            className={`font-display text-xs sm:text-sm font-bold px-3 py-1.5 rounded-xl border-2 cursor-pointer transition-colors ${
              tab === 'upgrades'
                ? 'bg-[#172638] text-[#fffaf0] border-[#172638]'
                : 'bg-[#e7decb] hover:bg-[#dcd0b8] text-[#172638] border-[#c4b79e]'
            }`}
          >
            Truck Upgrades
          </button>
          <button
            type="button"
            data-testid="shop-skins-tab"
            onClick={(e) => {
              e.currentTarget.blur();
              setTab('skins');
            }}
            className={`font-display text-xs sm:text-sm font-bold px-3 py-1.5 rounded-xl border-2 cursor-pointer transition-colors ${
              tab === 'skins'
                ? 'bg-[#172638] text-[#fffaf0] border-[#172638]'
                : 'bg-[#e7decb] hover:bg-[#dcd0b8] text-[#172638] border-[#c4b79e]'
            }`}
          >
            Paint &amp; Skins
          </button>
          <button
            type="button"
            data-testid="shop-gadgets-tab"
            onClick={(e) => {
              e.currentTarget.blur();
              setTab('gadgets');
            }}
            className={`font-display text-xs sm:text-sm font-bold px-3 py-1.5 rounded-xl border-2 cursor-pointer transition-colors ${
              tab === 'gadgets'
                ? 'bg-[#172638] text-[#fffaf0] border-[#172638]'
                : 'bg-[#e7decb] hover:bg-[#dcd0b8] text-[#172638] border-[#c4b79e]'
            }`}
          >
            Gadgets{keyHint('G')}
          </button>
          <button
            type="button"
            data-testid="shop-service-tab"
            onClick={(e) => {
              e.currentTarget.blur();
              setTab('service');
            }}
            className={`font-display text-xs sm:text-sm font-bold px-3 py-1.5 rounded-xl border-2 cursor-pointer transition-colors ${
              tab === 'service'
                ? 'bg-[#172638] text-[#fffaf0] border-[#172638]'
                : 'bg-[#e7decb] hover:bg-[#dcd0b8] text-[#172638] border-[#c4b79e]'
            }`}
          >
            Gear, Trailer &amp; Perks
          </button>
        </div>

        {tab === 'upgrades' ? (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {UPGRADE_SPECS.map((spec) => {
              const lvl = upgrades[spec.id] ?? 0;
              const isMax = lvl >= spec.maxLevel;
              const cost = getUpgradeCost(spec.id, lvl);
              const requiredLevel = getUpgradeRequiredLevel(lvl);
              const levelLocked = !isMax && highestUnlockedLevel < requiredLevel;
              const affordable = canBuyUpgrade(coins, spec.id, upgrades, highestUnlockedLevel);

              return (
                <div
                  key={spec.id}
                  onMouseEnter={() => setHoverUpgrade(spec.id)}
                  onMouseLeave={() => setHoverUpgrade(null)}
                  className="flex flex-col justify-between gap-2.5 p-3.5 rounded-xl bg-[#fffaf0] border-2 border-[#c9bea7] hover:border-[#172638] transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#e7decb] border border-[#c4b79e] flex items-center justify-center shrink-0">
                      <UpgradeIcon id={spec.id} className="w-7 h-7" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-bold leading-tight">
                        {spec.name}
                      </h3>
                      <p className="mt-0.5 text-xs font-semibold text-[#4e6175] leading-snug">
                        {spec.description}
                      </p>
                      <p className="mt-1 text-[11px] font-bold text-[#9a5b13]">
                        {UPGRADE_VISUAL_TAGS[spec.id]}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div
                      className="flex items-center gap-1.5"
                      aria-label={`${spec.name} level ${lvl} of ${spec.maxLevel}`}
                    >
                      {Array.from({ length: spec.maxLevel }).map((_, i) => (
                        <span
                          key={i}
                          className={`w-3.5 h-2.5 rounded-sm border border-[#172638] ${
                            i < lvl ? 'bg-[#d94436]' : 'bg-[#ded4be]'
                          }`}
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      disabled={!affordable}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onBuyUpgrade(spec.id);
                      }}
                      className={`font-display text-xs sm:text-sm font-bold px-3 py-1.5 rounded-lg border-2 tabular-nums transition-colors ${
                        isMax
                          ? 'bg-[#d6e4dc] text-[#2c5e44] border-[#2c5e44] cursor-default'
                          : levelLocked
                            ? 'bg-[#e2e8f0] text-[#475569] border-[#94a3b8] cursor-not-allowed'
                            : affordable
                              ? 'bg-[#f4b23c] hover:bg-[#e3a029] text-[#172638] border-[#172638] cursor-pointer shadow-[0_2px_0_#172638]'
                              : 'bg-[#e3dac8] text-[#7b7466] border-[#b7ad99] cursor-not-allowed'
                      }`}
                    >
                      {isMax
                        ? 'MAXED'
                        : levelLocked
                          ? `Unlock Lv ${requiredLevel}`
                          : `Upgrade · ${cost}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : tab === 'skins' ? (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {CAR_SKINS.map((skin) => {
              const status = canUnlockOrEquipSkin(coins, skin.id, unlockedSkins);
              const isEquipped = equippedSkin === skin.id;

              return (
                <div
                  key={skin.id}
                  onMouseEnter={() => setHoverSkin(skin.id)}
                  onMouseLeave={() => setHoverSkin(null)}
                  className={`flex flex-col justify-between gap-3 p-3.5 rounded-xl border-2 transition-colors ${
                    isEquipped
                      ? 'bg-[#fff6dc] border-[#d98a1e]'
                      : 'bg-[#fffaf0] border-[#c9bea7] hover:border-[#172638]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {/* 3-color truck paint swatch */}
                    <div className="w-12 h-11 rounded-xl border-2 border-[#172638] overflow-hidden flex shrink-0">
                      <span
                        className="w-1/2 h-full"
                        style={{ backgroundColor: hexCss(skin.cabHex) }}
                      />
                      <span
                        className="w-1/4 h-full"
                        style={{ backgroundColor: hexCss(skin.hopperHex) }}
                      />
                      <span
                        className="w-1/4 h-full"
                        style={{ backgroundColor: hexCss(skin.bladeHex) }}
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-bold leading-tight">
                        {skin.name}
                      </h3>
                      <p className="mt-0.5 text-xs font-semibold text-[#4e6175] leading-snug">
                        {skin.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setHoverSkin(skin.id);
                      }}
                      className="text-xs font-bold text-[#3b5b7a] hover:text-[#172638] underline cursor-pointer"
                    >
                      Preview 3D
                    </button>

                    <button
                      type="button"
                      disabled={isEquipped || !status.affordable}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSelectOrBuySkin(skin.id);
                      }}
                      className={`font-display text-sm font-bold px-3.5 py-1.5 rounded-lg border-2 tabular-nums transition-colors ${
                        isEquipped
                          ? 'bg-[#d6e4dc] text-[#2c5e44] border-[#2c5e44] cursor-default'
                          : status.unlocked
                            ? 'bg-[#5ec8f2] hover:bg-[#44b5e2] text-[#172638] border-[#172638] cursor-pointer shadow-[0_2px_0_#172638]'
                            : status.affordable
                              ? 'bg-[#f4b23c] hover:bg-[#e3a029] text-[#172638] border-[#172638] cursor-pointer shadow-[0_2px_0_#172638]'
                              : 'bg-[#e3dac8] text-[#7b7466] border-[#b7ad99] cursor-not-allowed'
                      }`}
                    >
                      {isEquipped
                        ? 'EQUIPPED'
                        : status.unlocked
                          ? 'Equip Paint'
                          : `Unlock · ${skin.cost}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : tab === 'gadgets' ? (
          <div className="mt-4 grid grid-cols-1 gap-3">
            {GADGET_SPECS.map((g) => {
              const status = canUnlockOrEquipGadget(coins, g.id, unlockedGadgets);
              const isEquipped = equippedGadget === g.id;

              return (
                <div
                  key={g.id}
                  onMouseEnter={() => setHoverGadget(g.id)}
                  onMouseLeave={() => setHoverGadget(null)}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border-2 transition-colors ${
                    isEquipped
                      ? 'bg-[#fff6dc] border-[#d98a1e]'
                      : 'bg-[#fffaf0] border-[#c9bea7] hover:border-[#172638]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className="w-10 h-10 rounded-xl border-2 border-[#172638] shrink-0 flex items-center justify-center font-display text-lg font-bold text-[#172638]"
                      style={{ backgroundColor: g.accentHex }}
                    >
                      G
                    </span>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-display text-lg font-bold leading-tight">
                          {g.name}
                        </h3>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#e7decb] text-[#3e5368]">
                          {g.durationSec}s active · {g.cooldownSec}s cd
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-semibold text-[#4e6175] leading-snug">
                        {g.description}
                      </p>
                      <p className="mt-1 text-[11px] font-bold text-[#0e6288]">
                        {GADGET_VISUAL_TAGS[g.id]}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setHoverGadget(g.id);
                        setGadgetActivePreview(true);
                      }}
                      className="text-xs font-bold text-[#3b5b7a] hover:text-[#172638] underline cursor-pointer"
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      disabled={isEquipped || !status.affordable}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSelectOrBuyGadget(g.id);
                      }}
                      className={`font-display text-sm font-bold px-3.5 py-1.5 rounded-lg border-2 tabular-nums whitespace-nowrap transition-colors ${
                        isEquipped
                          ? 'bg-[#d6e4dc] text-[#2c5e44] border-[#2c5e44] cursor-default'
                          : status.unlocked
                            ? 'bg-[#5ec8f2] hover:bg-[#44b5e2] text-[#172638] border-[#172638] cursor-pointer shadow-[0_2px_0_#172638]'
                            : status.affordable
                              ? 'bg-[#f4b23c] hover:bg-[#e3a029] text-[#172638] border-[#172638] cursor-pointer shadow-[0_2px_0_#172638]'
                              : 'bg-[#e3dac8] text-[#7b7466] border-[#b7ad99] cursor-not-allowed'
                      }`}
                    >
                      {isEquipped
                        ? 'EQUIPPED'
                        : status.unlocked
                          ? 'Equip Gadget'
                          : `Unlock · ${g.cost}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3.5">
            {/* Diesel Tank & Fueling */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#fffaf0] border-2 border-[#c9bea7]">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display text-lg font-bold">Diesel Tank</h3>
                  <span
                    className={`text-xs font-extrabold px-2 py-0.5 rounded tabular-nums ${
                      fuelRounded < 22
                        ? 'bg-[#fee2e2] text-[#991b1b]'
                        : 'bg-[#e7decb] text-[#172638]'
                    }`}
                  >
                    {fuelRounded}% Full
                  </span>
                  {perks.discountPct > 0 && (
                    <span className="text-[11px] font-extrabold px-2 py-0.5 rounded bg-[#d1fae5] text-[#065f46]">
                      -{perks.discountPct}% Trust Discount
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs font-semibold text-[#4e6175]">
                  {nearGarage
                    ? 'Parked at garage pump — diesel tops up automatically or click below!'
                    : `Running out of diesel cuts truck speed to 28% reserve crawl. Drive onto any garage pad${keyHint('R')} or top up here.`}
                </p>
              </div>
              <button
                type="button"
                data-testid="shop-refuel-btn"
                disabled={!isOpenWorld || refuelCost === 0 || coins < refuelCost}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRefuel();
                }}
                className={`font-display text-sm font-bold px-3.5 py-2 rounded-lg border-2 tabular-nums whitespace-nowrap ${
                  !isOpenWorld
                    ? 'bg-[#e2e8f0] text-[#64748b] border-[#94a3b8] cursor-not-allowed'
                    : refuelCost === 0
                      ? 'bg-[#d6e4dc] text-[#2c5e44] border-[#2c5e44] cursor-default'
                      : coins >= refuelCost
                        ? 'bg-[#f4b23c] hover:bg-[#e3a029] text-[#172638] border-[#172638] cursor-pointer shadow-[0_2px_0_#172638]'
                        : 'bg-[#e3dac8] text-[#7b7466] border-[#b7ad99] cursor-not-allowed'
                }`}
              >
                {!isOpenWorld
                  ? 'Open-World Only'
                  : refuelCost === 0
                    ? 'TANK FULL'
                    : `Top Up · ${refuelCost}c`}
              </button>
            </div>

            {/* Twin-Axle Utility Cargo Trailer */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#fffaf0] border-2 border-[#c9bea7]">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display text-lg font-bold">
                    Twin-Axle Utility Trailer
                  </h3>
                  <span className="text-[11px] font-extrabold px-2 py-0.5 rounded bg-[#fef3c7] text-[#92400e]">
                    3× Cargo Capacity
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-semibold text-[#4e6175]">
                  Haul up to 3 chores at once with visible flatbed crates and realistic jackknife towing.{' '}
                  {perks.roadCaptainUnlocked
                    ? 'FREE with Road Captain (85% Region Trust)!'
                    : `Costs ${TRAILER_UNLOCK_COST} Coins or free at 85% Region Trust.`}
                </p>
              </div>
              <button
                type="button"
                data-testid="shop-trailer-btn"
                disabled={!isOpenWorld || !canUnlockTrailer}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUnlockOrToggleTrailer();
                }}
                className={`font-display text-sm font-bold px-3.5 py-2 rounded-lg border-2 tabular-nums whitespace-nowrap ${
                  !isOpenWorld
                    ? 'bg-[#e2e8f0] text-[#64748b] border-[#94a3b8] cursor-not-allowed'
                    : trailerUnlocked
                      ? trailerHitched
                        ? 'bg-[#10b981] hover:bg-[#059669] text-[#052e16] border-[#172638] cursor-pointer shadow-[0_2px_0_#172638]'
                        : 'bg-[#5ec8f2] hover:bg-[#44b5e2] text-[#172638] border-[#172638] cursor-pointer shadow-[0_2px_0_#172638]'
                      : canUnlockTrailer
                        ? 'bg-[#f4b23c] hover:bg-[#e3a029] text-[#172638] border-[#172638] cursor-pointer shadow-[0_2px_0_#172638]'
                        : 'bg-[#e3dac8] text-[#7b7466] border-[#b7ad99] cursor-not-allowed'
                }`}
              >
                {!isOpenWorld
                  ? 'Open-World Only'
                  : trailerUnlocked
                    ? trailerHitched
                      ? `Hitched · Unhitch${keyHint('Y')}`
                      : `Hitch Trailer${keyHint('Y')}`
                    : trailerCost === 0
                      ? 'Claim FREE Trailer'
                      : `Unlock · ${trailerCost}c`}
              </button>
            </div>

            {/* Headlights, Fog Lamps & Spiked Snow Chains */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#fffaf0] border-2 border-[#c9bea7]">
              <div>
                <h3 className="font-display text-lg font-bold">
                  Night Lights &amp; Spiked Snow Chains
                </h3>
                <p className="mt-0.5 text-xs font-semibold text-[#4e6175]">
                  Toggle Twin Headlights{keyHint('L')} anytime. Reach 45% Trust in {perks.regionName} for Bumper Amber Fog Lamps and Spiked Chains{keyHint('K')} (+35% ice grip &amp; -50% deep snow bog).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-testid="shop-headlights-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleHeadlights();
                  }}
                  className={`font-display text-xs sm:text-sm font-bold px-3 py-2 rounded-lg border-2 cursor-pointer ${
                    headlightsOn
                      ? 'bg-[#fef08a] text-[#172638] border-[#172638]'
                      : 'bg-[#e7decb] text-[#172638] border-[#c4b79e]'
                  }`}
                >
                  {headlightsOn ? 'Lights ON' : 'Lights OFF'}
                  {keyHint('L')}
                </button>
                <button
                  type="button"
                  data-testid="shop-chains-btn"
                  disabled={!isOpenWorld || !perks.snowChainsUnlocked}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleSnowChains();
                  }}
                  className={`font-display text-xs sm:text-sm font-bold px-3 py-2 rounded-lg border-2 ${
                    !isOpenWorld || !perks.snowChainsUnlocked
                      ? 'bg-[#e2e8f0] text-[#64748b] border-[#94a3b8] cursor-not-allowed'
                      : perks.chainsEquipped
                        ? 'bg-[#38bdf8] text-[#082032] border-[#172638] cursor-pointer'
                        : 'bg-[#e7decb] hover:bg-[#dcd0b8] text-[#172638] border-[#172638] cursor-pointer'
                  }`}
                >
                  {!perks.snowChainsUnlocked
                    ? 'Chains (45% Trust)'
                    : perks.chainsEquipped
                      ? `Chains ON${keyHint('K')}`
                      : `Fit Chains${keyHint('K')}`}
                </button>
              </div>
            </div>

            {/* Regional Reputation Perks */}
            <div className="p-3.5 rounded-xl bg-[#fffaf0] border-2 border-[#c9bea7]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold">
                  {perks.regionName} Reputation Perks
                </h3>
                <span className="font-display text-base font-bold text-[#0f766e] tabular-nums">
                  {perks.trust}% Trust
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full rounded-full bg-[#e5dcc9] overflow-hidden border border-[#b7ad99]">
                <div
                  className="h-full bg-[#10b981]"
                  style={{ width: `${perks.trust}%` }}
                />
              </div>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-bold">
                {[
                  {
                    pct: 25,
                    active: perks.freeCafeWarmup,
                    label: '25% · 15% Fuel Discount & Free Café Cocoa',
                  },
                  {
                    pct: 45,
                    active: perks.snowChainsUnlocked,
                    label: `45% · Amber Fog Lamps & Spiked Snow Chains${keyHint('K')}`,
                  },
                  {
                    pct: 65,
                    active: perks.heatedCabUnlocked,
                    label: '65% · Heated Arctic Cab (-50% chill, 2× warm-up)',
                  },
                  {
                    pct: 85,
                    active: perks.roadCaptainUnlocked,
                    label: '85% · Road Captain (Free Trailer & +25% Contracts)',
                  },
                ].map((tier) => (
                  <div
                    key={tier.pct}
                    className={`px-2.5 py-2 rounded-lg border ${
                      tier.active
                        ? 'bg-[#d1fae5] text-[#065f46] border-[#10b981]'
                        : 'bg-[#f2eadb] text-[#64748b] border-[#d6cbb6]'
                    }`}
                  >
                    {tier.active ? 'UNLOCKED · ' : 'LOCKED · '}
                    {tier.label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onClose();
            }}
            className="font-display text-lg font-bold px-6 py-2.5 rounded-xl bg-[#d94436] hover:bg-[#c3372a] text-[#fffaf0] border-2 border-[#172638] shadow-[0_4px_0_#172638] cursor-pointer"
          >
            Back to Driving
          </button>
        </div>
      </div>
    </div>
  );
};

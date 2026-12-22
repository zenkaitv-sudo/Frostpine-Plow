import React, { useEffect } from 'react';
import {
  ClipboardList,
  Clock,
  MapPin,
  Moon,
  ShieldCheck,
  Snowflake,
  Truck,
  X,
} from 'lucide-react';
import {
  NoticeBoardModalState,
  NoticeContract,
  RegionPerksState,
} from '../game/types';
import { SnowCoinIcon } from './GameIcons';

interface NoticeBoardModalProps {
  noticeBoard: NoticeBoardModalState;
  activeContract: NoticeContract | null;
  perks: RegionPerksState;
  isNightShift: boolean;
  onAcceptContract: (contractId: string) => void;
  onClose: () => void;
}

function formatTimeLimit(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

export const NoticeBoardModal: React.FC<NoticeBoardModalProps> = ({
  noticeBoard,
  activeContract,
  perks,
  isNightShift,
  onAcceptContract,
  onClose,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const bonusMult =
    (isNightShift ? 1.35 : 1) * (perks.roadCaptainUnlocked ? 1.25 : 1);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-[#0f1b29]/72">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="notice-board-title"
        data-testid="notice-board-modal"
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#f7efe0] text-[#172638] border-4 border-[#172638] rounded-2xl shadow-[0_12px_0_#172638] p-4 sm:p-6"
      >
        <div className="flex items-start justify-between gap-3 border-b-2 border-[#d8cbb2] pb-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#9a5b13]">
              <ClipboardList className="w-4 h-4" />
              <span>{noticeBoard.regionName} Dispatch</span>
              <span className="px-2 py-0.5 rounded bg-[#172638] text-[#ffd470]">
                Trust {perks.trust}%
              </span>
            </div>
            <h2
              id="notice-board-title"
              className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight"
            >
              {noticeBoard.townName} Notice Board
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close Notice Board"
            onClick={(e) => {
              e.currentTarget.blur();
              onClose();
            }}
            className="w-9 h-9 rounded-xl bg-[#e7decb] hover:bg-[#dcd0b8] border-2 border-[#172638] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-bold">
          {isNightShift && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#172638] text-[#fde68a] border border-[#334155]">
              <Moon className="w-3.5 h-3.5" />
              <span>Night Shift Active (+35% Pay)</span>
            </span>
          )}
          {perks.roadCaptainUnlocked && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#064e3b] text-[#a7f3d0] border border-[#059669]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Road Captain Bonus (+25% Pay)</span>
            </span>
          )}
          {activeContract && (
            <span className="px-2.5 py-1 rounded-lg bg-[#fef3c7] text-[#92400e] border border-[#d97706]">
              Active Contract: {activeContract.title} (accepting replaces it)
            </span>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3">
          {noticeBoard.contracts.map((contract) => {
            const previewCoins = Math.round(contract.rewardCoins * bonusMult);
            const KindIcon =
              contract.kind === 'storm_plow'
                ? Snowflake
                : contract.kind === 'ditch_rescue'
                  ? Truck
                  : MapPin;
            const kindLabel =
              contract.kind === 'storm_plow'
                ? 'Storm Emergency'
                : contract.kind === 'ditch_rescue'
                  ? 'Highway Winch Tow'
                  : 'Multi-Town Freight';
            const badgeStyle =
              contract.kind === 'storm_plow'
                ? 'bg-[#dbeafe] text-[#1e3a8a] border-[#60a5fa]'
                : contract.kind === 'ditch_rescue'
                  ? 'bg-[#fee2e2] text-[#991b1b] border-[#f87171]'
                  : 'bg-[#fef3c7] text-[#92400e] border-[#f59e0b]';

            return (
              <div
                key={contract.id}
                className="flex flex-col justify-between gap-3 p-3.5 sm:p-4 rounded-xl bg-[#fffaf0] border-2 border-[#c9bea7] hover:border-[#172638] transition-colors"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-extrabold uppercase tracking-wider ${badgeStyle}`}
                      >
                        <KindIcon className="w-3 h-3" />
                        <span>{kindLabel}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#4d6278] tabular-nums">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{formatTimeLimit(contract.timeLimitSec)} limit</span>
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-display text-xl font-bold text-[#172638]">
                      {contract.title}
                    </h3>
                    <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#475569] leading-snug">
                      {contract.summary}
                    </p>
                  </div>

                  <div className="flex flex-col items-end shrink-0">
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#172638] text-[#ffd978]">
                      <SnowCoinIcon className="w-4 h-4" />
                      <span className="font-display text-base font-bold tabular-nums">
                        +{previewCoins}
                      </span>
                    </div>
                    <span className="mt-1 text-[11px] font-extrabold text-[#047857]">
                      +{contract.trustReward}% {noticeBoard.regionName} Trust
                    </span>
                  </div>
                </div>

                {contract.stops.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[#334155]">
                    {contract.stops.map((stop, idx) => (
                      <span
                        key={`${contract.id}-stop-${idx}`}
                        className="px-2 py-0.5 rounded bg-[#ede4d1] border border-[#cfc2a8]"
                      >
                        {stop.label}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    data-testid={`accept-contract-${contract.kind}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onAcceptContract(contract.id);
                    }}
                    className="font-display text-sm sm:text-base font-bold px-4 py-2 rounded-xl bg-[#f4b23c] hover:bg-[#e3a029] text-[#172638] border-2 border-[#172638] shadow-[0_3px_0_#172638] cursor-pointer"
                  >
                    Accept Timed Contract
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

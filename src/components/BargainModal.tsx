import React from 'react';
import { CheckCircle2, Coins, Handshake, MessageCircle, X, XCircle } from 'lucide-react';
import { calculateSliderMoodPreview } from '../game/chores';
import { BargainModalState } from '../game/types';

interface BargainModalProps {
  bargain: BargainModalState;
  villagerTrust: number;
  onChangeSliderPay: (pay: number) => void;
  onSubmitOffer: (pay?: number) => void;
  onClose: () => void;
}

/**
 * Chore negotiation panel. Laid out wide for landscape phones so it fits without scrolling:
 * the job and the villager's words on the left, the offer slider, mood and buttons on the right.
 */
export const BargainModal: React.FC<BargainModalProps> = ({
  bargain,
  villagerTrust,
  onChangeSliderPay,
  onSubmitOffer,
  onClose,
}) => {
  const attemptBaseline = Math.max(
    36,
    72 + Math.round(villagerTrust * 0.2) - bargain.attempts * 15,
  );
  const preview = calculateSliderMoodPreview(
    bargain.basePay,
    bargain.sliderPay,
    attemptBaseline,
    villagerTrust,
  );

  const moodBarColor =
    preview.moodScore >= 75
      ? 'bg-[#22c55e]'
      : preview.moodScore >= 52
        ? 'bg-[#f59e0b]'
        : preview.moodScore >= 32
          ? 'bg-[#f97316]'
          : 'bg-[#ef4444]';

  const offerTag =
    bargain.sliderPay <= bargain.basePay
      ? 'Generous'
      : bargain.sliderPay <= Math.round(bargain.basePay * 1.2)
        ? 'Fair'
        : bargain.sliderPay <= Math.round(bargain.basePay * 1.45)
          ? 'Bold'
          : 'Risky!';

  return (
    <div
      data-testid="bargain-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-5 bg-[#0f1b29]/75 pointer-events-auto"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bargain-modal-title"
        className="w-full max-w-2xl max-h-full overflow-y-auto bg-[#f7f1e3] text-[#172638] border-4 border-[#172638] rounded-2xl shadow-[0_8px_0_#172638] p-3 sm:p-5"
      >
        {/* Header: who you're talking to and which try this is, on one line */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b-2 border-[#d8cdb7]">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#172638] text-[#ffd470] flex items-center justify-center shrink-0">
              <MessageCircle className="w-4 h-4" />
            </div>
            <h2
              id="bargain-modal-title"
              className="font-display text-lg sm:text-xl font-bold leading-tight truncate"
            >
              {bargain.villagerName}
            </h2>
            <span className="px-1.5 py-0.5 rounded-md bg-[#e0f2fe] text-[#0369a1] border border-[#7dd3fc] text-[10px] font-extrabold uppercase tracking-wider shrink-0">
              {bargain.villagerRole}
            </span>
            <span className="text-[11px] font-bold text-[#51677d] tabular-nums shrink-0">
              Try {bargain.attempts}/{bargain.maxAttempts}
            </span>
          </div>

          <button
            type="button"
            data-testid="close-bargain-btn"
            aria-label="Close chore negotiation"
            onClick={(e) => {
              e.currentTarget.blur();
              onClose();
            }}
            className="w-8 h-8 rounded-lg bg-[#e7decb] hover:bg-[#dad0ba] text-[#172638] border-2 border-[#172638] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-2.5 grid grid-cols-1 min-[560px]:grid-cols-2 gap-3">
          {/* Left: the job and what the villager said */}
          <div className="flex flex-col gap-2 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <span className="font-display text-base font-bold leading-tight">{bargain.title}</span>
              <span className="px-1.5 py-0.5 rounded-md bg-[#fef3c7] text-[#92400e] border border-[#f59e0b] text-[11px] font-extrabold shrink-0 tabular-nums">
                Fair ~{bargain.basePay}c
              </span>
            </div>
            <p className="text-xs font-semibold text-[#4d6278] leading-snug">{bargain.summary}</p>
            <p
              data-testid="bargain-villager-line"
              className="rounded-xl bg-[#e8f0f7] border-2 border-[#94b1cc] px-2.5 py-1.5 text-xs sm:text-sm font-bold text-[#172638] leading-snug"
            >
              {bargain.dialogLine}
            </p>
          </div>

          {/* Right: your offer and the villager's mood, or how the talk ended */}
          {bargain.status === 'negotiating' && (
            <div className="flex flex-col gap-2 rounded-xl bg-[#fff6dc] border-2 border-[#d98a1e] p-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="bargain-pay-slider"
                  className="text-[11px] font-extrabold uppercase tracking-wider text-[#78350f]"
                >
                  Your offer
                </label>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-[#172638] text-[#fffaf0]">
                    {offerTag}
                  </span>
                  <span
                    data-testid="bargain-slider-value"
                    className="font-display text-lg font-bold text-[#b45309] tabular-nums"
                  >
                    {bargain.sliderPay} Coins
                  </span>
                </div>
              </div>

              <div>
                <input
                  id="bargain-pay-slider"
                  data-testid="bargain-pay-slider"
                  type="range"
                  min={bargain.minAskPay}
                  max={bargain.maxAskPay}
                  step={1}
                  value={bargain.sliderPay}
                  onChange={(e) => onChangeSliderPay(parseInt(e.target.value, 10))}
                  className="w-full accent-[#d94436] cursor-pointer"
                />
                <div className="flex items-center justify-between text-[10px] font-bold text-[#78350f] tabular-nums">
                  <span>{bargain.minAskPay}c</span>
                  <span>Fair {bargain.basePay}c</span>
                  <span>{bargain.maxAskPay}c</span>
                </div>
              </div>

              {/* Mood: how the villager feels about this offer */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#4d6278] shrink-0">
                  Mood
                </span>
                <div className="flex-1 h-2.5 rounded-full bg-[#e2e8f0] overflow-hidden border border-[#94a3b8]">
                  <div
                    data-testid="bargain-mood-bar"
                    className={`h-full transition-all duration-150 ${moodBarColor}`}
                    style={{ width: `${preview.moodScore}%` }}
                  />
                </div>
                <span
                  data-testid="bargain-mood-label"
                  className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-[#172638] text-[#ffd470] shrink-0 tabular-nums"
                >
                  {preview.moodLabel} ({preview.moodScore}%)
                </span>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  data-testid="bargain-submit-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSubmitOffer(bargain.sliderPay);
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 font-display text-sm sm:text-base font-bold py-2 px-2.5 rounded-xl bg-[#d94436] hover:bg-[#c3372a] text-[#fffaf0] border-2 border-[#172638] shadow-[0_3px_0_#172638] cursor-pointer"
                >
                  <Coins className="w-4 h-4 shrink-0" />
                  <span>Offer {bargain.sliderPay}c</span>
                </button>

                <button
                  type="button"
                  data-testid="bargain-accept-fair-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSubmitOffer(bargain.basePay);
                  }}
                  className="flex items-center justify-center gap-1.5 font-display text-sm sm:text-base font-bold py-2 px-2.5 rounded-xl bg-[#10b981] hover:bg-[#059669] text-[#052e16] border-2 border-[#172638] shadow-[0_3px_0_#172638] cursor-pointer"
                >
                  <Handshake className="w-4 h-4 shrink-0" />
                  <span>Take {bargain.basePay}c</span>
                </button>
              </div>
            </div>
          )}

          {bargain.status === 'accepted' && (
            <div className="flex flex-col justify-center gap-2 rounded-xl bg-[#dcfce7] border-2 border-[#16a34a] p-3 text-center">
              <div className="flex items-center justify-center gap-1.5 font-display text-lg font-bold text-[#166534]">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>Deal: {bargain.sliderPay} Coins!</span>
              </div>
              <p className="text-xs font-semibold text-[#15803d]">Follow the arrow to the job.</p>
              <button
                type="button"
                data-testid="bargain-done-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onClose();
                }}
                className="w-full font-display text-base font-bold py-2 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white border-2 border-[#172638] shadow-[0_3px_0_#172638] cursor-pointer"
              >
                Start Chore!
              </button>
            </div>
          )}

          {bargain.status === 'walked_away' && (
            <div className="flex flex-col justify-center gap-2 rounded-xl bg-[#fee2e2] border-2 border-[#dc2626] p-3 text-center">
              <div className="flex items-center justify-center gap-1.5 font-display text-lg font-bold text-[#991b1b]">
                <XCircle className="w-5 h-5 shrink-0" />
                <span>Talk Ended</span>
              </div>
              <p className="text-xs font-semibold text-[#b91c1c]">
                Try another neighbor, or offer closer to fair next time.
              </p>
              <button
                type="button"
                data-testid="bargain-walked-close-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onClose();
                }}
                className="w-full font-display text-base font-bold py-2 rounded-xl bg-[#e7decb] hover:bg-[#dcd0b8] text-[#172638] border-2 border-[#172638] cursor-pointer"
              >
                Okay
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

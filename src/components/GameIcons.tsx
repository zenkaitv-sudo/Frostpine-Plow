import React from 'react';
import { UpgradeId } from '../game/types';

export const FrostpineTitleEmblem: React.FC = () => (
  <svg
    viewBox="0 0 420 156"
    className="w-[min(390px,86vw)] short:w-[min(250px,40vw)] h-auto drop-shadow-[0_6px_16px_rgba(16,28,46,0.42)]"
    aria-label="Frostpine Plow"
    role="img"
  >
    {/* Alpine Crest Shield */}
    <path
      d="M42 22 L70 10 L98 22 L92 66 L70 82 L48 66 Z"
      fill="#1b2d42"
      stroke="#f4b23c"
      strokeWidth="3.5"
      strokeLinejoin="round"
    />
    {/* Pine & Mountain inside Crest */}
    <path d="M70 20 L86 48 L54 48 Z" fill="#3e7d5d" stroke="#f2f6fa" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M52 54 L88 54 L84 66 L70 73 L56 66 Z" fill="#f4a62a" stroke="#1b2d42" strokeWidth="1.8" />
    {/* Title Lockup */}
    <text
      x="114"
      y="56"
      fill="#fff9ed"
      stroke="#19293d"
      strokeWidth="7"
      paintOrder="stroke fill"
      fontFamily="'Fredoka', 'Plus Jakarta Sans', sans-serif"
      fontWeight="700"
      fontSize="42"
      letterSpacing="1"
    >
      FROSTPINE
    </text>
    <text
      x="116"
      y="102"
      fill="#f5b33d"
      stroke="#19293d"
      strokeWidth="7"
      paintOrder="stroke fill"
      fontFamily="'Fredoka', 'Plus Jakarta Sans', sans-serif"
      fontWeight="700"
      fontSize="46"
      letterSpacing="2.5"
    >
      PLOW
    </text>
    {/* Decorative Plow Swoosh Bar */}
    <path
      d="M116 116 L372 116 L356 126 L116 126 Z"
      fill="#d94436"
      stroke="#19293d"
      strokeWidth="3"
      strokeLinejoin="round"
    />
  </svg>
);

export const SnowCoinIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#f4b23c" stroke="#1e2d40" strokeWidth="2" />
    <circle cx="12" cy="12" r="7" fill="#ffd978" />
    <path
      d="M12 7 V17 M7.8 9.5 L16.2 14.5 M16.2 9.5 L7.8 14.5"
      stroke="#a8620c"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
  </svg>
);

export const SnowPlowIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M3 16 L8 7 L19 7 L21 13 L18 16 Z"
      fill="#d94436"
      stroke="#18273a"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M10 9 H17 L18.5 12 H10 Z" fill="#9bd7f5" />
    <path d="M1 17 L4 11 L6 12 L4 19 Z" fill="#f4b23c" stroke="#18273a" strokeWidth="1.6" />
    <circle cx="9" cy="17.5" r="2.2" fill="#232c38" stroke="#e8eff6" strokeWidth="1.2" />
    <circle cx="17" cy="17.5" r="2.2" fill="#232c38" stroke="#e8eff6" strokeWidth="1.2" />
  </svg>
);

export const UpgradeIcon: React.FC<{ id: UpgradeId; className?: string }> = ({
  id,
  className = 'w-7 h-7',
}) => {
  switch (id) {
    case 'blade':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M3 15 L7 6 L17 6 L21 15 L12 19 Z"
            fill="#f4b23c"
            stroke="#1b2b3d"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M12 6 V19" stroke="#1b2b3d" strokeWidth="2" />
        </svg>
      );
    case 'engine':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect
            x="4"
            y="8"
            width="16"
            height="10"
            rx="2"
            fill="#d94436"
            stroke="#1b2b3d"
            strokeWidth="2"
          />
          <path d="M9 5 H15 M12 5 V8 M13 10 L10 14 H14 L11 17" stroke="#ffd978" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
    case 'tires':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" fill="#25303d" stroke="#121c27" strokeWidth="2" />
          <circle cx="12" cy="12" r="4" fill="#dce5ee" stroke="#121c27" strokeWidth="1.5" />
          <path d="M12 3 V5 M12 19 V21 M3 12 H5 M19 12 H21" stroke="#f4b23c" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'boost':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M13 2 L5 14 H11 L10 22 L19 10 H13 Z"
            fill="#56c2f0"
            stroke="#1b2b3d"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};

export const MuteIcon: React.FC<{ muted: boolean }> = ({ muted }) => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
    <path
      d="M4 9 H8 L14 4 V20 L8 15 H4 Z"
      fill="currentColor"
      strokeLinejoin="round"
    />
    {muted ? (
      <path d="M17 9 L21 15 M21 9 L17 15" stroke="#ff7666" strokeWidth="2.2" strokeLinecap="round" />
    ) : (
      <path d="M17 8.5 C19 10.5 19 13.5 17 15.5 M19.5 6 C22.5 9.5 22.5 14.5 19.5 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
    )}
  </svg>
);

export const PauseIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
    <rect x="6" y="5" width="4.5" height="14" rx="1.5" fill="currentColor" />
    <rect x="13.5" y="5" width="4.5" height="14" rx="1.5" fill="currentColor" />
  </svg>
);

export const ResetIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
    <path
      d="M4 12 A8 8 0 1 1 7 18 M4 7 V12 H9"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </svg>
);

export const WeatherIcon: React.FC<{
  weather: 'winter' | 'autumn' | 'spring' | 'summer' | 'monsoon' | 'blizzard' | 'aurora';
  className?: string;
}> = ({ weather, className = 'w-4 h-4' }) => {
  switch (weather) {
    case 'winter':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M12 2 V22 M3.5 7 L20.5 17 M20.5 7 L3.5 17"
            stroke="#bae6fd"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="12" cy="12" r="2.5" fill="#ffffff" />
        </svg>
      );
    case 'autumn':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M12 3 L14.5 8 L19.5 7.5 L16 12 L19 16.5 L13.5 15.5 L12 20.5 L10.5 15.5 L5 16.5 L8 12 L4.5 7.5 L9.5 8 Z"
            fill="#f58a2c"
            stroke="#fff3d6"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'spring':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="6.5" r="3.4" fill="#ffb7cc" />
          <circle cx="17.2" cy="10.5" r="3.4" fill="#ffb7cc" />
          <circle cx="15.2" cy="16.5" r="3.4" fill="#ffb7cc" />
          <circle cx="8.8" cy="16.5" r="3.4" fill="#ffb7cc" />
          <circle cx="6.8" cy="10.5" r="3.4" fill="#ffb7cc" />
          <circle cx="12" cy="12" r="2.6" fill="#ffe07d" />
        </svg>
      );
    case 'summer':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="5" fill="#ffd166" />
          <path
            d="M12 2 V5 M12 19 V22 M2 12 H5 M19 12 H22 M5 5 L7 7 M17 17 L19 19 M19 5 L17 7 M7 17 L5 19"
            stroke="#ffd166"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'monsoon':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M7 13 H17.5 C19.5 13 21 11.6 21 9.8 C21 8.1 19.7 6.8 18 6.6 C17.4 4.5 15.4 3 13 3 C10.3 3 8.1 5 7.8 7.5 C5.7 7.6 4 9.1 4 11 C4 12.1 5.3 13 7 13 Z"
            fill="#93c5fd"
          />
          <path
            d="M8.5 16 L7.5 19.5 M12.5 16 L11.5 19.5 M16.5 16 L15.5 19.5"
            stroke="#38bdf8"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'blizzard':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M3 8 H16 C18 8 18 5 16 5 M4 13 H19 C21 13 21 16 19 16 M6 18 H14"
            stroke="#9be0ff"
            strokeWidth="2.1"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );
    case 'aurora':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M16 4 A7.5 7.5 0 1 0 20 15.5 A6 6 0 0 1 16 4 Z"
            fill="#6ee7b7"
          />
          <circle cx="17.5" cy="7" r="1.4" fill="#fde68a" />
        </svg>
      );
  }
};

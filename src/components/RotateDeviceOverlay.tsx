import React from 'react';
import { RotateCw, Smartphone } from 'lucide-react';

/** Covers the game on phones / tablets held upright: the HUD and touch controls are laid out for landscape. */
export const RotateDeviceOverlay: React.FC = () => (
  <div
    data-testid="rotate-device-overlay"
    role="alert"
    className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-3 p-6 bg-[#0b1422]/95 text-center pointer-events-auto"
  >
    <div className="relative w-20 h-20 flex items-center justify-center">
      <Smartphone className="w-14 h-14 text-[#ffd470] rotate-90" />
      <RotateCw className="absolute top-0 right-0 w-7 h-7 text-[#38bdf8]" />
    </div>
    <h2 className="font-display text-2xl font-bold text-[#fff9ed]">Turn your phone sideways</h2>
    <p className="max-w-[260px] text-sm font-semibold text-[#9fc2e3]">Frostpine Plow plays in landscape.</p>
  </div>
);

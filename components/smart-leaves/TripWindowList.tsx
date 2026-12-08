import React from 'react';
import { TripWindow } from '@/lib/smartLeaves';
import { TripWindowCard } from './TripWindowCard';
import { GatedTripOverlay } from './GatedTripOverlay';

interface Props {
  windows: TripWindow[];
  gatingResult: {
    visibleWindows: TripWindow[];
    lockedCount: number;
    totalRecoveredDaysLocked: number;
  };
}

export function TripWindowList({ windows, gatingResult }: Props) {
  if (windows.length === 0) {
    return (
      <div className="flex flex-col py-6 items-center justify-center gap-4 bg-[#161616] rounded-[12px] border border-[#2563EB]/30">
        <p className="text-[13px] font-normal text-slate-400 tracking-wide">
          No Trip Windows Found
        </p>
      </div>
    );
  }

  const visibleWindows = gatingResult.visibleWindows;
  const hasLocked = gatingResult.lockedCount > 0;

  return (
    <div className="flex flex-col gap-3">
      {visibleWindows.map(w => (
        <div key={w.id} className="relative">
            <TripWindowCard window={w} />
        </div>
      ))}
    </div>
  );
}

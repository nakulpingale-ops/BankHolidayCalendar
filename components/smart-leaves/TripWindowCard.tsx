import React from 'react';
import { TripWindow } from '@/lib/smartLeaves';
import { Star } from 'lucide-react';

interface Props {
  window: TripWindow;
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const fromKey = (key: string) => {
    const [y, m, d] = key.split('-');
    return new Date(Number(y), Number(m) - 1, Number(d));
};

export function TripWindowCard({ window: w }: Props) {
  const isNaturalGroup = w.leaveDaysNeeded === 0;
  const isMaximized = !w.isProvisional && (isNaturalGroup
      ? w.length >= 4
      : (w.length >= (w.leaveDaysNeeded + 4) && w.length > w.naturalLineage));

  const opacity = Math.min(1, 0.12 + (w.length - 3) * 0.15);
  const dynamicBg = `rgba(37, 99, 235, ${opacity})`;

  const s = fromKey(w.startDate);
  const e = fromKey(w.endDate);
  
  const sM = MONTHS[s.getMonth()].slice(0, 3).toUpperCase();
  const eM = MONTHS[e.getMonth()].slice(0, 3).toUpperCase();
  
  let topDateStr = '';
  if (sM === eM && s.getFullYear() === e.getFullYear()) topDateStr = `${sM} ${s.getFullYear()}`;
  else if (s.getFullYear() === e.getFullYear()) topDateStr = `${sM}–${eM} ${s.getFullYear()}`;
  else topDateStr = `${sM} ${s.getFullYear()} – ${eM} ${e.getFullYear()}`;

  const formatD = (d: Date) => `${d.toLocaleDateString('en-US', { weekday: 'short' })}, ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;

  return (
    <>
    <div className={`flex flex-col border-b border-[#2563EB]/30 overflow-hidden bg-[#161616] rounded-[12px] shadow-sm`}>
      <div className="flex flex-col rounded-tl-[12px]" style={{ backgroundColor: dynamicBg, borderLeft: `3px solid ${isMaximized ? '#FFB81C' : '#2563EB'}` }}>
        <div className="flex flex-col pl-[13px] pr-3.5 pt-4 pb-3">
          <div className="flex items-start justify-between w-full">
            <div className="flex-1 flex flex-col items-start gap-1">
              <span className="text-[13px] font-medium text-white/50 uppercase tracking-wide leading-tight mb-0.5">
                {topDateStr}
              </span>
              <div className="inline-flex items-center text-[11px] font-normal text-[#A3E635] leading-tight -mt-[2px]">
                {w.leaveDaysNeeded === 0 ? 'No Leaves Needed' : `Leaves Availed: ${w.leaveDaysNeeded}`}
              </div>
              <div className="flex items-center gap-1 leading-tight -mt-[2px]">
                {isMaximized && <Star className="text-[#FFB81C] shrink-0 -ml-0.5 w-[18px] h-[18px]" fill="currentColor" />}
                <span className={`text-[16px] font-bold tracking-tight leading-tight ${isMaximized ? 'text-[#FFB81C]' : 'text-white'}`}>
                  {w.length}-Day Trip Window
                </span>
              </div>
              <div className="text-[12px] font-medium text-white/80 leading-tight mt-0.5 pb-[6px]">
                {`${formatD(s)} - ${formatD(e)} ${e.getFullYear()}`}
              </div>
            </div>
          </div>

          {w.isProvisional && (
            <div className="flex items-center gap-1 mt-1.5">
              <span className="text-[10px] text-amber-400/70 font-normal">Recurring weekends only · RBI holidays pending</span>
            </div>
          )}
        </div>
      </div>
    </div>
    {w.leaveDaysNeeded > 0 && (
      <div className="w-full text-center mt-3 pb-2">
        <span className="text-[12px] font-medium text-[#F59E0B]/90">
          To unlock all 100+ Trip Windows, Download the App
        </span>
      </div>
    )}
    </>
  );
}

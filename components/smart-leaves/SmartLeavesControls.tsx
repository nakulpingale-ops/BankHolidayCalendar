import React from 'react';
import { ChevronDown } from 'lucide-react';

interface Props {
  monthFilter: number | 'All';
  setMonthFilter: (val: number | 'All') => void;
  durationFilter: number | 'All';
  setDurationFilter: (val: number | 'All') => void;
  availableDurations: number[];
}

export function SmartLeavesControls({
  monthFilter,
  setMonthFilter,
  durationFilter,
  setDurationFilter,
  availableDurations
}: Props) {
  
  const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  return (
    <div className="hidden flex-col relative z-20">

      <div className="flex items-center gap-2 w-full -mt-2">
        <div className="relative flex-1">
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value === 'All' ? 'All' : Number(e.target.value))}
            className="flex h-[38px] items-center justify-between gap-2 rounded-[10px] pl-3 pr-8 transition-all w-full bg-[#2563EB] text-white shadow-sm hover:opacity-90 appearance-none text-[13px] font-medium tracking-wide"
          >
            <option value="All">All Months</option>
            {MONTHS.map((m, i) => (
              <option key={i} value={i}>{m}</option>
            ))}
          </select>
          <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-white pointer-events-none" />
        </div>

        <div className="relative flex-1">
          <select
            value={durationFilter}
            onChange={(e) => setDurationFilter(e.target.value === 'All' ? 'All' : Number(e.target.value))}
            className="flex h-[38px] items-center justify-between gap-2 rounded-[10px] pl-3 pr-8 transition-all w-full bg-[#2563EB] text-white shadow-sm hover:opacity-90 appearance-none text-[13px] font-medium tracking-wide"
          >
            <option value="All">All Windows</option>
            {availableDurations.map(len => (
              <option key={len} value={len}>{len} Days</option>
            ))}
          </select>
          <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-white pointer-events-none" />
        </div>
      </div>
      
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 px-1 w-full mt-1.5">
          <div className="flex items-center gap-1.5 px-2 py-0.5 bg-transparent transition-all shrink-0 -ml-2">
              <div className="w-[10px] h-[10px] rounded-full bg-[#2563EB] shrink-0"></div>
              <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400 tracking-tight whitespace-nowrap">Trip Window</span>
          </div>
          <div className="flex items-center gap-1.5 px-2 py-0.5 bg-transparent transition-all shrink-0">
              <div className="w-[5px] h-[5px] rounded-full bg-[#A3E635] shrink-0"></div>
              <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400 tracking-tight whitespace-nowrap">Leave Availed</span>
          </div>
          <div className="flex items-center gap-1.5 px-2 py-0.5 bg-transparent transition-all shrink-0">
              <div className="w-[5px] h-[5px] rounded-full bg-red-500 shrink-0"></div>
              <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400 tracking-tight whitespace-nowrap">Bank Holiday</span>
          </div>
      </div>
    </div>
  );
}

import React, { useState, useRef, useEffect } from 'react';
import { Minus, Plus, Info } from 'lucide-react';

interface Props {
  leaveCount: number;
  setLeaveCount: (val: number) => void;
  onRefresh: () => void;
}

export function LeaveCountSelector({ leaveCount, setLeaveCount, onRefresh }: Props) {
  const [showInfo, setShowInfo] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popupRef.current && !popupRef.current.contains(event.target as Node)) {
        setShowInfo(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <div className="w-[18px] h-[18px] bg-slate-200/20 rounded flex items-center justify-center -mt-[2px] overflow-hidden">
          <img src="/1day%20leave.png" alt="Leave icon" className="w-[14px] h-[14px] object-contain brightness-0 invert" />
        </div>
        <span className="text-lg font-normal leading-tight tracking-[-0.015em] text-slate-900 dark:text-white">Leaves Up My Sleeve</span>
        <div className="relative" ref={popupRef}>
          <button
            className={`flex items-center justify-center active:scale-95 transition-all -ml-1.5 p-1 rounded-full ${showInfo ? 'text-[#A3E635]' : 'text-[#2563EB]'}`}
            onClick={() => setShowInfo(!showInfo)}
          >
            <Info size={18} />
          </button>
          {showInfo && (
            <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-64 p-3 bg-[#161616] border border-[#A3E635] rounded-xl shadow-lg z-50">
              <p className="text-sm text-slate-200 text-center leading-relaxed">
                Select how many leave days you want to take to see possible trip combinations.
              </p>
              <div className="absolute -top-[5px] left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-[#161616] border-t border-l border-[#A3E635] rotate-45"></div>
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2">
          {[0, 1, 2, 3].map((val) => (
            <button
              key={val}
              onClick={() => setLeaveCount(val)}
              className={`flex items-center justify-center w-11 h-11 rounded-[12px] text-sm font-normal transition-all border ${leaveCount === val
                ? 'border-transparent bg-[#A3E635] text-slate-900 shadow-md shadow-[#A3E635]/20 scale-105'
                : 'border-[#A3E635]/50 bg-[#161616] text-slate-400'
                }`}
            >
              {val}
            </button>
          ))}
        </div>

        <div className="w-[110px] flex items-center h-11 px-2 rounded-[12px] bg-[#A3E635] shadow-sm">
          <button
            onClick={() => setLeaveCount(Math.max(0, leaveCount - 1))}
            className="w-8 h-8 flex items-center justify-center text-slate-900 hover:bg-black/10 rounded-lg transition-all"
          >
            <Minus size={18} />
          </button>
          <div className="flex-1 text-center">
            <span className="text-sm font-normal text-slate-900">{leaveCount}</span>
          </div>
          <button
            onClick={() => setLeaveCount(leaveCount + 1)}
            className="w-8 h-8 flex items-center justify-center text-slate-900 hover:bg-black/10 rounded-lg transition-all"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

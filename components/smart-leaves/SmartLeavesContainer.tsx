"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { useHolidayData } from '@/lib/HolidayContext';
import { generateTripWindows } from '@/lib/smartLeavesAdapter';
import { computeSmartLeavesGating } from '@/lib/smartLeavesGating';
import { LeaveCountSelector } from './LeaveCountSelector';
import { SmartLeavesControls } from './SmartLeavesControls';
import { TripWindowList } from './TripWindowList';
import { TripWindowCard } from './TripWindowCard';
import { CalendarSection } from './CalendarSection';
import { GatedTripOverlay } from './GatedTripOverlay';
import { Sparkles, Info, CalendarOff, ChevronLeft, ChevronRight, Calendar, List, Download } from 'lucide-react';
import { Roboto_Slab } from 'next/font/google';
import Link from 'next/link';
import Image from 'next/image';
import { DownloadQRModal } from '../DownloadQRModal';

const robotoSlab = Roboto_Slab({ subsets: ["latin"], weight: ["400", "700"] });

export function SmartLeavesContainer() {
  const { getHolidays, selectedState } = useHolidayData();
  const [leaveCount, setLeaveCount] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('list');
  const [monthFilter, setMonthFilter] = useState<number | 'All'>('All');
  const [durationFilter, setDurationFilter] = useState<number | 'All'>('All');
  const [visibleMonth, setVisibleMonth] = useState<Date>(new Date(2026, 0, 1));
  const [currentWindowIndex, setCurrentWindowIndex] = useState(0);
  const [isClient, setIsClient] = useState(false);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const rawWindows = useMemo(() => {
    if (!isClient) return [];
    const holidayItems = getHolidays(selectedState, 2026);
    return generateTripWindows(holidayItems, leaveCount);
  }, [getHolidays, selectedState, leaveCount, isClient]);

  const availableDurations = useMemo(() => {
    const lengths = rawWindows.map(w => w.length);
    return Array.from(new Set(lengths)).sort((a, b) => a - b);
  }, [rawWindows]);

  const filteredWindows = useMemo(() => {
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    return rawWindows.filter(w => {
      const startMonth = Number(w.startDate.split('-')[1]) - 1;
      const monthMatches = monthFilter === 'All' || startMonth === monthFilter;
      const durationMatches = durationFilter === 'All' || w.length === durationFilter;
      const isFutureOrActive = w.endDate >= todayStr;

      return monthMatches && durationMatches && isFutureOrActive;
    });
  }, [rawWindows, monthFilter, durationFilter]);

  const gatingResult = useMemo(() => {
    return computeSmartLeavesGating(filteredWindows, false, leaveCount);
  }, [filteredWindows, leaveCount]);

  useEffect(() => {
    setCurrentWindowIndex(0);
  }, [leaveCount, monthFilter, durationFilter]);

  const activeTrip = filteredWindows[currentWindowIndex] || filteredWindows[0];

  const isActiveWindowLocked = useMemo(() => {
    if (!activeTrip) return false;
    // Window is locked if it's not in the visibleWindows array
    return !gatingResult.visibleWindows.some(w => w.id === activeTrip.id);
  }, [activeTrip, gatingResult.visibleWindows]);

  const handleCalPrevWindow = () => {
    setCurrentWindowIndex(prev => Math.max(0, prev - 1));
  };

  const handleCalNextWindow = () => {
    setCurrentWindowIndex(prev => Math.min(filteredWindows.length - 1, prev + 1));
  };

  useEffect(() => {
    if (activeTrip) {
      const [y, m, d] = activeTrip.startDate.split('-');
      setVisibleMonth(new Date(Number(y), Number(m) - 1, 1));
    }
  }, [activeTrip]);

  const highlightedDates = useMemo(() => {
    if (!activeTrip) return new Set<string>();
    return new Set(activeTrip.dates);
  }, [activeTrip]);

  const leaveDates = useMemo(() => {
    if (!activeTrip) return new Set<string>();
    return new Set(activeTrip.requiredLeaveDates);
  }, [activeTrip]);

  const continuationEdges = useMemo(() => {
    if (!activeTrip) return {};

    const visibleMonthStr = `${visibleMonth.getFullYear()}-${String(visibleMonth.getMonth() + 1).padStart(2, '0')}`;
    const firstDayIso = `${visibleMonthStr}-01`;

    const lastDay = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0);
    const lastDayIso = `${visibleMonthStr}-${String(lastDay.getDate()).padStart(2, '0')}`;

    const hasFrom = activeTrip.startDate < firstDayIso && activeTrip.endDate >= firstDayIso;
    const hasInto = activeTrip.endDate > lastDayIso && activeTrip.startDate <= lastDayIso;

    return {
      from: hasFrom ? firstDayIso : null,
      into: hasInto ? lastDayIso : null
    };
  }, [activeTrip, visibleMonth]);

  if (!isClient) return null;

  return (
    <div className="w-full flex flex-col -mt-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-4 gap-4">
        {/* Section Header */}
        <div className="flex flex-col gap-2 w-full">
          <div className="flex items-center gap-2">
            <img src="/ai.png" alt="Smart Leave Planner" className="w-[26px] h-[26px] object-contain brightness-0 invert" />
            <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2 flex-wrap">
              Smart Leave Planner
              <span className="bg-[#F59E0B]/10 text-[#F59E0B] px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-[0.1em] border border-[#F59E0B]/20 ml-1">
                App Exclusive
              </span>
            </h2>
          </div>
          <div className="max-w-none -mt-1">
            <span className={`text-[17px] font-bold text-slate-200 leading-tight ${robotoSlab.className}`}>
              Your next 5-day trip uses only 2 days of leave.{' '}
            </span>
            <span className="text-[14px] font-medium text-slate-400 leading-tight">
              Smart Leaves uncovers hidden trips around weekends and holidays.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-6 shrink-0 w-full md:w-auto justify-between md:justify-end mt-2 md:mt-0">
          {/* Download App Button */}
          <div className="flex items-center flex-shrink-0">
            {/* Mobile: Link directly to Play Store */}
            <Link
              href="https://play.google.com/store/apps/details?id=com.holbank.bankholiday"
              target="_blank"
              rel="noopener noreferrer"
              className="flex md:hidden items-center justify-center gap-2 h-[38px] px-3.5 bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-[13px] font-medium rounded-[10px] transition-all shadow-sm active:scale-95"
              aria-label="Download BANKODE app from Google Play Store"
            >
              <Download className="w-[14px] h-[14px] text-white" />
              <span className="whitespace-nowrap">Download App</span>
            </Link>

            {/* Desktop: Text CTA that opens QR modal */}
            <button
              onClick={() => setIsQRModalOpen(true)}
              className="hidden md:flex items-center justify-center gap-2 h-[38px] px-4 bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-[13px] font-medium rounded-[10px] transition-all shadow-sm active:scale-95"
              aria-label="Open download QR code modal"
            >
              <Download className="w-[14px] h-[14px] text-white" />
              <span className="whitespace-nowrap">Download App</span>
            </button>
          </div>

          {/* View Toggle */}
          <div className="hidden items-center w-full md:w-[300px] bg-[#161616] border border-[#2563EB]/30 rounded-[10px] overflow-hidden shrink-0">
            <button
              onClick={() => setViewMode('calendar')}
              className={`flex-1 flex items-center justify-center h-[38px] transition-all text-[13px] font-medium rounded-[10px] ${viewMode === 'calendar' ? 'bg-[#2563EB] text-white shadow-sm' : 'text-slate-400 hover:text-slate-300 hover:bg-white/5'
                }`}
            >
              <Calendar size={16} className="mr-1.5" />
              Calendar
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`flex-1 flex items-center justify-center h-[38px] transition-all text-[13px] font-medium rounded-[10px] ${viewMode === 'list' ? 'bg-[#2563EB] text-white shadow-sm' : 'text-slate-400 hover:text-slate-300 hover:bg-white/5'
                }`}
            >
              <List size={16} className="mr-1.5" />
              List
            </button>
          </div>
        </div>
      </div>

      {/* Smart Leaves Tool Bounding Box */}
      <div className="w-full flex flex-col bg-[#0F1012] text-white pt-4 pb-5 rounded-[16px] mb-2 overflow-hidden border border-[#2563EB]/30">
        <div className="px-4 md:px-6">
          <div className={`flex flex-col ${viewMode === 'calendar' ? 'md:flex-row' : ''} gap-6 md:gap-8`}>

            {/* Left Column */}
            <div className={`w-full ${viewMode === 'calendar' ? 'md:w-[340px]' : ''} flex flex-col gap-5 shrink-0`}>
              <LeaveCountSelector
                leaveCount={leaveCount}
                setLeaveCount={setLeaveCount}
                onRefresh={() => {
                  setLeaveCount(0);
                  setMonthFilter('All');
                  setDurationFilter('All');
                }}
              />

              <SmartLeavesControls
                monthFilter={monthFilter}
                setMonthFilter={setMonthFilter}
                durationFilter={durationFilter}
                setDurationFilter={setDurationFilter}
                availableDurations={availableDurations}
              />
            </div>

            {/* Right Column */}
            <div className="flex-1 min-w-0 -mt-4">
              {viewMode === 'calendar' ? (
                activeTrip ? (
                  <div className="flex flex-col gap-[6px]">
                    <div className="relative flex flex-col bg-[#161616] rounded-[12px] shadow-sm border border-[#2563EB]/30 overflow-hidden">
                      {isActiveWindowLocked && (
                        <GatedTripOverlay leaveDaysNeeded={leaveCount} />
                      )}
                      <div className={`flex flex-col w-full ${isActiveWindowLocked ? 'opacity-50 pointer-events-none' : ''}`}>
                        <div className="w-full [&>div]:border-0 [&>div]:shadow-none [&>div]:rounded-none border-b border-[#2563EB]/30">
                          <TripWindowCard window={activeTrip} />
                        </div>
                        <CalendarSection
                          visibleMonth={visibleMonth}
                          onVisibleMonthChange={setVisibleMonth}
                          highlightedDates={highlightedDates}
                          leaveDates={leaveDates}
                          continuationEdges={continuationEdges}
                        />
                      </div>
                    </div>
                    {filteredWindows.length > 0 && (
                      <div className="w-full mt-4">
                        <div className="bg-[#2563EB] rounded-[12px] shadow-2xl max-w-[600px] mx-auto border border-blue-400/20 w-full">
                          <div className="flex items-center justify-between px-2 h-[43px]">
                            <button
                              onClick={handleCalPrevWindow}
                              disabled={currentWindowIndex <= 0}
                              className={`size-8 flex items-center justify-center rounded-full transition-all ${currentWindowIndex <= 0 ? 'opacity-30' : 'bg-transparent text-white active:scale-95 active:opacity-70'}`}
                            >
                              <ChevronLeft size={20} />
                            </button>
                            <div className="flex flex-col items-center">
                              <span className="text-sm font-normal text-white tracking-tight">
                                Trip Window {currentWindowIndex + 1} of {filteredWindows.length}
                              </span>
                            </div>
                            <button
                              onClick={handleCalNextWindow}
                              disabled={currentWindowIndex >= filteredWindows.length - 1}
                              className={`size-8 flex items-center justify-center rounded-full transition-all ${currentWindowIndex >= filteredWindows.length - 1 ? 'opacity-30' : 'bg-transparent text-white active:scale-95 active:opacity-70'}`}
                            >
                              <ChevronRight size={20} />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col py-16 items-center justify-center gap-4 bg-[#161616] rounded-[12px] border border-[#2563EB]/30">
                    <CalendarOff size={32} className="text-slate-500" />
                    <p className="text-[14px] font-medium text-slate-400 tracking-wide">
                      No Trip Windows Found
                    </p>
                  </div>
                )
              ) : (
                <TripWindowList windows={filteredWindows} gatingResult={gatingResult} />
              )}
            </div>
          </div>
        </div>
      </div>
      {gatingResult.lockedCount > 0 && (
        <div className="w-full flex justify-center mb-6 px-4 md:px-6">
          <GatedTripOverlay leaveDaysNeeded={leaveCount} />
        </div>
      )}
      <DownloadQRModal
        isOpen={isQRModalOpen}
        onClose={() => setIsQRModalOpen(false)}
      />
    </div>
  );
}

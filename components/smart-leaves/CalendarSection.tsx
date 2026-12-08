import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight, CalendarOff } from 'lucide-react';
import { useHolidayData } from '@/lib/HolidayContext';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function getMonthData(year: number, month: number): (number | null)[] {
    const date = new Date(year, month, 1);
    let startDay = date.getDay() - 1;
    if (startDay < 0) startDay = 6;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days: (number | null)[] = [];

    for (let i = 0; i < startDay; i++) {
        days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
        days.push(i);
    }
    return days;
}

function toISODateLocal(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

interface CalendarSectionProps {
    visibleMonth: Date;
    onVisibleMonthChange: (date: Date) => void;
    highlightedDates: Set<string>;
    leaveDates: Set<string>;
    continuationEdges: { from?: string | null; into?: string | null };
}

export function CalendarSection({
    visibleMonth,
    onVisibleMonthChange,
    highlightedDates,
    leaveDates,
    continuationEdges
}: CalendarSectionProps) {
    const { isBankOpen, selectedState } = useHolidayData();
    const calendarContainerRef = useRef<HTMLDivElement>(null);

    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();

    const calendarDays = getMonthData(year, month);

    const isAtMin = year <= 2026 && month <= 0;
    const isAtMax = year >= 2028 && month >= 11; // lock at Dec 2028

    const currentDateIso = toISODateLocal(new Date());

    const prevMonth = () => {
        if (isAtMin) return;
        onVisibleMonthChange(new Date(year, month - 1, 1));
    };
    const nextMonth = () => {
        if (isAtMax) return;
        onVisibleMonthChange(new Date(year, month + 1, 1));
    };

    return (
        <div
            ref={calendarContainerRef}
            className="relative flex flex-col pt-2 p-4 w-full"
        >


            {/* Calendar Grid Layout */}
            <div className="w-full transition-opacity duration-300">
                <div className="grid grid-cols-7 mb-2">
                    {WEEKDAYS.map((d, i) => (
                        <div key={i} className="text-[#9dabb9] text-xs font-black uppercase tracking-wider text-center h-8 flex items-center justify-center">
                            {d}
                        </div>
                    ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                    {calendarDays.map((day, i) => {
                        if (!day) return <div key={i}></div>;

                        const date = new Date(year, month, day);
                        const dateIso = toISODateLocal(date);
                        const isPast = dateIso < currentDateIso;

                        // Check bank status for the specific state
                        const status = isBankOpen(date, selectedState);

                        // Highlight Today
                        const today = new Date();
                        const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();

                        // Smart Leaves specific checks
                        const isHighlighted = highlightedDates.has(dateIso);
                        const isContinuesFromEdge = continuationEdges.from === dateIso;
                        const isContinuesIntoEdge = continuationEdges.into === dateIso;

                        return (
                            <div
                                key={i}
                                className="aspect-square w-full flex items-center justify-center relative"
                            >
                                <div className="flex flex-col items-center justify-center relative z-10 w-full h-full">
                                    <div
                                        style={{
                                            backgroundColor: isHighlighted ? '#2563EB' : 'transparent',
                                            width: '32px',
                                            height: '32px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            borderRadius: '50%'
                                        }}
                                        className={`transition-all flex-shrink-0 relative ${isHighlighted ? 'text-white' : ''}`}
                                    >
                                        <span className={`text-sm ${isHighlighted ? 'font-bold text-white' : 'font-medium text-white'} ${isPast ? 'opacity-[60%]' : ''}`}>
                                            {day}
                                        </span>
                                    </div>

                                    {isContinuesFromEdge && (
                                        <div className="absolute left-[calc(50%-22px)] top-[calc(50%-10px)] text-[#2563EB] opacity-80 flex items-center">
                                            <ChevronLeft size={16} />
                                        </div>
                                    )}
                                    {isContinuesIntoEdge && (
                                        <div className="absolute right-[calc(50%-22px)] top-[calc(50%-10px)] text-[#2563EB] opacity-80 flex items-center">
                                            <ChevronRight size={16} />
                                        </div>
                                    )}

                                    {/* Dot Indicators */}
                                    <div className="absolute bottom-[2px] left-1/2 -translate-x-1/2 flex items-center gap-1">
                                        {!status.isOpen && (
                                            <div className={`w-[5px] h-[5px] rounded-full bg-red-500 duration-300 ${isPast ? 'opacity-[55%]' : ''}`}></div>
                                        )}
                                        {leaveDates.has(dateIso) && (
                                            <div className="w-[5px] h-[5px] rounded-full bg-[#A3E635] duration-300"></div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>


        </div>
    );
}

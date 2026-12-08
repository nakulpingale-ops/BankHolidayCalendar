
import { GenerationSource, VERIFIED_YEARS as DEFAULT_VERIFIED_YEARS } from './holidayDataset';

export interface SmartHoliday {
    date: string;       // "YYYY-MM-DD" (local date)
    name: string;
    type: 'public' | 'custom' | 'bank';
    isNational?: boolean;
    isOptional?: boolean;
    reason?: string;
}

export interface TripWindow {
    id: string;               // dedup key
    startDate: string;        // "YYYY-MM-DD"
    endDate: string;          // "YYYY-MM-DD"
    length: number;           // Total calendar days in the window
    leaveDaysNeeded: number;  // Working days (non-off) within the window
    dates: string[];          // All YYYY-MM-DD strings in the range
    requiredLeaveDates: string[]; // Only the working days (leave days)
    type: string;             // 'Long Weekend' if length >= 4, else 'Trip'
    naturalLineage: number;   // Longest sequence of natural off-days within this window
    classification: 'pure_natural' | 'continuous' | 'bridged';
    score: number;            // Quality score (higher = better)
    isProvisional: boolean;   // true = generated without official RBI data
    holidayConfidence: 'VERIFIED' | 'RECURRING_ONLY'; // data confidence tier
    generationSource: GenerationSource;               // what holiday source was used
}

export function getTripWindowHelperText(w: TripWindow): string {
    if (w.classification === 'pure_natural') {
        return w.length >= 4 ? 'Natural Long Weekend' : 'No Leave Extension Needed';
    }
    if (w.classification === 'bridged') {
        return 'Optimized Using Multiple Holiday Gaps';
    }
    return `Built Around a Natural ${w.naturalLineage}-Day Break`;
}

export function formatShareDateRange(startDateKey: string, endDateKey: string): string {
    const s = fromKey(startDateKey);
    const e = fromKey(endDateKey);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const sM = months[s.getMonth()];
    const eM = months[e.getMonth()];

    if (s.getFullYear() === e.getFullYear()) {
        if (sM === eM) {
            return `${sM} ${s.getDate()}–${e.getDate()}, ${s.getFullYear()}`;
        }
        return `${sM} ${s.getDate()} – ${eM} ${e.getDate()}, ${s.getFullYear()}`;
    }
    return `${sM} ${s.getDate()}, ${s.getFullYear()} – ${eM} ${e.getDate()}, ${e.getFullYear()}`;
}

// -- Date Math Utilities --
export function toKey(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function fromKey(key: string): Date {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d);
}

export function addDaysLocal(date: Date, n: number): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
}

export function addDaysToKey(key: string, n: number): string {
    return toKey(addDaysLocal(fromKey(key), n));
}

// Change 5: DST/month-boundary-safe iteration with hard safety cap
export function getDaysBetween(startKey: string, endKey: string): string[] {
    const dates: string[] = [];
    let current = fromKey(startKey);
    let safety = 0;
    while (toKey(current) <= endKey && safety < 800) {
        dates.push(toKey(current));
        // Local date arithmetic avoids DST hour-skips at month/year boundaries
        current = new Date(current.getFullYear(), current.getMonth(), current.getDate() + 1);
        safety++;
    }
    return dates;
}

// -- Internal Helpers --

function isDateWeekend(key: string): boolean {
    const d = fromKey(key);
    return d.getDay() === 0 || d.getDay() === 6;
}

// Count contiguous leave-day "runs" — fewer runs means less fragmented leave
function countLeaveRuns(requiredLeaveDates: string[], allDates: string[]): number {
    if (requiredLeaveDates.length === 0) return 0;
    const leaveSet = new Set(requiredLeaveDates);
    let runs = 0;
    let inRun = false;
    for (const d of allDates) {
        if (leaveSet.has(d)) {
            if (!inRun) { runs++; inRun = true; }
        } else {
            inRun = false;
        }
    }
    return runs;
}

// Change 4: Lightweight quality scoring model
function computeScore(
    length: number,
    dates: string[],
    requiredLeaveDates: string[],
    startDate: string,
    endDate: string,
    isOff: (k: string) => boolean
): number {
    let score = length * 10;                                         // Reward longer trips
    const offCount = dates.filter(d => isOff(d)).length;
    score += offCount * 5;                                           // Reward off-day density
    const leaveRuns = countLeaveRuns(requiredLeaveDates, dates);
    score -= leaveRuns * 8;                                          // Penalise fragmented leaves
    if (isOff(startDate)) score += 6;                               // Reward off-day anchoring
    if (isOff(endDate))   score += 6;
    return score;
}

function calculateNaturalLineage(dates: string[], isOff: (key: string) => boolean): number {
    let maxOffStreak = 0;
    let currentStreak = 0;
    for (const date of dates) {
        if (isOff(date)) {
            currentStreak++;
            maxOffStreak = Math.max(maxOffStreak, currentStreak);
        } else {
            currentStreak = 0;
        }
    }
    return maxOffStreak;
}

// -- Main Engine --

const MAX_WINDOWS = 250;

export function findTripWindows(
    today: Date,
    K: number,
    holidays: SmartHoliday[],
    includeWeeklyOffs: boolean,
    verifiedYears: Set<number> = DEFAULT_VERIFIED_YEARS
): TripWindow[] {
    const holidayMap = new Map<string, SmartHoliday>();
    for (const h of holidays) {
        holidayMap.set(h.date, h);
    }

    function isOff(key: string): boolean {
        return holidayMap.has(key);
    }

    const startScanDate = addDaysLocal(today, -15);
    const endScanDate   = addDaysLocal(today, 400);
    const allDays = getDaysBetween(toKey(startScanDate), toKey(endScanDate));

    // Change 6: dedup keyed by start_end_leaveHash (future-proofs sandwich logic)
    const dedupMap = new Map<string, TripWindow>();

    for (let i = 0; i < allDays.length; i++) {
        for (let j = i + 2; j < allDays.length; j++) {
            const startKey = allDays[i];
            const endKey   = allDays[j];

            // -- Change 1: Soft Boundary Guard --
            const prevKey     = i > 0 ? allDays[i - 1] : null;
            const prevPrevKey = i > 1 ? allDays[i - 2] : null;
            if (prevKey && isOff(prevKey) && prevPrevKey && isOff(prevPrevKey)) continue;

            const nextKey     = j + 1 < allDays.length ? allDays[j + 1] : null;
            const nextNextKey = j + 2 < allDays.length ? allDays[j + 2] : null;
            if (nextKey && isOff(nextKey) && nextNextKey && isOff(nextNextKey)) continue;

            // -- Analyse the range --
            let leavesUsed = 0;
            let publicHolidayCount = 0;
            let weekendCount = 0;
            let maxConsecutiveOff = 0;
            let currentConsecutiveOff = 0;
            const datesInRange: string[] = [];
            const requiredLeaveDates: string[] = [];

            for (let k = i; k <= j; k++) {
                const cur = allDays[k];
                datesInRange.push(cur);
                if (isOff(cur)) {
                    if (isDateWeekend(cur)) weekendCount++;
                    else publicHolidayCount++;
                    currentConsecutiveOff++;
                    maxConsecutiveOff = Math.max(maxConsecutiveOff, currentConsecutiveOff);
                } else {
                    leavesUsed++;
                    requiredLeaveDates.push(cur);
                    currentConsecutiveOff = 0;
                }
            }

            // Early exit
            if (leavesUsed > K) break;

            // Change 2: Exact-K semantics
            if (leavesUsed !== K) continue;

            // Change 3a: Minimum window length
            const minLength = Math.max(3, leavesUsed + 2);
            if (datesInRange.length < minLength) continue;

            // Change 3b: Must have at least one meaningful off-day anchor
            const hasMeaningfulOffCluster =
                publicHolidayCount >= 1 ||
                weekendCount >= 1 ||
                maxConsecutiveOff >= 2;
            if (!hasMeaningfulOffCluster) continue;

            // Derive classification
            let classification: 'pure_natural' | 'continuous' | 'bridged' = 'continuous';
            if (leavesUsed === 0) {
                classification = 'pure_natural';
            } else {
                const offIndices: number[] = [];
                for (let idx = 0; idx < datesInRange.length; idx++) {
                    if (isOff(datesInRange[idx])) offIndices.push(idx);
                }
                if (offIndices.length > 0) {
                    const firstOff = offIndices[0];
                    const lastOff  = offIndices[offIndices.length - 1];
                    let isContiguous = true;
                    for (let idx = firstOff; idx <= lastOff; idx++) {
                        if (!isOff(datesInRange[idx])) { isContiguous = false; break; }
                    }
                    if (!isContiguous) classification = 'bridged';
                }
            }

            const sc = computeScore(
                datesInRange.length, datesInRange, requiredLeaveDates,
                startKey, endKey, isOff
            );

            const leaveHash = requiredLeaveDates.slice().sort().join(',');
            const windowId  = `${startKey}_${endKey}_${leaveHash}`;

            if (!dedupMap.has(windowId)) {
                const windowYear = fromKey(startKey).getFullYear();
                const isProvisional = !verifiedYears.has(windowYear);
                const holidayConfidence: 'VERIFIED' | 'RECURRING_ONLY' =
                    isProvisional ? 'RECURRING_ONLY' : 'VERIFIED';
                const generationSource: GenerationSource =
                    isProvisional ? 'RECURRING_ONLY' : 'VERIFIED_HOLIDAYS';

                dedupMap.set(windowId, {
                    id: windowId,
                    startDate: startKey,
                    endDate: endKey,
                    length: datesInRange.length,
                    leaveDaysNeeded: leavesUsed,
                    dates: datesInRange,
                    requiredLeaveDates,
                    type: datesInRange.length >= 4 ? 'Long Weekend' : 'Trip',
                    naturalLineage: calculateNaturalLineage(datesInRange, isOff),
                    classification,
                    score: sc,
                    isProvisional,
                    holidayConfidence,
                    generationSource,
                });
            }
        }
    }

    const todayKey = toKey(today);

    // Filter to future windows, then sort
    const filtered = Array.from(dedupMap.values()).filter(w => w.endDate >= todayKey);
    filtered.sort((a, b) => {
        if (a.startDate !== b.startDate) return a.startDate.localeCompare(b.startDate);
        if (b.score !== a.score) return b.score - a.score;
        return b.length - a.length;
    });

    // Change 8: Semantic subset dedup
    const dateSetCache = new Map<string, Set<string>>();
    const semanticDeduped: TripWindow[] = [];

    for (const w of filtered) {
        const wSet = new Set(w.dates);
        const dominated = semanticDeduped.some(existing => {
            if (existing.leaveDaysNeeded !== w.leaveDaysNeeded) return false;
            if (existing.score < w.score) return false;
            let existingSet = dateSetCache.get(existing.id);
            if (!existingSet) {
                existingSet = new Set(existing.dates);
                dateSetCache.set(existing.id, existingSet);
            }
            for (const d of wSet) {
                if (!existingSet.has(d)) return false;
            }
            return true;
        });

        if (!dominated) {
            semanticDeduped.push(w);
            dateSetCache.set(w.id, wSet);
        }
    }

    // Change 7: Cap result set
    return semanticDeduped.slice(0, MAX_WINDOWS);
}

export function getLongWeekends(today: Date, holidays: SmartHoliday[], includeWeeklyOffs: boolean): TripWindow[] {
    return findTripWindows(today, 0, holidays, includeWeeklyOffs);
}

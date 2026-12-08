import { HolidayItem } from "@/src/lib/holidays";
import { SmartHoliday, TripWindow, findTripWindows } from "./smartLeaves";
import { VERIFIED_YEARS } from "./holidayDataset";

/**
 * Converts website HolidayItem records into the SmartHoliday format required by the engine.
 */
export function mapToSmartHolidays(items: HolidayItem[]): SmartHoliday[] {
    return items.map(item => {
        let mappedType: 'bank' | 'public' | 'custom' = 'public';
        
        if (item.type === "Banking") {
            mappedType = 'bank';
        }

        const smartHoliday: SmartHoliday = {
            date: item.dateISO,
            name: item.name,
            type: mappedType
        };

        if (item.type === "National") {
            smartHoliday.isNational = true;
        }

        return smartHoliday;
    });
}

/**
 * Connects the website holiday data to the Smart Leave engine to generate TripWindows.
 * 
 * @param holidays Array of explicit holiday records (including explicit weekends)
 * @param leaveCount Number of leaves (K)
 * @param today Base date for the calculation
 * @returns Sorted array of optimal TripWindows
 */
export function generateTripWindows(
    holidays: HolidayItem[], 
    leaveCount: number,
    today: Date = new Date()
): TripWindow[] {
    const smartHolidays = mapToSmartHolidays(holidays);
    
    // Inject all Sundays and 2nd/4th Saturdays for the 400-day scanning horizon
    // to match BANKODE SmartLeaves.tsx behavior EXACTLY (which starts loop at today).
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    
    const existingDates = new Set(smartHolidays.map(h => h.date));
    
    for (let i = 0; i < 400; i++) {
        const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
        const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        
        if (existingDates.has(iso)) continue;

        const dayOfWeek = d.getDay();
        const dateNum = d.getDate();
        const weekOfMonth = Math.ceil(dateNum / 7);

        if (dayOfWeek === 0) {
            smartHolidays.push({ date: iso, name: 'Sunday', type: 'public', isNational: false });
        } else if (dayOfWeek === 6 && (weekOfMonth === 2 || weekOfMonth === 4)) {
            smartHolidays.push({ date: iso, name: `${weekOfMonth === 2 ? '2nd' : '4th'} Saturday`, type: 'bank', isNational: false });
        }
    }

    return findTripWindows(
        today,
        leaveCount,
        smartHolidays,
        true,
        VERIFIED_YEARS
    );
}

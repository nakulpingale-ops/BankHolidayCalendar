/**
 * Holiday Dataset Verification Config
 *
 * This is the SINGLE SOURCE OF TRUTH for which years have official,
 * fully verified RBI + state holiday data loaded into the app.
 *
 * ─── HOW TO PROMOTE A YEAR ───────────────────────────────────────────────────
 * When RBI officially releases holidays for a future year AND the CSV is
 * fully updated with all states:
 *   1. Change the year's status below from 'PROVISIONAL' to 'VERIFIED'
 *   2. Ship the app update
 * The entire app — Smart Leaves, banners, year pills, share text — will
 * automatically reflect the upgraded confidence level. No other changes needed.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * DO NOT infer verification from CSV row existence. Partial uploads,
 * test rows, or incomplete state data can exist in CSV without the year
 * being fully verified.
 */

export type HolidayDatasetStatus = 'VERIFIED' | 'PARTIAL_DATASET' | 'PROVISIONAL';

export type GenerationSource = 'VERIFIED_HOLIDAYS' | 'RECURRING_ONLY' | 'PARTIAL_HOLIDAYS';

// ─── MANUALLY CONTROLLED — UPDATE WHEN RBI RELEASES OFFICIAL HOLIDAYS ────────
export const HOLIDAY_DATASET_STATUS: Record<number, HolidayDatasetStatus> = {
    2025: 'VERIFIED',
    2026: 'VERIFIED',
    2027: 'PROVISIONAL',
    2028: 'PROVISIONAL',
};
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Returns the dataset status for a given year.
 * Defaults to PROVISIONAL for any year not explicitly listed.
 */
export function getDatasetStatus(year: number): HolidayDatasetStatus {
    return HOLIDAY_DATASET_STATUS[year] ?? 'PROVISIONAL';
}

/**
 * Set of years with fully verified official holiday data.
 * Derived from HOLIDAY_DATASET_STATUS — no manual maintenance needed.
 */
export const VERIFIED_YEARS: Set<number> = new Set(
    (Object.entries(HOLIDAY_DATASET_STATUS) as [string, HolidayDatasetStatus][])
        .filter(([, status]) => status === 'VERIFIED')
        .map(([year]) => Number(year))
);

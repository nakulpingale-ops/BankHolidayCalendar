import { findTripWindows } from '../lib/smartLeaves';
import { generateTripWindows, mapToSmartHolidays } from '../lib/smartLeavesAdapter';
import { getCombinedHolidays } from '../src/lib/holidays';
import { VERIFIED_YEARS } from '../lib/holidayDataset';
import fs from 'fs';
import path from 'path';
import Papa from 'papaparse';

const csvPath = path.join(process.cwd(), 'public', 'holidays2026.csv');
const csvData = fs.readFileSync(csvPath, 'utf8');

const { data } = Papa.parse(csvData, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header: string) => header.toLowerCase().includes('state') ? 'State' : header
});

const items = getCombinedHolidays(data as any, 'Maharashtra', 2026);
const today = new Date("2026-05-31T09:55:15+05:30");
const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

const rawWindows = generateTripWindows(items, 1, today);
const filteredWindows = rawWindows.filter(w => w.endDate >= todayStr);

for (const w of filteredWindows) {
    console.log(`Window: ${w.startDate} to ${w.endDate} (Leave Days: ${w.leaveDaysNeeded}) -> ${w.dates.length} days`);
}
console.log(`Total: ${filteredWindows.length}`);

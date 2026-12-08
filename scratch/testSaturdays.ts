import { findTripWindows } from '../lib/smartLeaves';
import { mapToSmartHolidays } from '../lib/smartLeavesAdapter';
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
const smartHolidays = mapToSmartHolidays(items).filter(h => !h.name.includes('Saturday'));

const today = new Date("2026-05-31T09:55:15+05:30");
const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());

const existingDates = new Set(smartHolidays.map(h => h.date));
for (let i = 0; i < 400; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    
    if (existingDates.has(iso)) continue;

    const dayOfWeek = d.getDay();
    if (dayOfWeek === 0) {
        smartHolidays.push({ date: iso, name: 'Sunday', type: 'public', isNational: false });
    }
}

const rawWindows = findTripWindows(today, 1, smartHolidays, true, VERIFIED_YEARS);
const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
const filteredWindows = rawWindows.filter(w => w.endDate >= todayStr && w.endDate.startsWith('2026'));

console.log(`K=1 without Saturdays: ${filteredWindows.length}`);

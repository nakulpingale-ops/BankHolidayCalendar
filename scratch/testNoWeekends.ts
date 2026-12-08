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

// Remove Saturdays to simulate 0 weekends
const items = getCombinedHolidays(data as any, 'Maharashtra', 2026).filter(h => h.type !== 'Banking');
const smartHolidays = mapToSmartHolidays(items);

const today = new Date("2026-05-31T09:55:15+05:30");

const rawWindows = findTripWindows(today, 1, smartHolidays, true, VERIFIED_YEARS);
const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
const filteredWindows = rawWindows.filter(w => w.endDate >= todayStr && w.endDate.startsWith('2026'));

console.log(`K=1 without ANY weekends: ${filteredWindows.length}`);

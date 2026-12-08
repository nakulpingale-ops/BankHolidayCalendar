import { findTripWindows } from '../lib/smartLeaves';
import { generateTripWindows, mapToSmartHolidays } from '../lib/smartLeavesAdapter';
import { VERIFIED_YEARS } from '../lib/holidayDataset';
import fs from 'fs';
import path from 'path';
import Papa from 'papaparse';

const csvPath = path.join(process.cwd(), 'public', 'holidays2026.csv');
const csvData = fs.readFileSync(csvPath, 'utf8');

const parsed = Papa.parse(csvData, { header: true, skipEmptyLines: true });
const holidays = parsed.data.map((r: any) => ({
    dateISO: r['Date'],
    name: r['Holiday'],
    type: r['Type'] === 'National' ? 'National' : (r['Type'] === 'Banking' ? 'Banking' : 'Public'),
    state: r['State / UT']
}));

const smartHolidays = mapToSmartHolidays(holidays as any);

const ks = [0, 1, 2, 3];
for(const k of ks) {
    // try includeWeeklyOffs = true
    const windows = findTripWindows(new Date(2026, 0, 1), k, smartHolidays, true, VERIFIED_YEARS);
    console.log(`K=${k} with includeWeeklyOffs=true: ${windows.length}`);
    
    // try includeWeeklyOffs = false
    const windowsF = findTripWindows(new Date(2026, 0, 1), k, smartHolidays, false, VERIFIED_YEARS);
    console.log(`K=${k} with includeWeeklyOffs=false: ${windowsF.length}`);
}

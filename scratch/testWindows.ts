import { findTripWindows } from '../lib/smartLeaves';
import { generateTripWindows } from '../lib/smartLeavesAdapter';
import fs from 'fs';
import path from 'path';
import Papa from 'papaparse';

const csvPath = path.join(process.cwd(), 'public', 'holidays2026.csv');
const csvData = fs.readFileSync(csvPath, 'utf8');

const parsed = Papa.parse(csvData, { header: true, skipEmptyLines: true });
const holidays = parsed.data.map((r: any) => ({
    dateISO: r['Date'],
    state: r['State / UT'],
    holiday: r['Holiday'],
    reason: r['Holiday']
})).filter((r: any) => r.state === 'Maharashtra' || r.state === 'PAN India');

const ks = [0, 1, 2, 3];
for(const k of ks) {
    const windows = generateTripWindows(holidays as any, k, new Date(2026, 0, 1));
    console.log(`K=${k} result: Trip Window 1 of ${windows.length}`);
}

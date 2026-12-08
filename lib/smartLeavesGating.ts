import { TripWindow } from './smartLeaves';

interface GatingResult {
    visibleWindows: TripWindow[];
    lockedCount: number;
    totalRecoveredDaysLocked: number;
}

export function computeSmartLeavesGating(
    allWindows: TripWindow[],
    isPro: boolean,
    leavesRequested: number
): GatingResult {
    // 0 leaves are always fully free
    if (leavesRequested === 0) {
        return {
            visibleWindows: allWindows,
            lockedCount: 0,
            totalRecoveredDaysLocked: 0,
        };
    }

    if (isPro) {
        return {
            visibleWindows: allWindows,
            lockedCount: 0,
            totalRecoveredDaysLocked: 0,
        };
    }

    // --- FREE TIER LOGIC ---

    // Top 1 upcoming window is always free, regardless of leaves requested
    const visibleWindows = allWindows.slice(0, 1);
    const lockedWindows = allWindows.slice(1);
    
    const totalRecoveredDaysLocked = lockedWindows.reduce((acc, w) => acc + w.length, 0);

    return {
        visibleWindows,
        lockedCount: lockedWindows.length,
        totalRecoveredDaysLocked,
    };
}

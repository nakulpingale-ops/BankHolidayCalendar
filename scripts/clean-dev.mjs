import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const lockPath = path.join(process.cwd(), ".next", "dev", "lock");

function stopStaleNodeOnPort3000() {
    if (process.platform !== "win32") return;

    try {
        const output = execSync("netstat -ano -p tcp", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
        const pids = new Set();

        for (const line of output.split(/\r?\n/)) {
            if (!line.includes("LISTENING")) continue;
            const parts = line.trim().split(/\s+/);
            if (parts.length < 5) continue;
            const localAddr = parts[1];
            const pid = parts[4];
            if ((localAddr.endsWith(":3000")) && /^\d+$/.test(pid) && pid !== "0" && Number(pid) !== process.pid) {
                pids.add(pid);
            }
        }

        for (const pid of pids) {
            try {
                const taskInfo = execSync(`tasklist /FI "PID eq ${pid}" /NH`, {
                    encoding: "utf8",
                    stdio: ["ignore", "pipe", "ignore"],
                });
                if (taskInfo.toLowerCase().includes("node.exe")) {
                    execSync(`taskkill /PID ${pid} /F`, { stdio: "ignore" });
                    console.log(`[predev] Stopped stale node.exe on port 3000 (PID ${pid}).`);
                }
            } catch {
                // Ignore if process already exited
            }
        }
    } catch {
        // Ignore netstat errors
    }
}

stopStaleNodeOnPort3000();

if (fs.existsSync(lockPath)) {
    try {
        fs.rmSync(lockPath, { force: true });
        console.log("[predev] Removed stale .next/dev/lock.");
    } catch {
        // Ignore if lock cannot be removed
    }
}

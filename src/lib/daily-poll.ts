export const POLL_OPTIONS = ["Fountain Park", "Zakir Night Canteen", "D-Block Canteen", "Hostel Room"];
export function istPollDate(now: Date) { return new Date(now.getTime() + 330 * 60000).toISOString().slice(0, 10); }
export function nextPollReset(now: Date) { const shifted = new Date(now.getTime() + 330 * 60000); return new Date(Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate() + 1) - 330 * 60000); }
export function pollPercent(count: number, total: number) { return total ? Math.round(count / total * 100) : 0; }
export function pollVerdict(count: number, total: number) { const percent = pollPercent(count, total); return percent >= 50 ? `Majority Vibe: ${percent}% agree with you` : `Unpopular Opinion: Only ${percent}% dared to pick this`; }
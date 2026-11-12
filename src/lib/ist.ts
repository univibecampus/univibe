// All campus timing rules run on India Standard Time (UTC+5:30, no DST).
const IST_OFFSET_MS = 330 * 60 * 1000;

function istParts(d: Date) {
  const t = new Date(d.getTime() + IST_OFFSET_MS);
  return { hour: t.getUTCHours(), day: t.getUTCDay(), t };
}

/** After-Hours room is open 10:00 PM – 2:00 AM IST. */
export function isAfterHours(d: Date = new Date()) {
  const { hour } = istParts(d);
  return hour >= 22 || hour < 2;
}

/** Next 10:00 PM IST unlock (or now if already open). */
export function nextUnlock(d: Date = new Date()): Date {
  if (isAfterHours(d)) return d;
  const { t } = istParts(d);
  const target = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate(), 22, 0, 0);
  return new Date(target - IST_OFFSET_MS);
}

/** When the current After-Hours session closes (2:00 AM IST). */
export function nightCloses(d: Date = new Date()): Date {
  const { t, hour } = istParts(d);
  const addDay = hour >= 22 ? 1 : 0;
  const target = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() + addDay, 2, 0, 0);
  return new Date(target - IST_OFFSET_MS);
}

/** Hostel Wars resets every Monday 12:00 AM IST. */
export function nextWeeklyReset(d: Date = new Date()): Date {
  const { t, day } = istParts(d);
  const daysUntilMon = ((8 - day) % 7) || 7;
  const target = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() + daysUntilMon, 0, 0, 0);
  return new Date(target - IST_OFFSET_MS);
}

export function formatCountdown(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  if (d > 0) return `${d}d ${h}h ${m}m`;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

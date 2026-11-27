const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "just now", "5m ago", "3h ago", "yesterday", "4d ago", then a short date. */
export const formatRelative = (iso: string, now = new Date()) => {
  const date = new Date(iso);
  const diff = now.getTime() - date.getTime();
  if (Number.isNaN(diff)) return "";
  if (diff < MINUTE) return "just now";
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}m ago`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}h ago`;
  if (diff < 2 * DAY) return "yesterday";
  if (diff < 7 * DAY) return `${Math.floor(diff / DAY)}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

/** Elapsed time between two instants, e.g. "45s", "12m", "1h 5m". */
export const formatDuration = (fromIso: string, toIso: string | null, now = new Date()) => {
  const end = toIso ? new Date(toIso).getTime() : now.getTime();
  const ms = Math.max(0, end - new Date(fromIso).getTime());
  if (Number.isNaN(ms)) return "";
  if (ms < MINUTE) return `${Math.floor(ms / 1000)}s`;
  if (ms < HOUR) return `${Math.floor(ms / MINUTE)}m`;
  const hours = Math.floor(ms / HOUR);
  const minutes = Math.floor((ms % HOUR) / MINUTE);
  return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
};

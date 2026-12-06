export function formatTime(ms: number | null): string {
  if (ms === null) return '—'; // the server could not verify this time
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${s % 60}s`;
}

export function formatCountdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  const sec = s % 60;
  return `${m}m ${sec}s`;
}

export function marbleEmoji(c: number): string {
  return (['🟠', '🔵', '🟡', '🟣'] as const)[c] ?? '⚪';
}

export function starEmoji(stars: 1 | 2 | 3): string {
  return ['⭐', '⭐⭐', '⭐⭐⭐'][stars - 1] ?? '⭐';
}

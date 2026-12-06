import { type BoardSpec } from './generator.ts';

// Tiltyard Daily #1 = Nov 30, 2026 00:00 UTC (a Monday)
export const EPOCH_UTC = Date.UTC(2026, 10, 30); // month is 0-indexed

const MS_PER_DAY = 86400_000;

export function dayNumberFor(ms: number): number {
  return Math.floor((ms - EPOCH_UTC) / MS_PER_DAY);
}

export function dateForDay(n: number): Date {
  return new Date(EPOCH_UTC + n * MS_PER_DAY);
}

export function msUntilNextDay(now = Date.now()): number {
  const currentDay = dayNumberFor(now);
  const nextDayStart = EPOCH_UTC + (currentDay + 1) * MS_PER_DAY;
  return nextDayStart - now;
}

// Weekday spec table (UTC weekday 0=Mon relative to epoch)
const SPECS: BoardSpec[] = [
  // Mon - Gentle
  { size: 6, marblesPerColour: [1, 1], pits: 0, wallDensity: 0.16, parMin: 4, parMax: 5 },
  // Tue - Easy
  { size: 6, marblesPerColour: [1, 1], pits: 1, wallDensity: 0.16, parMin: 5, parMax: 6 },
  // Wed - Steady
  { size: 7, marblesPerColour: [1, 1, 1], pits: 1, wallDensity: 0.15, parMin: 5, parMax: 7 },
  // Thu - Tricky
  { size: 7, marblesPerColour: [1, 1, 1], pits: 2, wallDensity: 0.15, parMin: 7, parMax: 8 },
  // Fri - Sly
  { size: 7, marblesPerColour: [2, 1], pits: 2, wallDensity: 0.15, parMin: 7, parMax: 9 },
  // Sat - Devious
  { size: 8, marblesPerColour: [2, 1, 1], pits: 2, wallDensity: 0.14, parMin: 8, parMax: 11 },
  // Sun - Gauntlet
  { size: 8, marblesPerColour: [1, 1, 1, 1], pits: 3, wallDensity: 0.14, parMin: 9, parMax: 13 },
];

const LABELS = ['Gentle', 'Easy', 'Steady', 'Tricky', 'Sly', 'Devious', 'Gauntlet'] as const;

export const WEEKDAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

export const DIFFICULTY_PIPS: Record<string, number> = {
  Gentle: 1, Easy: 2, Steady: 3, Tricky: 4, Sly: 5, Devious: 6, Gauntlet: 7,
};

export function specForDay(n: number): BoardSpec {
  const weekday = ((n % 7) + 7) % 7;
  return SPECS[weekday]!;
}

export function labelForDay(n: number): string {
  const weekday = ((n % 7) + 7) % 7;
  return LABELS[weekday]!;
}

export function seedForDay(n: number): number {
  return (((n * 2654435761) ^ 0x74177a8d) >>> 0);
}

export function formatDay(n: number): string {
  const d = dateForDay(n);
  const weekday = WEEKDAY_NAMES[d.getUTCDay() === 0 ? 6 : d.getUTCDay() - 1]!;
  const month = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
  const day = d.getUTCDate();
  return `${weekday} · ${month} ${day}`;
}

/** 3 stars means you matched par on your own; any hint caps the solve at 2. */
export function starsFor(tilts: number, par: number, hints = 0): 1 | 2 | 3 {
  if (tilts <= par && hints === 0) return 3;
  if (tilts <= par + 2) return 2;
  return 1;
}

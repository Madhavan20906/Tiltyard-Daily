export type WoodSpecies = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun' | 'ash';

export const WOOD_LABEL: Record<WoodSpecies, string> = {
  mon: 'Maple', tue: 'Birch', wed: 'Oak', thu: 'Cherry',
  fri: 'Teak', sat: 'Walnut', sun: 'Ebony', ash: 'Ash',
};

const DAY_WOOD: WoodSpecies[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

/** Day number n (0 = Monday epoch) → species; community boards (no day) are Ash. */
export function woodForDay(day: number | undefined): WoodSpecies {
  if (day === undefined) return 'ash';
  return DAY_WOOD[((day % 7) + 7) % 7]!;
}

const GRAIN_CACHE = new Map<WoodSpecies, string>();

/** Fibrous noise tile stretched along the grain; layered over the species gradient. */
export function woodGrainTexture(species: WoodSpecies): string {
  const cached = GRAIN_CACHE.get(species);
  if (cached) return cached;

  const dark = species === 'sun' || species === 'sat';
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='256' height='256'>` +
    `<filter id='g' x='0' y='0' width='1' height='1'><feTurbulence type='fractalNoise' baseFrequency='0.012 0.42' numOctaves='3' seed='${DAY_WOOD.indexOf(species) + 3}' stitchTiles='stitch'/>` +
    `<feColorMatrix values='0 0 0 0 ${dark ? 1 : 0.25}  0 0 0 0 ${dark ? 0.9 : 0.15}  0 0 0 0 ${dark ? 0.8 : 0.05}  ${dark ? 0.55 : 0.75} 0 0 0 ${dark ? -0.27 : -0.36}'/></filter>` +
    `<rect width='256' height='256' filter='url(#g)'/></svg>`;
  const url = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  GRAIN_CACHE.set(species, url);
  return url;
}

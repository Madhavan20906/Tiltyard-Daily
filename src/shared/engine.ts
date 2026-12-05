export type Dir = 'U' | 'D' | 'L' | 'R';

export type Marble = {
  id: number;
  c: number; // colour 0-3
  p: number; // position: row*w + col
};

export type Puzzle = {
  w: number;
  h: number;
  cells: string; // row-major, length w*h
  marbles: Marble[];
};

export type State = {
  marbles: Marble[];
  filled: number; // bitmask: bit i = hole index i is filled
};

export type MarbleMove = {
  id: number;
  c: number;
  from: number;
  to: number;
  outcome: 'stop' | 'sink' | 'fall';
  dist: number;
};

export type TiltResult = {
  state: State;
  moves: MarbleMove[];
  changed: boolean;
  fell: boolean;
  won: boolean;
};

export const DIRS: Dir[] = ['U', 'D', 'L', 'R'];
export const COLOR_NAMES = ['Vermilion', 'Lagoon', 'Saffron', 'Plum'] as const;
export const MAX_COLORS = 4;

export const DIR_ARROW: Record<Dir, string> = {
  U: '↑', D: '↓', L: '←', R: '→',
};

export const isDir = (s: string): s is Dir => s === 'U' || s === 'D' || s === 'L' || s === 'R';

const HOLE_CHARS = ['a', 'b', 'c', 'd'] as const;

/** Returns array of {pos, colour} for every hole in the puzzle, in cell order. */
export function holeIndexMap(pz: Puzzle): { pos: number; c: number }[] {
  const holes: { pos: number; c: number }[] = [];
  for (let i = 0; i < pz.cells.length; i++) {
    const ch = pz.cells[i]!;
    const ci = HOLE_CHARS.indexOf(ch as (typeof HOLE_CHARS)[number]);
    if (ci !== -1) holes.push({ pos: i, c: ci });
  }
  return holes;
}

export function initialState(pz: Puzzle): State {
  return {
    marbles: pz.marbles.map(m => ({ ...m })),
    filled: 0,
  };
}

/** Direction deltas: row delta, col delta. */
const DELTA: Record<Dir, [number, number]> = {
  U: [-1, 0],
  D: [1, 0],
  L: [0, -1],
  R: [0, 1],
};

export function tilt(
  pz: Puzzle,
  state: State,
  dir: Dir,
  holes?: ReturnType<typeof holeIndexMap>,
): TiltResult {
  const { w, h } = pz;
  const holeMap = holes ?? holeIndexMap(pz);
  const holeLookup = new Map(holeMap.map((ho, i) => [ho.pos, { c: ho.c, idx: i }]));

  // Sort marbles leading-first (furthest in tilt direction)
  const [dr, dc] = DELTA[dir]!;
  const sorted = [...state.marbles].sort((a, b) => {
    const ar = Math.floor(a.p / w), ac = a.p % w;
    const br = Math.floor(b.p / w), bc = b.p % w;
    // Leading-first = higher coordinate if going D/R, lower if going U/L
    if (dir === 'D') return br - ar;
    if (dir === 'R') return bc - ac;
    if (dir === 'U') return ar - br;
    return ac - bc;
  });

  // Occupied set (non-sunk marbles by position)
  const occupied = new Set(state.marbles.map(m => m.p));
  const moves: MarbleMove[] = [];
  let newFilled = state.filled;
  const fallen = new Set<number>(); // marble ids that fell
  const sunken = new Set<number>(); // marble ids that sank into holes

  for (const marble of sorted) {
    occupied.delete(marble.p);
    let row = Math.floor(marble.p / w);
    let col = marble.p % w;
    let outcome: MarbleMove['outcome'] = 'stop';
    let steps = 0;

    while (true) {
      const nr = row + dr;
      const nc = col + dc;
      if (nr < 0 || nr >= h || nc < 0 || nc >= w) break; // edge
      const npos = nr * w + nc;
      const ch = pz.cells[npos]!;
      if (ch === '#') break; // wall
      if (occupied.has(npos)) break; // another marble

      // Check if the target is a filled hole (treat as floor - marble can pass)
      const holeInfo = holeLookup.get(npos);
      if (holeInfo) {
        const bitSet = (newFilled >> holeInfo.idx) & 1;
        if (bitSet) {
          // Filled hole - marble rolls over it
          row = nr; col = nc; steps++;
          continue;
        }
        // Unfilled hole
        if (ch !== 'x' && marble.c === holeInfo.c) {
          // Marble matches hole - sink it
          row = nr; col = nc; steps++;
          outcome = 'sink';
          newFilled |= (1 << holeInfo.idx);
          sunken.add(marble.id);
          break;
        } else if (ch !== 'x') {
          // Wrong colour - roll over
          row = nr; col = nc; steps++;
          continue;
        }
      }

      if (ch === 'x') {
        // Pit - marble falls
        row = nr; col = nc; steps++;
        outcome = 'fall';
        fallen.add(marble.id);
        break;
      }

      row = nr; col = nc; steps++;
    }

    const to = row * w + col;
    if (outcome === 'stop') occupied.add(to); // sunk holes are passable; fallen into pit is gone
    moves.push({ id: marble.id, c: marble.c, from: marble.p, to, outcome, dist: steps });
  }

  // Build new marbles list (drop fallen and sunk)
  const newMarbles = sorted
    .filter(m => !fallen.has(m.id) && !sunken.has(m.id))
    .map(m => {
      const mv = moves.find(x => x.id === m.id)!;
      return { ...m, p: mv.to };
    });

  const changed = moves.some(mv => mv.from !== mv.to);
  const fell = fallen.size > 0;

  // Won = all holes filled (no fallen) = all marbles sunk
  const won = !fell && newMarbles.length === 0;

  return {
    state: { marbles: newMarbles, filled: newFilled },
    moves,
    changed,
    fell,
    won,
  };
}

export function replay(
  pz: Puzzle,
  dirs: string,
): { state: State; won: boolean; fell: boolean; effective: number } {
  const holes = holeIndexMap(pz);
  let state = initialState(pz);
  let effective = 0;
  let fell = false;
  let won = false;

  for (const ch of dirs) {
    if (!isDir(ch)) continue;
    const result = tilt(pz, state, ch, holes);
    if (result.fell) { fell = true; break; }
    if (result.changed) effective++;
    state = result.state;
    if (result.won) { won = true; break; }
  }

  return { state, won, fell, effective };
}

// --- Serialization ---

export function encodePuzzle(pz: Puzzle): string {
  const marbles = pz.marbles.map(m => `${m.c}:${m.p}`).join(',');
  return `${pz.w}x${pz.h}|${pz.cells}|${marbles}`;
}

export function decodePuzzle(str: string): Puzzle {
  const parts = str.split('|');
  if (parts.length !== 3) throw new Error('Invalid puzzle format');
  const [dims, cells, mStr] = parts as [string, string, string];
  const [ws, hs] = dims.split('x');
  const w = parseInt(ws ?? '', 10);
  const h = parseInt(hs ?? '', 10);
  if (isNaN(w) || isNaN(h) || w < 3 || w > 10 || h < 3 || h > 10)
    throw new Error('Invalid dimensions');
  if (cells!.length !== w * h) throw new Error('Cell count mismatch');
  if (!/^[.#xabcd]+$/.test(cells!)) throw new Error('Invalid cell chars');
  const marbles: Marble[] = mStr!.split(',').filter(Boolean).map((s, id) => {
    const [cs, ps] = s.split(':');
    const c = parseInt(cs ?? '', 10);
    const p = parseInt(ps ?? '', 10);
    if (isNaN(c) || isNaN(p) || c < 0 || c >= MAX_COLORS || p < 0 || p >= w * h)
      throw new Error(`Invalid marble: ${s}`);
    return { id, c, p };
  });
  return { w, h, cells: cells!, marbles };
}

export type ValidationError =
  | 'no-marbles'
  | 'too-many-marbles'
  | 'hole-mismatch'
  | 'marble-on-blocked-cell'
  | 'overlap'
  | null;

export function validatePuzzle(pz: Puzzle): ValidationError {
  if (pz.marbles.length === 0) return 'no-marbles';
  if (pz.marbles.length > 6) return 'too-many-marbles';

  // Count marbles and holes per colour
  const marbleCounts = new Array<number>(MAX_COLORS).fill(0);
  for (const m of pz.marbles) marbleCounts[m.c]!++;

  const holeCounts = new Array<number>(MAX_COLORS).fill(0);
  for (const ch of pz.cells) {
    const ci = HOLE_CHARS.indexOf(ch as (typeof HOLE_CHARS)[number]);
    if (ci !== -1) holeCounts[ci]!++;
  }

  for (let c = 0; c < MAX_COLORS; c++) {
    if (marbleCounts[c] !== holeCounts[c]) return 'hole-mismatch';
  }

  // Marbles start on plain floor: not on a wall, pit or hole
  const blocked = new Set<string>(['#', 'x', ...HOLE_CHARS]);
  for (const m of pz.marbles) {
    const ch = pz.cells[m.p];
    if (ch === undefined) return 'marble-on-blocked-cell';
    if (blocked.has(ch)) return 'marble-on-blocked-cell';
  }

  // Check no two marbles on same cell
  const positions = new Set(pz.marbles.map(m => m.p));
  if (positions.size !== pz.marbles.length) return 'overlap';

  return null;
}

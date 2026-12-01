import { type Puzzle, encodePuzzle, validatePuzzle } from './engine.ts';
import { solve } from './solver.ts';

export type BoardSpec = {
  size: number;
  marblesPerColour: number[];
  pits: number;
  wallDensity: number;
  parMin: number;
  parMax: number;
};

export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = Math.imul(1664525, s) + 1013904223 >>> 0;
    return (s >>> 0) / 4294967296;
  };
}

function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function generateCandidate(spec: BoardSpec, rand: () => number): Puzzle | null {
  const { size: n, marblesPerColour, pits, wallDensity } = spec;
  const cells = new Array<string>(n * n).fill('.');

  // Place walls using short-segment bias
  const targetWalls = Math.floor(n * n * wallDensity);
  let wallsPlaced = 0;
  const attempts = targetWalls * 10;
  for (let a = 0; a < attempts && wallsPlaced < targetWalls; a++) {
    const len = rand() < 0.6 ? 2 : 1; // short segments
    const r = Math.floor(rand() * n);
    const c = Math.floor(rand() * n);
    const horiz = rand() < 0.5;
    for (let i = 0; i < len; i++) {
      const rr = r, cc = horiz ? c + i : c;
      const pos = rr * n + (horiz ? c + i : c);
      if (rr >= 0 && rr < n && cc >= 0 && cc < n && cells[pos] === '.') {
        cells[pos] = '#';
        wallsPlaced++;
      }
    }
  }

  const floorCells: number[] = [];
  for (let i = 0; i < n * n; i++) {
    if (cells[i] === '.') floorCells.push(i);
  }
  if (floorCells.length < 10) return null;

  // Shuffle floor cells
  for (let i = floorCells.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = floorCells[i]!;
    floorCells[i] = floorCells[j]!;
    floorCells[j] = tmp;
  }

  let idx = 0;
  const holeChars = ['a', 'b', 'c', 'd'];

  // Place holes and marbles
  const marbles: Puzzle['marbles'] = [];
  let marbleId = 0;

  for (let c = 0; c < marblesPerColour.length; c++) {
    const count = marblesPerColour[c]!;
    for (let m = 0; m < count; m++) {
      if (idx >= floorCells.length) return null;
      cells[floorCells[idx]!] = holeChars[c]!;
      idx++;
    }
    for (let m = 0; m < count; m++) {
      if (idx >= floorCells.length) return null;
      marbles.push({ id: marbleId++, c, p: floorCells[idx]! });
      idx++;
    }
  }

  // Place pits
  for (let p = 0; p < pits; p++) {
    if (idx >= floorCells.length) break;
    cells[floorCells[idx]!] = 'x';
    idx++;
  }

  const puzzle: Puzzle = { w: n, h: n, cells: cells.join(''), marbles };
  const err = validatePuzzle(puzzle);
  if (err) return null;
  return puzzle;
}

type GenerateResult = {
  puzzle: Puzzle;
  par: number;
  path: string;
  code: string;
};

export function generate(
  spec: BoardSpec,
  seed: number,
  budgetMs = 2000,
): GenerateResult | null {
  const rand = mulberry32(seed);
  const deadline = Date.now() + budgetMs;
  const candidates: Array<{ puzzle: Puzzle; par: number; path: string; score: number }> = [];

  while (Date.now() < deadline && candidates.length < 40) {
    const pz = generateCandidate(spec, rand);
    if (!pz) continue;

    const result = solve(pz, { maxDepth: spec.parMax + 4, maxNodes: 250000 });
    if (!result) continue;
    if (result.par < spec.parMin || result.par > spec.parMax) continue;

    // Count distinct directions in path
    const dirSet = new Set(result.path);
    if (dirSet.size < 3) continue;

    // Quality score
    const score =
      dirSet.size * 10 -
      result.optimalFirstMoves.length * 8 +
      Math.min(result.explored / 1000, 20);

    candidates.push({ puzzle: pz, par: result.par, path: result.path.join(''), score });
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0]!;
  return {
    puzzle: best.puzzle,
    par: best.par,
    path: best.path,
    code: encodePuzzle(best.puzzle),
  };
}

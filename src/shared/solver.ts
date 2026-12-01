import { type Dir, type Puzzle, type State, DIRS, holeIndexMap, initialState, tilt } from './engine.ts';

export type SolveResult = {
  par: number;
  path: Dir[];
  explored: number;
  optimalFirstMoves: Dir[];
};

function stateKey(state: State): string {
  // Key = filled bitmask + sorted (colour, position) pairs (same-colour marbles are interchangeable)
  const marbleKey = [...state.marbles]
    .map(m => `${m.c}:${m.p}`)
    .sort()
    .join(',');
  return `${state.filled}|${marbleKey}`;
}

export function solve(
  pz: Puzzle,
  { maxDepth = 30, maxNodes = 250000 } = {},
): SolveResult | null {
  const holes = holeIndexMap(pz);
  const start = initialState(pz);

  if (start.marbles.length === 0) return { par: 0, path: [], explored: 0, optimalFirstMoves: [] };

  type Node = { state: State; path: Dir[]; key: string };

  const startKey = stateKey(start);
  const visited = new Set<string>([startKey]);
  let queue: Node[] = [{ state: start, path: [], key: startKey }];
  let explored = 0;

  while (queue.length > 0 && explored < maxNodes) {
    const next: Node[] = [];

    for (const node of queue) {
      if (node.path.length >= maxDepth) continue;

      for (const dir of DIRS) {
        explored++;
        const result = tilt(pz, node.state, dir, holes);
        if (!result.changed || result.fell) continue;

        const newPath = [...node.path, dir];

        if (result.won) {
          const optimalFirstMoves = findOptimalFirstMoves(pz, holes, start, newPath.length, maxNodes);
          return { par: newPath.length, path: newPath, explored, optimalFirstMoves };
        }

        const key = stateKey(result.state);
        if (visited.has(key)) continue;
        visited.add(key);
        next.push({ state: result.state, path: newPath, key });
      }
    }

    queue = next;
  }

  return null; // no solution within budget
}

function findOptimalFirstMoves(
  pz: Puzzle,
  holes: ReturnType<typeof holeIndexMap>,
  start: State,
  par: number,
  maxNodes: number,
): Dir[] {
  // BFS from start, return all dirs that can reach a solution at exactly `par` depth
  type Node = { state: State; path: Dir[] };
  const visited = new Map<string, number>([[stateKey(start), 0]]);
  let queue: Node[] = [{ state: start, path: [] }];
  const optimal = new Set<Dir>();
  let explored = 0;

  while (queue.length > 0 && explored < maxNodes) {
    const next: Node[] = [];
    for (const node of queue) {
      if (node.path.length >= par) continue;
      for (const dir of DIRS) {
        explored++;
        const result = tilt(pz, node.state, dir, holes);
        if (!result.changed || result.fell) continue;
        const newPath = [...node.path, dir];
        if (result.won && newPath.length === par) {
          optimal.add(newPath[0]!);
          continue;
        }
        const key = stateKey(result.state);
        const prev = visited.get(key);
        if (prev !== undefined && prev <= newPath.length) continue;
        visited.set(key, newPath.length);
        next.push({ state: result.state, path: newPath });
      }
    }
    queue = next;
  }

  return [...optimal];
}

export function hintFrom(
  pz: Puzzle,
  state: State,
  limit = 24,
): Dir | null {
  const holes = holeIndexMap(pz);
  type Node = { state: State; firstDir: Dir | null };
  const visited = new Set<string>([stateKey(state)]);
  let queue: Node[] = [{ state, firstDir: null }];

  for (let depth = 0; depth < limit; depth++) {
    const next: Node[] = [];
    for (const node of queue) {
      for (const dir of DIRS) {
        const result = tilt(pz, node.state, dir, holes);
        if (!result.changed || result.fell) continue;
        const firstDir = node.firstDir ?? dir;
        if (result.won) return firstDir;
        const key = stateKey(result.state);
        if (visited.has(key)) continue;
        visited.add(key);
        next.push({ state: result.state, firstDir });
      }
    }
    if (next.length === 0) break;
    queue = next;
  }

  return null;
}

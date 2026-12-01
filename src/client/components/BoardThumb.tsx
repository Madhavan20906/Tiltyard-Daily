import { decodePuzzle } from '../../shared/engine.ts';
import { MARBLE_HEX } from './Marble.tsx';
import { woodForDay } from '../lib/wood.ts';

type BoardThumbProps = {
  code: string;
  size?: number;
  day?: number | undefined;
};

const HOLE_CHARS = ['a', 'b', 'c', 'd'] as const;

export function BoardThumb({ code, size = 72, day }: BoardThumbProps) {
  let pz;
  try {
    pz = decodePuzzle(code);
  } catch {
    return <div style={{ width: size, height: size, background: 'rgba(255,255,255,0.05)', borderRadius: 6 }} />;
  }

  const cellSize = size / pz.w;
  const marbleSet = new Map(pz.marbles.map(m => [m.p, m.c]));

  return (
    <div
      data-wood={woodForDay(day)}
      style={{
        width: size,
        height: size,
        display: 'grid',
        gridTemplateColumns: `repeat(${pz.w}, 1fr)`,
        gap: 1,
        background: 'linear-gradient(145deg, var(--walnut-hi) 0%, var(--walnut-shadow) 100%)',
        borderRadius: Math.max(4, Math.round(size * 0.08)),
        padding: Math.max(2, Math.round(size * 0.04)),
        flexShrink: 0,
        boxShadow: '0 2px 8px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.12), 0 0 0 1px rgba(201,151,63,0.2)',
      }}
      aria-hidden="true"
    >
      {Array.from({ length: pz.w * pz.h }).map((_, i) => {
        const ch = pz.cells[i] ?? '.';
        const holeIdx = HOLE_CHARS.indexOf(ch as typeof HOLE_CHARS[number]);
        const marbleC = marbleSet.get(i);

        return (
          <div
            key={i}
            style={{
              background: ch === '#'
                ? 'linear-gradient(145deg, var(--wood-wall-t), var(--wood-wall-s))'
                : ch === 'x'
                  ? 'radial-gradient(circle, #2a1a10 0%, #0d0805 100%)'
                  : holeIdx !== -1
                    ? `radial-gradient(circle at 50% 50%, #0d0805 34%, ${MARBLE_HEX[holeIdx]} 38%, var(--brass-500) 60%, var(--wood-base) 64%)`
                    : 'var(--wood-base)',
              borderRadius: 2,
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {marbleC !== undefined && (
              <div
                style={{
                  width: cellSize * 0.6,
                  height: cellSize * 0.6,
                  borderRadius: '50%',
                  background: `radial-gradient(circle at 35% 32%, color-mix(in srgb, ${MARBLE_HEX[marbleC] ?? '#888'} 50%, white), ${MARBLE_HEX[marbleC] ?? '#888'} 60%)`,
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

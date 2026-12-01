import { useRef, useState, useEffect, useMemo, type CSSProperties } from 'react';
import type { Puzzle, State, Dir, MarbleMove } from '../../shared/engine.ts';
import { holeIndexMap } from '../../shared/engine.ts';
import { useSwipe } from '../lib/useSwipe.ts';
import { createSpring, tickSpring, isSettled, springLoop } from '../lib/spring.ts';
import { woodGrainTexture, type WoodSpecies } from '../lib/wood.ts';
import { Marble, MARBLE_HEX, MARBLE_GLYPHS } from './Marble.tsx';

type BoardProps = {
  puzzle: Puzzle;
  state: State;
  tiltDir: Dir | null;
  moves: MarbleMove[];
  onSwipe: (dir: Dir) => void;
  onUndo: () => void;
  onRestart: () => void;
  locked: boolean;
  reducedMotion: boolean;
  hintDir?: Dir | null;
  won?: boolean;
  wood?: WoodSpecies;
};

const MAX_PRETILT_DEG = 4;

export function Board({ puzzle, state, tiltDir, moves, onSwipe, onUndo, onRestart, locked, reducedMotion, hintDir, won, wood = 'mon' }: BoardProps) {
  const { w, h } = puzzle;
  const containerRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState({ w: 320, h: 320 });

  const springs = useRef({ x: createSpring(0, { stiffness: 300, damping: 20 }), y: createSpring(0, { stiffness: 300, damping: 20 }) });
  const loop = useRef<ReturnType<typeof springLoop> | null>(null);
  useEffect(() => () => loop.current?.stop(), []);

  const onDrag = (dx: number, dy: number) => {
    if (reducedMotion || locked) return;
    const clamp = (v: number) => Math.max(-1, Math.min(1, v / 140));
    springs.current.x.target = clamp(dx) * MAX_PRETILT_DEG;
    springs.current.y.target = -clamp(dy) * MAX_PRETILT_DEG;
    loop.current ??= springLoop(dt => {
      const s = springs.current;
      s.x = tickSpring(s.x, dt);
      s.y = tickSpring(s.y, dt);
      if (tiltRef.current) tiltRef.current.style.transform = `rotateX(${s.y.value}deg) rotateY(${s.x.value}deg)`;
      return !(isSettled(s.x) && isSettled(s.y));
    });
    loop.current.start();
  };

  const boardRef = useSwipe({ onSwipe, onUndo, onRestart, locked, onDrag });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver(() => setAvail({ w: el.clientWidth, h: el.clientHeight }));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const minAvail = Math.min(avail.w, avail.h);
  const frame = Math.round(Math.max(12, Math.min(26, minAvail * 0.05)));
  const pitch = Math.max(16, Math.floor(Math.min((avail.w - frame * 2) / w, (avail.h - frame * 2) / h)));
  const fieldW = pitch * w;
  const fieldH = pitch * h;
  const gap = Math.max(1, Math.round(pitch * 0.04));

  const holes = useMemo(() => holeIndexMap(puzzle), [puzzle]);
  const holeLookup = useMemo(() => new Map(holes.map((ho, i) => [ho.pos, { c: ho.c, idx: i }])), [holes]);
  const moveMap = new Map(moves.map(mv => [mv.id, mv]));
  const tiltClass = tiltDir && !reducedMotion ? `board-tilt-${tiltDir.toLowerCase()}` : '';
  const isWall = (r: number, c: number) => r >= 0 && r < h && c >= 0 && c < w && puzzle.cells[r * w + c] === '#';

  const marbleSize = pitch * 0.72;

  return (
    <div
      ref={containerRef}
      data-wood={wood}
      className="board-stage"
      style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <div ref={tiltRef} style={{ transformStyle: 'preserve-3d' }}>
        <div
          ref={boardRef}
          className={`board-3d ${tiltClass}${won ? ' board-win' : ''}`}
          style={{
            width: fieldW + frame * 2,
            height: fieldH + frame * 2,
            position: 'relative',
            borderRadius: 'var(--r-board)',
            background: 'linear-gradient(150deg, var(--walnut-300) 0%, var(--walnut-500) 22%, var(--walnut-700) 60%, var(--walnut-900) 100%)',
            boxShadow: 'var(--e-3), inset 0 1px 0 rgba(255,236,200,0.22), inset 0 -2px 3px rgba(20,10,4,0.5)',
            touchAction: 'none',
            userSelect: 'none',
            cursor: locked ? 'wait' : 'grab',
          }}
          role="application"
          aria-label={`Tilt puzzle board ${w}×${h}. Swipe or use arrow keys to tilt, U to undo, R to restart.`}
        >
          {/* Marquetry band: alternating maple/walnut chevrons set into the frame */}
          <div aria-hidden="true" style={{
            position: 'absolute', inset: frame * 0.26, borderRadius: `calc(var(--r-board) - ${frame * 0.26}px)`,
            background: 'repeating-linear-gradient(45deg, var(--wood-mon-grain-l) 0 3px, var(--walnut-900) 3px 6px)',
            boxShadow: 'inset 0 1px 2px rgba(20,10,4,0.6)',
          }} />
          <div aria-hidden="true" style={{
            position: 'absolute', inset: frame * 0.5, borderRadius: `calc(var(--r-board) - ${frame * 0.5}px)`,
            background: 'linear-gradient(150deg, var(--walnut-500) 0%, var(--walnut-700) 55%, var(--walnut-900) 100%)',
            boxShadow: '0 0 0 1px rgba(20,10,4,0.55)',
          }} />

          {/* Playfield */}
          <div style={{
            position: 'absolute', left: frame, top: frame, width: fieldW, height: fieldH,
            borderRadius: 'var(--r-field)',
            overflow: 'hidden',
            backgroundColor: 'var(--wood-base)',
            backgroundImage: `${woodGrainTexture(wood)}, linear-gradient(97deg, var(--wood-grain-l) 0%, var(--wood-base) 30%, var(--wood-grain-d) 52%, var(--wood-base) 74%, var(--wood-grain-l) 100%)`,
            backgroundSize: '320px 640px, 100% 100%',
            boxShadow: '0 0 0 1.5px var(--brass-500), 0 0 0 2.5px rgba(20,10,4,0.6), var(--e-inset)',
          }}>
            {Array.from({ length: w * h }).map((_, i) => {
              const ch = puzzle.cells[i] ?? '.';
              if (ch === '.') return null;
              const r = Math.floor(i / w), c = i % w;
              const box: CSSProperties = { position: 'absolute', left: c * pitch + gap, top: r * pitch + gap, width: pitch - gap * 2, height: pitch - gap * 2 };

              if (ch === '#') {
                const right = isWall(r, c + 1), down = isWall(r + 1, c), left = isWall(r, c - 1), up = isWall(r - 1, c);
                return <Wall key={i} pitch={pitch} gap={gap} box={box} up={up} down={down} left={left} right={right} />;
              }
              if (ch === 'x') return <Pit key={i} box={box} />;
              const hole = holeLookup.get(i);
              if (!hole) return null;
              return <Hole key={i} box={box} colour={hole.c} filled={((state.filled >> hole.idx) & 1) === 1} />;
            })}

            {state.marbles.map(marble => {
              const mv = moveMap.get(marble.id);
              const from = mv ? mv.from : marble.p;
              const to = mv ? mv.to : marble.p;
              const dx = ((to % w) - (from % w)) * pitch;
              const dy = (Math.floor(to / w) - Math.floor(from / w)) * pitch;
              const dur = mv ? Math.max(80, mv.dist * 60 + 40) : 0;
              // Stopping against a wall gets a small overshoot; sinking/falling accelerates in.
              const ease = mv?.outcome === 'stop' ? 'cubic-bezier(.45,.05,.35,1.16)' : 'cubic-bezier(.45,0,.8,1)';

              return (
                <div
                  key={marble.id}
                  style={{
                    position: 'absolute',
                    left: (from % w) * pitch + (pitch - marbleSize) / 2,
                    top: Math.floor(from / w) * pitch + (pitch - marbleSize) / 2,
                    transform: mv ? `translate(${dx}px, ${dy}px)` : 'none',
                    transition: mv && !reducedMotion ? `transform ${dur}ms ${ease}` : 'none',
                    zIndex: 10,
                    pointerEvents: 'none',
                  }}
                >
                  <Marble colour={marble.c} size={marbleSize} sinking={mv?.outcome === 'sink'} falling={mv?.outcome === 'fall'} />
                </div>
              );
            })}
          </div>

          {hintDir && <HintArrow dir={hintDir} size={Math.min(fieldW, fieldH)} reducedMotion={reducedMotion} />}
        </div>
      </div>
    </div>
  );
}

type WallProps = { pitch: number; gap: number; box: CSSProperties; up: boolean; down: boolean; left: boolean; right: boolean };

/** Raised hardwood block; joins neighbouring walls into one continuous rail. */
function Wall({ pitch, gap, box, up, down, left, right }: WallProps) {
  const depth = Math.max(2, Math.round(pitch * 0.09));
  const rad = Math.max(3, Math.round(pitch * 0.12));
  const corner = (a: boolean, b: boolean) => (a || b ? 0 : rad);
  const shape: CSSProperties = {
    ...box,
    left: (box.left as number) - (left ? gap : 0),
    top: (box.top as number) - (up ? gap : 0),
    width: (box.width as number) + (left ? gap : 0) + (right ? gap : 0),
    height: (box.height as number) + (up ? gap : 0) + (down ? gap + depth : 0) - depth,
    borderRadius: `${corner(up, left)}px ${corner(up, right)}px ${corner(down, right)}px ${corner(down, left)}px`,
  };
  return (
    <>
      {/* Side face + cast shadow sit on a lower layer so they never bleed over a neighbouring top face. */}
      {!down && (
        <div aria-hidden="true" style={{
          ...shape,
          boxShadow: `0 ${depth}px 0 var(--wood-wall-s), 0 ${depth + 2}px ${depth * 2}px rgba(20,10,4,0.45)`,
          zIndex: 1,
        }} />
      )}
      <div aria-hidden="true" style={{
        ...shape,
        // Flat top face so joined segments read as one continuous rail; light comes from edge highlights.
        background: 'var(--wood-wall-t)',
        boxShadow: [
          up ? '' : 'inset 0 2px 0 rgba(255,240,210,0.28)',
          left ? '' : 'inset 2px 0 0 rgba(255,240,210,0.12)',
          right ? '' : 'inset -2px 0 0 rgba(20,10,4,0.18)',
        ].filter(Boolean).join(', ') || 'none',
        zIndex: 2,
      }} />
    </>
  );
}

function Pit({ box }: { box: CSSProperties }) {
  return (
    <div aria-hidden="true" style={{
      ...box,
      borderRadius: '28%',
      background: 'radial-gradient(circle at 50% 38%, #24120A 0%, #0A0503 45%, #000 100%)',
      boxShadow: 'inset 0 4px 10px rgba(0,0,0,0.95), inset 0 0 0 1.5px rgba(217,84,47,0.5), 0 0 0 1px rgba(255,240,210,0.14)',
      overflow: 'hidden',
    }}>
      <div style={{
        position: 'absolute', inset: '18%', borderRadius: '50%',
        background: 'conic-gradient(from 20deg, transparent 0deg, rgba(217,84,47,0.12) 70deg, transparent 140deg, rgba(217,84,47,0.08) 220deg, transparent 300deg)',
      }} />
    </div>
  );
}

function Hole({ box, colour, filled }: { box: CSSProperties; colour: number; filled: boolean }) {
  const c = MARBLE_HEX[colour] ?? '#888';
  const size = box.width as number;
  const ring = Math.max(2, Math.round(size * 0.07));
  const d = size * 0.86;
  return (
    <div aria-hidden="true" style={{ ...box, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {/* Brass rim */}
      <div style={{
        width: d, height: d, borderRadius: '50%', padding: ring,
        background: 'conic-gradient(from 200deg, var(--brass-100), var(--brass-500) 25%, var(--brass-700) 50%, var(--brass-300) 75%, var(--brass-100))',
        boxShadow: '0 1px 2px rgba(20,10,4,0.5)',
      }}>
        {/* Well, tinted with its colour and engraved with the matching glyph */}
        <div style={{
          width: '100%', height: '100%', borderRadius: '50%',
          background: `radial-gradient(circle at 50% 62%, color-mix(in srgb, ${c} 38%, #0A0604) 0%, #0A0604 72%)`,
          boxShadow: 'inset 0 3px 6px rgba(0,0,0,0.9)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {filled ? (
            <Marble colour={colour} size={d - ring * 2 - 2} style={{ animation: 'hole-cap-appear 220ms var(--ease-spring) both', boxShadow: 'inset 0 -2px 4px rgba(0,0,0,0.35)' }} />
          ) : (
            <span style={{ color: c, fontSize: Math.max(10, d * 0.38), lineHeight: 1, opacity: 0.9, textShadow: '0 -1px 0 rgba(0,0,0,0.6)' }}>
              {MARBLE_GLYPHS[colour]}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

const HINT_ROTATE: Record<Dir, number> = { R: 0, D: 90, L: 180, U: -90 };

function HintArrow({ dir, size, reducedMotion }: { dir: Dir; size: number; reducedMotion: boolean }) {
  return (
    <div aria-hidden="true" style={{
      position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
      pointerEvents: 'none', zIndex: 20,
    }}>
      <div style={{ transform: `rotate(${HINT_ROTATE[dir]}deg)` }}>
        <span className={reducedMotion ? '' : 'ghost-swipe-r'} style={{
          display: 'inline-block',
          fontSize: size * 0.2,
          color: 'var(--brass-300)',
          filter: 'drop-shadow(0 2px 6px rgba(20,10,4,0.7)) drop-shadow(0 0 10px rgba(230,183,90,0.6))',
          opacity: 0.9,
        }}>
          →
        </span>
      </div>
    </div>
  );
}

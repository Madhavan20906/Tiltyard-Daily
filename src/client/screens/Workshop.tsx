import { useState, useCallback, useRef, useEffect } from 'react';
import { validatePuzzle, encodePuzzle, type Puzzle, type ValidationError } from '../../shared/engine.ts';
import { publishBoard } from '../lib/api.ts';
import { Play } from './Play.tsx';
import { Icon } from '../components/Icon.tsx';
import { MARBLE_HEX, MARBLE_GLYPHS } from '../components/Marble.tsx';

const HOLE_CHARS = ['a', 'b', 'c', 'd'] as const;
const MARBLE_COLOURS = MARBLE_HEX;
const HOLE_RIM = MARBLE_HEX;
const COLOUR_NAMES = ['Vermilion', 'Lagoon', 'Saffron', 'Plum'] as const;

const VALIDATION_HINT: Record<Exclude<ValidationError, null>, string> = {
  'no-marbles': 'Place a marble and a matching hole to begin.',
  'too-many-marbles': 'Six marbles at most.',
  'hole-mismatch': 'Each colour needs as many holes as marbles.',
  'marble-on-blocked-cell': 'A marble is sitting on a wall, pit or hole.',
  'overlap': 'Two marbles share a cell.',
};

type Tool =
  | { type: 'wall' }
  | { type: 'pit' }
  | { type: 'marble'; c: number }
  | { type: 'hole'; c: number }
  | { type: 'eraser' };

const LS_DRAFT = 'ty_workshop_draft';

function emptyGrid(size: number): string { return '.'.repeat(size * size); }

function loadDraft(): { cells: string; marbles: Array<{ c: number; p: number }>; size: number } | null {
  try { const s = localStorage.getItem(LS_DRAFT); return s ? JSON.parse(s) : null; } catch { return null; }
}
function saveDraft(cells: string, marbles: Array<{ c: number; p: number }>, size: number) {
  try { localStorage.setItem(LS_DRAFT, JSON.stringify({ cells, marbles, size })); } catch { /* ignore */ }
}

function toolMatch(a: Tool, b: Tool): boolean {
  if (a.type !== b.type) return false;
  if ('c' in a && 'c' in b) return a.c === b.c;
  return true;
}

type WorkshopProps = { onBack: () => void };

export function Workshop({ onBack }: WorkshopProps) {
  const draft = loadDraft();
  const [size, setSize] = useState(draft?.size ?? 6);
  const [cells, setCells] = useState(draft?.cells ?? emptyGrid(draft?.size ?? 6));
  const [marbleList, setMarbleList] = useState<Array<{ c: number; p: number }>>(draft?.marbles ?? []);
  const [tool, setTool] = useState<Tool>({ type: 'wall' });
  const [solution, setSolution] = useState<string | null>(null);
  const [provenTilts, setProvenTilts] = useState<number | null>(null);
  const [testing, setTesting] = useState(false);
  const [title, setTitle] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [publishResult, setPublishResult] = useState<string | null>(null);
  const painting = useRef(false);

  useEffect(() => { saveDraft(cells, marbleList, size); }, [cells, marbleList, size]);

  const puzzle: Puzzle = { w: size, h: size, cells, marbles: marbleList.map((m, id) => ({ id, c: m.c, p: m.p })) };
  const validErr = validatePuzzle(puzzle);
  const code = encodePuzzle(puzzle);

  const marbleCounts = new Array<number>(4).fill(0);
  const holeCounts = new Array<number>(4).fill(0);
  marbleList.forEach(m => { if (m.c < 4) marbleCounts[m.c]!++; });
  for (const ch of cells) { const idx = HOLE_CHARS.indexOf(ch as typeof HOLE_CHARS[number]); if (idx !== -1) holeCounts[idx]!++; }

  const handleSizeChange = (n: number) => { if (n === size) return; setSize(n); setCells(emptyGrid(n)); setMarbleList([]); setSolution(null); setProvenTilts(null); setPublishResult(null); };

  const paintCell = useCallback((i: number) => {
    const ch = cells[i] ?? '.';
    if (tool.type === 'eraser') {
      setCells(c => c.slice(0, i) + '.' + c.slice(i + 1));
      setMarbleList(m => m.filter(mb => mb.p !== i));
    } else if (tool.type === 'wall') {
      setCells(c => c.slice(0, i) + '#' + c.slice(i + 1));
      setMarbleList(m => m.filter(mb => mb.p !== i));
    } else if (tool.type === 'pit') {
      setCells(c => c.slice(0, i) + 'x' + c.slice(i + 1));
      setMarbleList(m => m.filter(mb => mb.p !== i));
    } else if (tool.type === 'hole') {
      setCells(c => c.slice(0, i) + HOLE_CHARS[tool.c]! + c.slice(i + 1));
      setMarbleList(m => m.filter(mb => mb.p !== i));
    } else if (tool.type === 'marble') {
      if (ch !== '#' && ch !== 'x' && HOLE_CHARS.indexOf(ch as typeof HOLE_CHARS[number]) === -1) {
        setMarbleList(m => [...m.filter(mb => mb.p !== i), { c: tool.c, p: i }]);
      }
    }
    setSolution(null); setProvenTilts(null); setPublishResult(null);
  }, [tool, cells]);

  const handleTestComplete = useCallback((tilts: number, _t: number, _u: number, _h: number, moves: string) => {
    setSolution(moves); setProvenTilts(tilts); setTesting(false);
  }, []);

  const handlePublish = async () => {
    if (!solution || !title.trim()) return;
    setPublishing(true);
    try {
      const r = await publishBoard({ code, title: title.trim(), solution });
      if (r.status === 'ok') {
        const msg = r.solverPar && r.solverPar < (provenTilts ?? 999)
          ? `Published · par ${r.par} (solver found a faster line!)`
          : `Published · par ${r.par}`;
        setPublishResult(msg);
        // Lock Publish until the board changes and is proven again, so it can't be posted twice.
        setSolution(null); setProvenTilts(null);
      } else {
        setPublishResult('Error: ' + r.message);
      }
    } catch { setPublishResult('Network error — try again'); }
    setPublishing(false);
  };

  if (testing) {
    return <Play puzzle={puzzle} title="Test your board" backLabel="Back to the Workshop" onComplete={handleTestComplete} onBack={() => setTesting(false)} />;
  }

  // Leave room for the 66px palette, 16px padding and the frame (up to ~30px) so the board never clips on phones.
  const totalSize = Math.min(280, (typeof window !== 'undefined' ? window.innerWidth - 66 - 16 - 30 - 8 : 240));
  const cellPx = Math.floor(totalSize / size);
  const tooEasy = provenTilts !== null && provenTilts < 3;
  const marbleMap = new Map(marbleList.map(m => [m.p, m.c]));
  const framePx = Math.max(6, Math.round(cellPx * 0.3));

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', height: '100dvh', overflow: 'hidden',
      color: 'var(--cream-text)',
      background: 'radial-gradient(ellipse 90% 70% at 50% 48%, var(--felt-600) 0%, var(--felt-700) 45%, var(--felt-900) 100%)',
    }}>
      {/* ── Header plaque ── */}
      <header className="plaque" style={{ gap: 4 }}>
        <button onClick={onBack} className="icon-btn" aria-label="Back">
          <Icon name="back" />
        </button>
        <h1 style={{
          margin: 0, flex: 1, fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17,
          color: 'var(--brass-100)', textShadow: '0 -1px 0 rgba(20,10,4,0.6)',
        }}>
          Workshop
        </h1>
        {([5, 6, 7, 8] as const).map(n => (
          <button
            key={n}
            onClick={() => handleSizeChange(n)}
            style={{
              minWidth: 32, minHeight: 30, padding: '0 8px', borderRadius: 'var(--r-pill)',
              border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700,
              fontFamily: 'var(--font-display)',
              background: n === size
                ? 'linear-gradient(170deg, var(--brass-300) 0%, var(--brass-700) 100%)'
                : 'rgba(255,255,255,0.08)',
              color: n === size ? 'var(--felt-900)' : 'var(--muted-text)',
              boxShadow: n === size ? 'var(--e-1)' : 'none',
              transition: 'background var(--dur-quick), color var(--dur-quick)',
            }}
          >
            {n}
          </button>
        ))}
      </header>

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>
        {/* ── Tool palette ── */}
        <div style={{
          width: 66, flexShrink: 0, overflowY: 'auto', overflowX: 'hidden', scrollbarWidth: 'thin',
          padding: '8px 5px',
          display: 'flex', flexDirection: 'column', gap: 2,
          background: 'linear-gradient(180deg, var(--walnut-900) 0%, rgba(20,10,4,0.95) 100%)',
          borderRight: '1px solid rgba(201,151,63,0.15)',
        }}>
          <PaletteGroup label="Terrain">
            <PaletteTool active={toolMatch(tool, { type: 'wall' })} onSelect={() => setTool({ type: 'wall' })} label="Wall">
              <div style={{ width: 14, height: 14, borderRadius: 2, background: 'linear-gradient(145deg, var(--wood-wall-t), var(--wood-wall-s))', boxShadow: '0 1px 2px rgba(0,0,0,0.4)' }} />
            </PaletteTool>
            <PaletteTool active={toolMatch(tool, { type: 'pit' })} onSelect={() => setTool({ type: 'pit' })} label="Pit">
              <div style={{ width: 14, height: 14, borderRadius: '28%', background: 'radial-gradient(circle at 50% 38%, #24120A, #000)', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.9), 0 0 0 1px rgba(217,84,47,0.5)' }} />
            </PaletteTool>
            <PaletteTool active={tool.type === 'eraser'} onSelect={() => setTool({ type: 'eraser' })} label="Erase">
              <div style={{ width: 14, height: 14, borderRadius: 2, background: 'rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: 'var(--muted-text)' }}>✕</div>
            </PaletteTool>
          </PaletteGroup>

          <PaletteGroup label="Marbles">
            {([0, 1, 2, 3] as const).map(c => (
              <PaletteTool key={`m${c}`} active={toolMatch(tool, { type: 'marble', c })} onSelect={() => setTool({ type: 'marble', c })} label={COLOUR_NAMES[c]!}>
                <div style={{
                  width: 14, height: 14, borderRadius: '50%',
                  background: `radial-gradient(circle at 32% 28%, color-mix(in srgb, ${MARBLE_HEX[c]} 45%, white) 0%, ${MARBLE_HEX[c]} 55%, color-mix(in srgb, ${MARBLE_HEX[c]} 55%, black) 100%)`,
                  boxShadow: `0 1px 2px rgba(0,0,0,0.5)`,
                }} />
              </PaletteTool>
            ))}
          </PaletteGroup>

          <PaletteGroup label="Holes">
            {([0, 1, 2, 3] as const).map(c => (
              <PaletteTool key={`h${c}`} active={toolMatch(tool, { type: 'hole', c })} onSelect={() => setTool({ type: 'hole', c })} label={COLOUR_NAMES[c]!}>
                <div style={{
                  width: 14, height: 14, borderRadius: '50%',
                  background: '#0D0805',
                  border: `2px solid ${HOLE_RIM[c]}`,
                  boxShadow: `inset 0 1px 3px rgba(0,0,0,0.9)`,
                }} />
              </PaletteTool>
            ))}
          </PaletteGroup>
        </div>

        {/* ── Grid area ── */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 8 }}>
          {/* Walnut frame wrapping the grid */}
          <div style={{
            padding: framePx,
            borderRadius: 'var(--r-board)',
            background: 'linear-gradient(150deg, var(--walnut-300) 0%, var(--walnut-500) 22%, var(--walnut-700) 60%, var(--walnut-900) 100%)',
            boxShadow: 'var(--e-3), inset 0 1px 0 rgba(255,236,200,0.22), inset 0 -2px 3px rgba(20,10,4,0.5)',
          }}>
            <div
              onPointerUp={() => { painting.current = false; }}
              onPointerLeave={() => { painting.current = false; }}
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${size}, ${cellPx}px)`,
                gap: 2,
                borderRadius: 'var(--r-field)',
                padding: 2,
                overflow: 'hidden',
                backgroundColor: 'var(--wood-base)',
                backgroundImage: 'linear-gradient(97deg, var(--wood-grain-l) 0%, var(--wood-base) 30%, var(--wood-grain-d) 52%, var(--wood-base) 74%, var(--wood-grain-l) 100%)',
                boxShadow: '0 0 0 1.5px var(--brass-500), var(--e-inset)',
                touchAction: 'none',
                userSelect: 'none',
              }}
            >
              {Array.from({ length: size * size }).map((_, i) => {
                const ch = cells[i] ?? '.';
                const marbleC = marbleMap.get(i);
                const holeIdx = HOLE_CHARS.indexOf(ch as typeof HOLE_CHARS[number]);
                return (
                  <div key={i}
                    onPointerDown={() => { painting.current = true; paintCell(i); }}
                    onPointerEnter={() => { if (painting.current) paintCell(i); }}
                    style={{
                      width: cellPx, height: cellPx, borderRadius: 3, cursor: 'crosshair',
                      background:
                        ch === '#'
                          ? 'linear-gradient(145deg, var(--walnut-300), var(--walnut-700))'
                          : ch === 'x'
                            ? 'radial-gradient(circle at 50% 38%, #24120A 0%, #0A0503 45%, #000 100%)'
                            : holeIdx !== -1
                              ? `radial-gradient(circle, #0d0805 30%, ${HOLE_RIM[holeIdx]}55 100%)`
                              : 'rgba(60,36,18,0.07)',
                      border: holeIdx !== -1 ? `1.5px solid ${HOLE_RIM[holeIdx]}` : 'none',
                      boxShadow:
                        ch === '#'
                          ? 'inset 0 1px 0 rgba(255,240,210,0.25), 0 2px 3px rgba(20,10,4,0.4)'
                          : ch === 'x'
                            ? 'inset 0 3px 8px rgba(0,0,0,0.95), inset 0 0 0 1px rgba(217,84,47,0.4)'
                            : 'inset 0 0 0 1px rgba(60,36,18,0.14)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >
                    {holeIdx !== -1 && (
                      <span aria-hidden="true" style={{ fontSize: cellPx * 0.3, color: HOLE_RIM[holeIdx], pointerEvents: 'none' }}>
                        {MARBLE_GLYPHS[holeIdx]}
                      </span>
                    )}
                    {marbleC !== undefined && (
                      <div style={{
                        width: cellPx * 0.65, height: cellPx * 0.65, borderRadius: '50%', pointerEvents: 'none',
                        background: `radial-gradient(circle at 32% 28%, color-mix(in srgb, ${MARBLE_COLOURS[marbleC]!} 45%, white) 0%, ${MARBLE_COLOURS[marbleC]!} 55%, color-mix(in srgb, ${MARBLE_COLOURS[marbleC]!} 55%, black) 100%)`,
                        boxShadow: `0 ${cellPx * 0.06}px ${cellPx * 0.15}px rgba(0,0,0,0.55)`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: cellPx * 0.26, color: 'rgba(255,255,255,0.8)',
                      }}>{MARBLE_GLYPHS[marbleC]}</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── Colour counters ── */}
      <div style={{ padding: '4px 12px', display: 'flex', gap: 6, flexWrap: 'wrap', flexShrink: 0, justifyContent: 'center' }}>
        {[0, 1, 2, 3].filter(c => marbleCounts[c]! > 0 || holeCounts[c]! > 0).map(c => {
          const ok = marbleCounts[c] === holeCounts[c];
          return (
            <span key={c} className={ok ? 'badge badge-brass' : 'badge badge-muted'} style={{
              borderColor: `${MARBLE_COLOURS[c]}44`,
              background: `${MARBLE_COLOURS[c]}18`,
              color: MARBLE_COLOURS[c],
            }}>
              {COLOUR_NAMES[c]} {marbleCounts[c]}/{holeCounts[c]} {ok ? '✓' : '✗'}
            </span>
          );
        })}
        {validErr && <span role="status" style={{ fontSize: 12, color: 'var(--muted-text)' }}>{VALIDATION_HINT[validErr]}</span>}
      </div>

      {/* ── Footer ── */}
      <div style={{
        padding: '10px 16px max(16px, env(safe-area-inset-bottom))',
        display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0,
        borderTop: '1px solid rgba(201,151,63,0.15)',
      }}>
        {!solution ? (
          <button
            onClick={() => setTesting(true)}
            className="btn btn-brass"
            disabled={validErr !== null}
            style={{ width: '100%', minHeight: 48 }}
          >
            Test play (must solve to publish)
          </button>
        ) : (
          <>
            <div className="badge badge-brass" style={{ alignSelf: 'center', padding: '4px 14px', fontSize: 13 }}>
              Proven in {provenTilts} {provenTilts === 1 ? 'tilt' : 'tilts'} ✓
            </div>
            {tooEasy && (
              <div role="status" style={{ fontSize: 12, textAlign: 'center', color: 'var(--muted-text)' }}>
                Too easy to publish: boards need a par of at least 3. Add walls or pits.
              </div>
            )}
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Board title (3-40 chars)"
              maxLength={40}
              style={{
                background: 'var(--walnut-900)',
                border: '1.5px solid rgba(201,151,63,0.25)',
                borderRadius: 'var(--r-btn)',
                padding: '10px 14px',
                color: 'var(--cream-text)',
                fontSize: 14,
                fontFamily: 'var(--font-ui)',
                width: '100%',
                outline: 'none',
                transition: 'border-color var(--dur-quick)',
              }}
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--brass-500)'; }}
              onBlur={e => { e.currentTarget.style.borderColor = 'rgba(201,151,63,0.25)'; }}
            />
            <button
              onClick={handlePublish}
              className="btn btn-brass"
              disabled={publishing || tooEasy || title.trim().length < 3}
              style={{ width: '100%', minHeight: 48 }}
            >
              {publishing ? 'Publishing…' : 'Publish'}
            </button>
          </>
        )}
        {publishResult && (
          <div style={{
            fontSize: 13, textAlign: 'center',
            color: publishResult.startsWith('Error') ? 'var(--danger-ember)' : 'var(--brass-300)',
          }}>
            {publishResult}
          </div>
        )}
      </div>
    </div>
  );
}

function PaletteGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <span style={{
        fontSize: 9, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase',
        color: 'var(--muted-text)', padding: '6px 4px 2px', opacity: 0.7,
      }}>
        {label}
      </span>
      {children}
    </div>
  );
}

function PaletteTool({ active, onSelect, label, children }: {
  active: boolean; onSelect: () => void; label: string; children: React.ReactNode;
}) {
  return (
    <button
      onClick={onSelect}
      title={label}
      style={{
        width: 56, minHeight: 36, borderRadius: 8, cursor: 'pointer',
        border: active ? '2px solid var(--brass-500)' : '1.5px solid rgba(255,255,255,0.08)',
        background: active
          ? 'linear-gradient(170deg, rgba(201,151,63,0.2) 0%, rgba(201,151,63,0.08) 100%)'
          : 'linear-gradient(170deg, var(--walnut-700) 0%, var(--walnut-900) 100%)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2,
        boxShadow: active ? '0 0 8px rgba(201,151,63,0.15)' : 'var(--e-1)',
        transition: 'border-color var(--dur-quick), background var(--dur-quick)',
      }}
    >
      {children}
      <span style={{
        fontSize: 9, fontWeight: 600, lineHeight: 1,
        color: active ? 'var(--brass-300)' : 'var(--muted-text)',
      }}>
        {label}
      </span>
    </button>
  );
}

import { useState, useCallback, useRef } from 'react';
import { validatePuzzle, encodePuzzle, type Puzzle } from '../../shared/engine.ts';
import { publishBoard } from '../lib/api.ts';
import { Play } from './Play.tsx';

const HOLE_CHARS = ['a', 'b', 'c', 'd'] as const;
const MARBLE_COLOURS = ['#E4572E', '#17A8B8', '#F2B705', '#7E52A0'] as const;
const HOLE_RIM = MARBLE_COLOURS;
const COLOUR_NAMES = ['Vermilion', 'Lagoon', 'Saffron', 'Plum'] as const;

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

  const puzzle: Puzzle = { w: size, h: size, cells, marbles: marbleList.map((m, id) => ({ id, c: m.c, p: m.p })) };
  const validErr = validatePuzzle(puzzle);
  const code = encodePuzzle(puzzle);

  const marbleCounts = new Array<number>(4).fill(0);
  const holeCounts = new Array<number>(4).fill(0);
  marbleList.forEach(m => { if (m.c < 4) marbleCounts[m.c]!++; });
  for (const ch of cells) { const idx = HOLE_CHARS.indexOf(ch as typeof HOLE_CHARS[number]); if (idx !== -1) holeCounts[idx]!++; }

  const handleSizeChange = (n: number) => { setSize(n); setCells(emptyGrid(n)); setMarbleList([]); setSolution(null); setProvenTilts(null); };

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
    setSolution(null); setProvenTilts(null);
    saveDraft(cells, marbleList, size);
  }, [tool, cells, marbleList, size]);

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
      } else {
        setPublishResult('Error: ' + r.message);
      }
    } catch { setPublishResult('Network error — try again'); }
    setPublishing(false);
  };

  if (testing) {
    return <Play puzzle={puzzle} par={999} title="Test your board" onComplete={handleTestComplete} onBack={() => setTesting(false)} />;
  }

  const totalSize = Math.min(280, (typeof window !== 'undefined' ? window.innerWidth - 80 : 240));
  const cellPx = Math.floor(totalSize / size);
  const marbleMap = new Map(marbleList.map(m => [m.p, m.c]));
  const painting = useRef(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh', background: 'var(--felt)', color: 'var(--cream)', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.08)', flexShrink: 0 }}>
        <button onClick={onBack} className="btn btn-ghost" style={{ padding: '0 12px', minHeight: 36 }}>←</button>
        <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, flex: 1 }}>Workshop</span>
        {([5, 6, 7, 8] as const).map(n => (
          <button key={n} onClick={() => handleSizeChange(n)} className="btn" style={{ minHeight: 30, padding: '0 10px', fontSize: 13, background: n === size ? 'var(--brass)' : 'rgba(255,255,255,0.08)', color: n === size ? 'var(--felt-deep)' : 'var(--muted)' }}>{n}</button>
        ))}
      </div>

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Palette */}
        <div style={{ width: 60, background: 'rgba(0,0,0,0.3)', padding: '8px 4px', display: 'flex', flexDirection: 'column', gap: 3, overflowY: 'auto', flexShrink: 0 }}>
          {([{ type: 'wall' as const, label: 'Wall', colour: 'var(--wall-top)' }, { type: 'pit' as const, label: 'Pit', colour: '#0d0805' }]).map(t => (
            <PaletteTool key={t.type} active={JSON.stringify(tool) === JSON.stringify({ type: t.type })} onSelect={() => setTool({ type: t.type })} label={t.label} colour={t.colour} />
          ))}
          {([0, 1, 2, 3] as const).map(c => (
            <PaletteTool key={`m${c}`} active={JSON.stringify(tool) === JSON.stringify({ type: 'marble', c })} onSelect={() => setTool({ type: 'marble', c })} label={COLOUR_NAMES[c]![0]!} colour={MARBLE_COLOURS[c]!} circle />
          ))}
          {([0, 1, 2, 3] as const).map(c => (
            <PaletteTool key={`h${c}`} active={JSON.stringify(tool) === JSON.stringify({ type: 'hole', c })} onSelect={() => setTool({ type: 'hole', c })} label={HOLE_CHARS[c]!} colour={HOLE_RIM[c]!} ring />
          ))}
          <PaletteTool active={tool.type === 'eraser'} onSelect={() => setTool({ type: 'eraser' })} label="Erase" colour="rgba(255,255,255,0.1)" />
        </div>

        {/* Grid */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 8 }}>
          <div
            onPointerUp={() => { painting.current = false; }}
            onPointerLeave={() => { painting.current = false; }}
            style={{ display: 'grid', gridTemplateColumns: `repeat(${size}, ${cellPx}px)`, gap: 2, background: 'var(--walnut-shadow)', borderRadius: 8, padding: 4, touchAction: 'none', userSelect: 'none' }}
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
                    background: ch === '#' ? 'linear-gradient(145deg, var(--wall-top), var(--wall-side))' : ch === 'x' ? '#0d0805' : holeIdx !== -1 ? `radial-gradient(circle, #0d0805 30%, ${HOLE_RIM[holeIdx]}55 100%)` : 'var(--maple)',
                    border: holeIdx !== -1 ? `1.5px solid ${HOLE_RIM[holeIdx]}` : 'none',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  {marbleC !== undefined && <div style={{ width: cellPx * 0.65, height: cellPx * 0.65, borderRadius: '50%', background: `radial-gradient(circle at 35% 32%, rgba(255,255,255,0.6), ${MARBLE_COLOURS[marbleC]!})`, pointerEvents: 'none' }} />}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Colour counters */}
      <div style={{ padding: '4px 12px', display: 'flex', gap: 6, flexWrap: 'wrap', flexShrink: 0 }}>
        {[0, 1, 2, 3].filter(c => marbleCounts[c]! > 0 || holeCounts[c]! > 0).map(c => (
          <span key={c} style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: `${MARBLE_COLOURS[c]}22`, color: MARBLE_COLOURS[c], border: `1px solid ${MARBLE_COLOURS[c]}44` }}>
            {COLOUR_NAMES[c]} {marbleCounts[c]}/{holeCounts[c]} {marbleCounts[c] === holeCounts[c] ? '✓' : '✗'}
          </span>
        ))}
        {validErr && <span style={{ fontSize: 11, color: '#ff7070' }}>{validErr}</span>}
      </div>

      {/* Footer */}
      <div style={{ padding: '10px 16px 16px', display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
        {!solution ? (
          <button onClick={() => setTesting(true)} className="btn btn-primary" disabled={validErr !== null} style={{ width: '100%' }}>Test play (must solve to publish)</button>
        ) : (
          <>
            <div style={{ fontSize: 13, color: 'var(--brass)', textAlign: 'center' }}>Proven in {provenTilts} tilts ✓</div>
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Board title (3–40 chars)" maxLength={40} style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, padding: '10px 14px', color: 'var(--cream)', fontSize: 14, width: '100%' }} />
            <button onClick={handlePublish} className="btn btn-brass" disabled={publishing || title.trim().length < 3} style={{ width: '100%' }}>{publishing ? 'Publishing…' : 'Publish'}</button>
          </>
        )}
        {publishResult && <div style={{ fontSize: 13, textAlign: 'center', color: publishResult.startsWith('Error') ? '#ff7070' : 'var(--brass)' }}>{publishResult}</div>}
      </div>
    </div>
  );
}

function PaletteTool({ active, onSelect, label, colour, circle, ring }: { active: boolean; onSelect: () => void; label: string; colour: string; circle?: boolean; ring?: boolean }) {
  return (
    <button onClick={onSelect} style={{ width: 52, height: 36, borderRadius: 6, border: active ? '2px solid var(--brass)' : '1.5px solid rgba(255,255,255,0.1)', background: active ? 'rgba(217,164,65,0.15)' : 'rgba(0,0,0,0.3)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, cursor: 'pointer' }} title={label}>
      <div style={{ width: 12, height: 12, borderRadius: circle ? '50%' : ring ? '50%' : 2, background: ring ? 'transparent' : colour, border: ring ? `2px solid ${colour}` : 'none' }} />
      <span style={{ fontSize: 9, color: 'var(--muted)', lineHeight: 1 }}>{label}</span>
    </button>
  );
}

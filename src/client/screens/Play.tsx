import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import type { Puzzle, State, Dir, MarbleMove } from '../../shared/engine.ts';
import { tilt, initialState, holeIndexMap } from '../../shared/engine.ts';
import { hintFrom } from '../../shared/solver.ts';
import type { ResultData } from '../../shared/api.ts';
import { Board } from '../components/Board.tsx';
import { Icon } from '../components/Icon.tsx';
import { Confetti } from '../components/Confetti.tsx';
import { sound } from '../lib/sound.ts';
import { hapticSink, hapticWin, hapticTilt, hapticClack, hapticFall, hapticUndo } from '../lib/haptics.ts';
import { woodForDay, WOOD_LABEL } from '../lib/wood.ts';

type PlayProps = {
  puzzle: Puzzle;
  par?: number; // omitted while test-playing an unproven Workshop board
  title: string;
  subtitle?: string;
  day?: number;
  existingResult?: ResultData | null;
  onComplete: (tilts: number, timeMs: number, undos: number, hints: number, moves: string) => void;
  onBack: () => void;
  onLeaderboard?: () => void;
  onHowTo?: () => void;
  banner?: React.ReactNode;
  backLabel?: string;
  initialHints?: number; // hints already taken on this board (server record), so leaving and returning can't reset them
  fetchHint?: (moves: string) => Promise<{ dir: Dir | null; hints: number } | null>; // server-recorded hints; local search when absent
};

type PlayStatus = 'playing' | 'animating' | 'failed' | 'won';

export function Play({ puzzle, par, title, subtitle, day, existingResult, onComplete, onBack, onLeaderboard, onHowTo, banner, backLabel = 'Back to the yard', initialHints = 0, fetchHint }: PlayProps) {
  const holes = useMemo(() => holeIndexMap(puzzle), [puzzle]);
  const wood = woodForDay(day);
  const [status, setStatus] = useState<PlayStatus>('playing');
  const [state, setState] = useState<State>(() => initialState(puzzle));
  const [tiltDir, setTiltDir] = useState<Dir | null>(null);
  const [moves, setMoves] = useState<MarbleMove[]>([]);
  const [tiltCount, setTiltCount] = useState(0);
  const [undoCount, setUndoCount] = useState(0);
  const [hintCount, setHintCount] = useState(initialHints);
  const [hinting, setHinting] = useState(false);
  const [hintDir, setHintDir] = useState<Dir | null>(null);
  const [noHint, setNoHint] = useState(false);
  const [muted, setMuted] = useState(sound.muted);
  const [menuOpen, setMenuOpen] = useState(false);
  const [moveLog, setMoveLog] = useState<string[]>([]);

  const history = useRef<State[]>([]);
  const logRef = useRef<string[]>([]);
  logRef.current = moveLog;
  const startTime = useRef(Date.now());
  const bufferedDir = useRef<Dir | null>(null);
  const reducedMotion = useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const doTilt = useCallback((dir: Dir) => {
    if (status !== 'playing') return;
    setStatus('animating');
    setHintDir(null);
    setNoHint(false);

    const result = tilt(puzzle, state, dir, holes);

    if (!result.changed) {
      sound.thunk();
      hapticClack();
      setTiltDir(dir);
      setTimeout(() => { setTiltDir(null); setStatus('playing'); }, 220);
      return;
    }

    sound.tilt();
    hapticTilt();
    history.current.push(state);
    setTiltDir(dir);
    setMoves(result.moves);

    const dur = result.moves.reduce((max, mv) => Math.max(max, mv.dist * 60 + 40), 0) + 60;

    if (result.fell) {
      sound.fall();
      hapticFall();
    } else {
      result.moves.forEach(mv => {
        if (mv.outcome === 'sink') { sound.plop(); hapticSink(); }
        else if (mv.dist > 0) sound.roll(mv.dist);
        else sound.clack();
      });
    }

    const nextLog = [...moveLog, dir];
    setMoveLog(nextLog);
    setTiltCount(nextLog.length);

    setTimeout(() => {
      setState(result.state);
      setTiltDir(null);
      setMoves([]);

      if (result.fell) {
        bufferedDir.current = null;
        setStatus('failed');
        return;
      }
      if (result.won) {
        bufferedDir.current = null;
        sound.win();
        hapticWin();
        setStatus('won');
        onComplete(nextLog.length, Date.now() - startTime.current, undoCount, hintCount, nextLog.join(''));
        return;
      }
      setStatus('playing');
    }, dur);
  }, [status, state, puzzle, holes, undoCount, hintCount, moveLog, onComplete]);

  // A swipe made mid-animation runs once the board has settled with fresh state.
  useEffect(() => {
    if (status !== 'playing' || !bufferedDir.current) return;
    const next = bufferedDir.current;
    bufferedDir.current = null;
    doTilt(next);
  }, [status, doTilt]);

  const handleSwipe = useCallback((dir: Dir) => {
    sound.unlock();
    if (status === 'animating') bufferedDir.current = dir;
    else doTilt(dir);
  }, [status, doTilt]);

  const handleUndo = useCallback(() => {
    if (status !== 'playing' && status !== 'failed') return;
    const prev = history.current.pop();
    if (!prev) return;
    hapticUndo();
    setState(prev);
    setMoveLog(log => log.slice(0, -1));
    setTiltCount(t => Math.max(0, t - 1));
    setUndoCount(u => u + 1);
    setStatus('playing');
    setMoves([]);
    setHintDir(null);
    setNoHint(false);
  }, [status]);

  const handleRestart = useCallback(() => {
    if (status === 'animating' || status === 'won') return;
    setState(initialState(puzzle));
    history.current = [];
    setTiltCount(0);
    setUndoCount(0);
    setMoveLog([]);
    setStatus('playing');
    setMoves([]);
    setHintDir(null);
    setNoHint(false);
    startTime.current = Date.now();
  }, [puzzle, status]);

  const handleHint = useCallback(async () => {
    if (status !== 'playing' || hinting) return;
    if (!fetchHint) {
      const dir = hintFrom(puzzle, state);
      setHintDir(dir);
      setNoHint(dir === null);
      if (dir) setHintCount(h => h + 1); // a dead end gives no advice, so it costs no hint
      return;
    }
    setHinting(true);
    const sent = moveLog.join('');
    const r = await fetchHint(sent).catch(() => null);
    setHinting(false);
    if (!r) return; // no hint arrived, so none is counted
    setHintCount(r.hints);
    if (logRef.current.join('') !== sent) return; // the board moved while asking; that arrow would point the wrong way
    setHintDir(r.dir);
    setNoHint(r.dir === null);
  }, [status, hinting, fetchHint, puzzle, state, moveLog]);

  const toggleMute = useCallback(() => {
    const next = !muted;
    sound.setMuted(next);
    setMuted(next);
  }, [muted]);

  const over = par !== undefined && tiltCount > par;

  return (
    <div className="play-screen">
      {/* ── Header plaque ── */}
      <header className="plaque">
        <button onClick={onBack} className="icon-btn" aria-label={backLabel}>
          <Icon name="back" />
        </button>

        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 className="plaque-title">{title}</h1>
          <div className="plaque-sub">
            {subtitle ? `${subtitle} · ` : ''}{WOOD_LABEL[wood]}
          </div>
        </div>

        <div className={`par-pill ${over ? 'par-pill-over' : 'par-pill-ok'}`} aria-label={par !== undefined ? `${tiltCount} tilts, par ${par}` : `${tiltCount} tilts`}>
          <span style={{ fontSize: 17 }}>{tiltCount}</span>
          {par !== undefined && <span style={{ fontSize: 11, opacity: 0.75, fontFamily: 'var(--font-ui)', fontWeight: 600 }}>&nbsp;/ {par}</span>}
        </div>

        <button onClick={toggleMute} className="icon-btn" aria-label={muted ? 'Unmute' : 'Mute'} aria-pressed={muted}>
          <Icon name={muted ? 'soundOff' : 'soundOn'} />
        </button>
        <button onClick={() => setMenuOpen(o => !o)} className="icon-btn" aria-label="Menu" aria-expanded={menuOpen}>
          <Icon name="menu" />
        </button>
      </header>

      {existingResult && (
        <div className="practice-strip">
          Practice round · your score stands at {existingResult.tilts} tilts
        </div>
      )}

      {banner}

      {noHint && (
        <div role="status" className="practice-strip">
          No way to sink every marble from here. Undo or reset.
        </div>
      )}

      <Confetti active={status === 'won'} />

      {/* ── Board ── */}
      <main style={{ flex: 1, padding: '10px 12px', minHeight: 0, position: 'relative', zIndex: 1 }}>
        <Board
          puzzle={puzzle}
          state={state}
          tiltDir={tiltDir}
          moves={moves}
          onSwipe={handleSwipe}
          onUndo={handleUndo}
          onRestart={handleRestart}
          locked={status === 'failed' || status === 'won'}
          reducedMotion={reducedMotion.current}
          hintDir={hintDir}
          won={status === 'won'}
          wood={wood}
        />
      </main>

      {/* ── Controls ── */}
      <nav className="ctrl-bar" aria-label="Board controls">
        <button onClick={handleUndo} className="ctrl-btn" disabled={history.current.length === 0 || status === 'animating' || status === 'won'}>
          <Icon name="undo" />
          <span className="ctrl-btn-label">Undo</span>
        </button>
        <button onClick={handleRestart} className="ctrl-btn" disabled={tiltCount === 0 || status === 'animating' || status === 'won'}>
          <Icon name="reset" />
          <span className="ctrl-btn-label">Reset</span>
        </button>
        <button onClick={handleHint} className="ctrl-btn" disabled={status !== 'playing' || hinting}>
          <Icon name="hint" />
          <span className="ctrl-btn-label">Hint{hintCount > 0 ? ` · ${hintCount}` : ''}</span>
        </button>
      </nav>

      {/* ── Fail overlay ── */}
      {status === 'failed' && (
        <div className="overlay-in fail-overlay" role="alertdialog" aria-labelledby="fail-title">
          <div className="fail-well" aria-hidden="true" />
          <div style={{ textAlign: 'center' }}>
            <h2 id="fail-title" style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, margin: '0 0 6px' }}>
              Lost a marble
            </h2>
            <p style={{ color: 'var(--muted-text)', fontSize: 14, margin: 0 }}>
              It dropped into a pit. Take the tilt back, or start fresh.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={handleUndo} className="btn btn-brass" style={{ minWidth: 120 }} autoFocus>
              Undo tilt
            </button>
            <button onClick={handleRestart} className="btn btn-ghost" style={{ minWidth: 120 }}>
              Restart
            </button>
          </div>
        </div>
      )}

      {/* ── Menu ── */}
      {menuOpen && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 40 }} onClick={() => setMenuOpen(false)}>
          <div className="menu-card" role="menu" onClick={e => e.stopPropagation()}>
            {onHowTo && (
              <button role="menuitem" className="menu-item" onClick={() => { setMenuOpen(false); onHowTo(); }}>How to play</button>
            )}
            {onLeaderboard && (
              <button role="menuitem" className="menu-item" onClick={() => { setMenuOpen(false); onLeaderboard(); }}>Leaderboard</button>
            )}
            <button role="menuitem" className="menu-item" onClick={() => { setMenuOpen(false); onBack(); }}>{backLabel}</button>
          </div>
        </div>
      )}

      <div aria-live="polite" className="sr-only">
        {status === 'won' ? `Solved in ${tiltCount} tilts` : status === 'failed' ? 'A marble fell into a pit' : ''}
      </div>
    </div>
  );
}

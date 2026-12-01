import { StrictMode, useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { requestExpandedMode } from '@devvit/web/client';
import type { InitResponse } from '../shared/api.ts';
import { initPost } from './lib/api.ts';
import { BoardThumb } from './components/BoardThumb.tsx';
import { Pips } from './components/Pips.tsx';
import { Jar } from './components/Jar.tsx';
import { Stars } from './components/Stars.tsx';
import { useRealtime } from './lib/useRealtime.ts';
import { formatCountdown } from './lib/format.ts';
import { DIFFICULTY_PIPS } from '../shared/daily.ts';
import type { RealtimeMsg } from '../shared/api.ts';
import './index.css';

function Splash() {
  const [data, setData] = useState<InitResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [marbles, setMarbles] = useState(0);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    initPost().then(r => {
      if (r.status === 'ok') {
        setData(r);
        setMarbles(r.community?.marbles ?? 0);
        setCountdown(r.msUntilNext);
      }
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!countdown) return;
    const id = setInterval(() => setCountdown(c => Math.max(0, c - 1000)), 1000);
    return () => clearInterval(id);
  }, [countdown]);

  const realtimeChannel = data?.puzzle ? `tiltyard_${data.puzzle.key}` : '';
  useRealtime(realtimeChannel, (msg: RealtimeMsg) => {
    setMarbles(msg.solvers);
  });

  const handlePlay = (e: React.MouseEvent) => {
    requestExpandedMode(e.nativeEvent, 'game');
  };

  if (loading) {
    return (
      <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="skeleton" style={{ height: 24, width: 120 }} />
        <div className="skeleton" style={{ height: 72, borderRadius: 8 }} />
        <div className="skeleton" style={{ height: 44, borderRadius: 22 }} />
      </div>
    );
  }

  if (!data || !data.puzzle) {
    return (
      <div style={{ padding: 24, textAlign: 'center', color: 'var(--muted)', fontSize: 14 }}>
        Open on new Reddit to play Tiltyard
      </div>
    );
  }

  const { puzzle, result, stats } = data;

  // Hub post
  if (data.postKind === 'hub') {
    return (
      <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 512 }}>
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 20, color: 'var(--brass)' }}>The Yard</div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <BoardThumb code={puzzle.code} size={72} day={puzzle.day} />
          <div>
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>Today's board</div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>{puzzle.title}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={handlePlay} className="btn btn-brass" style={{ flex: 1 }}>Play today's board</button>
          <button onClick={handlePlay} className="btn btn-ghost" style={{ flex: 1 }}>Build a board</button>
        </div>
      </div>
    );
  }

  // Board post
  if (data.postKind === 'board') {
    return (
      <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 512 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <BoardThumb code={puzzle.code} size={72} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 15 }}>{puzzle.title}</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>{puzzle.subtitle} · par {puzzle.par}</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>♥ {puzzle.likes ?? 0} likes</div>
          </div>
        </div>
        <button onClick={handlePlay} className="btn btn-brass" style={{ width: '100%' }}>Play this board</button>
        <button onClick={handlePlay} className="btn btn-ghost" style={{ width: '100%', fontSize: 12 }}>Build your own →</button>
      </div>
    );
  }

  // Daily post (default)
  const pips = puzzle.pips ?? DIFFICULTY_PIPS[puzzle.difficulty ?? ''] ?? 1;
  const hasResult = !!result;
  const streak = stats?.streak ?? 0;

  return (
    <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 512, overflow: 'hidden' }}>
      {/* Wordmark + date */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 22, color: 'var(--brass)' }}>Tiltyard</span>
        {puzzle.day !== undefined && (
          <span style={{ fontSize: 13, color: 'var(--muted)' }}>#{puzzle.day} · {puzzle.subtitle}</span>
        )}
      </div>

      <Pips count={7} filled={pips} label={puzzle.difficulty ?? ''} />

      {/* Board + jar row */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <BoardThumb code={puzzle.code} size={96} day={puzzle.day} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>par {puzzle.par}</div>
          <Jar count={marbles} />
        </div>
      </div>

      {/* Streak chip */}
      {streak >= 2 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ fontSize: 14 }}>🔥</span>
          <span style={{ fontSize: 13, color: 'var(--brass)', fontWeight: 600 }}>{streak}-day streak</span>
        </div>
      )}

      {/* Play button */}
      {hasResult ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Stars count={result.stars} size={18} />
            <span style={{ fontSize: 13, color: 'var(--cream)' }}>{result.tilts} tilts</span>
          </div>
          <button onClick={handlePlay} className="btn btn-ghost" style={{ width: '100%', fontSize: 13 }}>
            Practice · Next board in {formatCountdown(countdown)}
          </button>
        </div>
      ) : (
        <button onClick={handlePlay} className="btn btn-brass" style={{ width: '100%' }}>
          {!data.seenTutorial ? 'Play · 20-sec tutorial' : 'Play'}
        </button>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><Splash /></StrictMode>
);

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

const CARD: React.CSSProperties = {
  padding: '14px 16px',
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  maxHeight: 512,
  overflow: 'hidden',
  background: 'radial-gradient(ellipse 100% 80% at 50% 60%, var(--felt-600) 0%, var(--felt-900) 100%)',
};

function Wordmark({ day, subtitle }: { day?: number; subtitle?: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span style={{
          fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 24,
          color: 'var(--brass-300)',
          textShadow: '0 1px 0 rgba(255,236,200,0.3), 0 -1px 0 rgba(20,10,4,0.6)',
        }}>
          Tiltyard
        </span>
        {day !== undefined && (
          <span style={{ fontSize: 13, color: 'var(--muted-text)', fontWeight: 600 }}>
            #{day + 1}
          </span>
        )}
      </div>
      {/* Brass flourish */}
      <div style={{
        width: 40, height: 1.5, borderRadius: 1,
        background: 'linear-gradient(90deg, transparent, var(--brass-500), transparent)',
      }} />
      {subtitle && (
        <span style={{ fontSize: 11, color: 'var(--muted-text)', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', marginTop: 2 }}>
          {subtitle}
        </span>
      )}
    </div>
  );
}

function StreakBadge({ streak }: { streak: number }) {
  if (streak < 2) return null;
  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px', borderRadius: 'var(--r-pill)',
      background: 'rgba(201,151,63,0.12)', border: '1px solid rgba(201,151,63,0.3)',
      alignSelf: 'center',
    }}>
      <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--brass-300)' }}>
        {streak}-day streak
      </span>
    </div>
  );
}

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
      <div style={{ ...CARD, alignItems: 'center' }}>
        <div className="skeleton" style={{ height: 28, width: 130, borderRadius: 6 }} />
        <div className="skeleton" style={{ height: 80, width: 80, borderRadius: 12 }} />
        <div className="skeleton" style={{ height: 48, width: '100%', borderRadius: 'var(--r-btn)' }} />
      </div>
    );
  }

  if (!data || !data.puzzle) {
    return (
      <div style={{ ...CARD, alignItems: 'center', justifyContent: 'center', minHeight: 120 }}>
        <span style={{ fontSize: 14, color: 'var(--muted-text)' }}>Open on new Reddit to play Tiltyard</span>
      </div>
    );
  }

  const { puzzle, result, stats } = data;

  // Hub post
  if (data.postKind === 'hub') {
    return (
      <div style={CARD}>
        <Wordmark />
        <div style={{
          background: 'linear-gradient(170deg, var(--walnut-500) 0%, var(--walnut-900) 100%)',
          borderRadius: 'var(--r-btn)', padding: 12,
          boxShadow: 'var(--e-2), inset 0 1px 0 rgba(255,236,200,0.14)',
          display: 'flex', gap: 12, alignItems: 'center',
        }}>
          <BoardThumb code={puzzle.code} size={72} day={puzzle.day} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, color: 'var(--walnut-300)', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Today's board</div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, color: 'var(--brass-100)' }}>{puzzle.title}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={handlePlay} className="btn btn-brass" style={{ flex: 1 }}>Play</button>
          <button onClick={handlePlay} className="btn btn-ghost" style={{ flex: 1 }}>Build a board</button>
        </div>
      </div>
    );
  }

  // Board post (community board)
  if (data.postKind === 'board') {
    return (
      <div style={CARD}>
        <div style={{
          background: 'linear-gradient(170deg, var(--walnut-500) 0%, var(--walnut-900) 100%)',
          borderRadius: 'var(--r-btn)', padding: 12,
          boxShadow: 'var(--e-2), inset 0 1px 0 rgba(255,236,200,0.14)',
          display: 'flex', gap: 12, alignItems: 'center',
        }}>
          <BoardThumb code={puzzle.code} size={72} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, color: 'var(--brass-100)' }}>{puzzle.title}</div>
            <div style={{ fontSize: 12, color: 'var(--walnut-300)', marginTop: 2 }}>{puzzle.subtitle} · par {puzzle.par}</div>
            <div style={{ fontSize: 12, color: 'var(--walnut-300)', marginTop: 1 }}>
              <span style={{ color: 'var(--brass-300)' }}>{'♥ '}</span>{puzzle.likes ?? 0} likes
            </div>
          </div>
        </div>
        <button onClick={handlePlay} className="btn btn-brass" style={{ width: '100%' }}>Play this board</button>
        <button onClick={handlePlay} className="btn btn-ghost" style={{ width: '100%', fontSize: 13 }}>Build your own</button>
      </div>
    );
  }

  // Daily post (default)
  const pips = puzzle.pips ?? DIFFICULTY_PIPS[puzzle.difficulty ?? ''] ?? 1;
  const hasResult = !!result;
  const streak = stats?.streak ?? 0;

  return (
    <div style={CARD}>
      <Wordmark {...(puzzle.day !== undefined ? { day: puzzle.day } : {})} {...(puzzle.subtitle !== undefined ? { subtitle: puzzle.subtitle } : {})} />

      {/* Board preview card */}
      <div style={{
        background: 'linear-gradient(170deg, var(--walnut-500) 0%, var(--walnut-900) 100%)',
        borderRadius: 'var(--r-btn)', padding: '12px 14px',
        boxShadow: 'var(--e-2), inset 0 1px 0 rgba(255,236,200,0.14)',
        display: 'flex', gap: 14, alignItems: 'center',
      }}>
        <BoardThumb code={puzzle.code} size={96} day={puzzle.day} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Pips count={7} filled={pips} label={puzzle.difficulty ?? ''} />
          <div style={{ fontSize: 12, color: 'var(--walnut-300)', fontWeight: 600 }}>par {puzzle.par}</div>
          <Jar count={marbles} />
        </div>
      </div>

      <StreakBadge streak={streak} />

      {/* CTA */}
      {hasResult ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Stars count={result.stars} size={18} />
            <span style={{ fontSize: 14, color: 'var(--cream-text)', fontFamily: 'var(--font-display)', fontWeight: 700 }}>{result.tilts} tilts</span>
          </div>
          <button onClick={handlePlay} className="btn btn-ghost" style={{ width: '100%' }}>
            Practice · Next in {formatCountdown(countdown)}
          </button>
        </div>
      ) : (
        <button onClick={handlePlay} className="btn btn-brass" style={{ width: '100%', minHeight: 50, fontSize: 16 }}>
          {!data.seenTutorial ? 'Play · 20-sec tutorial' : 'Play'}
        </button>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><Splash /></StrictMode>
);

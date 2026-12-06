import { StrictMode, useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { requestExpandedMode } from '@devvit/web/client';
import type { InitResponse } from '../shared/api.ts';
import { initPost } from './lib/api.ts';
import { BoardThumb } from './components/BoardThumb.tsx';
import { Pips } from './components/Pips.tsx';
import { Jar } from './components/Jar.tsx';
import { Stars } from './components/Stars.tsx';
import { Snoo } from './components/Snoo.tsx';
import { useRealtime } from './lib/useRealtime.ts';
import { formatCountdown } from './lib/format.ts';
import { DIFFICULTY_PIPS } from '../shared/daily.ts';
import type { RealtimeMsg } from '../shared/api.ts';
import './index.css';

const CARD: React.CSSProperties = {
  padding: '14px 16px',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  gap: 12,
  height: '100dvh',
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
          Tiltyard Daily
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
  const [solvers, setSolvers] = useState(0);
  const [lastSolve, setLastSolve] = useState<RealtimeMsg | null>(null);

  useEffect(() => {
    initPost().then(r => {
      if (r.status === 'ok') {
        setData(r);
        setMarbles(r.community?.marbles ?? 0);
        setSolvers(r.community?.solvers ?? 0);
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

  const realtimeChannel = data?.puzzle ? `tiltyarddaily_${data.puzzle.key}` : '';
  useRealtime(realtimeChannel, (msg: RealtimeMsg) => {
    setMarbles(m => msg.marbles ?? m);
    setSolvers(msg.solvers);
    setLastSolve(msg);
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
        <span style={{ fontSize: 14, color: 'var(--muted-text)' }}>
          {data ? "This board isn't ready yet. Check back in a minute." : 'Open on new Reddit to play Tiltyard Daily'}
        </span>
      </div>
    );
  }

  const { puzzle, result, stats } = data;

  const thumb = Math.max(120, Math.min(220, Math.floor(window.innerHeight * 0.42), Math.floor((window.innerWidth - 32) * 0.48)));
  const hero: React.CSSProperties = {
    flex: 1, minHeight: 0,
    background: 'linear-gradient(170deg, var(--walnut-500) 0%, var(--walnut-900) 100%)',
    borderRadius: 'var(--r-btn)', padding: 14,
    boxShadow: 'var(--e-2), inset 0 1px 0 rgba(255,236,200,0.14), inset 0 0 0 1px rgba(201,151,63,0.18)',
    display: 'flex', gap: 16, alignItems: 'center', justifyContent: 'center',
  };
  const eyebrow: React.CSSProperties = { fontSize: 11, color: 'var(--walnut-text)', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' };
  const heading: React.CSSProperties = { fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 22, lineHeight: 1.15, color: 'var(--brass-100)' };

  // Hub post
  if (data.postKind === 'hub') {
    return (
      <div style={CARD}>
        <Wordmark subtitle="The Yard" />
        <div style={hero}>
          <BoardThumb code={puzzle.code} size={thumb} day={puzzle.day} />
          <div style={{ flex: 1, maxWidth: 240, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={eyebrow}>Today's board</div>
            <div style={heading}>{puzzle.title}</div>
            <div style={{ fontSize: 12, color: 'var(--walnut-text)', lineHeight: 1.45 }}>
              Every past daily, the best community boards, and a workshop to build your own.
            </div>
            <Jar count={marbles} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={handlePlay} className="btn btn-brass" style={{ flex: 1, minHeight: 52 }}>Enter the Yard</button>
        </div>
      </div>
    );
  }

  // Board post (community board)
  if (data.postKind === 'board') {
    return (
      <div style={CARD}>
        <Wordmark subtitle="Community board" />
        <div style={hero}>
          <BoardThumb code={puzzle.code} size={thumb} />
          <div style={{ flex: 1, maxWidth: 240, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={heading}>{puzzle.title}</div>
            <div style={{ fontSize: 13, color: 'var(--walnut-text)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Snoo url={puzzle.authorAvatar} size={20} />{puzzle.subtitle}
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 30, lineHeight: 1, color: 'var(--brass-100)' }}>{puzzle.par}</span>
              <span style={{ fontSize: 12, color: 'var(--walnut-text)', fontWeight: 600 }}>tilts to par</span>
            </div>
            <div style={{ fontSize: 13, color: 'var(--walnut-text)' }}>
              <span aria-hidden="true" style={{ color: 'var(--brass-300)' }}>♥ </span>{puzzle.likes ?? 0} likes
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={handlePlay} className="btn btn-brass" style={{ flex: 1, minHeight: 52 }}>Play this board</button>
        </div>
      </div>
    );
  }

  // Daily post (default)
  const pips = puzzle.pips ?? DIFFICULTY_PIPS[puzzle.difficulty ?? ''] ?? 1;
  const streak = stats?.streak ?? 0;
  const isLive = puzzle.live !== false;
  const parPct = solvers > 0 ? Math.round(((data.community?.parHitters ?? 0) / solvers) * 100) : null;

  return (
    <div style={CARD}>
      <Wordmark {...(puzzle.day !== undefined ? { day: puzzle.day } : {})} {...(puzzle.subtitle !== undefined ? { subtitle: puzzle.subtitle } : {})} />
      {!result && (
        <p style={{ margin: '-4px 0 0', textAlign: 'center', fontSize: 13, color: 'var(--cream-text)', opacity: 0.85 }}>
          Tilt the board, every marble rolls. Sink each one in its matching hole.
        </p>
      )}

      <div style={hero}>
        <BoardThumb code={puzzle.code} size={thumb} day={puzzle.day} />
        <div style={{ flex: 1, maxWidth: 240, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Pips count={7} filled={pips} label={puzzle.difficulty ?? ''} />
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 30, lineHeight: 1, color: 'var(--brass-100)' }}>{puzzle.par}</span>
            <span style={{ fontSize: 12, color: 'var(--walnut-text)', fontWeight: 600 }}>tilts to par</span>
          </div>
          <Jar count={marbles} {...(isLive ? {} : { label: 'sunk so far' })} />
          {solvers > 0 && (
            <div style={{ fontSize: 12, color: 'var(--walnut-text)', lineHeight: 1.4 }}>
              <strong style={{ color: 'var(--cream-text)' }}>{solvers.toLocaleString()}</strong> solved
              {parPct !== null && <> · <strong style={{ color: 'var(--brass-300)' }}>{parPct}%</strong> hit par</>}
            </div>
          )}
        </div>
      </div>

      <div aria-live="polite" style={{ minHeight: 18, textAlign: 'center', fontSize: 12, color: 'var(--muted-text)' }}>
        {lastSolve ? (
          <span key={lastSolve.u + lastSolve.solvers} className="overlay-in" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Snoo url={lastSolve.avatar} />
            u/{lastSolve.u} just sank it in <strong style={{ color: 'var(--brass-300)' }}>{lastSolve.tilts}</strong> tilts
          </span>
        ) : data.community?.first ? (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Snoo url={data.community.firstAvatar} />
            First to sink {isLive ? 'today' : 'it'}: u/{data.community.first}
          </span>
        ) : (
          <span>{isLive ? "Be the first to sink today's board" : 'Be the first to sink this board'}</span>
        )}
      </div>

      {result ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
            <Stars count={result.stars} size={18} />
            <span style={{ fontSize: 14, color: 'var(--cream-text)', fontFamily: 'var(--font-display)', fontWeight: 700 }}>{result.tilts} tilts</span>
            <StreakBadge streak={streak} />
          </div>
          <button onClick={handlePlay} className="btn btn-ghost" style={{ width: '100%' }}>
            {isLive ? `Practice · next board in ${formatCountdown(countdown)}` : 'Practice this board'}
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button onClick={handlePlay} className="btn btn-brass" style={{ width: '100%', minHeight: 52, fontSize: 17 }}>
            {!data.seenTutorial ? 'Play · 20-second tutorial' : isLive ? "Play today's board" : `Play ${puzzle.title}`}
          </button>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontSize: 11, color: 'var(--muted-text)' }}>
            <StreakBadge streak={streak} />
            <span>{isLive ? `New board in ${formatCountdown(countdown)}` : 'Archive board · streaks count on the live day'}</span>
          </div>
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><Splash /></StrictMode>
);

import { StrictMode, useState, useEffect, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { context, navigateToPost, showLoginPrompt } from '@devvit/web/client';
import type { InitResponse, ResultData, CommunityStats } from '../shared/api.ts';
import { initPost, completeBoard, shareResult, markTutorialDone } from './lib/api.ts';
import { decodePuzzle } from '../shared/engine.ts';
import { starsFor } from '../shared/daily.ts';
import { Tutorial } from './screens/Tutorial.tsx';
import { Play } from './screens/Play.tsx';
import { Result } from './screens/Result.tsx';
import { Leaderboard } from './screens/Leaderboard.tsx';
import { Workshop } from './screens/Workshop.tsx';
import { Hub } from './screens/Hub.tsx';
import './index.css';

type Screen =
  | { name: 'loading' }
  | { name: 'tutorial' }
  | { name: 'play' }
  | { name: 'result'; result: ResultData; community: CommunityStats; histogram: Record<string, number> }
  | { name: 'leaderboard' }
  | { name: 'workshop' }
  | { name: 'hub' };

function App() {
  const [initData, setInitData] = useState<InitResponse | null>(null);
  const [screen, setScreen] = useState<Screen>({ name: 'loading' });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    initPost().then(d => {
      if (d.status !== 'ok') { setError('Failed to load game'); return; }
      setInitData(d);

      if (d.postKind === 'hub') { setScreen({ name: 'hub' }); return; }

      // Go to tutorial on first play if not seen
      if (!d.seenTutorial) { setScreen({ name: 'tutorial' }); return; }

      // If already has result, go to result card; otherwise play
      if (d.result) {
        setScreen({
          name: 'result',
          result: d.result,
          community: d.community ?? { solvers: 0, parHitters: 0, marbles: 0 },
          histogram: {},
        });
      } else {
        setScreen({ name: 'play' });
      }
    }).catch(() => setError('Could not reach server'));
  }, []);

  const handleTutorialDone = useCallback(async () => {
    await markTutorialDone().catch(() => { /* ignore */ });
    setInitData(d => d ? { ...d, seenTutorial: true } : d);
    setScreen({ name: 'play' });
  }, []);

  const handleComplete = useCallback(async (tilts: number, timeMs: number, undos: number, hints: number, moves: string) => {
    const puzzle = initData?.puzzle;
    if (!puzzle) return;

    if (!context.username) {
      // Logged out — show result without saving
      const stars = starsFor(tilts, puzzle.par);
      setScreen({
        name: 'result',
        result: { tilts, timeMs, stars, undos, hints, shared: false },
        community: initData?.community ?? { solvers: 0, parHitters: 0, marbles: 0 },
        histogram: {},
      });
      return;
    }

    try {
      const r = await completeBoard({ key: puzzle.key, moves, timeMs, undos, hints });
      if (r.status === 'ok') {
        setScreen({
          name: 'result',
          result: { tilts: r.tilts, timeMs, stars: r.stars, undos, hints, shared: false, rank: r.rank },
          community: r.community,
          histogram: r.histogram,
        });
      }
    } catch {
      // Fallback: show local result
      const stars = starsFor(tilts, puzzle.par);
      setScreen({
        name: 'result',
        result: { tilts, timeMs, stars, undos, hints, shared: false },
        community: initData?.community ?? { solvers: 0, parHitters: 0, marbles: 0 },
        histogram: {},
      });
    }
  }, [initData]);

  const handleShare = useCallback(async () => {
    if (!initData?.puzzle) return;
    if (!context.username) { showLoginPrompt(); return; }
    await shareResult(initData.puzzle.key);
  }, [initData]);

  if (error) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100dvh', gap: 20, padding: 24, background: 'radial-gradient(ellipse 90% 70% at 50% 48%, var(--felt-600) 0%, var(--felt-900) 100%)', color: 'var(--cream)' }}>
        <div style={{ width: 72, height: 72, borderRadius: '28%', background: 'radial-gradient(circle at 50% 38%, #24120A 0%, #0A0503 45%, #000 100%)', boxShadow: 'inset 0 6px 14px rgba(0,0,0,0.95), inset 0 0 0 2px rgba(217,84,47,0.45), 0 0 0 5px var(--walnut-700), 0 0 0 6px rgba(201,151,63,0.3)' }} />
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 20, fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: 6 }}>Could not load Tiltyard</div>
          <div style={{ fontSize: 14, color: 'var(--muted)' }}>{error}</div>
        </div>
        <button onClick={() => window.location.reload()} className="btn btn-brass" style={{ minWidth: 140 }}>Retry</button>
      </div>
    );
  }

  if (screen.name === 'loading' || !initData) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100dvh', background: 'radial-gradient(ellipse 90% 70% at 50% 48%, var(--felt-600) 0%, var(--felt-900) 100%)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 32, color: 'var(--brass)', textShadow: '0 2px 4px rgba(20,10,4,0.6)' }}>Tiltyard</div>
          <div style={{ width: 40, height: 40, borderRadius: '50%', border: '3px solid rgba(217,164,65,0.2)', borderTopColor: 'var(--brass-300)', animation: 'spin 0.8s linear infinite' }} />
          <div style={{ fontSize: 12, color: 'var(--muted)', letterSpacing: '0.08em', textTransform: 'uppercase' as const, fontWeight: 600 }}>Loading board</div>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      </div>
    );
  }

  const puzzle = initData.puzzle;

  if (screen.name === 'tutorial') {
    return <Tutorial onDone={handleTutorialDone} onSkip={handleTutorialDone} />;
  }

  if (screen.name === 'hub') {
    return (
      <Hub
        onPlay={() => setScreen({ name: 'play' })}
        onBuild={() => setScreen({ name: 'workshop' })}
        marbles={initData.community?.marbles ?? 0}
        {...(initData.stats ? { stats: initData.stats } : {})}
      />
    );
  }

  if (screen.name === 'workshop') {
    return <Workshop onBack={() => setScreen(puzzle ? { name: 'play' } : { name: 'hub' })} />;
  }

  if (screen.name === 'leaderboard' && puzzle) {
    return <Leaderboard puzzleKey={puzzle.key} username={initData.username} onBack={() => setScreen({ name: 'play' })} />;
  }

  if (screen.name === 'result' && puzzle) {
    return (
      <Result
        result={screen.result}
        community={screen.community}
        histogram={screen.histogram}
        puzzle={puzzle}
        msUntilNext={initData.msUntilNext}
        onShare={handleShare}
        onLeaderboard={() => setScreen({ name: 'leaderboard' })}
        onPick={initData.pick?.postId ? () => navigateToPost(initData.pick!.postId! as `t3_${string}`) : null}
        onBuild={() => setScreen({ name: 'workshop' })}
        pick={initData.pick ? { title: initData.pick.title, author: initData.pick.author } : null}
        username={initData.username}
      />
    );
  }

  if (screen.name === 'play' && puzzle) {
    const pz = (() => { try { return decodePuzzle(puzzle.code); } catch { return null; } })();
    if (!pz) return <div style={{ padding: 32, color: 'var(--muted)', textAlign: 'center' }}>Could not load board</div>;

    return (
      <Play
        puzzle={pz}
        par={puzzle.par}
        title={puzzle.title}
        subtitle={puzzle.subtitle}
        {...(puzzle.day !== undefined ? { day: puzzle.day } : {})}
        existingResult={initData.result ?? null}
        onComplete={handleComplete}
        onBack={() => setScreen({ name: 'hub' })}
        onLeaderboard={() => setScreen({ name: 'leaderboard' })}
        onHowTo={() => setScreen({ name: 'tutorial' })}
      />
    );
  }

  return null;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>
);

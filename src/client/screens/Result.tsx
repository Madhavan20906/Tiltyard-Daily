import { useState, useEffect } from 'react';
import { showToast } from '@devvit/web/client';
import type { ResultData, CommunityStats, PuzzleView } from '../../shared/api.ts';
import { Stars } from '../components/Stars.tsx';
import { Histogram } from '../components/Histogram.tsx';
import { Marble } from '../components/Marble.tsx';
import { Icon } from '../components/Icon.tsx';
import { Snoo } from '../components/Snoo.tsx';
import { formatTime, formatCountdown } from '../lib/format.ts';
import { decodePuzzle } from '../../shared/engine.ts';
import { woodForDay, WOOD_LABEL } from '../lib/wood.ts';

type ResultProps = {
  result: ResultData;
  community: CommunityStats;
  histogram: Record<string, number>;
  puzzle: PuzzleView;
  msUntilNext: number;
  onShare: () => Promise<void>;
  onLeaderboard: () => void;
  onPick: (() => void) | null;
  onBuild: () => void;
  onPractice: () => void;
  pick?: { title: string; author: string } | null;
  username?: string | null;
  streak?: { current: number; best: number } | null; // live daily only
  join?: { subreddit: string; onJoin: () => Promise<boolean> } | null;
};

const VERDICT: Record<1 | 2 | 3, string> = { 3: 'At par or better', 2: 'Close to par', 1: 'Solved' };

export function Result({ result, community, histogram, puzzle, msUntilNext, onShare, onLeaderboard, onPick, onBuild, onPractice, pick, username, streak, join }: ResultProps) {
  const [shared, setShared] = useState(result.shared);
  const [sharing, setSharing] = useState(false);
  const [countdown, setCountdown] = useState(msUntilNext);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setCountdown(c => Math.max(0, c - 1000)), 1000);
    return () => clearInterval(id);
  }, []);

  const handleShare = async () => {
    setSharing(true);
    try { await onShare(); setShared(true); } catch { showToast("Couldn't post your scorecard. Try again."); } finally { setSharing(false); }
  };

  const parPct = community.solvers > 0 ? Math.round((community.parHitters / community.solvers) * 100) : 0;
  const isClean = result.undos === 0 && result.hints === 0;
  const wood = woodForDay(puzzle.day);
  const hasHistogram = Object.keys(histogram).length > 0;

  let marbleColors: number[] = [];
  try {
    marbleColors = [...new Set(decodePuzzle(puzzle.code).marbles.map(m => m.c))].sort();
  } catch { /* malformed code: just skip the marble row */ }

  return (
    <div className="result-screen">
      <div className="scroll-y" style={{ flex: 1, padding: '18px 16px 8px' }}>
        <div style={{ maxWidth: 440, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* ── Paper scorecard ── */}
          <article className="scorecard ticket fade-up" aria-label="Your scorecard">
            <div className="ticket-head">
              <span>{puzzle.title}</span>
              <span>{WOOD_LABEL[wood]}</span>
            </div>
            <div className="ticket-sub">{puzzle.subtitle}</div>

            <div className="score-reveal" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 10, margin: '14px 0 6px' }}>
              <span className="ticket-score">{result.tilts}</span>
              <div style={{ display: 'flex', flexDirection: 'column', paddingBottom: 10 }}>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontStyle: 'italic' }}>
                  {result.tilts === 1 ? 'tilt' : 'tilts'}
                </span>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-soft)' }}>par {puzzle.par}</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <Stars count={result.stars} animate size={30} tone="paper" />
              <span className="ticket-verdict">{result.hints > 0 ? 'Solved with hints' : VERDICT[result.stars]}</span>
            </div>

            <div className="ticket-perf" aria-hidden="true" />

            <dl className="ticket-stub fade-up-2">
              <div><dt>Time</dt><dd>{formatTime(result.timeMs)}</dd></div>
              <div><dt>Undos</dt><dd>{result.undos}</dd></div>
              <div><dt>Hints</dt><dd>{result.hints}</dd></div>
              {result.rank && community.solvers > 0 ? (
                <div><dt>Rank</dt><dd>#{result.rank}</dd></div>
              ) : null}
            </dl>

            {streak && streak.current > 0 && (
              <div className="fade-up-3" style={{ textAlign: 'center', marginTop: 10, fontSize: 13, fontWeight: 700, color: 'var(--ink-soft)' }}>
                🔥 {streak.current}-day streak{streak.best > streak.current ? ` · best ${streak.best}` : ''}
              </div>
            )}

            <div className="fade-up-3" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 12 }}>
              {marbleColors.map(c => <Marble key={c} colour={c} size={18} />)}
              {isClean && <span className="ticket-stamp">Clean solve</span>}
            </div>
          </article>

          {/* ── Community ── */}
          <section className="panel" style={{ padding: '14px 16px' }} aria-labelledby="community-h">
            <h2 id="community-h" className="eyebrow">{puzzle.kind === 'daily' && puzzle.live ? 'The yard today' : 'Everyone on this board'}</h2>
            {hasHistogram ? (
              <Histogram data={histogram} myTilts={result.tilts} par={puzzle.par} />
            ) : (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--muted-text)' }}>
                The tally fills in as more players finish this board.
              </p>
            )}
            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
              {community.solvers > 0 && (
                <div className="stat-row"><span>Solvers</span><strong>{community.solvers.toLocaleString()}</strong></div>
              )}
              {parPct > 0 && (
                <div className="stat-row"><span>Hit par</span><strong style={{ color: 'var(--brass-300)' }}>{parPct}%</strong></div>
              )}
              {community.first && (
                <div className="stat-row"><span>First solve</span><strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Snoo url={community.firstAvatar} />u/{community.first}</strong></div>
              )}
              {puzzle.kind === 'daily' && (
                <div className="stat-row"><span>Next board in</span><strong>{formatCountdown(countdown)}</strong></div>
              )}
            </div>
          </section>

          {result.hints > 0 && (
            <p className="login-note">Hinted solves top out at 2 stars, don't count toward hit par, and rank after every solve made without hints.</p>
          )}

          {!username && (
            <p className="login-note">Log in to Reddit to keep your streak and appear on the leaderboard.</p>
          )}

          {join && puzzle.kind === 'daily' && (
            <div className="panel pick-card" style={{ cursor: 'default' }}>
              <div>
                <div className="eyebrow" style={{ marginBottom: 3 }}>A new board every day</div>
                <div style={{ fontSize: 14, color: 'var(--muted-text)' }}>Join r/{join.subreddit} so tomorrow's board shows up in your feed.</div>
              </div>
              <button
                className="btn btn-brass"
                style={{ minHeight: 40, padding: '0 16px', flexShrink: 0 }}
                disabled={joining}
                onClick={async () => { setJoining(true); await join.onJoin(); setJoining(false); }}
              >
                {joining ? 'Joining…' : 'Join'}
              </button>
            </div>
          )}

          {pick && onPick && (
            <button onClick={onPick} className="panel pick-card">
              <div>
                <div className="eyebrow" style={{ marginBottom: 3 }}>Community pick</div>
                <div style={{ fontSize: 15, fontWeight: 600 }}>{pick.title}</div>
                <div style={{ fontSize: 12, color: 'var(--muted-text)' }}>by u/{pick.author}</div>
              </div>
              <span aria-hidden="true" style={{ fontSize: 20, color: 'var(--brass-300)' }}>→</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Actions ── */}
      <div style={{ padding: '10px 16px max(18px, env(safe-area-inset-bottom))', flexShrink: 0 }}>
        <div style={{ maxWidth: 440, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button
            onClick={handleShare}
            className={shared ? 'btn btn-ghost' : 'btn btn-brass'}
            disabled={shared || sharing || !username}
            style={{ width: '100%', minHeight: 50, gap: 8 }}
          >
            {!shared && <Icon name="share" size={18} />}
            {shared ? 'Score commented' : sharing ? 'Commenting…' : username ? `Comment my score as u/${username}` : 'Comment my score'}
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={onLeaderboard} className="btn btn-ghost" style={{ flex: 1, fontSize: 14 }}>Leaderboard</button>
            <button onClick={onPractice} className="btn btn-ghost" style={{ flex: 1, fontSize: 14 }}>Practice again</button>
            <button onClick={onBuild} className="btn btn-ghost" style={{ flex: 1, fontSize: 14 }}>Build a board</button>
          </div>
        </div>
      </div>
    </div>
  );
}

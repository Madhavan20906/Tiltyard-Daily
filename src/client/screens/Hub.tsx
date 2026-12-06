import { useState, useEffect } from 'react';
import { navigateToPost, showToast } from '@devvit/web/client';
import type { HubResponse, UserStats } from '../../shared/api.ts';
import { getHub, likeBoard } from '../lib/api.ts';
import { BoardThumb } from '../components/BoardThumb.tsx';
import { Jar } from '../components/Jar.tsx';
import { Stars } from '../components/Stars.tsx';
import { Icon } from '../components/Icon.tsx';
import { Snoo } from '../components/Snoo.tsx';
import { Stats } from './Stats.tsx';

type HubProps = { onPlay: () => void; onBuild: () => void; marbles?: number; stats?: UserStats };
type HubTab = 'top' | 'new';

export function Hub({ onPlay, onBuild, marbles, stats }: HubProps) {
  const [data, setData] = useState<HubResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<HubTab>('top');
  const [likedIds, setLikedIds] = useState(new Set<string>());
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [showStats, setShowStats] = useState(false);

  useEffect(() => {
    getHub().then(r => {
      if (r.status === 'ok') {
        setData(r);
        // Start hearts from what the server knows you already liked.
        setLikedIds(new Set([...r.topBoards, ...r.newBoards].filter(b => b.liked).map(b => b.id)));
      }
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleLike = async (id: string) => {
    try {
      const r = await likeBoard(id);
      if (r.status === 'error') { showToast(r.message ?? "Couldn't like that board"); return; }
      setLikedIds(s => { const n = new Set(s); if (r.liked) n.add(id); else n.delete(id); return n; });
      setLikeCounts(c => ({ ...c, [id]: r.likes }));
    } catch { /* ignore */ }
  };

  // Only call it "Today" when today's board is actually posted; otherwise every day goes to the archive.
  const todayCard = data?.days[0]?.day === data?.today ? data?.days[0] : undefined;
  const archive = (data?.days ?? []).filter(d => d !== todayCard);
  const boards = tab === 'top' ? (data?.topBoards ?? []) : (data?.newBoards ?? []);

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', height: '100dvh', overflow: 'hidden',
      color: 'var(--cream-text)',
      background: 'radial-gradient(ellipse 100% 55% at 50% 15%, var(--felt-600) 0%, var(--felt-900) 100%)',
    }}>
      {/* Header */}
      <div style={{
        padding: '14px 16px 10px', flexShrink: 0, width: '100%', maxWidth: 712, margin: '0 auto',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
          <span style={{
            fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 24,
            color: 'var(--brass-300)',
            textShadow: '0 1px 0 rgba(255,236,200,0.3), 0 -1px 0 rgba(20,10,4,0.6)',
          }}>
            The Yard
          </span>
          <div style={{
            width: 30, height: 1.5, borderRadius: 1, marginLeft: 2,
            background: 'linear-gradient(90deg, var(--brass-500), transparent)',
          }} />
        </div>
        {stats && (
          <button
            onClick={() => setShowStats(v => !v)}
            className="btn btn-ghost"
            style={{ fontSize: 13, padding: '0 12px', minHeight: 32, color: 'var(--brass-300)' }}
          >
            {showStats ? 'Hide stats' : 'Your stats'}
          </button>
        )}
      </div>

      <div className="scroll-y" style={{ flex: 1, paddingInline: 'max(0px, calc((100% - 712px) / 2))' }}>
        {/* Stats panel */}
        {showStats && stats && (
          <div style={{ padding: '0 16px 16px' }}>
            <Stats stats={stats} />
          </div>
        )}

        {/* Today's board card */}
        {todayCard && (
          <div style={{ padding: '0 16px 16px' }}>
            <div style={{
              background: 'linear-gradient(170deg, var(--walnut-500) 0%, var(--walnut-900) 100%)',
              borderRadius: 'var(--r-btn)', padding: 14,
              boxShadow: 'var(--e-2), inset 0 1px 0 rgba(255,236,200,0.16), inset 0 0 0 1px rgba(201,151,63,0.2)',
              display: 'flex', gap: 14, alignItems: 'center',
            }}>
              <BoardThumb code={todayCard.code} size={80} day={todayCard.day} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase',
                  color: 'var(--walnut-text)', marginBottom: 3,
                }}>
                  Today &middot; {todayCard.label}
                </div>
                <div style={{
                  fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17,
                  color: 'var(--brass-100)',
                  textShadow: '0 -1px 0 rgba(20,10,4,0.5)',
                }}>
                  Tiltyard Daily #{todayCard.day + 1}
                </div>
                <div style={{ fontSize: 13, color: 'var(--walnut-text)', marginTop: 3, fontWeight: 600 }}>
                  par {todayCard.par}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end', flexShrink: 0 }}>
                {marbles !== undefined && <Jar count={marbles} />}
                <button onClick={onPlay} className="btn btn-brass" style={{ minWidth: 80, minHeight: 42 }}>Play</button>
              </div>
            </div>
          </div>
        )}

        {/* Build a board */}
        <div style={{ padding: '0 16px 14px' }}>
          <button onClick={onBuild} className="btn btn-ghost" style={{ width: '100%', fontSize: 14, gap: 6 }}>
            Build a board
            <Icon name="build" size={14} />
          </button>
        </div>

        {/* Archive */}
        {archive.length > 0 && (
          <div style={{ padding: '0 16px 16px' }}>
            <div style={{
              fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase',
              color: 'var(--muted-text)', marginBottom: 10,
            }}>
              Archive
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))', gap: 8 }}>
              {archive.map(day => (
                <button
                  key={day.day}
                  onClick={() => day.postId && navigateToPost(day.postId as `t3_${string}`)}
                  style={{
                    background: 'linear-gradient(170deg, var(--walnut-700) 0%, var(--walnut-900) 100%)',
                    borderRadius: 10, padding: 6, border: 'none', cursor: 'pointer',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                    boxShadow: 'var(--e-1), inset 0 1px 0 rgba(255,236,200,0.08)',
                    transition: 'transform var(--dur-snap)',
                  }}
                >
                  <BoardThumb code={day.code} size={52} day={day.day} />
                  <div style={{ fontSize: 10, color: 'var(--walnut-text)', fontWeight: 600 }}>#{day.day + 1}</div>
                  {day.yourStars && <Stars count={day.yourStars} size={9} />}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Community boards */}
        <div style={{ padding: '0 16px 16px' }}>
          {/* Tab bar */}
          <div style={{
            display: 'flex', marginBottom: 12, borderRadius: 10, overflow: 'hidden',
            background: 'linear-gradient(170deg, var(--walnut-700), var(--walnut-900))',
            boxShadow: 'inset 0 1px 0 rgba(255,236,200,0.06)',
            position: 'relative',
          }}>
            {(['top', 'new'] as HubTab[]).map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                style={{
                  flex: 1, padding: '9px 0', border: 'none', cursor: 'pointer',
                  fontSize: 13, fontWeight: 700, letterSpacing: '0.02em',
                  background: tab === t
                    ? 'linear-gradient(170deg, var(--walnut-500), var(--walnut-700))'
                    : 'transparent',
                  color: tab === t ? 'var(--brass-100)' : 'var(--muted-text)',
                  borderBottom: tab === t ? '2px solid var(--brass-500)' : '2px solid transparent',
                  transition: 'color var(--dur-quick), background var(--dur-quick)',
                }}
              >
                {t === 'top' ? 'Top boards' : 'New boards'}
              </button>
            ))}
          </div>

          {/* Loading skeletons */}
          {loading && [1, 2, 3].map(i => (
            <div key={i} className="skeleton" style={{ height: 68, borderRadius: 10, marginBottom: 8 }} />
          ))}

          {/* Board list */}
          {!loading && boards.map(board => (
            <div key={board.id} style={{
              display: 'flex', gap: 10, alignItems: 'center', padding: '10px 0',
              borderBottom: '1px solid rgba(255,255,255,0.05)',
            }}>
              <button
                onClick={() => board.postId && navigateToPost(board.postId as `t3_${string}`)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, flexShrink: 0 }}
              >
                <BoardThumb code={board.code} size={52} />
              </button>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 14, fontWeight: 600, color: 'var(--cream-text)',
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                }}>
                  {board.title}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted-text)', marginTop: 1, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Snoo url={board.authorAvatar} size={16} />by u/{board.author} &middot; par {board.par}
                </div>
              </div>
              <button
                onClick={() => handleLike(board.id)}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
                  padding: '4px 6px', borderRadius: 8,
                  color: likedIds.has(board.id) ? 'var(--brass-300)' : 'var(--muted-text)',
                  transition: 'color var(--dur-quick)',
                }}
                aria-label={likedIds.has(board.id) ? 'Unlike' : 'Like'}
              >
                <span style={{ fontSize: 16 }}>{likedIds.has(board.id) ? '♥' : '♡'}</span>
                <span style={{ fontSize: 10, fontWeight: 600 }}>{likeCounts[board.id] ?? board.likes}</span>
              </button>
            </div>
          ))}

          {/* Empty state */}
          {!loading && boards.length === 0 && (
            <div style={{
              padding: '28px 16px', textAlign: 'center',
              color: 'var(--muted-text)', fontSize: 14, lineHeight: 1.6,
            }}>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, color: 'var(--brass-300)', marginBottom: 6 }}>
                No community boards yet
              </div>
              Be the first to build one in the Workshop.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

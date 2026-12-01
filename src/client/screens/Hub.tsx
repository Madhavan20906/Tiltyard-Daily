import { useState, useEffect } from 'react';
import { navigateToPost } from '@devvit/web/client';
import type { HubResponse, UserStats } from '../../shared/api.ts';
import { getHub, likeBoard } from '../lib/api.ts';
import { BoardThumb } from '../components/BoardThumb.tsx';
import { Jar } from '../components/Jar.tsx';
import { Stars } from '../components/Stars.tsx';
import { Stats } from './Stats.tsx';

type HubProps = { onPlay: () => void; onBuild: () => void; marbles?: number; stats?: UserStats };
type HubTab = 'top' | 'new';

export function Hub({ onPlay, onBuild, marbles = 0, stats }: HubProps) {
  const [data, setData] = useState<HubResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<HubTab>('top');
  const [likedIds, setLikedIds] = useState(new Set<string>());
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [showStats, setShowStats] = useState(false);

  useEffect(() => {
    getHub().then(r => { if (r.status === 'ok') setData(r); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const handleLike = async (id: string) => {
    try {
      const r = await likeBoard(id);
      setLikedIds(s => { const n = new Set(s); if (r.liked) n.add(id); else n.delete(id); return n; });
      setLikeCounts(c => ({ ...c, [id]: r.likes }));
    } catch { /* ignore */ }
  };

  const boards = tab === 'top' ? (data?.topBoards ?? []) : (data?.newBoards ?? []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh', background: 'var(--felt)', color: 'var(--cream)', overflow: 'hidden' }}>
      <div style={{ padding: '14px 16px 10px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 22, color: 'var(--brass)' }}>The Yard</div>
        {stats && <button onClick={() => setShowStats(v => !v)} className="btn btn-ghost" style={{ fontSize: 13, padding: '0 12px', minHeight: 32 }}>{showStats ? 'Hide stats' : 'Your stats'}</button>}
      </div>

      <div className="scroll-y" style={{ flex: 1 }}>
        {showStats && stats && <div style={{ padding: '0 16px 16px' }}><Stats stats={stats} /></div>}

        {data?.days[0] && (
          <div style={{ padding: '0 16px 16px' }}>
            <div style={{ background: 'var(--walnut)', borderRadius: 14, padding: 14, display: 'flex', gap: 12, alignItems: 'center' }}>
              <BoardThumb code={data.days[0].code} size={80} day={data.days[0].day} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 2 }}>Today · {data.days[0].label}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>Tiltyard #{data.days[0].day}</div>
                <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2 }}>par {data.days[0].par}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
                <Jar count={marbles} />
                <button onClick={onPlay} className="btn btn-brass" style={{ minWidth: 80 }}>Play</button>
              </div>
            </div>
          </div>
        )}

        <div style={{ padding: '0 16px 16px' }}>
          <button onClick={onBuild} className="btn btn-ghost" style={{ width: '100%', fontSize: 14 }}>Build a board →</button>
        </div>

        {(data?.days.slice(1) ?? []).length > 0 && (
          <div style={{ padding: '0 16px 16px' }}>
            <div style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 600, marginBottom: 8 }}>Archive</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(68px, 1fr))', gap: 8 }}>
              {data!.days.slice(1).map(day => (
                <button key={day.day} onClick={() => day.postId && navigateToPost(day.postId as `t3_${string}`)}
                  style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 8, padding: 6, border: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                  <BoardThumb code={day.code} size={52} day={day.day} />
                  <div style={{ fontSize: 10, color: 'var(--muted)' }}>#{day.day}</div>
                  {day.yourStars && <Stars count={day.yourStars} size={9} />}
                </button>
              ))}
            </div>
          </div>
        )}

        <div style={{ padding: '0 16px 16px' }}>
          <div style={{ display: 'flex', gap: 0, marginBottom: 10, borderRadius: 8, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)' }}>
            {(['top', 'new'] as HubTab[]).map(t => (
              <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: '8px 0', background: tab === t ? 'var(--walnut)' : 'transparent', color: tab === t ? 'var(--cream)' : 'var(--muted)', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                {t === 'top' ? 'Top boards' : 'New boards'}
              </button>
            ))}
          </div>
          {loading && [1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 68, borderRadius: 10, marginBottom: 8 }} />)}
          {!loading && boards.map(board => (
            <div key={board.id} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              <button onClick={() => board.postId && navigateToPost(board.postId as `t3_${string}`)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                <BoardThumb code={board.code} size={52} />
              </button>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{board.title}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>by u/{board.author} · par {board.par}</div>
              </div>
              <button onClick={() => handleLike(board.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, padding: '0 4px', color: likedIds.has(board.id) ? 'var(--brass)' : 'var(--muted)' }}>
                <span style={{ fontSize: 16 }}>{likedIds.has(board.id) ? '♥' : '♡'}</span>
                <span style={{ fontSize: 10 }}>{likeCounts[board.id] ?? board.likes}</span>
              </button>
            </div>
          ))}
          {!loading && boards.length === 0 && (
            <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--muted)', fontSize: 13 }}>No community boards yet. Be the first to build one!</div>
          )}
        </div>
      </div>
    </div>
  );
}

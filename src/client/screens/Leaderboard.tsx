import { useState, useEffect } from 'react';
import type { LeaderboardRow } from '../../shared/api.ts';
import { getLeaderboard } from '../lib/api.ts';
import { formatTime } from '../lib/format.ts';
import { Icon } from '../components/Icon.tsx';

type LeaderboardProps = {
  puzzleKey: string;
  username?: string | null;
  onBack: () => void;
};

const MONOGRAM_COLOURS = ['#E4572E', '#17A8B8', '#F2B705', '#7E52A0', '#5B3A24', '#173528'];

const MEDAL_COLOURS: Record<number, { bg: string; border: string; text: string }> = {
  1: { bg: 'linear-gradient(135deg, #F6DFA6 0%, #C9973F 50%, #8E6420 100%)', border: 'rgba(246,223,166,0.6)', text: '#1C1410' },
  2: { bg: 'linear-gradient(135deg, #E0E0E0 0%, #A8A8A8 50%, #787878 100%)', border: 'rgba(200,200,200,0.5)', text: '#1C1410' },
  3: { bg: 'linear-gradient(135deg, #E8B887 0%, #C48A54 50%, #8B5E30 100%)', border: 'rgba(200,150,100,0.5)', text: '#1C1410' },
};

function Medal({ rank }: { rank: number }) {
  const m = MEDAL_COLOURS[rank];
  if (!m) return <span style={{ width: 28, textAlign: 'center', fontSize: 13, color: 'var(--muted-text)', fontFamily: 'var(--font-display)', fontWeight: 700 }}>{rank}</span>;
  return (
    <div style={{
      width: 28, height: 28, borderRadius: '50%',
      background: m.bg, border: `1.5px solid ${m.border}`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 13, fontWeight: 800, color: m.text, fontFamily: 'var(--font-display)',
      boxShadow: '0 2px 4px rgba(20,10,4,0.4), inset 0 1px 0 rgba(255,255,255,0.3)',
      flexShrink: 0,
    }}>
      {rank}
    </div>
  );
}

function Avatar({ url, username, size }: { url?: string; username: string; size: number }) {
  if (url) return <img src={url} alt={username} width={size} height={size} style={{ borderRadius: '50%', objectFit: 'cover', boxShadow: `0 ${size * 0.08}px ${size * 0.2}px rgba(0,0,0,0.4)` }} />;
  const colour = MONOGRAM_COLOURS[username.charCodeAt(0) % MONOGRAM_COLOURS.length] ?? '#888';
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      background: `radial-gradient(circle at 32% 28%, color-mix(in srgb, ${colour} 50%, white) 0%, ${colour} 50%, color-mix(in srgb, ${colour} 55%, black) 100%)`,
      boxShadow: `0 ${size * 0.08}px ${size * 0.2}px rgba(0,0,0,0.45), inset 0 -${size * 0.05}px ${size * 0.1}px rgba(0,0,0,0.2), inset 0 ${size * 0.03}px ${size * 0.06}px rgba(255,255,255,0.15)`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.4, fontWeight: 700, color: 'rgba(255,255,255,0.9)',
      textShadow: '0 1px 2px rgba(0,0,0,0.4)',
    }}>
      {username[0]?.toUpperCase()}
    </div>
  );
}

function LeaderboardRow({ row, isMe, isTop3 }: { row: LeaderboardRow; isMe: boolean; isTop3: boolean }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: isTop3 ? '12px 16px' : '10px 16px',
      background: isMe
        ? 'rgba(201,151,63,0.1)'
        : 'transparent',
      borderBottom: '1px solid rgba(255,255,255,0.05)',
      ...(isMe ? { boxShadow: 'inset 3px 0 0 var(--brass-500)' } : {}),
    }}>
      <Medal rank={row.rank} />
      <Avatar username={row.username} size={isTop3 ? 36 : 30} {...(row.avatar ? { url: row.avatar } : {})} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: isTop3 ? 15 : 14,
          fontWeight: isMe ? 700 : isTop3 ? 600 : 400,
          color: isMe ? 'var(--brass-100)' : 'var(--cream-text)',
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>
          u/{row.username}
        </div>
      </div>
      <span style={{
        fontSize: isTop3 ? 20 : 16,
        fontFamily: 'var(--font-display)', fontWeight: 700,
        color: isTop3 ? 'var(--brass-100)' : 'var(--cream-text)',
      }}>
        {row.tilts}{row.hinted && <span title="Used hints" aria-label="used hints" style={{ fontSize: 12, marginLeft: 3 }}>💡</span>}
      </span>
      <span style={{
        fontSize: 12, color: 'var(--muted-text)', width: 48, textAlign: 'right',
        fontFamily: 'var(--font-ui)',
      }}>
        {formatTime(row.timeMs)}
      </span>
    </div>
  );
}

export function Leaderboard({ puzzleKey, username, onBack }: LeaderboardProps) {
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [me, setMe] = useState<LeaderboardRow | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getLeaderboard(puzzleKey).then(r => {
      if (r.status === 'ok') { setRows(r.rows); setMe(r.me ?? null); }
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [puzzleKey]);

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', height: '100dvh', overflow: 'hidden',
      background: 'radial-gradient(ellipse 90% 70% at 50% 48%, var(--felt-600) 0%, var(--felt-700) 45%, var(--felt-900) 100%)',
      color: 'var(--cream-text)',
    }}>
      {/* Walnut plaque header */}
      <header style={{
        display: 'flex', alignItems: 'center', gap: 6,
        width: 'calc(100% - 20px)', maxWidth: 720, margin: '8px auto 0',
        padding: 6, flexShrink: 0,
        borderRadius: 'var(--r-btn)',
        background: 'linear-gradient(175deg, var(--walnut-500) 0%, var(--walnut-700) 55%, var(--walnut-900) 100%)',
        boxShadow: 'var(--e-2), inset 0 1px 0 rgba(255,236,200,0.18), inset 0 0 0 1px rgba(201,151,63,0.28)',
      }}>
        <button onClick={onBack} className="icon-btn" aria-label="Back">
          <Icon name="back" />
        </button>
        <h1 style={{
          margin: 0, flex: 1, fontFamily: 'var(--font-display)', fontWeight: 700,
          fontSize: 17, color: 'var(--brass-100)',
          textShadow: '0 -1px 0 rgba(20,10,4,0.6)',
        }}>
          Leaderboard
        </h1>
      </header>

      <div className="scroll-y" style={{ flex: 1, marginTop: 8 }}>
        {loading && (
          <div style={{ padding: '16px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="skeleton" style={{ height: 52, borderRadius: 10 }} />
            ))}
          </div>
        )}

        {!loading && rows.length === 0 && (
          <div style={{
            padding: '48px 32px', textAlign: 'center',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
          }}>
            <div style={{ fontSize: 32, letterSpacing: '0.15em', opacity: 0.4 }}>
              ● ▲ ■ ◆
            </div>
            <div style={{
              fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 600,
              color: 'var(--muted-text)',
            }}>
              No solvers yet
            </div>
            <div style={{ fontSize: 13, color: 'var(--muted-text)', opacity: 0.7 }}>
              Be the first to sink every marble.
            </div>
          </div>
        )}

        {!loading && rows.some(r => r.hinted) && (
          <p style={{ margin: '0 16px 8px', fontSize: 12, color: 'var(--muted-text)', textAlign: 'center' }}>
            Fewest tilts, then fastest time. 💡 used hints and ranks after every unhinted solve.
          </p>
        )}

        {!loading && rows.map(row => (
          <LeaderboardRow
            key={row.username}
            row={row}
            isMe={row.username === username}
            isTop3={row.rank <= 3}
          />
        ))}

        {/* Pinned me row when outside top list */}
        {me && !rows.some(r => r.username === me.username) && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px',
            position: 'sticky', bottom: 0,
            background: 'linear-gradient(175deg, var(--walnut-700) 0%, var(--walnut-900) 100%)',
            borderTop: '1.5px solid rgba(201,151,63,0.35)',
            boxShadow: '0 -4px 16px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,236,200,0.12)',
          }}>
            <Medal rank={me.rank} />
            <Avatar username={me.username} size={34} {...(me.avatar ? { url: me.avatar } : {})} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                fontSize: 14, fontWeight: 700, color: 'var(--brass-100)',
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              }}>
                u/{me.username}
              </div>
            </div>
            <span style={{ fontSize: 18, fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--brass-100)' }}>
              {me.tilts}{me.hinted && <span title="Used hints" aria-label="used hints" style={{ fontSize: 12, marginLeft: 3 }}>💡</span>}
            </span>
            <span style={{ fontSize: 12, color: 'var(--muted-text)', width: 48, textAlign: 'right' }}>
              {formatTime(me.timeMs)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

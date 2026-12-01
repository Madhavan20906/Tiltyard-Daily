import { useState, useEffect } from 'react';
import type { LeaderboardRow } from '../../shared/api.ts';
import { getLeaderboard } from '../lib/api.ts';
import { formatTime } from '../lib/format.ts';

type LeaderboardProps = {
  puzzleKey: string;
  username?: string | null;
  onBack: () => void;
};

const MONOGRAM_COLOURS = ['#E4572E', '#17A8B8', '#F2B705', '#7E52A0', '#5B3A24', '#173528'];

function Avatar({ url, username, size }: { url?: string; username: string; size: number }) {
  if (url) return <img src={url} alt={username} width={size} height={size} style={{ borderRadius: '50%', objectFit: 'cover' }} />;
  const colour = MONOGRAM_COLOURS[username.charCodeAt(0) % MONOGRAM_COLOURS.length] ?? '#888';
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', background: colour,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.4, fontWeight: 700, color: '#fff', flexShrink: 0,
    }}>
      {username[0]?.toUpperCase()}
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
    <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh', background: 'var(--felt)', color: 'var(--cream)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.08)', flexShrink: 0 }}>
        <button onClick={onBack} className="btn btn-ghost" style={{ padding: '0 12px', minHeight: 36 }}>←</button>
        <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>Leaderboard</span>
      </div>

      <div className="scroll-y" style={{ flex: 1 }}>
        {loading && (
          <div style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="skeleton" style={{ height: 48, borderRadius: 8 }} />
            ))}
          </div>
        )}

        {!loading && rows.length === 0 && (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--muted)' }}>No results yet</div>
        )}

        {!loading && rows.map(row => (
          <div key={row.username} style={{
            display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px',
            borderBottom: '1px solid rgba(255,255,255,0.05)',
            background: row.username === username ? 'rgba(217,164,65,0.08)' : 'transparent',
          }}>
            <span style={{ width: 24, fontSize: 13, color: 'var(--muted)', textAlign: 'right' }}>
              {row.rank <= 3 ? ['🥇', '🥈', '🥉'][row.rank - 1] : row.rank}
            </span>
            <Avatar username={row.username} size={32} {...(row.avatar ? { url: row.avatar } : {})} />
            <span style={{ flex: 1, fontSize: 14, fontWeight: row.username === username ? 700 : 400 }}>
              u/{row.username}
            </span>
            <span style={{ fontSize: 14, fontFamily: 'var(--font-display)', fontWeight: 700 }}>{row.tilts}</span>
            <span style={{ fontSize: 12, color: 'var(--muted)', width: 48, textAlign: 'right' }}>{formatTime(row.timeMs)}</span>
          </div>
        ))}

        {/* Me row pinned if outside top 20 */}
        {me && !rows.some(r => r.username === me.username) && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px',
            background: 'rgba(217,164,65,0.12)', borderTop: '1px solid rgba(217,164,65,0.2)',
            position: 'sticky', bottom: 0,
          }}>
            <span style={{ width: 24, fontSize: 13, color: 'var(--brass)', textAlign: 'right' }}>{me.rank}</span>
            <Avatar username={me.username} size={32} {...(me.avatar ? { url: me.avatar } : {})} />
            <span style={{ flex: 1, fontSize: 14, fontWeight: 700 }}>u/{me.username}</span>
            <span style={{ fontSize: 14, fontFamily: 'var(--font-display)', fontWeight: 700 }}>{me.tilts}</span>
            <span style={{ fontSize: 12, color: 'var(--muted)', width: 48, textAlign: 'right' }}>{formatTime(me.timeMs)}</span>
          </div>
        )}
      </div>
    </div>
  );
}

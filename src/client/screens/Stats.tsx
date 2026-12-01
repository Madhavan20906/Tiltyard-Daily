import type { UserStats } from '../../shared/api.ts';

type StatsProps = {
  stats: UserStats;
};

function StatRow({ label, value, accent }: { label: string; value: string | number; accent?: boolean }) {
  return (
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '11px 0',
      borderBottom: '1px solid rgba(255,236,200,0.08)',
    }}>
      <span style={{ fontSize: 14, color: 'var(--muted-text)', fontFamily: 'var(--font-ui)' }}>{label}</span>
      <span style={{
        fontSize: 18, fontWeight: 700,
        color: accent ? 'var(--brass-300)' : 'var(--cream-text)',
        fontFamily: 'var(--font-display)',
      }}>
        {value}
      </span>
    </div>
  );
}

export function Stats({ stats }: StatsProps) {
  return (
    <div style={{
      padding: '14px 16px 10px',
      borderRadius: 'var(--r-btn)',
      background: 'linear-gradient(175deg, var(--walnut-500) 0%, var(--walnut-700) 55%, var(--walnut-900) 100%)',
      boxShadow: 'var(--e-2), inset 0 1px 0 rgba(255,236,200,0.15), inset 0 0 0 1px rgba(201,151,63,0.2)',
    }}>
      <div style={{
        margin: '0 0 8px', fontFamily: 'var(--font-ui)', fontSize: 11,
        fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' as const,
        color: 'var(--muted-text)',
      }}>
        Your stats
      </div>
      <StatRow label="Puzzles solved" value={stats.solved} />
      <StatRow label="3-star solves" value={stats.threeStars} accent />
      <StatRow label="Current streak" value={stats.streak} accent />
      <StatRow label="Best streak" value={stats.maxStreak} />
      <StatRow label="Boards built" value={stats.boardsBuilt} />
      {stats.architect && (
        <div style={{
          marginTop: 12, padding: '10px 14px', borderRadius: 10,
          background: 'rgba(201,151,63,0.12)',
          border: '1.5px solid rgba(201,151,63,0.35)',
          boxShadow: 'inset 0 1px 0 rgba(255,236,200,0.08)',
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="var(--brass-300)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 20h20M5 20V10l7-7 7 7v10M9 20v-5a3 3 0 016 0v5" />
          </svg>
          <span style={{
            color: 'var(--brass-300)', fontSize: 14, fontWeight: 600,
            fontFamily: 'var(--font-display)', fontStyle: 'italic',
          }}>
            Architect — your board was Community Pick
          </span>
        </div>
      )}
    </div>
  );
}

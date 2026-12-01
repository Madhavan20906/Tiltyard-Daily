import type { UserStats } from '../../shared/api.ts';

type StatsProps = {
  stats: UserStats;
};

function StatRow({ label, value, accent }: { label: string; value: string | number; accent?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
      <span style={{ fontSize: 14, color: 'var(--muted)' }}>{label}</span>
      <span style={{ fontSize: 16, fontWeight: 700, color: accent ? 'var(--brass)' : 'var(--cream)', fontFamily: 'var(--font-display)' }}>
        {value}
      </span>
    </div>
  );
}

export function Stats({ stats }: StatsProps) {
  return (
    <div style={{ padding: '0 4px' }}>
      <StatRow label="Puzzles solved" value={stats.solved} />
      <StatRow label="3-star solves" value={stats.threeStars} />
      <StatRow label="Current streak" value={`🔥 ${stats.streak}`} accent />
      <StatRow label="Best streak" value={stats.maxStreak} />
      <StatRow label="Boards built" value={stats.boardsBuilt} />
      {stats.architect && (
        <div style={{
          marginTop: 12, padding: '8px 14px', borderRadius: 8,
          background: 'rgba(217,164,65,0.12)', border: '1px solid rgba(217,164,65,0.3)',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <span style={{ fontSize: 18 }}>🏗</span>
          <span style={{ color: 'var(--brass)', fontSize: 14, fontWeight: 600 }}>Architect — your board was Community Pick</span>
        </div>
      )}
    </div>
  );
}

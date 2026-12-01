type HistogramProps = {
  data: Record<string, number>;
  myTilts: number;
  par: number;
};

export function Histogram({ data, myTilts, par }: HistogramProps) {
  const entries = Object.entries(data)
    .map(([k, v]) => ({ tilts: parseInt(k, 10), count: v }))
    .filter(e => !isNaN(e.tilts))
    .sort((a, b) => a.tilts - b.tilts);

  if (entries.length === 0) return null;
  const max = Math.max(...entries.map(e => e.count), 1);

  return (
    <div style={{ width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 56 }}>
        {entries.map(e => {
          const isMe = e.tilts === myTilts;
          const isPar = e.tilts <= par;
          return (
            <div
              key={e.tilts}
              style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}
            >
              <div
                style={{
                  width: '100%',
                  height: `${Math.max(4, (e.count / max) * 48)}px`,
                  borderRadius: '3px 3px 0 0',
                  background: isMe
                    ? 'var(--brass)'
                    : isPar
                      ? 'rgba(217,164,65,0.4)'
                      : 'rgba(255,255,255,0.15)',
                  outline: isMe ? '2px solid var(--brass)' : 'none',
                  transition: 'height 300ms',
                }}
              />
              <span style={{ fontSize: 9, color: isMe ? 'var(--brass)' : 'var(--muted)', lineHeight: 1 }}>
                {e.tilts}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

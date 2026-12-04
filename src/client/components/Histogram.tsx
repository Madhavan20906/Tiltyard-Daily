type HistogramProps = {
  data: Record<string, number>;
  myTilts: number;
  par: number;
};

export function Histogram({ data, myTilts, par }: HistogramProps) {
  const counts = new Map(Object.entries(data)
    .map(([k, v]) => [parseInt(k, 10), v] as const)
    .filter(([t]) => !isNaN(t)));
  if (counts.size === 0) return null;
  // Show empty columns from par to par+4 so a day with few solvers still reads as a chart, not one solid block.
  const lo = Math.min(par, ...counts.keys());
  const hi = Math.min(Math.max(par + 4, ...counts.keys()), lo + 15);
  const entries: Array<{ tilts: number; count: number }> = [];
  for (let t = lo; t <= hi; t++) entries.push({ tilts: t, count: counts.get(t) ?? 0 });
  for (const [t, c] of [...counts].sort((a, b) => a[0] - b[0])) if (t > hi) entries.push({ tilts: t, count: c });
  const max = Math.max(...entries.map(e => e.count), 1);

  return (
    <div style={{
      width: '100%',
      padding: '10px 8px 6px',
      borderRadius: 10,
      background: 'rgba(0,0,0,0.18)',
      boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.3), inset 0 0 0 1px rgba(0,0,0,0.12)',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 56, borderBottom: '1.5px solid var(--brass-700)', paddingBottom: 2 }}>
        {entries.map(e => {
          const isMe = e.tilts === myTilts;
          const isPar = e.tilts <= par;
          const h = e.count === 0 ? 2 : Math.max(4, (e.count / max) * 48);
          return (
            <div
              key={e.tilts}
              style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}
            >
              <div
                style={{
                  width: '100%',
                  height: `${h}px`,
                  borderRadius: '3px 3px 0 0',
                  background: isMe
                    ? 'linear-gradient(0deg, var(--brass-700) 0%, var(--brass-300) 100%)'
                    : isPar
                      ? 'linear-gradient(0deg, rgba(142,100,32,0.4) 0%, rgba(230,183,90,0.4) 100%)'
                      : 'linear-gradient(0deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.18) 100%)',
                  boxShadow: isMe ? '0 0 8px rgba(201,151,63,0.4)' : 'none',
                  transition: 'height 400ms cubic-bezier(.34,1.56,.64,1)',
                }}
              />
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', gap: 3, marginTop: 3 }}>
        {entries.map(e => {
          const isMe = e.tilts === myTilts;
          const isParBar = e.tilts === par;
          return (
            <div key={e.tilts} style={{ flex: 1, textAlign: 'center' }}>
              <span style={{
                fontSize: 10,
                fontFamily: 'var(--font-ui)',
                fontWeight: isMe ? 700 : 500,
                color: isMe ? 'var(--brass-300)' : 'var(--muted-text)',
                lineHeight: 1,
              }}>
                {e.tilts}
              </span>
              {isParBar && (
                <div style={{
                  fontSize: 9,
                  fontFamily: 'var(--font-display)',
                  fontStyle: 'italic',
                  color: 'var(--brass-500)',
                  lineHeight: 1,
                  marginTop: 1,
                }}>
                  par
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

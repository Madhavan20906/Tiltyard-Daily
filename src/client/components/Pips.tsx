type PipsProps = {
  count: number;
  filled: number;
  label: string;
};

export function Pips({ count, filled, label }: PipsProps) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <div style={{ display: 'flex', gap: 3 }}>
        {Array.from({ length: count }).map((_, i) => (
          <span
            key={i}
            style={{
              display: 'block',
              width: 8,
              height: 8,
              borderRadius: 2,
              background: i < filled ? 'var(--brass)' : 'rgba(255,255,255,0.15)',
              transition: 'background 200ms',
            }}
          />
        ))}
      </div>
      <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600, letterSpacing: '0.04em' }}>
        {label}
      </span>
    </div>
  );
}

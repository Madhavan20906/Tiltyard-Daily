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
              background: i < filled
                ? 'linear-gradient(170deg, var(--brass-300) 0%, var(--brass-700) 100%)'
                : 'rgba(0,0,0,0.25)',
              boxShadow: i < filled
                ? '0 0 4px rgba(201,151,63,0.35)'
                : 'inset 0 1px 2px rgba(0,0,0,0.4), inset 0 0 0 0.5px rgba(0,0,0,0.15)',
              transition: 'background 250ms, box-shadow 250ms',
            }}
          />
        ))}
      </div>
      <span style={{
        fontSize: 11,
        color: 'var(--muted-text)',
        fontFamily: 'var(--font-ui)',
        fontWeight: 700,
        letterSpacing: '0.08em',
        textTransform: 'uppercase' as const,
      }}>
        {label}
      </span>
    </div>
  );
}

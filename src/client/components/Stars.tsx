type StarsProps = {
  count: 1 | 2 | 3;
  animate?: boolean;
  size?: number;
  tone?: 'felt' | 'paper';
};

function StarSvg({ filled, size, tone }: { filled: boolean; size: number; tone: 'felt' | 'paper' }) {
  const fill = tone === 'paper' ? 'var(--brass-700)' : 'var(--brass-500)';
  const empty = tone === 'paper' ? 'rgba(28,20,16,0.28)' : 'rgba(255,255,255,0.25)';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path
        d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z"
        fill={filled ? fill : 'none'}
        stroke={filled ? fill : empty}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Stars({ count, animate = false, size = 36, tone = 'felt' }: StarsProps) {
  return (
    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }} role="img" aria-label={`${count} of 3 stars`}>
      {[1, 2, 3].map(i => (
        <div
          key={i}
          className={animate ? 'star-pop' : ''}
          style={animate ? ({ '--star-delay': `${(i - 1) * 120}ms` } as React.CSSProperties) : undefined}
        >
          <StarSvg filled={i <= count} size={size} tone={tone} />
        </div>
      ))}
    </div>
  );
}

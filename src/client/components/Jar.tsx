import { useRef, useEffect, useState } from 'react';

type JarProps = {
  count: number;
};

const COLOURS = ['#E4572E', '#17A8B8', '#F2B705', '#7E52A0'];
// Pre-seeded positions for up to 60 marbles
const POSITIONS = Array.from({ length: 60 }, (_, i) => ({
  x: 10 + ((i * 37 + i * i * 7) % 50),
  y: 70 + ((i * 53 + i * 11) % 40),
  c: COLOURS[i % 4]!,
}));

export function Jar({ count }: JarProps) {
  const prev = useRef(count);
  const [lastAdded, setLastAdded] = useState(-1);

  useEffect(() => {
    if (count > prev.current) {
      setLastAdded(Math.min(count - 1, 59));
    }
    prev.current = count;
  }, [count]);

  const visible = Math.min(count, 60);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <svg width={70} height={80} viewBox="0 0 70 120" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Jar body */}
        <path
          d="M15 30 Q12 32 10 40 L8 100 Q8 110 20 112 L50 112 Q62 110 62 100 L60 40 Q58 32 55 30 Z"
          fill="rgba(200,220,210,0.08)"
          stroke="rgba(200,220,210,0.3)"
          strokeWidth="1.5"
        />
        {/* Jar neck */}
        <rect x={22} y={20} width={26} height={12} rx={3}
          fill="rgba(200,220,210,0.08)" stroke="rgba(200,220,210,0.3)" strokeWidth="1.5" />
        {/* Lid */}
        <rect x={18} y={16} width={34} height={7} rx={3.5}
          fill="var(--walnut)" stroke="var(--walnut-hi)" strokeWidth="1" />
        {/* Marbles */}
        {POSITIONS.slice(0, visible).map((pos, i) => (
          <circle
            key={i}
            cx={pos.x}
            cy={pos.y}
            r={5}
            fill={pos.c}
            className={i === lastAdded ? 'marble-drop' : ''}
            style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.4))' }}
          />
        ))}
        {/* Glass highlight */}
        <path d="M18 40 Q16 60 17 85" stroke="rgba(255,255,255,0.15)" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span style={{ fontSize: 13, color: 'var(--cream)', fontWeight: 600 }}>
        {count.toLocaleString()} sunk today
      </span>
    </div>
  );
}

import { useEffect, useState } from 'react';

const COLORS = ['var(--brass-300)', 'var(--brass-500)', 'var(--m-vermilion)', 'var(--m-lagoon)', 'var(--m-saffron)', 'var(--m-plum)', 'var(--cream-text)'];

type Chip = { id: number; x: number; dy: number; rot: number; dur: number; delay: number; color: string; w: number; h: number };

function makeChips(count: number): Chip[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    x: 10 + Math.random() * 80,
    dy: 120 + Math.random() * 100,
    rot: 180 + Math.random() * 540,
    dur: 600 + Math.random() * 600,
    delay: Math.random() * 300,
    color: COLORS[Math.floor(Math.random() * COLORS.length)]!,
    w: 5 + Math.random() * 6,
    h: 3 + Math.random() * 4,
  }));
}

export function Confetti({ active }: { active: boolean }) {
  const [chips, setChips] = useState<Chip[]>([]);

  useEffect(() => {
    if (!active) return;
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (rm) return;
    setChips(makeChips(28));
    const t = setTimeout(() => setChips([]), 1400);
    return () => clearTimeout(t);
  }, [active]);

  if (chips.length === 0) return null;

  return (
    <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 30, overflow: 'hidden' }}>
      {chips.map(c => (
        <div
          key={c.id}
          className="confetti-chip"
          style={{
            left: `${c.x}%`,
            top: -10,
            width: c.w,
            height: c.h,
            background: c.color,
            '--chip-dy': `${c.dy}px`,
            '--chip-rot': `${c.rot}deg`,
            '--chip-dur': `${c.dur}ms`,
            '--chip-delay': `${c.delay}ms`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

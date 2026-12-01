import type { CSSProperties } from 'react';

const MARBLE_COLOURS = ['var(--m-vermilion)', 'var(--m-lagoon)', 'var(--m-saffron)', 'var(--m-plum)'] as const;
const MARBLE_HEX = ['#E2492B', '#138FA0', '#EFB012', '#6E3F8F'] as const;
const MARBLE_GLYPHS = ['●', '▲', '■', '◆'] as const;
const HOLE_RIM = ['#E2492B', '#138FA0', '#EFB012', '#6E3F8F'] as const;

type MarbleProps = {
  colour: number;
  size: number;
  style?: CSSProperties;
  sinking?: boolean;
  falling?: boolean;
};

export function Marble({ colour, size, style, sinking, falling }: MarbleProps) {
  const base = MARBLE_HEX[colour] ?? '#888';
  const glyph = MARBLE_GLYPHS[colour] ?? '●';
  const anim = sinking ? 'marble-sink 350ms ease-in forwards' : falling ? 'marble-fall 400ms ease-in forwards' : undefined;

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        // Opaque stops only: translucent white here lets the playfield show through the marble.
        background: `radial-gradient(circle at 32% 28%, color-mix(in srgb, ${base} 45%, white) 0%, color-mix(in srgb, ${base} 85%, white) 18%, ${base} 46%, color-mix(in srgb, ${base} 55%, black) 100%)`,
        boxShadow: `0 ${size * 0.1}px ${size * 0.25}px rgba(0,0,0,0.55), inset 0 -${size * 0.06}px ${size * 0.12}px rgba(0,0,0,0.25), inset 0 ${size * 0.03}px ${size * 0.06}px rgba(255,255,255,0.15)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        animation: anim,
        ...style,
      }}
    >
      {/* Specular highlight */}
      <div style={{
        position: 'absolute',
        top: size * 0.12,
        left: size * 0.2,
        width: size * 0.28,
        height: size * 0.18,
        borderRadius: '50%',
        background: 'radial-gradient(ellipse, rgba(255,255,255,0.65) 0%, transparent 100%)',
        pointerEvents: 'none',
      }} />
      <span
        style={{
          fontSize: size * 0.28,
          color: 'rgba(0,0,0,0.25)',
          lineHeight: 1,
          userSelect: 'none',
          pointerEvents: 'none',
          mixBlendMode: 'multiply',
        }}
        aria-hidden="true"
      >
        {glyph}
      </span>
    </div>
  );
}

export { MARBLE_COLOURS, MARBLE_HEX, MARBLE_GLYPHS, HOLE_RIM };

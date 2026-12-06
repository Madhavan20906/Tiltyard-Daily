/** A player's snoovatar as a small round chip; renders nothing when Reddit gave us no avatar. */
export function Snoo({ url, size = 18 }: { url?: string | undefined; size?: number }) {
  if (!url) return null;
  return (
    <img
      src={url}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      style={{
        width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0,
        verticalAlign: 'middle', background: 'rgba(255,236,200,0.12)',
        boxShadow: '0 0 0 1px rgba(201,151,63,0.35)',
      }}
    />
  );
}

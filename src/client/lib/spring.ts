export type Spring = {
  value: number;
  velocity: number;
  target: number;
  stiffness: number;
  damping: number;
  mass: number;
};

export function createSpring(
  target: number,
  opts: { stiffness?: number; damping?: number; mass?: number } = {},
): Spring {
  return {
    value: target,
    velocity: 0,
    target,
    stiffness: opts.stiffness ?? 260,
    damping: opts.damping ?? 22,
    mass: opts.mass ?? 1,
  };
}

export function tickSpring(s: Spring, dt: number): Spring {
  const force = -s.stiffness * (s.value - s.target);
  const dampingForce = -s.damping * s.velocity;
  const acceleration = (force + dampingForce) / s.mass;
  const velocity = s.velocity + acceleration * dt;
  const value = s.value + velocity * dt;
  return { ...s, value, velocity };
}

export function isSettled(s: Spring, threshold = 0.01): boolean {
  return Math.abs(s.value - s.target) < threshold && Math.abs(s.velocity) < threshold;
}

export function springLoop(
  callback: (dt: number) => boolean,
): { start: () => void; stop: () => void } {
  let raf = 0;
  let last = 0;

  function loop(now: number) {
    const dt = last ? Math.min((now - last) / 1000, 0.064) : 0.016;
    last = now;
    if (callback(dt)) {
      raf = requestAnimationFrame(loop);
    } else {
      raf = 0;
    }
  }

  return {
    start() {
      if (raf) return;
      last = 0;
      raf = requestAnimationFrame(loop);
    },
    stop() {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
  };
}

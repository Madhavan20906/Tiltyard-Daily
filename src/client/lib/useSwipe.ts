import { useEffect, useRef, useCallback } from 'react';
import type { Dir } from '../../shared/engine.ts';

type SwipeOptions = {
  onSwipe: (dir: Dir) => void;
  onUndo: () => void;
  onRestart: () => void;
  locked: boolean;
  onDrag?: (dx: number, dy: number) => void;
};

export function useSwipe({ onSwipe, onUndo, onRestart, locked, onDrag }: SwipeOptions) {
  const ref = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const mouse = useRef<{ x: number; y: number } | null>(null);
  const dragRef = useRef(onDrag);
  dragRef.current = onDrag;

  const fire = useCallback((dir: Dir) => {
    if (!locked) onSwipe(dir);
  }, [locked, onSwipe]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) touch.current = { x: t.clientX, y: t.clientY };
    };
    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t && touch.current) dragRef.current?.(t.clientX - touch.current.x, t.clientY - touch.current.y);
    };
    const onMouseMove = (e: MouseEvent) => {
      if (mouse.current) dragRef.current?.(e.clientX - mouse.current.x, e.clientY - mouse.current.y);
    };
    const onTouchEnd = (e: TouchEvent) => {
      dragRef.current?.(0, 0);
      if (!touch.current) return;
      const t = e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - touch.current.x;
      const dy = t.clientY - touch.current.y;
      touch.current = null;
      const ax = Math.abs(dx), ay = Math.abs(dy);
      if (Math.max(ax, ay) < 24) return;
      if (ax > ay) fire(dx > 0 ? 'R' : 'L');
      else fire(dy > 0 ? 'D' : 'U');
    };

    const onMouseDown = (e: MouseEvent) => {
      mouse.current = { x: e.clientX, y: e.clientY };
    };
    const onMouseUp = (e: MouseEvent) => {
      dragRef.current?.(0, 0);
      if (!mouse.current) return;
      const dx = e.clientX - mouse.current.x;
      const dy = e.clientY - mouse.current.y;
      mouse.current = null;
      const ax = Math.abs(dx), ay = Math.abs(dy);
      if (Math.max(ax, ay) < 24) return;
      if (ax > ay) fire(dx > 0 ? 'R' : 'L');
      else fire(dy > 0 ? 'D' : 'U');
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    const onTouchCancel = () => { touch.current = null; dragRef.current?.(0, 0); };
    el.addEventListener('touchcancel', onTouchCancel, { passive: true });
    el.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchCancel);
      el.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [fire]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      switch (e.key) {
        case 'ArrowUp':    case 'w': case 'W': fire('U'); break;
        case 'ArrowDown':  case 's': case 'S': fire('D'); break;
        case 'ArrowLeft':  case 'a': case 'A': fire('L'); break;
        case 'ArrowRight': case 'd': case 'D': fire('R'); break;
        case 'u': case 'U': onUndo(); break;
        case 'r': case 'R': onRestart(); break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fire, onUndo, onRestart]);

  return ref;
}

export function hapticTilt(): void {
  navigator.vibrate?.(5);
}

export function hapticClack(): void {
  navigator.vibrate?.(8);
}

export function hapticSink(): void {
  navigator.vibrate?.(10);
}

export function hapticFall(): void {
  navigator.vibrate?.([15, 40, 10, 40, 5]);
}

export function hapticWin(): void {
  navigator.vibrate?.([20, 30, 20]);
}

export function hapticUndo(): void {
  navigator.vibrate?.([5, 30, 5]);
}

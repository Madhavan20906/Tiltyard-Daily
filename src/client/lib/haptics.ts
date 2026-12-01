export function hapticSink(): void {
  navigator.vibrate?.(10);
}

export function hapticWin(): void {
  navigator.vibrate?.([20, 30, 20]);
}

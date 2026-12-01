const LS_KEY = 'ty_muted';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private unlocked = false;
  muted: boolean;

  constructor() {
    try {
      this.muted = localStorage.getItem(LS_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  unlock(): void {
    if (this.unlocked) return;
    try {
      this.ctx = new AudioContext();
      this.unlocked = true;
    } catch {
      // AudioContext not available
    }
  }

  setMuted(v: boolean): void {
    this.muted = v;
    try { localStorage.setItem(LS_KEY, v ? '1' : '0'); } catch { /* ignore */ }
  }

  private ac(): AudioContext | null {
    if (this.muted || !this.ctx) return null;
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  roll(dist: number): void {
    const ac = this.ac();
    if (!ac) return;
    const t = ac.currentTime;
    const dur = Math.min(0.04 + dist * 0.015, 0.18);
    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filt = ac.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 300 + dist * 80;
    filt.Q.value = 2;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(ac.destination);
    src.start(t);
  }

  clack(): void {
    const ac = this.ac();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    osc.frequency.value = 900;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  plop(): void {
    const ac = this.ac();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(120, t + 0.3);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.3);
  }

  fall(): void {
    const ac = this.ac();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    osc.frequency.setValueAtTime(200, t);
    osc.frequency.exponentialRampToValueAtTime(50, t + 0.4);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.4);
  }

  win(): void {
    const ac = this.ac();
    if (!ac) return;
    // 3-note marimba: C5, E5, G5
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const t = ac.currentTime + i * 0.12;
      const osc = ac.createOscillator();
      osc.frequency.value = freq;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  thunk(): void {
    const ac = this.ac();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    osc.frequency.value = 200;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.1, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.05);
  }
}

export const sound = new SoundEngine();

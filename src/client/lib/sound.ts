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

  private noise(ac: AudioContext, dur: number): AudioBufferSourceNode {
    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buf;
    return src;
  }

  roll(dist: number): void {
    const ac = this.ac();
    if (!ac) return;
    const t = ac.currentTime;
    const dur = Math.min(0.05 + dist * 0.018, 0.22);

    // Filtered noise — wooden rumble
    const src = this.noise(ac, dur);
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 280 + dist * 90;
    bp.Q.value = 3;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.1, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(bp).connect(gain).connect(ac.destination);
    src.start(t);

    // Body resonance — low sine for weight
    const osc = ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 140 + dist * 20;
    const g2 = ac.createGain();
    g2.gain.setValueAtTime(0.04, t);
    g2.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.7);
    osc.connect(g2).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  clack(): void {
    const ac = this.ac();
    if (!ac) return;
    const t = ac.currentTime;

    // Sharp noise burst — the crack
    const src = this.noise(ac, 0.04);
    const hp = ac.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const g1 = ac.createGain();
    g1.gain.setValueAtTime(0.14, t);
    g1.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    src.connect(hp).connect(g1).connect(ac.destination);
    src.start(t);

    // Two detuned oscillators — wood body
    for (const freq of [820, 920]) {
      const osc = ac.createOscillator();
      osc.frequency.value = freq;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      osc.connect(g).connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.06);
    }
  }

  plop(): void {
    const ac = this.ac();
    if (!ac) return;
    const t = ac.currentTime;

    // Pitch-sweeping sine — hollow cup resonance
    const osc = ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, t);
    osc.frequency.exponentialRampToValueAtTime(100, t + 0.3);
    const g1 = ac.createGain();
    g1.gain.setValueAtTime(0.28, t);
    g1.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(g1).connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.32);

    // Resonant thump at attack
    const osc2 = ac.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(220, t);
    osc2.frequency.exponentialRampToValueAtTime(80, t + 0.12);
    const g2 = ac.createGain();
    g2.gain.setValueAtTime(0.15, t);
    g2.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc2.connect(g2).connect(ac.destination);
    osc2.start(t);
    osc2.stop(t + 0.14);
  }

  fall(): void {
    const ac = this.ac();
    if (!ac) return;
    const t = ac.currentTime;

    // Descending pitch — tumbling away
    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.45);
    const g1 = ac.createGain();
    g1.gain.setValueAtTime(0.18, t);
    g1.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    osc.connect(g1).connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.46);

    // Rattle — rapid filtered noise bursts
    for (let i = 0; i < 4; i++) {
      const delay = i * 0.08;
      const src = this.noise(ac, 0.03);
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 600 - i * 100;
      bp.Q.value = 4;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.08 - i * 0.015, t + delay);
      g.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.025);
      src.connect(bp).connect(g).connect(ac.destination);
      src.start(t + delay);
    }
  }

  win(): void {
    const ac = this.ac();
    if (!ac) return;
    // Marimba arpeggio: C5 E5 G5 C6 E6
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      const t = ac.currentTime + i * 0.1;
      // Sine + detuned triangle for marimba warmth
      for (const [type, detune, vol] of [['sine', 0, 0.22], ['triangle', 3, 0.08]] as const) {
        const osc = ac.createOscillator();
        osc.type = type;
        osc.frequency.value = freq + detune;
        const g = ac.createGain();
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        osc.connect(g).connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.46);
      }
    });
  }

  thunk(): void {
    const ac = this.ac();
    if (!ac) return;
    const t = ac.currentTime;
    // Dull thud — low freq, very short
    const osc = ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 120;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    osc.connect(g).connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.045);
  }

  tilt(): void {
    const ac = this.ac();
    if (!ac) return;
    const t = ac.currentTime;
    // Subtle wooden creak — quiet filtered noise
    const src = this.noise(ac, 0.08);
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 400;
    bp.Q.value = 8;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.03, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    src.connect(bp).connect(g).connect(ac.destination);
    src.start(t);
  }
}

export const sound = new SoundEngine();

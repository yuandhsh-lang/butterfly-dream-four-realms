import { RealmId } from '../types';

/**
 * Procedural Chinese Pentatonic Soundscape Engine (Zero external copyrighted audio files)
 * - Traditional Gong-Shang-Jue-Zhi-Yu pentatonic tuning (宫商角徵羽)
 * - Physical plucked Guqin harmonics (for both ambient contemplation and live 7-string bridge interaction)
 * - Bronze Bianzhong chime bells (编钟) for lanterns, steles, and cinnabar seals
 * - Ethereal Xiao / cloud-wind pad per realm + Shift wingbeat resonance harmonic swell
 */
export class ChineseSoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private droneOscA: OscillatorNode | null = null;
  private droneOscB: OscillatorNode | null = null;
  private resonanceGain: GainNode | null = null;
  private resonanceOsc: OscillatorNode | null = null;
  private muted = false;
  private unlocked = false;
  private currentRealm: RealmId = 'starsea';
  private ambientTimer = 0;

  // Traditional D-major / C-major pentatonic frequencies (宫 C, 商 D, 角 E, 徵 G, 羽 A)
  private readonly guqin7Strings = [
    196.0,  // 1弦 徵 G3
    220.0,  // 2弦 羽 A3
    261.63, // 3弦 宫 C4
    293.66, // 4弦 商 D4
    329.63, // 5弦 角 E4
    392.0,  // 6弦 高徵 G4
    440.0,  // 7弦 高羽 A4
  ];

  private readonly pentatonicPools: Record<RealmId, number[]> = {
    starsea: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33], // 雅正清越
    inkcloud: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25], // 商调古琴松风
    crystal: [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25], // 清澈风铃玉磬
    taiji: [196.0, 220.0, 261.63, 293.66, 392.0, 440.0, 523.25],     // 浑厚宫商钟磬
  };

  public unlock(): void {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.42;
      this.masterGain.connect(this.ctx.destination);

      // Gentle Xiao-flute / temple-wind harmonic drone
      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.value = 0.05;
      const droneFilter = this.ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 460;
      this.droneGain.connect(droneFilter);
      droneFilter.connect(this.masterGain);

      this.droneOscA = this.ctx.createOscillator();
      this.droneOscB = this.ctx.createOscillator();
      this.droneOscA.type = 'sine';
      this.droneOscB.type = 'triangle';
      this.droneOscA.frequency.value = 130.81;
      this.droneOscB.frequency.value = 196.0;
      this.droneOscA.connect(this.droneGain);
      this.droneOscB.connect(this.droneGain);
      this.droneOscA.start();
      this.droneOscB.start();

      // Continuous resonance hum modulated by Shift charge
      this.resonanceGain = this.ctx.createGain();
      this.resonanceGain.gain.value = 0.0;
      this.resonanceOsc = this.ctx.createOscillator();
      this.resonanceOsc.type = 'sine';
      this.resonanceOsc.frequency.value = 261.63;
      this.resonanceOsc.connect(this.resonanceGain);
      this.resonanceGain.connect(this.masterGain);
      this.resonanceOsc.start();

      this.unlocked = true;
      this.setRealm(this.currentRealm);
    } catch {
      // Browser audio unavailable
    }
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.42, this.ctx.currentTime, 0.12);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setRealm(realm: RealmId): void {
    this.currentRealm = realm;
    if (!this.ctx || !this.droneOscA || !this.droneOscB) return;
    const t = this.ctx.currentTime;
    const roots: Record<RealmId, [number, number]> = {
      starsea: [130.81, 196.0],  // C3 + G3
      inkcloud: [110.0, 164.81], // A2 + E3
      crystal: [146.83, 220.0],  // D3 + A3
      taiji: [98.0, 146.83],     // G2 + D3
    };
    const [rA, rB] = roots[realm];
    this.droneOscA.frequency.setTargetAtTime(rA, t, 1.2);
    this.droneOscB.frequency.setTargetAtTime(rB, t, 1.2);
  }

  /** Pluck one of the 7 real Guqin strings on the InkCloud Bridge (0..6) */
  public pluckGuqinString(stringIndex: number, velocity = 0.85): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const idx = Math.max(0, Math.min(6, stringIndex));
    const freq = this.guqin7Strings[idx];
    this.synthesizeGuqin(freq, velocity, 3.6);
  }

  /** Play a resonant Chinese Guqin harmonic note */
  public synthesizeGuqin(freq: number, gainPeak = 0.28, decaySec = 3.2): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    // Subtle traditional guqin pitch slide (吟猱)
    osc1.frequency.setValueAtTime(freq * 0.992, now);
    osc1.frequency.exponentialRampToValueAtTime(freq, now + 0.08);
    osc2.frequency.setValueAtTime(freq * 2.0, now);

    const bodyFilter = this.ctx.createBiquadFilter();
    bodyFilter.type = 'lowpass';
    bodyFilter.frequency.setValueAtTime(freq * 4.5, now);
    bodyFilter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.4), now + decaySec * 0.6);
    bodyFilter.Q.value = 1.6;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainPeak * 0.42, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + decaySec);

    osc1.connect(bodyFilter);
    osc2.connect(bodyFilter);
    bodyFilter.connect(env);
    env.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + decaySec + 0.05);
    osc2.stop(now + decaySec + 0.05);
  }

  /** Play Imperial Bronze Chime Bell (编钟) or Jade Wind-Chime */
  public playBianzhongBell(degree = 0, bright = false): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const pool = this.pentatonicPools[this.currentRealm];
    const baseFreq = pool[Math.abs(degree) % pool.length] * (bright ? 2.0 : 1.0);
    const now = this.ctx.currentTime;
    const dur = bright ? 2.6 : 4.2;

    const partials = bright ? [1.0, 2.756, 5.404] : [1.0, 2.01, 2.98, 4.12];
    const weights = bright ? [0.22, 0.09, 0.04] : [0.26, 0.11, 0.06, 0.03];

    partials.forEach((ratio, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * ratio, now);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(weights[i], now + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur / (1 + i * 0.55));
      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    });
  }

  /** Cinnabar seal stamp grand chord */
  public playSealChord(): void {
    this.playBianzhongBell(0, false);
    setTimeout(() => this.playBianzhongBell(2, true), 140);
    setTimeout(() => this.playBianzhongBell(4, true), 290);
  }

  /** Deep ethereal Kunpeng / Sky-Leviathan breaching call (low Xiao whale-swell + distant golden temple chimes) */
  public playKunpengCall(realm: RealmId): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const baseFreq = realm === 'taiji' ? 82.41 : realm === 'crystal' ? 110.0 : realm === 'inkcloud' ? 98.0 : 87.31;

    // Deep resonant celestial whale/xiao swell
    const osc = this.ctx.createOscillator();
    const oscHarm = this.ctx.createOscillator();
    osc.type = 'sine';
    oscHarm.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * 0.92, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 1.4);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.88, now + 4.4);
    oscHarm.frequency.setValueAtTime(baseFreq * 2.0, now);
    oscHarm.frequency.exponentialRampToValueAtTime(baseFreq * 2.36, now + 1.4);
    oscHarm.frequency.exponentialRampToValueAtTime(baseFreq * 1.76, now + 4.4);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.exponentialRampToValueAtTime(620, now + 1.5);
    filter.frequency.exponentialRampToValueAtTime(190, now + 4.5);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.24, now + 1.1);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 4.6);

    osc.connect(filter);
    oscHarm.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    oscHarm.start(now);
    osc.stop(now + 4.7);
    oscHarm.stop(now + 4.7);

    // Shimmering high-altitude pentatonic temple chime echo
    setTimeout(() => this.playBianzhongBell(4, true), 520);
    setTimeout(() => this.playBianzhongBell(2, true), 1180);
  }

  /** Gate open ceremonial cascade */
  public playGateOpenFanfare(): void {
    [0, 1, 2, 3, 4].forEach((deg, idx) => {
      setTimeout(() => this.playBianzhongBell(deg, idx >= 2), idx * 130);
    });
  }

  public update(dt: number, resonance01: number): void {
    if (!this.ctx || !this.unlocked || this.muted) return;

    // Continuous harmonic resonance swell while charging gate
    if (this.resonanceGain && this.resonanceOsc) {
      const targetGain = resonance01 > 0.02 ? 0.02 + resonance01 * 0.16 : 0.0;
      const targetFreq = 261.63 + resonance01 * 261.63; // C4 -> C5 octave ascent
      this.resonanceGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.08);
      this.resonanceOsc.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.08);
    }

    // Sparse poetic pentatonic improvisational plucks every 3.5-6.5s
    this.ambientTimer -= dt;
    if (this.ambientTimer <= 0) {
      this.ambientTimer = 3.2 + Math.random() * 3.6;
      const pool = this.pentatonicPools[this.currentRealm];
      const freq = pool[Math.floor(Math.random() * pool.length)];
      if (this.currentRealm === 'crystal') {
        this.playBianzhongBell(Math.floor(Math.random() * pool.length), true);
      } else {
        this.synthesizeGuqin(freq, 0.18, 3.8);
      }
    }
  }
}

import type { VoiceMode } from '../types';

export type BeatListener = (step16: number, isQuarterBeat: boolean) => void;

const SCALE_SEMITONES = [0, 2, 4, 7, 9, 12, 14, 16]; // C major pentatonic + high extensions

export function noteIndexToFreq(noteIdx: number, baseMidi = 60, pitchFactor = 1): number {
  const clamped = Math.max(0, Math.min(SCALE_SEMITONES.length - 1, noteIdx));
  const midi = baseMidi + SCALE_SEMITONES[clamped];
  return 440 * Math.pow(2, (midi - 69) / 12) * pitchFactor;
}

class CatAudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private volume = 0.7;

  // Sequencer / BGM loop state
  private timerId: number | null = null;
  private nextNoteTime = 0;
  private currentStep = 0;
  private bpm = 128;
  private bgmEnabled = false;
  private feverMode = false;
  private pitchFactor = 1.0;
  private listeners = new Set<BeatListener>();
  private lastQuarterBeatAt = 0;

  // Custom sequencer override (used by Bongo DJ mode)
  private customStepCallback: ((step16: number, time: number) => void) | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();

        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 18;
        comp.ratio.value = 6;
        comp.attack.value = 0.003;
        comp.release.value = 0.15;

        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : this.volume;

        // Route master -> compressor -> destination (acyclic)
        this.master.connect(comp);
        comp.connect(this.ctx.destination);

        this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 1.0;
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  unlock(): void {
    this.ensureContext();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.master && this.ctx && !this.muted) {
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  setCatPitchFactor(factor: number): void {
    this.pitchFactor = factor;
  }

  setFeverMode(active: boolean): void {
    this.feverMode = active;
    if (!this.customStepCallback) {
      this.bpm = active ? 144 : 128;
    }
  }

  setBpm(bpm: number): void {
    this.bpm = Math.max(60, Math.min(200, bpm));
  }

  getBpm(): number {
    return this.bpm;
  }

  /** Returns normalized distance [0..1] to nearest quarter-beat (0 = dead on beat!) */
  getBeatAccuracy(): number {
    const beatDurMs = (60 / this.bpm) * 1000;
    const elapsed = performance.now() - this.lastQuarterBeatAt;
    const phase = (elapsed % beatDurMs) / beatDurMs;
    const dist = Math.min(phase, 1 - phase) * 2; // 0 = perfect, 1 = off-beat
    return dist;
  }

  isOnBeat(tolerance = 0.42): boolean {
    return this.getBeatAccuracy() <= tolerance;
  }

  onBeat(fn: BeatListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  startBgm(bpm = 128): void {
    this.customStepCallback = null;
    this.bpm = bpm;
    this.bgmEnabled = true;
    this.ensureSchedulerRunning();
  }

  startCustomSequencer(bpm: number, cb: (step16: number, time: number) => void): void {
    this.customStepCallback = cb;
    this.bpm = bpm;
    this.bgmEnabled = true;
    this.currentStep = 0;
    this.ensureSchedulerRunning();
  }

  stopSequencer(): void {
    this.bgmEnabled = false;
    this.customStepCallback = null;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private ensureSchedulerRunning(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.timerId !== null) return;
    this.nextNoteTime = ctx.currentTime + 0.04;
    this.lastQuarterBeatAt = performance.now();
    this.timerId = window.setInterval(() => this.schedulerTick(), 25);
  }

  private schedulerTick(): void {
    if (!this.bgmEnabled || !this.ctx) return;
    const lookahead = 0.1;
    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      const step = this.currentStep % 16;
      const time = this.nextNoteTime;

      if (this.customStepCallback) {
        this.customStepCallback(step, time);
      } else {
        this.scheduleHakimiGrooveStep(step, time);
      }

      const isQuarter = step % 4 === 0;
      if (isQuarter) {
        const delayMs = Math.max(0, (time - this.ctx.currentTime) * 1000);
        window.setTimeout(() => {
          this.lastQuarterBeatAt = performance.now();
        }, delayMs);
      }

      const delayMs = Math.max(0, (time - this.ctx.currentTime) * 1000);
      window.setTimeout(() => {
        this.listeners.forEach((fn) => fn(step, isQuarter));
      }, delayMs);

      const secondsPer16th = 60 / this.bpm / 4;
      this.nextNoteTime += secondsPer16th;
      this.currentStep = (this.currentStep + 1) % 16;
    }
  }

  private scheduleHakimiGrooveStep(step: number, time: number): void {
    // Punchy 4-on-the-floor Hakimi groove
    if (step % 4 === 0) this.playKick(time, 0.52);
    if (step === 4 || step === 12) this.playSnare(time, 0.32);
    if (step % 2 === 1) this.playHihat(time, 0.14);

    // Bouncy octave bassline (F-G-Em-Am vibe!)
    const bassNotes = [41, -1, 53, -1, 43, -1, 55, -1, 40, -1, 52, -1, 45, 45, 57, -1];
    const bMidi = bassNotes[step];
    if (bMidi > 0) {
      const freq = 440 * Math.pow(2, (bMidi - 69) / 12);
      this.playBass(freq, 0.14, time, 0.22);
    }

    // Iconic Hakimi chant melody pattern!
    const leadPattern = this.feverMode
      ? [5, -1, 4, 5, 7, -1, 5, 4, 3, -1, 4, 5, 4, -1, 2, 0]
      : [4, -1, 4, -1, 5, -1, 4, 2, -1, 0, 2, -1, 4, -1, -1, -1];
    const note = leadPattern[step];
    if (note >= 0) {
      const freq = noteIndexToFreq(note, this.feverMode ? 72 : 65, this.pitchFactor);
      this.playMeow(freq, 0.16, this.feverMode ? 'chip' : 'meow', time, 0.18);
    }
  }

  playMeow(
    freq = 520,
    duration = 0.24,
    mode: VoiceMode = 'meow',
    when?: number,
    gainLevel = 0.34
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.master || this.muted) return;
    const t = when ?? ctx.currentTime;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(gainLevel, t + 0.025);
    env.gain.exponentialRampToValueAtTime(gainLevel * 0.72, t + duration * 0.65);
    env.gain.exponentialRampToValueAtTime(0.001, t + duration);
    env.connect(this.master);

    if (mode === 'chip') {
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq * 0.88, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + duration * 0.3);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.96, t + duration);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3200, t);
      osc.connect(lp);
      lp.connect(env);
      osc.start(t);
      osc.stop(t + duration + 0.02);
      return;
    }

    // Formant vocal synthesis ("M -> E -> O -> W")
    const osc1 = ctx.createOscillator();
    osc1.type = mode === 'robot' ? 'sawtooth' : 'sawtooth';
    const osc2 = ctx.createOscillator();
    osc2.type = mode === 'choir' ? 'sawtooth' : 'triangle';

    // Pitch contour: slides up into meow peak then tapers down
    osc1.frequency.setValueAtTime(freq * 0.82, t);
    osc1.frequency.exponentialRampToValueAtTime(freq * 1.16, t + duration * 0.32);
    osc1.frequency.exponentialRampToValueAtTime(freq * 0.9, t + duration);

    const detuneRatio = mode === 'choir' ? 1.008 : mode === 'robot' ? 1.5 : 0.996;
    osc2.frequency.setValueAtTime(freq * 0.82 * detuneRatio, t);
    osc2.frequency.exponentialRampToValueAtTime(freq * 1.16 * detuneRatio, t + duration * 0.32);
    osc2.frequency.exponentialRampToValueAtTime(freq * 0.9 * detuneRatio, t + duration);

    // Subtle vibrato LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = mode === 'robot' ? 28 : 6.2;
    lfoGain.gain.value = freq * (mode === 'robot' ? 0.06 : 0.018);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);

    // Dual vowel formant filters
    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.Q.value = 4.5;
    f1.frequency.setValueAtTime(480, t);
    f1.frequency.exponentialRampToValueAtTime(980, t + duration * 0.35);
    f1.frequency.exponentialRampToValueAtTime(540, t + duration);

    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.Q.value = 5.5;
    f2.frequency.setValueAtTime(1150, t);
    f2.frequency.exponentialRampToValueAtTime(2350, t + duration * 0.32);
    f2.frequency.exponentialRampToValueAtTime(1250, t + duration);

    osc1.connect(f1);
    osc2.connect(f1);
    osc1.connect(f2);
    f1.connect(env);
    f2.connect(env);

    osc1.start(t);
    osc2.start(t);
    lfo.start(t);
    osc1.stop(t + duration + 0.02);
    osc2.stop(t + duration + 0.02);
    lfo.stop(t + duration + 0.02);
  }

  playBass(freq: number, duration = 0.16, when?: number, gainLevel = 0.28): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.master || this.muted) return;
    const t = when ?? ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, t);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(900, t);
    lp.frequency.exponentialRampToValueAtTime(220, t + duration);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(gainLevel, t + 0.01);
    env.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(lp);
    sub.connect(lp);
    lp.connect(env);
    env.connect(this.master);

    osc.start(t);
    sub.start(t);
    osc.stop(t + duration + 0.02);
    sub.stop(t + duration + 0.02);
  }

  playKick(when?: number, gainLevel = 0.65): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.master || this.muted) return;
    const t = when ?? ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(155, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);

    const env = ctx.createGain();
    env.gain.setValueAtTime(gainLevel, t);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

    osc.connect(env);
    env.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  playSnare(when?: number, gainLevel = 0.36): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.master || !this.noiseBuffer || this.muted) return;
    const t = when ?? ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1200, t);

    const env = ctx.createGain();
    env.gain.setValueAtTime(gainLevel, t);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.13);

    src.connect(hp);
    hp.connect(env);
    env.connect(this.master);
    src.start(t);
    src.stop(t + 0.15);

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(210, t);
    body.frequency.exponentialRampToValueAtTime(95, t + 0.08);
    const bodyEnv = ctx.createGain();
    bodyEnv.gain.setValueAtTime(gainLevel * 0.6, t);
    bodyEnv.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    body.connect(bodyEnv);
    bodyEnv.connect(this.master);
    body.start(t);
    body.stop(t + 0.1);
  }

  playHihat(when?: number, gainLevel = 0.18): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.master || !this.noiseBuffer || this.muted) return;
    const t = when ?? ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6500, t);

    const env = ctx.createGain();
    env.gain.setValueAtTime(gainLevel, t);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.045);

    src.connect(hp);
    hp.connect(env);
    env.connect(this.master);
    src.start(t);
    src.stop(t + 0.055);
  }

  /** Classic aggressive Hakimi "哈——！！" hiss blast */
  playHa(when?: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.master || !this.noiseBuffer || this.muted) return;
    const t = when ?? ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.8;
    bp.frequency.setValueAtTime(2800, t);
    bp.frequency.exponentialRampToValueAtTime(950, t + 0.22);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.01, t);
    env.gain.linearRampToValueAtTime(0.45, t + 0.015);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

    src.connect(bp);
    bp.connect(env);
    env.connect(this.master);
    src.start(t);
    src.stop(t + 0.26);

    // Sharp punch underneath
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340 * this.pitchFactor, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.12);
    const oEnv = ctx.createGain();
    oEnv.gain.setValueAtTime(0.22, t);
    oEnv.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(oEnv);
    oEnv.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  /** Bouncy two-syllable "曼波~!" vocal synth */
  playMambo(when?: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.master || this.muted) return;
    const t = when ?? ctx.currentTime;
    this.playMeow(493.88 * this.pitchFactor, 0.11, 'meow', t, 0.28);
    this.playMeow(659.25 * this.pitchFactor, 0.2, 'meow', t + 0.1, 0.34);
  }

  playBonk(when?: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.master || this.muted) return;
    const t = when ?? ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(310, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.08);
    osc.frequency.exponentialRampToValueAtTime(185, t + 0.14);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.42, t);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

    osc.connect(env);
    env.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  playMerge(tier: number): void {
    const freq = noteIndexToFreq(tier % 8, 60 + Math.floor(tier / 4) * 5, this.pitchFactor);
    this.playMeow(freq, 0.18, 'meow', undefined, 0.3);
    this.playBonk();
  }

  playFishPickup(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.master || this.muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, t);
    osc.frequency.setValueAtTime(1318.5, t + 0.045);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.18, t);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(env);
    env.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  playLevelUp(): void {
    const notes = [0, 2, 4, 5, 7];
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    notes.forEach((n, idx) => {
      this.playMeow(noteIndexToFreq(n, 64, this.pitchFactor), 0.15, 'chip', t + idx * 0.065, 0.24);
    });
  }

  playFeverStart(): void {
    this.playMambo();
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime + 0.18;
    [4, 5, 7].forEach((n, idx) => {
      this.playMeow(noteIndexToFreq(n, 67, this.pitchFactor), 0.18, 'meow', t + idx * 0.08, 0.3);
    });
  }

  playUiPop(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.master || this.muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(760, t + 0.05);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.14, t);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(env);
    env.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.07);
  }
}

export const catAudio = new CatAudioEngine();

// Procedural Retro Arcade Diner Synth using Web Audio API
// Zero external audio dependencies so deployment never suffers broken sound URLs.

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicSource: AudioBufferSourceNode | null = null;
  private musicGain: GainNode | null = null;
  private masterVolume = 0.7;
  private muted = false;
  private musicVolume = 0.18;
  private musicMuted = false;

  public configure(
    volume: number,
    muted: boolean,
    musicVolume = this.musicVolume,
    musicMuted = this.musicMuted,
  ): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    this.muted = muted;
    this.musicVolume = Math.max(0, Math.min(1, musicVolume));
    this.musicMuted = musicMuted;

    if (this.ctx) {
      if (this.musicGain) {
        this.musicGain.gain.setTargetAtTime(
          this.musicMuted ? 0 : this.musicVolume,
          this.ctx.currentTime,
          0.08,
        );
      }
      if (!this.musicMuted && this.musicVolume > 0.001 && !this.musicSource) this.startMusic();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public startMusic(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.musicMuted || this.musicVolume <= 0.001 || this.musicSource) return;

    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = this.createMusicLoop(ctx);
    source.loop = true;
    gain.gain.setValueAtTime(this.musicVolume, ctx.currentTime);
    source.connect(gain);
    gain.connect(ctx.destination);
    source.start();

    this.musicSource = source;
    this.musicGain = gain;
  }

  private createMusicLoop(ctx: AudioContext): AudioBuffer {
    const bpm = 100;
    const beat = 60 / bpm;
    const bar = beat * 4;
    const barCount = 4;
    const duration = bar * barCount;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    const sampleRate = ctx.sampleRate;
    const chords = [
      { notes: [57, 60, 64], bass: 45, melody: [69, 72, 76, 72, 69, 67, 64, 67] },
      { notes: [53, 57, 60], bass: 41, melody: [69, 72, 77, 72, 69, 65, 64, 65] },
      { notes: [48, 52, 55], bass: 36, melody: [67, 72, 76, 72, 67, 64, 62, 64] },
      { notes: [55, 59, 62], bass: 43, melody: [67, 71, 74, 71, 67, 64, 62, 64] },
    ];
    const midiToHz = (note: number) => 440 * 2 ** ((note - 69) / 12);

    const addNote = (midi: number, startSec: number, lengthSec: number, volume: number) => {
      const start = Math.floor(startSec * sampleRate);
      const length = Math.min(Math.floor(lengthSec * sampleRate), samples.length - start);
      const frequency = midiToHz(midi);
      const attackSamples = Math.max(1, Math.floor(sampleRate * 0.012));
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const attack = Math.min(1, i / attackSamples);
        const decay = Math.exp((-3.4 * t) / lengthSec);
        const phase = 2 * Math.PI * frequency * t;
        const tone = Math.sin(phase) * 0.72 + Math.sin(phase * 2) * 0.2 + Math.sin(phase * 3) * 0.08;
        samples[start + i] += tone * attack * decay * volume;
      }
    };

    chords.forEach((chord, barIndex) => {
      const barStart = barIndex * bar;
      addNote(chord.bass, barStart, beat * 1.7, 0.28);
      addNote(chord.bass, barStart + beat * 2, beat * 1.5, 0.2);

      const arp = [0, 2, 1, 2, 0, 2, 1, 2];
      arp.forEach((noteIndex, step) => {
        addNote(chord.notes[noteIndex] + 12, barStart + step * beat / 2, beat * 0.36, 0.12);
      });

      chord.melody.forEach((note, step) => {
        if (step % 2 === 0 || step === 7) {
          addNote(note, barStart + step * beat / 2, beat * 0.42, 0.1);
        }
      });
    });

    return buffer;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    gainPeak: number,
    delaySec = 0,
  ): void {
    if (this.muted || this.masterVolume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + durationSec);
    }

    const scaledPeak = gainPeak * this.masterVolume;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(scaledPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playClick(): void {
    this.playTone(520, 680, 0.055, 'triangle', 0.14);
  }

  public playBrew(): void {
    this.playTone(392, 523.25, 0.12, 'triangle', 0.18, 0);
    this.playTone(523.25, 659.25, 0.14, 'triangle', 0.18, 0.09);
    this.playTone(659.25, 783.99, 0.18, 'sine', 0.2, 0.18);
  }

  public playShoot(): void {
    this.playTone(620, 260, 0.06, 'square', 0.055);
  }

  public playHit(): void {
    this.playTone(210, 95, 0.055, 'sawtooth', 0.065);
  }

  public playKill(): void {
    this.playTone(340, 580, 0.08, 'triangle', 0.09);
  }

  public playPickup(): void {
    this.playTone(760, 1080, 0.06, 'sine', 0.075);
  }

  public playDash(): void {
    this.playTone(280, 620, 0.11, 'sine', 0.14);
  }

  public playDamage(): void {
    this.playTone(170, 72, 0.18, 'sawtooth', 0.2);
  }

  public playLevelUp(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.14, 'triangle', 0.18, idx * 0.075);
    });
  }

  public playQteKey(stepIndex: number): void {
    const pitch = 520 + stepIndex * 160;
    this.playTone(pitch, pitch * 1.15, 0.08, 'triangle', 0.22);
  }

  public playQteSuccess(): void {
    this.playTone(220, 90, 0.35, 'sawtooth', 0.24, 0);
    this.playTone(523.25, 1046.5, 0.28, 'triangle', 0.22, 0.05);
    this.playTone(783.99, 1567.98, 0.3, 'sine', 0.18, 0.12);
  }

  public playQteFail(): void {
    this.playTone(260, 140, 0.22, 'sawtooth', 0.16);
  }

  public playVictory(): void {
    const melody = [523.25, 659.25, 783.99, 659.25, 1046.5];
    melody.forEach((n, idx) => {
      this.playTone(n, n, 0.18, 'triangle', 0.2, idx * 0.1);
    });
  }

  public playGameOver(): void {
    const melody = [392, 349.23, 311.13, 261.63];
    melody.forEach((n, idx) => {
      this.playTone(n, n * 0.94, 0.22, 'sawtooth', 0.16, idx * 0.13);
    });
  }
}

export const soundEngine = new SoundEngine();

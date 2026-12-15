// Procedural Retro Arcade Diner Synth using Web Audio API
// Zero external audio dependencies so deployment never suffers broken sound URLs.

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterVolume = 0.7;
  private muted = false;

  public configure(volume: number, muted: boolean): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    this.muted = muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || this.masterVolume <= 0.001) return null;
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

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    gainPeak: number,
    delaySec = 0,
  ): void {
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

import type { SimEvent, WeaponTier } from '../sim/types';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastShotMs = 0;
  private lastBarrelMs = 0;
  private lastGateMs = 0;
  private lastEnemyHitMs = 0;

  setMuted(m: boolean): void {
    this.muted = m;
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    if (this.muted) return;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
  ): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playShot(tier: WeaponTier): void {
    const now = performance.now();
    // Rate cap to ~18 Hz so 100 soldiers never clip audio
    if (now - this.lastShotMs < 55) return;
    this.lastShotMs = now;
    if (tier === 5) {
      this.playTone(920, 260, 0.085, 'sawtooth', 0.055);
    } else if (tier === 6) {
      this.playTone(190, 58, 0.14, 'triangle', 0.1);
    } else if (tier === 3) {
      this.playTone(300, 90, 0.075, 'square', 0.05);
    } else if (tier === 4) {
      this.playTone(540, 170, 0.04, 'sawtooth', 0.04);
    } else {
      this.playTone(430 + tier * 40, 140, 0.05, 'triangle', 0.045);
    }
  }

  processEvents(events: SimEvent[]): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = performance.now();

    for (const ev of events) {
      switch (ev.kind) {
        case 'shot':
          this.playShot(ev.tier);
          break;
        case 'barrel_hit':
          if (now - this.lastBarrelMs > 60) {
            this.lastBarrelMs = now;
            this.playTone(210, 110, 0.045, 'square', 0.035);
          }
          break;
        case 'barrel_break':
          this.playTone(280, 95, 0.12, 'sawtooth', 0.09);
          this.playTone(520, 780, 0.14, 'triangle', 0.08, 0.03);
          break;
        case 'gate_hit':
          if (now - this.lastGateMs > 55) {
            this.lastGateMs = now;
            const pitch = ev.positive ? 560 + Math.min(350, ev.value * 8) : 300 + Math.max(0, ev.value + 50) * 5;
            this.playTone(pitch, pitch * 1.12, 0.05, 'sine', 0.04);
          }
          break;
        case 'gate_flip':
          this.playTone(480, 720, 0.12, 'triangle', 0.11);
          this.playTone(720, 1080, 0.18, 'triangle', 0.09, 0.06);
          break;
        case 'gate_trigger':
          if (ev.positive) {
            this.playTone(523, 659, 0.12, 'triangle', 0.1);
            this.playTone(659, 1046, 0.18, 'triangle', 0.08, 0.06);
          } else {
            this.playTone(220, 95, 0.24, 'sawtooth', 0.11);
          }
          break;
        case 'enemy_hit':
          if (now - this.lastEnemyHitMs > 75) {
            this.lastEnemyHitMs = now;
            this.playTone(170, 80, 0.04, 'triangle', 0.03);
          }
          break;
        case 'explosion':
          this.playTone(150, 36, 0.34, 'sawtooth', 0.15 * Math.min(1.2, ev.intensity));
          this.playTone(95, 30, 0.4, 'sine', 0.16 * Math.min(1.2, ev.intensity));
          break;
        case 'weapon_upgrade':
          this.playTone(440, 554, 0.12, 'triangle', 0.1);
          this.playTone(554, 659, 0.14, 'triangle', 0.1, 0.07);
          this.playTone(659, 880, 0.22, 'triangle', 0.12, 0.14);
          break;
        case 'boss_spawn':
          this.playTone(130, 110, 0.55, 'sawtooth', 0.14);
          this.playTone(98, 82, 0.7, 'sawtooth', 0.12, 0.18);
          break;
        case 'boss_impact':
          this.playTone(115, 34, 0.28, 'sawtooth', 0.14);
          break;
        case 'overdrive':
          this.playTone(330, 660, 0.18, 'sawtooth', 0.1);
          this.playTone(660, 1320, 0.24, 'triangle', 0.09, 0.08);
          break;
        case 'victory':
          this.playTone(523, 523, 0.15, 'triangle', 0.12);
          this.playTone(659, 659, 0.15, 'triangle', 0.12, 0.12);
          this.playTone(784, 784, 0.15, 'triangle', 0.12, 0.24);
          this.playTone(1046, 1046, 0.35, 'triangle', 0.14, 0.36);
          break;
        case 'defeat':
          this.playTone(260, 210, 0.22, 'sawtooth', 0.11);
          this.playTone(210, 120, 0.42, 'sawtooth', 0.12, 0.2);
          break;
      }
    }
  }
}

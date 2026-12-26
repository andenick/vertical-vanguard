import type { SimEvent, WeaponTier } from '../sim/types';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private output?: GainNode;
  private limiter?: DynamicsCompressorNode;
  private report?: AudioBuffer;
  private debris?: AudioBuffer;
  private detonation?: AudioBuffer;
  private lastUpgradeMs = -Infinity;
  private lastBlastMs = -Infinity;
  private lastBreakMs = -Infinity;
  private lastLossMs = -Infinity;
  private lastShotMs = 0;
  private lastBarrelMs = 0;
  private lastGateMs = 0;
  private lastEnemyHitMs = 0;

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.output && this.ctx) {
      this.output.gain.setTargetAtTime(m ? 0 : .85, this.ctx.currentTime, .008);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    if (this.muted) return;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = this.ctx = new AudioCtx();
        // One shared output keeps stacked volleys and blast chains below the ceiling.
        this.limiter = ctx.createDynamicsCompressor();
        this.limiter.threshold.value = -14;
        this.limiter.knee.value = 5;
        this.limiter.ratio.value = 10;
        this.limiter.attack.value = .003;
        this.limiter.release.value = .12;
        this.output = ctx.createGain();
        this.output.gain.value = .85;
        this.limiter.connect(this.output);
        this.output.connect(ctx.destination);
        this.report = this.makeTransient(ctx, .065, .8);
        this.debris = this.makeTransient(ctx, .29, .16);
        this.detonation = this.makeDetonation(ctx);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  // Bake short noise envelopes once, avoiding per-round filters or sample downloads.
  private makeTransient(ctx: AudioContext, seconds: number, brightness: number): AudioBuffer {
    const buffer = ctx.createBuffer(1, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    const alpha = 1 - Math.pow(1 - brightness, 44100 / ctx.sampleRate);
    let value = 0;
    for (let i = 0; i < data.length; i++) {
      value += (2 * Math.random() - 1 - value) * alpha;
      const attack = Math.min(1, i / (ctx.sampleRate * .0015));
      data[i] = value * attack * (1 - i / data.length) ** 3;
    }
    return buffer;
  }

  // A short crack opens into a lower, rougher pressure wave. Bake the
  // terrain reflections into the same source so a volley needs no delay graph.
  private makeDetonation(ctx: AudioContext): AudioBuffer {
    const buffer = ctx.createBuffer(1, Math.ceil(.51 * ctx.sampleRate), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    const alpha = 1 - Math.exp(-2 * Math.PI * 620 / ctx.sampleRate);
    const echo = Math.round(.084 * ctx.sampleRate);
    let low = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      const white = Math.random() * 2 - 1;
      low += (white - low) * alpha;
      const crack = (white - low) * .72 * Math.exp(-t * 54);
      const roar = low * 2.4 * Math.exp(-t * 9);
      const reflections = i > echo ? data[i - echo] * .27 : 0;
      const envelope = Math.min(1, t * 1150, (.51 - t) * 55);
      data[i] = Math.tanh(crack + roar + reflections) * envelope;
    }
    return buffer;
  }

  private noise(buffer: AudioBuffer | undefined, pitch: number, volume: number, delay = 0): void {
    if (!buffer || !this.ctx || !this.limiter) return;
    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    source.buffer = buffer;
    source.playbackRate.value = pitch * (.96 + Math.random() * .08);
    source.connect(gain);
    gain.connect(this.limiter);
    source.start(this.ctx.currentTime + delay);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
  ): void {
    if (this.muted || !this.limiter || !this.ctx || this.ctx.state !== 'running') return;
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
    gain.connect(this.limiter);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playShot(tier: WeaponTier, count: number, now: number): void {
    // Rate cap to ~18 Hz so 100 soldiers never clip audio
    if (now - this.lastShotMs < 55) return;
    this.lastShotMs = now;
    const weight = Math.min(1, .55 + Math.sqrt(count) * .09);
    const pitch = tier === 6 ? .48 : tier === 3 ? .65 : tier === 4 ? 1.18 : tier === 5 ? 1.7 : .94;
    this.noise(this.report, pitch, weight * (tier === 5 ? .05 : .125));
    if (tier === 5) {
      this.playTone(920, 260, 0.085, 'sawtooth', 0.055);
    } else if (tier === 6) {
      this.playTone(190, 58, 0.14, 'triangle', 0.1);
    } else if (tier === 3) {
      this.playTone(300, 90, 0.075, 'square', 0.05);
    } else if (tier === 4) {
      this.playTone(380, 90, 0.069, 'triangle', 0.095);
    } else {
      this.playTone(430 + tier * 40, 140, 0.05, 'triangle', 0.045);
    }
  }

  processEvents(events: SimEvent[]): void {
    if (this.muted || !this.limiter || !this.ctx || this.ctx.state !== 'running') return;
    const now = performance.now();

    let blast = 0;
    let detonations = 0;
    for (const ev of events) {
      switch (ev.kind) {
        case 'shot':
          this.playShot(ev.tier, ev.count, now);
          break;
        case 'barrel_hit':
          if (now - this.lastBarrelMs > 60) {
            this.lastBarrelMs = now;
            this.playTone(210, 110, 0.045, 'square', 0.035);
          }
          break;
        case 'barrel_break':
          if (now - this.lastBreakMs < 75) break;
          this.lastBreakMs = now;
          this.noise(this.debris, 1.68, .18);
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
          blast = Math.max(blast, ev.intensity);
          detonations++;
          break;
        case 'squad_loss':
          if (now - this.lastLossMs < 170) break;
          this.lastLossMs = now;
          this.playTone(290, 105, .11, 'square', .037);
          this.noise(this.debris, 1.4, .11);
          break;
        case 'weapon_upgrade':
          if (now - this.lastUpgradeMs < 110) break;
          this.lastUpgradeMs = now;
          // The latch seats, then the capacitor charges up to the new tier.
          this.noise(this.report, .7, .18);
          this.noise(this.report, 1.5, .12, .061);
          this.playTone(185, 68, .12, 'triangle', .12);
          this.playTone(400, 820 + ev.tier * 120, .3, 'triangle', .13, .075);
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
    // Mortar splash can trip dozens of sappers in the same frame.
    if (blast > 0 && now - this.lastBlastMs >= 95) {
      this.lastBlastMs = now;
      const size = Math.min(1.28, blast + Math.min(4, detonations - 1) * .045);
      this.noise(this.detonation, 1.62 - size * .65, .41 * size);
      // Keep the first thump in the audible range of small phone speakers.
      this.playTone(310, 93, .24, 'triangle', .19 * size, .004);
      this.playTone(132, 42, .38, 'sine', .15 * size, .022);
    }
  }
}

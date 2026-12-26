/**
 * Render-only feedback for coarse-pointer devices. The simulation keeps the
 * same fixed timestep at every quality level. Feed real elapsed seconds once
 * per animation frame, with active=false outside visible, unpaused combat.
 *
 * Three.js setPixelRatio also resizes the backing buffer. Apply pixelRatio and
 * shadows once at construction, then only when sample() reports a change.
 */
export class AdaptiveQuality {
  private readonly ceiling: number;
  private readonly middle: number;
  private level = 0;
  private seconds = 0;
  private frames = 0;
  private slowWindows = 0;
  private fastWindows = 0;
  private cooldown = 0;

  constructor(private readonly mobile: boolean, devicePixelRatio: number) {
    const ratio = Number.isFinite(devicePixelRatio) ? Math.max(1, devicePixelRatio) : 1;
    this.ceiling = Math.min(mobile ? 1.5 : 2, ratio);
    this.middle = Math.min(this.ceiling, 1.25);
  }

  get pixelRatio(): number {
    return this.level === 0 ? this.ceiling : this.level === 1 ? this.middle : 1;
  }

  get shadows(): boolean {
    return this.level === 0;
  }

  sample(dt: number, active: boolean): boolean {
    if (!this.mobile) return false;
    if (!active || !Number.isFinite(dt) || dt <= 0 || dt > .25) {
      // Never carry a partial window across a pause or tab suspension.
      this.seconds = this.frames = this.slowWindows = this.fastWindows = 0;
      return false;
    }
    if (this.cooldown > 0) {
      this.cooldown -= dt;
      return false;
    }
    // Cap the influence of a single GC stall or shader compilation.
    this.seconds += Math.min(dt, .06);
    this.frames++;
    if (this.seconds < .6) return false;
    const average = this.seconds / this.frames;
    this.frames = this.seconds = 0;
    this.slowWindows = average > .025 ? this.slowWindows + 1 : 0;
    this.fastWindows = average < .0185 ? this.fastWindows + 1 : 0;

    // Degrade after ~1.2 s below 40 fps. Require ~7.2 s of stable 54+ fps
    // for recovery so a quiet gap between enemy waves cannot toggle shadows.
    const lastLevel = this.middle > 1 ? 2 : 1;
    if (this.slowWindows >= 2 && this.level < lastLevel) this.level++;
    else if (this.fastWindows >= 12 && this.level > 0) this.level--;
    else return false;

    this.cooldown = 2;
    this.slowWindows = this.fastWindows = 0;
    return true;
  }
}

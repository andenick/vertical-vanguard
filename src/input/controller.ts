import { ROAD_HALF_WIDTH } from '../sim/types';

export interface InputCallbacks {
  onMoveX: (targetX: number) => void;
  onOverdrive: () => void;
  onPause: () => void;
  onUnlockAudio: () => void;
}

export class InputController {
  private el: HTMLElement;
  private getPlayerX: () => number;
  private cb: InputCallbacks;
  private mode: 'drag' | 'direct' = 'drag';
  private active = false;
  private keys = new Set<string>();

  private dragging = false;
  private pointerId: number | null = null;
  private dragStartClientX = 0;
  private dragStartPlayerX = 0;

  constructor(el: HTMLElement, getPlayerX: () => number, cb: InputCallbacks) {
    this.el = el;
    this.getPlayerX = getPlayerX;
    this.cb = cb;

    this.el.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.releaseControls);
  }

  setMode(mode: 'drag' | 'direct'): void {
    this.mode = mode;
  }

  setActive(active: boolean): void {
    this.active = active;
    if (!active) this.releaseControls();
  }

  private releaseControls = (): void => {
    this.dragging = false;
    this.pointerId = null;
    this.keys.clear();
  };

  // Both cameras stop widening the road at a landscape aspect ratio.
  // Keep the same distance per lane when a phone rotates.
  private steeringWidth(rect: DOMRect): number {
    return Math.max(1, Math.min(rect.width, rect.height * .62));
  }

  private clientToRoadX(clientX: number): number {
    const rect = this.el.getBoundingClientRect();
    const norm = 2 * (clientX - rect.left - rect.width / 2) / this.steeringWidth(rect);
    return Math.max(-ROAD_HALF_WIDTH, Math.min(ROAD_HALF_WIDTH, norm * (ROAD_HALF_WIDTH * 1.15)));
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.cb.onUnlockAudio();
    if (!this.active || this.dragging) return;
    if ((e.target as HTMLElement)?.closest('button')) return;
    this.dragging = true;
    this.pointerId = e.pointerId;
    this.dragStartClientX = e.clientX;
    this.dragStartPlayerX = this.getPlayerX();
    if (this.mode === 'direct') {
      this.cb.onMoveX(this.clientToRoadX(e.clientX));
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.active || !this.dragging || e.pointerId !== this.pointerId) return;
    if (this.mode === 'direct') {
      this.cb.onMoveX(this.clientToRoadX(e.clientX));
    } else {
      const rect = this.el.getBoundingClientRect();
      const dxPx = e.clientX - this.dragStartClientX;
      const worldPerPx = (ROAD_HALF_WIDTH * 2.15) / this.steeringWidth(rect);
      const next = Math.max(-ROAD_HALF_WIDTH, Math.min(ROAD_HALF_WIDTH, this.dragStartPlayerX + dxPx * worldPerPx));
      this.cb.onMoveX(next);
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (e.pointerId === this.pointerId) {
      this.dragging = false;
      this.pointerId = null;
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    this.cb.onUnlockAudio();
    const key = e.key.toLowerCase();
    if (key === 'a' || key === 'd' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      if (this.active) e.preventDefault();
      this.keys.add(key === 'arrowleft' ? 'arrowleft' : key === 'arrowright' ? 'arrowright' : key);
    } else if (e.code === 'Space' && this.active) {
      e.preventDefault();
      this.cb.onOverdrive();
    } else if (e.key === 'Escape' && this.active) {
      // The same Escape would otherwise dismiss the newly opened native dialog.
      e.preventDefault();
      if (!e.repeat) this.cb.onPause();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    const key = e.key.toLowerCase();
    this.keys.delete(key);
  };

  updateKeyboard(dt: number, currentTargetX: number): void {
    if (!this.active || this.dragging) return;
    let dir = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dir -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dir += 1;
    if (dir !== 0) {
      const next = Math.max(-ROAD_HALF_WIDTH, Math.min(ROAD_HALF_WIDTH, currentTargetX + dir * 13.5 * dt));
      this.cb.onMoveX(next);
    }
  }

  dispose(): void {
    this.el.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.releaseControls);
  }
}

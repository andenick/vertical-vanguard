import { ROAD_HALF_WIDTH } from '../sim/types';

// At the squad line the ground plane is ~20 units down the view axis.
// tan(horizontal FOV / 2) >= .27 leaves room for both curbs and shake.
export function battleFov(aspect: number): number {
  return Math.max(48, 2 * Math.atan(0.27 / aspect) * 180 / Math.PI);
}

export function squadBadgeX(x: number): number {
  const limit = ROAD_HALF_WIDTH - 1.25; // sprite half-width .75 + .5 inset
  return Math.max(-limit, Math.min(limit, x));
}

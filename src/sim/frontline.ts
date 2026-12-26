import { profile } from './roster';
import { PLAYER_Z, type EnemyEntity } from './types';
import { battalionFront } from './formation';

// The leading edge moves when reinforcements add rows. Keep a weapon's
// length between the two sides, including when the player changes lanes.
export const contactZ = (soldiers: number) => PLAYER_Z + battalionFront(soldiers) - .55;
export const SWING_SECONDS = .95;
const FILES = 17;
const PITCH = .54;
const REACH = 2.6;
const CENTER = (FILES - 1) / 2;

export class Frontline {
  private readonly ranks = new Uint16Array(FILES);
  private readonly nearby: EnemyEntity[] = [];

  advance(enemies: EnemyEntity[], x: number, width: number, soldiers: number, dt: number) {
    const line = contactZ(soldiers);
    const half = width * .5;
    const nearby = this.nearby;
    nearby.length = 0;
    for (const e of enemies) {
      if (e.dead || e.kind === 'neutral') continue;
      const unit = profile(e.kind);
      // Preserve specialist manoeuvres, with a hard march limit even under rally.
      const sprint = unit.move === 'rush' && e.z > -9 ? 1.25 :
        unit.move === 'rage' ? 1 + .3 * (1 - e.hp / e.maxHp) : 1;
      const speed = Math.min(6.2, e.speed * sprint * (e.rallied ? 1.16 : 1));
      e.wobblePhase += dt * (4.2 + speed * .59);
      e.z = Math.min(line, e.z + speed * dt);
      if (e.z >= line - REACH) {
        nearby.push(e);
        continue;
      }
      e.melee = undefined;
      if (e.z <= -21) continue;
      const aim = unit.move === 'flank' && e.z < -8 ? (e.id % 2 ? 3.8 : -3.8) : x;
      const turn = Math.min(1.5, e.steerSpeed);
      const drift = unit.move === 'weave' ? Math.cos(e.wobblePhase * .36) * 2.5 : 0;
      const dx = Math.max(-turn, Math.min(turn, aim - e.x));
      const approach = Math.max(0, Math.min(1, (e.z + 12) / 9));
      e.x = Math.max(-4.55, Math.min(4.55, e.x + (dx * approach + drift) * dt));
    }

    // Claim the closest free space in a file, then form supporting ranks
    // behind the fighters. Work is bounded by file count, not all pairs.
    nearby.sort((a,b) => b.z - a.z || a.id - b.id);
    this.ranks.fill(0);
    for (const e of nearby) {
      let best = Infinity, file = 0;
      for (let i = 0; i < FILES; i++) {
        const cx = (i - CENTER) * PITCH;
        const outside = Math.max(0, Math.abs(cx - x) - half);
        const score = Math.abs(e.x - cx) + this.ranks[i] * 1.1 + outside * 1.45 + (outside > .12 ? .55 : 0);
        if (score < best) { best = score; file = i; }
      }
      const goal = (file - CENTER) * PITCH;
      const row = this.ranks[file]++;
      const drift = 3.4 * dt;
      e.x += Math.max(-drift, Math.min(drift, goal - e.x));
      const gap = Math.max(0, Math.abs(e.x - x) - half);
      const stop = line - row * .66 - Math.min(.95, gap * .4);
      // A queue can grow backwards by one step. The leading edge is solid.
      if (e.z > stop) e.z = Math.max(stop, e.z - 8 * dt);
      if (row === 0 && gap <= .12 && e.z >= line - .06) {
        // First swing is telegraphed. Staying in contact earns repeat attacks.
        e.melee = (e.melee ?? .32 + (e.id % 5) * .035) - dt;
      } else {
        e.melee = undefined;
      }
    }
  }
}

import type {
  BarrelEntity,
  BossState,
  EnemyEntity,
  GateEntity,
  ProjectileEntity,
} from './types';

export function sweptSegmentIntersectsAABB(
  x: number,
  prevX: number,
  prevZ: number,
  nextZ: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
): boolean {
  const segMinZ = Math.min(prevZ, nextZ);
  const segMaxZ = Math.max(prevZ, nextZ);
  if (segMaxZ < minZ || segMinZ > maxZ) return false;

  const dz = nextZ - prevZ;
  if (Math.abs(dz) < 1e-6) {
    const segMinX = Math.min(prevX, x);
    const segMaxX = Math.max(prevX, x);
    return segMaxX >= minX && segMinX <= maxX;
  }

  // Clip segment parameter t in [0, 1] against Z slab
  let t0 = (minZ - prevZ) / dz;
  let t1 = (maxZ - prevZ) / dz;
  if (t0 > t1) {
    const tmp = t0;
    t0 = t1;
    t1 = tmp;
  }
  const enterT = Math.max(0, t0);
  const exitT = Math.min(1, t1);
  if (enterT > exitT) return false;

  const xAtEnter = prevX + (x - prevX) * enterT;
  const xAtExit = prevX + (x - prevX) * exitT;
  const segMinX = Math.min(xAtEnter, xAtExit);
  const segMaxX = Math.max(xAtEnter, xAtExit);
  return segMaxX >= minX && segMinX <= maxX;
}

export type SweepTarget =
  | { kind: 'enemy'; ref: EnemyEntity; hitZ: number }
  | { kind: 'barrel'; ref: BarrelEntity; hitZ: number }
  | { kind: 'gate'; ref: GateEntity; hitZ: number }
  | { kind: 'boss'; ref: BossState; hitZ: number };

export function collectProjectileHits(
  proj: ProjectileEntity,
  enemies: EnemyEntity[],
  barrels: BarrelEntity[],
  gates: GateEntity[],
  boss: BossState | null,
): SweepTarget[] {
  const prevX = proj.x - proj.vx * (1 / 60);
  const hits: SweepTarget[] = [];
  const bulletPad = 0.16;

  // Cull by depth before touching hit lists or computing a swept intersection.
  const near = Math.max(proj.prevZ, proj.z) + bulletPad;
  const far = Math.min(proj.prevZ, proj.z) - bulletPad;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.z - e.radius > near || e.z + e.radius < far || e.dead || e.kind === 'neutral') continue;
    if (proj.hitIds.includes(e.id)) continue;
    const r = e.radius + bulletPad;
    if (
      sweptSegmentIntersectsAABB(
        proj.x,
        prevX,
        proj.prevZ,
        proj.z,
        e.x - r,
        e.x + r,
        e.z - r,
        e.z + r,
      )
    ) {
      hits.push({ kind: 'enemy', ref: e, hitZ: e.z + r });
    }
  }

  for (let i = 0; i < barrels.length; i++) {
    const b = barrels[i];
    if (b.consumed) continue;
    if (proj.hitIds.includes(b.id)) continue;
    const rx = b.radius + bulletPad;
    const rz = b.radius * 0.8 + bulletPad;
    if (
      sweptSegmentIntersectsAABB(
        proj.x,
        prevX,
        proj.prevZ,
        proj.z,
        b.x - rx,
        b.x + rx,
        b.z - rz,
        b.z + rz,
      )
    ) {
      hits.push({ kind: 'barrel', ref: b, hitZ: b.z + rz });
    }
  }

  for (let i = 0; i < gates.length; i++) {
    const g = gates[i];
    if (g.consumed || !g.shootable) continue;
    if (proj.hitIds.includes(g.id)) continue;
    const halfW = g.width * 0.5 + bulletPad * 0.5;
    if (
      sweptSegmentIntersectsAABB(
        proj.x,
        prevX,
        proj.prevZ,
        proj.z,
        g.x - halfW,
        g.x + halfW,
        g.z - 0.35,
        g.z + 0.35,
      )
    ) {
      hits.push({ kind: 'gate', ref: g, hitZ: g.z + 0.35 });
    }
  }

  if (boss && boss.hp > 0 && !proj.hitIds.includes(boss.id)) {
    const halfW = boss.width * 0.5 + bulletPad;
    const halfD = boss.width * 0.42 + bulletPad;
    if (
      sweptSegmentIntersectsAABB(
        proj.x,
        prevX,
        proj.prevZ,
        proj.z,
        boss.x - halfW,
        boss.x + halfW,
        boss.z - halfD,
        boss.z + halfD,
      )
    ) {
      hits.push({ kind: 'boss', ref: boss, hitZ: boss.z + halfD });
    }
  }

  // Bullets move toward -Z, so highest Z is closest to player and hit first
  hits.sort((a, b) => b.hitZ - a.hitZ);
  return hits;
}

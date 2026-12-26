import {
  PLAYER_Z,
  ROAD_HALF_WIDTH,
  type BarrelEntity,
  type BossConfig,
  type BossLockedZone,
  type BossState,
  type EnemyEntity,
  type SimEvent,
} from './types';

export interface BossStepContext {
  boss: BossState;
  approachSpeed?: number;
  playerX: number;
  damagePlayer: (amount: number) => void;
  spawnBarrel: (x: number, z: number, hp: number, reward: BarrelEntity['reward']) => void;
  spawnEnemy: (
    kind: EnemyEntity['kind'],
    x: number,
    z: number,
    hp: number,
    speed: number,
    damage: number,
  ) => void;
  emit: (event: SimEvent) => void;
  dt: number;
}

export function createBoss(id: number, config: BossConfig): BossState {
  return {
    id,
    kind: config.kind,
    name: config.name,
    x: 0,
    z: -36,
    width: config.width ?? 2.8,
    hp: config.hp,
    maxHp: config.hp,
    phase: 1,
    state: 'approach',
    stateTimer: 1.5,
    telegraphDuration: 0.9,
    attackType: 'cleave',
    attackIndex: 0,
    lockedZones: [],
    shielded: false,
    shieldTimer: 0,
    hitFlash: 0,
    breachZ: config.breachZ ?? 2.4,
    breachCooldown: 0.4,
    startZ: -36,
  };
}

function lockAttackZones(boss: BossState, playerX: number): {
  attackType: BossState['attackType'];
  telegraphDuration: number;
  zones: BossLockedZone[];
} {
  const idx = boss.attackIndex++;
  const clampedPlayer = Math.max(-ROAD_HALF_WIDTH + 1.8, Math.min(ROAD_HALF_WIDTH - 1.8, playerX));

  if (boss.kind === 'orc_warlord') {
    if (idx % 3 === 2) {
      return {
        attackType: 'shield_summon',
        telegraphDuration: 0.85,
        zones: [
          {
            kind: 'lane',
            x: clampedPlayer,
            z: PLAYER_Z - 1.0,
            width: 3.4,
            length: 8.5,
            radius: 0,
          },
        ],
      };
    }
    const wide = boss.phase >= 2 ? 4.4 : 3.9;
    return {
      attackType: 'cleave',
      telegraphDuration: boss.phase >= 2 ? 0.82 : 0.92,
      zones: [
        {
          kind: 'lane',
          x: Math.max(-ROAD_HALF_WIDTH + wide * 0.5, Math.min(ROAD_HALF_WIDTH - wide * 0.5, clampedPlayer)),
          z: PLAYER_Z - 0.5,
          width: wide,
          length: 11.5,
          radius: 0,
        },
      ],
    };
  }

  if (boss.kind === 'crimson_juggernaut') {
    const laneCenters = [-3.3, 0, 3.3];
    const targetLane =
      laneCenters.reduce((best, c) => (Math.abs(c - playerX) < Math.abs(best - playerX) ? c : best), 0);
    return {
      attackType: 'charge',
      telegraphDuration: boss.phase >= 2 ? 0.82 : 0.95,
      zones: [
        {
          kind: 'lane',
          x: targetLane,
          z: -1.5,
          width: 3.5,
          length: 14.5,
          radius: 0,
        },
      ],
    };
  }

  if (boss.kind === 'inferno_demon') {
    if (idx % 2 === 1) {
      // Flame wall across entire road EXCEPT a clearly readable 2.9u safe gap
      const safeSlots = [-3.2, 0, 3.2];
      const safeX = safeSlots[(idx + (playerX > 0 ? 0 : 2)) % safeSlots.length];
      const zones: BossLockedZone[] = [];
      for (const s of safeSlots) {
        if (s !== safeX) {
          zones.push({
            kind: 'lane',
            x: s,
            z: PLAYER_Z - 0.2,
            width: 3.2,
            length: 5.5,
            radius: 0,
          });
        }
      }
      return {
        attackType: 'wall_sweep',
        telegraphDuration: 0.98,
        zones,
      };
    }
    // Triple ground-telegraphed fireball volley (first locked at playerX, flanking others)
    const offset = clampedPlayer > 0 ? -2.9 : 2.9;
    return {
      attackType: 'fireballs',
      telegraphDuration: 0.9,
      zones: [
        { kind: 'circle', x: clampedPlayer, z: PLAYER_Z, width: 0, length: 0, radius: 1.85 },
        {
          kind: 'circle',
          x: Math.max(-3.6, Math.min(3.6, clampedPlayer + offset)),
          z: PLAYER_Z - 0.8,
          width: 0,
          length: 0,
          radius: 1.7,
        },
        {
          kind: 'circle',
          x: Math.max(-3.6, Math.min(3.6, -clampedPlayer * 0.7)),
          z: PLAYER_Z + 0.5,
          width: 0,
          length: 0,
          radius: 1.65,
        },
      ],
    };
  }

  // Siege Colossus
  if (idx % 3 === 2) {
    return {
      attackType: 'shield_summon',
      telegraphDuration: 0.9,
      zones: [
        { kind: 'circle', x: clampedPlayer, z: PLAYER_Z, width: 0, length: 0, radius: 2.1 },
      ],
    };
  }
  const boulderSlots = [-3.3, 0, 3.3];
  const openIdx = idx % 3;
  const zones: BossLockedZone[] = [];
  for (let i = 0; i < boulderSlots.length; i++) {
    if (i === openIdx) continue;
    zones.push({
      kind: 'lane',
      x: boulderSlots[i],
      z: PLAYER_Z - 1.5,
      width: 3.1,
      length: 13.0,
      radius: 0,
    });
  }
  return {
    attackType: 'boulder',
    telegraphDuration: boss.phase >= 2 ? 0.85 : 0.98,
    zones,
  };
}

export function isPointInBossZone(px: number, pz: number, zone: BossLockedZone, pad = 0.35): boolean {
  if (zone.kind === 'circle') {
    const dx = px - zone.x;
    const dz = pz - zone.z;
    const r = zone.radius + pad;
    return dx * dx + dz * dz <= r * r;
  }
  const hw = zone.width * 0.5 + pad;
  const hl = zone.length * 0.5 + pad;
  return Math.abs(px - zone.x) <= hw && Math.abs(pz - zone.z) <= hl;
}

export function stepBoss(ctx: BossStepContext): void {
  const { boss, playerX, dt, emit } = ctx;
  if (boss.hp <= 0) return;

  if (boss.hitFlash > 0) {
    boss.hitFlash = Math.max(0, boss.hitFlash - dt * 6);
  }

  const hpRatio = boss.hp / boss.maxHp;
  boss.phase = hpRatio > 0.65 ? 1 : hpRatio > 0.32 ? 2 : 3;

  if (boss.shielded) {
    boss.shieldTimer -= dt;
    if (boss.shieldTimer <= 0) {
      boss.shielded = false;
    }
  }

  // Relentless forward pressure prevents stalling forever
  const marchSpeed =
    boss.state === 'approach'
      ? ctx.approachSpeed ?? 14.0
      : boss.kind === 'crimson_juggernaut'
        ? 0.65 + boss.phase * 0.14
        : 0.48 + boss.phase * 0.1;

  const targetArenaZ = boss.state === 'approach' ? -13.5 : boss.breachZ;
  if (boss.z < targetArenaZ) {
    boss.z = Math.min(targetArenaZ, boss.z + marchSpeed * dt);
  }

  // Gentle tracking ONLY outside telegraph/execute so locked telegraphs cannot be jiggled
  if (boss.state === 'march' || boss.state === 'approach') {
    const trackRate = boss.state === 'approach' ? 1.5 : 1.1;
    const dx = playerX - boss.x;
    boss.x += Math.max(-trackRate * dt, Math.min(trackRate * dt, dx * 0.8 * dt));
    boss.x = Math.max(-2.6, Math.min(2.6, boss.x));
  }

  // Breach melee pressure if boss walks right into player frontline
  if (boss.z >= boss.breachZ - 0.15) {
    boss.breachCooldown -= dt;
    if (boss.breachCooldown <= 0) {
      boss.breachCooldown = 0.72;
      ctx.damagePlayer(28 + boss.phase * 8);
      emit({
        kind: 'boss_impact',
        x: boss.x,
        z: PLAYER_Z,
        zones: [{ kind: 'circle', x: boss.x, z: PLAYER_Z, width: 0, length: 0, radius: 4.5 }],
      });
    }
  }

  boss.stateTimer -= dt;
  if (boss.stateTimer > 0) return;

  if (boss.state === 'approach') {
    if (boss.z < -13.6) return;
    boss.state = 'march';
    boss.stateTimer = 0.85;
    return;
  }

  if (boss.state === 'march') {
    const locked = lockAttackZones(boss, playerX);
    boss.attackType = locked.attackType;
    boss.telegraphDuration = locked.telegraphDuration;
    boss.lockedZones = locked.zones;
    boss.state = 'telegraph';
    boss.stateTimer = locked.telegraphDuration;

    if (locked.attackType === 'shield_summon') {
      boss.shielded = true;
      boss.shieldTimer = 2.6;
      const sideX = playerX >= 0 ? -3.0 : 3.0;
      const barHp = Math.max(8, Math.round(boss.maxHp * 0.035));
      ctx.spawnBarrel(sideX, boss.z + 2.5, barHp, { kind: 'soldiers', amount: 4 });
      ctx.spawnBarrel(-sideX, boss.z + 4.0, Math.round(barHp * 1.3), { kind: 'fireRate', bonus: 0.12 });
      if (boss.kind === 'crimson_juggernaut' || boss.kind === 'siege_colossus') {
        ctx.spawnEnemy('runner', sideX * 0.5, boss.z + 3.0, Math.max(3, boss.phase * 2), 6.2, 16);
        ctx.spawnEnemy('runner', -sideX * 0.5, boss.z + 3.0, Math.max(3, boss.phase * 2), 6.2, 16);
      }
    }

    emit({ kind: 'boss_telegraph', x: boss.x, z: boss.z, zones: boss.lockedZones });
    return;
  }

  if (boss.state === 'telegraph') {
    boss.state = 'execute';
    boss.stateTimer = 0.25;
    // Check player hit against LOCKED zones only
    let hit = false;
    for (const z of boss.lockedZones) {
      if (isPointInBossZone(playerX, PLAYER_Z, z)) {
        hit = true;
        break;
      }
    }
    if (hit) {
      const baseDmg =
        boss.kind === 'orc_warlord'
          ? 24
          : boss.kind === 'crimson_juggernaut'
            ? 28
            : boss.kind === 'inferno_demon'
              ? 32
              : 38;
      ctx.damagePlayer(baseDmg + (boss.phase - 1) * 6);
    }
    emit({ kind: 'boss_impact', attackType: boss.attackType, x: boss.x, z: boss.z, zones: boss.lockedZones });
    return;
  }

  if (boss.state === 'execute') {
    boss.state = 'recover';
    boss.stateTimer = boss.phase === 3 ? 0.95 : 1.3;
    boss.lockedZones = [];
    return;
  }

  // recover -> march
  boss.state = 'march';
  boss.stateTimer = boss.phase === 3 ? 0.85 : 1.25;
}

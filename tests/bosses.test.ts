import { describe, expect, it } from 'vitest';
import { createBoss, isPointInBossZone, stepBoss } from '../src/sim/bosses';
import { FIXED_DT, PLAYER_Z } from '../src/sim/types';

describe('Boss anti-cheese & locked telegraph guarantees', () => {
  it('does not reset telegraph timer or move locked danger zone when player jiggles', () => {
    const boss = createBoss(1, { kind: 'inferno_demon', name: 'Doomsday', hp: 1000, at: 0 });
    let playerX = -2.0;
    let damageTaken = 0;
    const events: string[] = [];

    const runStep = () =>
      stepBoss({
        boss,
        playerX,
        dt: FIXED_DT,
        damagePlayer: (amt) => {
          damageTaken += amt;
        },
        spawnBarrel: () => {},
        spawnEnemy: () => {},
        emit: (ev) => events.push(ev.kind),
      });

    // Advance until first telegraph locks
    for (let i = 0; i < 60 * 5; i++) {
      runStep();
      if (boss.state === 'telegraph') break;
    }

    expect(boss.state).toBe('telegraph');
    expect(boss.lockedZones.length).toBeGreaterThan(0);
    const initialZones = JSON.stringify(boss.lockedZones);
    const initialTimer = boss.stateTimer;

    // Rapidly jiggle player left-right across safe zone during telegraph
    for (let i = 0; i < 120; i++) {
      playerX = i % 2 === 0 ? -4.2 : 4.2;
      runStep();
      if (boss.state !== 'telegraph') break;
      expect(JSON.stringify(boss.lockedZones)).toBe(initialZones);
      expect(boss.stateTimer).toBeLessThan(initialTimer);
    }

    // Telegraph MUST have completed and executed
    expect(events).toContain('boss_impact');
    expect(damageTaken).toBeGreaterThanOrEqual(0);
  });

  it('damages a stationary player inside the locked zone and spares one who dodges outside', () => {
    const makeAndResolve = (dodgeOutside: boolean) => {
      const boss = createBoss(1, { kind: 'orc_warlord', name: 'Warlord', hp: 1000, at: 0 });
      let playerX = 0;
      let damage = 0;
      for (let i = 0; i < 60 * 6; i++) {
        if (boss.state === 'telegraph' && dodgeOutside) {
          const z = boss.lockedZones[0];
          // Move clearly outside locked lane
          const safe = z.x >= 0 ? -4.4 : 4.4;
          if (!isPointInBossZone(safe, PLAYER_Z, z)) playerX = safe;
        }
        stepBoss({
          boss,
          playerX,
          dt: FIXED_DT,
          damagePlayer: (amt) => {
            damage += amt;
          },
          spawnBarrel: () => {},
          spawnEnemy: () => {},
          emit: () => {},
        });
        if (boss.state === 'execute') break;
      }
      return damage;
    };

    expect(makeAndResolve(false)).toBeGreaterThan(0);
    expect(makeAndResolve(true)).toBe(0);
  });

  it('marches relentlessly to breachZ and deals melee damage if DPS is zero', () => {
    const boss = createBoss(1, { kind: 'orc_warlord', name: 'Warlord', hp: 10000, at: 0, breachZ: 2.2 });
    let totalDamage = 0;
    for (let i = 0; i < 60 * 48; i++) {
      stepBoss({
        boss,
        playerX: 4.5, // dodge telegraphs completely
        dt: FIXED_DT,
        damagePlayer: (amt) => {
          totalDamage += amt;
        },
        spawnBarrel: () => {},
        spawnEnemy: () => {},
        emit: () => {},
      });
    }
    expect(boss.z).toBeGreaterThanOrEqual(2.1);
    expect(totalDamage).toBeGreaterThan(0);
  });
});

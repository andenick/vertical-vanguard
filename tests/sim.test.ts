import { describe, expect, it } from 'vitest';
import { createDefaultArmoryState, purchaseUpgrade } from '../src/sim/armory';
import { sweptSegmentIntersectsAABB } from '../src/sim/collision';
import { GameSim } from '../src/sim/engine';
import { clampPlayerX } from '../src/sim/formation';
import { FIXED_DT, PLAYER_Z, type StageConfig } from '../src/sim/types';

function makeMinimalStage(events: StageConfig['events'], startSoldiers = 3): StageConfig {
  return {
    id: 99,
    act: 1,
    name: 'Test Stage',
    subtitle: 'Unit test',
    biome: 'town',
    scrollSpeed: 6,
    startSoldiers,
    parTimeSec: 60,
    goldReward: 50,
    events,
    boss: { kind: 'orc_warlord', name: 'Test Boss', hp: 100, at: 50 },
  };
}

describe('Swept projectile collision', () => {
  it('prevents high-speed bullet tunneling through thin gates', () => {
    // Gate depth is only 0.7 units; bullet travels 2.5 units in one tick
    const hit = sweptSegmentIntersectsAABB(0, 0, -10.0, -12.5, -2.0, 2.0, -11.35, -10.65);
    expect(hit).toBe(true);
    const miss = sweptSegmentIntersectsAABB(3.5, 3.5, -10.0, -12.5, -2.0, 2.0, -11.35, -10.65);
    expect(miss).toBe(false);
  });
});

describe('Shootable red-to-blue gates', () => {
  it('flips a negative shootable gate positive under gunfire and grants soldiers', () => {
    const sim = new GameSim();
    const armory = createDefaultArmoryState();
    sim.startCampaignStage(
      makeMinimalStage([{ type: 'gate', at: 0, x: 0, width: 4, op: 'add', value: -5, shootable: true }], 6),
      armory,
      true,
    );

    let sawFlip = false;
    for (let i = 0; i < 60 * 10; i++) {
      sim.step(FIXED_DT);
      for (const ev of sim.consumeEvents()) {
        if (ev.kind === 'gate_flip') sawFlip = true;
      }
      if (sim.gates.length === 0 && sim.time > 2) break;
    }

    expect(sawFlip).toBe(true);
    expect(sim.soldiers).toBeGreaterThan(6);
  });
});

describe('Paired-gate mutual exclusion', () => {
  it('never triggers both sibling gates sharing a pairId on the same crossing', () => {
    const sim = new GameSim();
    const armory = createDefaultArmoryState();
    sim.startCampaignStage(
      makeMinimalStage(
        [
          { type: 'gate', at: 0, pairId: 'pairA', x: -1.6, width: 3.4, op: 'add', value: 10, shootable: false },
          { type: 'gate', at: 0, pairId: 'pairA', x: 1.6, width: 3.4, op: 'add', value: 10, shootable: false },
        ],
        2,
      ),
      armory,
      true,
    );

    let triggered = 0;
    const shattered: number[] = [];
    for (let i = 0; i < 60 * 10; i++) {
      sim.setTargetX(i % 2 === 0 ? -0.1 : 0.1);
      sim.step(FIXED_DT);
      for (const ev of sim.consumeEvents()) {
        if (ev.kind === 'gate_trigger') triggered += 1;
        if (ev.kind === 'gate_shatter') shattered.push(ev.x);
      }
      if (sim.time > 10) break;
    }

    expect(triggered).toBe(1);
    expect(shattered).toEqual([1.6]);
    expect(sim.soldiers).toBe(12);
  });
});

describe('Bridge stone divider clamping', () => {
  it('locks the squad cleanly to its chosen lane while overlapping PLAYER_Z', () => {
    const divider = { id: 1, x: 0, zStart: -2, zEnd: PLAYER_Z + 4, halfWidth: 0.45 };
    const leftRes = clampPlayerX(4.0, -2.0, 2.0, divider);
    expect(leftRes.x).toBeLessThan(-divider.halfWidth);

    const rightRes = clampPlayerX(-4.0, 2.0, 2.0, divider);
    expect(rightRes.x).toBeGreaterThan(divider.halfWidth);
  });
});

describe('Explosive powder kegs', () => {
  it('damages nearby enemies and adjacent barrels on break', () => {
    const sim = new GameSim();
    const armory = createDefaultArmoryState();
    sim.startCampaignStage(
      makeMinimalStage(
        [
          { type: 'barrel', at: 0, x: 0, hp: 5, reward: { kind: 'explosive', radius: 5, damage: 50 } },
          { type: 'pack', at: 0.2, kind: 'raider', x: -1.8, count: 6, spreadX: 1.5, spreadZ: 1.0, hp: 30 },
          { type: 'barrel', at: 0.3, x: 2.0, hp: 20, reward: { kind: 'soldiers', amount: 5 } },
        ],
        4,
      ),
      armory,
      true,
    );

    let sawExplosion = false;
    for (let i = 0; i < 60 * 5; i++) {
      sim.step(FIXED_DT);
      for (const ev of sim.consumeEvents()) {
        if (ev.kind === 'explosion') sawExplosion = true;
      }
      if (sawExplosion) break;
    }

    expect(sawExplosion).toBe(true);
    expect(sim.kills).toBeGreaterThanOrEqual(6);
    expect(sim.soldiers).toBe(9);
  });
});

describe('Armory upgrades', () => {
  it('deducts gold, increments rank, and blocks overspending', () => {
    let state = createDefaultArmoryState();
    state = { ...state, gold: 100 };
    const bought = purchaseUpgrade(state, 'startSquad');
    expect(bought.upgrades.startSquad).toBe(1);
    expect(bought.gold).toBe(40);
    const blocked = purchaseUpgrade(bought, 'startSquad');
    expect(blocked.upgrades.startSquad).toBe(1);
    expect(blocked.gold).toBe(40);
  });
});

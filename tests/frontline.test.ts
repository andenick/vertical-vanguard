import { describe, expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../src/data/stages';
import { createDefaultArmoryState } from '../src/sim/armory';
import { blitzEncounter } from '../src/sim/blitz';
import { rankFor } from '../src/sim/difficulty';
import { GameSim } from '../src/sim/engine';
import { computeFormationOffsets } from '../src/sim/formation';
import { contactZ, SWING_SECONDS } from '../src/sim/frontline';
import { PLAYER_Z } from '../src/sim/types';

function battle() {
  const sim = new GameSim();
  sim.startCampaignStage(CAMPAIGN_STAGES[0], createDefaultArmoryState(), true, true);
  return sim;
}

// Leave one durable fighter at the front so the attack cycle is observable.
function duel(x = 0) {
  const sim = battle();
  const enemy = sim.enemies[0];
  sim.enemies = [enemy];
  Object.assign(enemy, {x, z: contactZ(sim.soldiers) - .01, hp: 1e6, maxHp: 1e6, damage: 4});
  return {sim, enemy};
}

describe('Blitz front line', () => {
  it('stops at the rendered front, winds up, then hits repeatedly without disappearing', () => {
    const {sim, enemy} = duel();
    const strikes: number[] = [];
    const front = PLAYER_Z + computeFormationOffsets(220, sim.formationWidth, true)[0].oz;
    for (let i=0; i<105; i++) {
      sim.step();
      expect(enemy.z).toBeCloseTo(front - .55);
      if (sim.consumeEvents().some(e => e.kind === 'melee_hit')) strikes.push(i);
    }
    expect(strikes).toHaveLength(2);
    expect(strikes[0]).toBeGreaterThanOrEqual(18);
    expect(strikes[1] - strikes[0]).toBeCloseTo(SWING_SECONDS * 60);
    expect(sim.soldiers).toBe(218);
    expect(enemy.dead).toBe(false);
  });

  it('closes from an outside lane and pursues a sidestep without crossing the formation', () => {
    const {sim, enemy} = duel(-4.4);
    for (let tick=0; tick<200; tick++) {
      if (tick === 70) sim.setTargetX(3.5);
      sim.step();
      expect(enemy.z).toBeLessThanOrEqual(contactZ(sim.soldiers) + .001);
      if (tick === 60) expect(enemy.melee).toBeDefined();
      if (tick === 80) expect(enemy.melee).toBeUndefined();
    }
    expect(enemy.melee).toBeDefined();
    expect(enemy.x).toBeGreaterThan(1.5);
  });

  it('protects the front rank during Volley while allowing the enemy to stay engaged', () => {
    const {sim, enemy} = duel();
    sim.overdriveCharge = 100;
    sim.triggerOverdrive();
    for(let i=0; i<98; i++) sim.step();
    expect(sim.soldiers).toBe(220);
    expect(enemy.melee).toBeDefined();
    expect(sim.consumeEvents().some(e => e.kind === 'melee_hit' && e.blocked)).toBe(true);
  });

  it('uses the same leading edge as the renderer for any number of reinforcements', () => {
    for (const n of [1, 9, 96, 97, 160, 161, 200, 220, 300, 301, 360, 361, 420, 421, 540, 1000]) {
      expect(contactZ(n)).toBeCloseTo(PLAYER_Z + computeFormationOffsets(n, 4.6, true)[0].oz - .55);
    }
  });

  it('rallies exactly ten recruits per twenty defeated shield guards', () => {
    const sim = battle();
    let recruits = 0;
    for (let i=0; i<220; i++) {
      sim.step();
      for(const e of sim.consumeEvents()) if (e.kind === 'squad_gain') recruits += e.amount;
    }
    expect(sim.guardsDefeated).toBeGreaterThanOrEqual(20);
    expect(recruits).toBe(Math.floor(sim.guardsDefeated/20) * 10);
    sim.startCampaignStage(CAMPAIGN_STAGES[0], createDefaultArmoryState(), true);
    expect(sim.guardsDefeated).toBe(0);
  });

  it('keeps every campaign march slow with multiple chances to grow', () => {
    for (const stage of CAMPAIGN_STAGES) {
      const b = blitzEncounter(stage, stage.id, rankFor(stage.id));
      expect(b.speed).toBeLessThanOrEqual(6.1);
      const gates = b.events.filter(e => e.type === 'gate' && e.op === 'add' && e.value >= 50);
      expect(gates.length, stage.name).toBeGreaterThanOrEqual(2);
      expect(b.boss.at).toBeGreaterThan(stage.boss.at);
    }
  });

  it('enlarges the opening recruit choice from Storm Crossing without changing Endless', () => {
    for (const id of [1, 68, 69, 118]) {
      for (const endless of [false, true]) {
        const battle = blitzEncounter(CAMPAIGN_STAGES[id - 1], id, 24, 0, endless);
        const pair = battle.events.filter(e => e.type === 'gate' && e.pairId === 'blitz');
        expect(pair).toHaveLength(2);
        expect(pair[0]).toMatchObject({op: 'add', value: !endless && id >= 69 ? 110 : 75});
        expect(pair[1]).toMatchObject({op: 'stat'});
      }
    }
  });
});

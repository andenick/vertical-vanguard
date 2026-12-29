import { describe, expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../src/data/stages';
import { createDefaultArmoryState } from '../src/sim/armory';
import { createBoss } from '../src/sim/bosses';
import { GameSim } from '../src/sim/engine';
import { PLAYER_Z } from '../src/sim/types';

function clearWave(sim: GameSim) {
  // Place a wounded boss in the next volley to isolate rewards from route balance.
  sim.boss = createBoss(-sim.wave, { ...CAMPAIGN_STAGES[0].boss, hp: 1 });
  sim.boss.z = PLAYER_Z - 2;
  sim.fireCooldown = 0;
  sim.step();
  expect(sim.status).toBe('card_draft');
  sim.pickEndlessPerk(sim.draftOptions.find(p => p.id !== 'vanguard_shield')!.id);
}

function loseSquad(sim: GameSim, cause: 'damage' | 'gate') {
  if (cause === 'gate') {
    sim.gates.push({
      id: -10, x: 0, baseX: 0, z: PLAYER_Z, width: 4, op: 'add',
      value: -sim.soldiers, label: '-' + sim.soldiers, shootable: false,
      slideAmp: 0, slideFreq: 0, slidePhase: 0, consumed: false, hitFlash: 0,
    });
  } else {
    sim.hazards.push({
      id: -10, x: 0, z: PLAYER_Z, launchX: 0, launchZ: -10, source: 'bombardier',
      zoneKind: 'circle', radius: 1, width: 0, length: 0, telegraphDuration: 1,
      elapsed: 1, exploded: false, damage: sim.soldiers * sim.maxSoldierHp,
    });
  }
  sim.step();
  expect(sim.status).toBe('defeat');
}

for (const blitz of [true, false]) {
  describe(`${blitz ? 'Blitz' : 'Classic'} defeat rewards`, () => {
    const armory = createDefaultArmoryState();
    const killGold = blitz ? 15 : 150;

    for (const cause of ['damage', 'gate'] as const) {
      it(`keeps all Endless wave bonuses and adds kill gold once on ${cause} defeat`, () => {
        const sim = new GameSim();
        sim.startEndless(armory, blitz);
        sim.kills = 98;
        clearWave(sim);
        expect(sim.goldEarned).toBe(65);
        clearWave(sim);
        expect(sim.goldEarned).toBe(65 + 85);
        expect(sim.kills).toBe(100);
        loseSquad(sim, cause);
        sim.step();
        expect(sim.consumeEvents().filter(e => e.kind === 'defeat')).toHaveLength(1);
        expect(sim.getSnapshot().goldEarned).toBe(65 + 85 + killGold);

        sim.startEndless(armory, blitz);
        expect(sim.goldEarned).toBe(0);
      });
    }

    it('keeps campaign consolation gold separate from Endless rewards', () => {
      const sim = new GameSim();
      sim.startEndless(armory, blitz);
      clearWave(sim);
      sim.startCampaignStage(CAMPAIGN_STAGES[0], armory, false, blitz);
      sim.kills = 100;
      loseSquad(sim, 'damage');
      expect(sim.goldEarned).toBe(killGold);
    });
  });
}

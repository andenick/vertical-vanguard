import { describe, expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../src/data/stages';
import { createDefaultArmoryState } from '../src/sim/armory';
import { GameSim } from '../src/sim/engine';
import { FIXED_DT } from '../src/sim/types';
import { pickSmartX } from './strategy';

const armory = createDefaultArmoryState();

function play(sim: GameSim, steer: boolean) {
  for (let i = 0; i < 60 * 85 && sim.status === 'playing'; i++) {
    if (steer && i % 12 === 0) sim.setTargetX(pickSmartX(sim));
    sim.step(FIXED_DT);
    if (sim.overdriveCharge >= 100 && (sim.boss || sim.enemies.length >= 8)) sim.triggerOverdrive();
    sim.consumeEvents();
  }
}

describe('Blitz', () => {
  it('starts in contact with two interleaved gun banks and paired explosive rounds', () => {
    const sim = new GameSim();
    sim.startCampaignStage(CAMPAIGN_STAGES[0], armory, true, true);
    expect(sim.enemies.length).toBe(195);
    expect(sim.enemies.every(e => e.z >= -25 && e.z < 0)).toBe(true);
    expect(sim.soldiers).toBe(220);
    expect(sim.weaponTier).toBe(4);
    expect(sim.scrollSpeed).toBeGreaterThan(1.65 * CAMPAIGN_STAGES[0].scrollSpeed);
    sim.step();
    expect(sim.projectiles).toHaveLength(8);
    for (let i = 1; i < 12; i++) sim.step();
    expect(sim.kills).toBeGreaterThan(0);
    for (let i = 12; i < 60; i++) sim.step();
    const shots = sim.consumeEvents().filter(e => e.kind === 'shot');
    expect(shots.some(e => e.tier === 6 && e.count === 2)).toBe(true);
    expect(shots.reduce((n,e) => n + e.count, 0)).toBeGreaterThanOrEqual(170);
  });

  it('locks artillery in world space and rewards dodging the warning', () => {
    const run = (dodge: boolean) => {
      const sim = new GameSim();
      sim.startCampaignStage(CAMPAIGN_STAGES[0], armory, true, true);
      for (let i=0;i<84;i++) sim.step();
      const shell = sim.hazards.find(h => h.source === 'artillery')!;
      expect(shell.x).toBe(0);
      expect(shell.telegraphDuration).toBeGreaterThan(1);
      if (dodge) sim.setTargetX(3.2);
      for (let i=0;i<80;i++) sim.step();
      expect(shell.x).toBe(0);
      expect(shell.exploded).toBe(true);
      return sim.soldiers;
    };
    expect(run(true)).toBeGreaterThan(run(false));
  });

  it('does not carry Blitz abilities back into Classic', () => {
    const sim = new GameSim();
    sim.startEndless(armory, true);
    sim.startCampaignStage(CAMPAIGN_STAGES[0], armory, true);
    expect(sim.soldiers).toBe(3);
    expect(sim.weaponTier).toBe(1);
    expect(sim.enemies).toHaveLength(0);
    expect(sim.overdriveCharge).toBe(0);
    expect(sim.bonusPierce).toBe(0);
    expect(sim.fireRateMult).toBe(1);
  });

  it('prevents center camping with automatic Volley in every campaign act', () => {
    for (const stage of CAMPAIGN_STAGES.filter(s => s.id === 1 || s.id === 7 || s.id === 13 || (s.id > 18 && s.id % 10 === 9))) {
      const sim = new GameSim();
      sim.startCampaignStage(stage, armory, true, true);
      play(sim, false);
      expect(sim.status, stage.name).toBe('defeat');
    }
  });

  it('reaches the first perk choice and immediately resumes with another army', () => {
    const sim = new GameSim();
    sim.startEndless(armory, true);
    play(sim, true);
    expect(sim.status).toBe('card_draft');
    sim.pickEndlessPerk(sim.draftOptions[0].id);
    expect(sim.wave).toBe(2);
    for(let i=0;i<31;i++)sim.step();
    expect(sim.enemies.length).toBeGreaterThan(165);
  });

  for (const stage of CAMPAIGN_STAGES) {
    it('clears ' + stage.id + ' with no upgrades and 200 ms steering', () => {
      const sim = new GameSim();
      sim.startCampaignStage(stage, armory, true, true);
      play(sim, true);
      expect(sim.status).toBe('victory');
    });
  }
});

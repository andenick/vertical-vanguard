import { describe, expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../src/data/stages';
import { createDefaultArmoryState } from '../src/sim/armory';
import { GameSim } from '../src/sim/engine';
import { FIXED_DT } from '../src/sim/types';
import { pickSmartX } from './strategy';

describe('Campaign stage solvability (Pure Mode, 0 Armory upgrades)', () => {
  const armory = createDefaultArmoryState();

  for (const stage of CAMPAIGN_STAGES) {
    it(`Stage ${stage.id}: ${stage.name} is winnable with 0 Armory upgrades`, () => {
      const sim = new GameSim();
      sim.startCampaignStage(stage, armory, true);
      const maxTicks = 60 * 110;
      for (let t = 0; t < maxTicks && sim.status === 'playing'; t++) {
        sim.setTargetX(pickSmartX(sim));
        sim.step(FIXED_DT);
        if (sim.overdriveCharge >= 100 && (sim.boss || sim.enemies.length >= 8)) {
          sim.triggerOverdrive();
        }
      }
      if (sim.status !== 'victory') {
        console.log(
          `FAILED Stage ${stage.id} (${stage.name}): status=${sim.status}, t=${sim.time.toFixed(1)}, soldiers=${sim.soldiers}, weapon=T${sim.weaponTier}, bossHp=${sim.boss ? Math.round(sim.boss.hp) : 'none'}/${stage.boss.hp}`,
        );
      }
      expect(sim.status).toBe('victory');
    });
  }
});

describe('Endless Gauntlet', () => {
  it('progresses into perk card draft and resumes next wave cleanly', () => {
    const sim = new GameSim();
    const armory = createDefaultArmoryState();
    sim.startEndless(armory);
    let sawDraft = false;

    for (let t = 0; t < 60 * 95; t++) {
      if (sim.status === 'card_draft') {
        sawDraft = true;
        expect(sim.draftOptions.length).toBe(3);
        sim.pickEndlessPerk(sim.draftOptions[0].id);
        expect(sim.status).toBe('playing');
        expect(sim.wave).toBeGreaterThanOrEqual(2);
        break;
      }
      if (sim.status !== 'playing') break;
      sim.setTargetX(pickSmartX(sim));
      sim.step(FIXED_DT);
      if (sim.overdriveCharge >= 100) sim.triggerOverdrive();
    }

    expect(Number.isNaN(sim.playerX)).toBe(false);
    expect(Number.isNaN(sim.soldiers)).toBe(false);
    expect(sawDraft).toBe(true);
  });
});

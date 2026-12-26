import { describe, it, expect } from 'vitest';
import { CAMPAIGN_STAGES } from '../src/data/stages';
import { createDefaultArmoryState, ARMORY_UPGRADE_DEFS } from '../src/sim/armory';
import { blitzEncounter } from '../src/sim/blitz';
import { GameSim } from '../src/sim/engine';
import { computeFormationOffsets, deployedWidth } from '../src/sim/formation';
import { rankFor } from '../src/sim/difficulty';
import { effectiveSquadCount, WEAPON_SPECS } from '../src/sim/weapons';

describe('Battalions', () => {
  it('fills distinct ranks up to the mobile budget and preserves the Classic limit', () => {
    for (const n of [0, 1, 60, 97, 161, 220, 300, 301, 360, 421, 540, 1200]) {
      const w = deployedWidth(n, 0, null);
      const slots = computeFormationOffsets(n, w, true);
      expect(slots.length).toBe(Math.min(540, n));
      expect(new Set(slots.map(s => s.ox + ',' + s.oz)).size).toBe(slots.length);
      expect(slots.every(s => s.oz >= -4.101 && s.oz <= 2.051 && Math.abs(s.ox) < w / 2)).toBe(true);
    }
    expect(computeFormationOffsets(220, 3)).toHaveLength(60);
  });

  it('keeps the outer files inside a split road', () => {
    const divider = {id: 1, x: 0, halfWidth: .45, zStart: 0, zEnd: 9};
    for (const x of [-3.1, -2.35, 2.35, 3.1]) {
      const slots = computeFormationOffsets(360, deployedWidth(360, x, divider), true);
      expect(slots.every(s => Math.abs(s.ox + x) < 5 && Math.abs(s.ox + x) > .45)).toBe(true);
    }
  });

  it('offers plasma then siege in every Blitz stage before the boss', () => {
    for (const stage of CAMPAIGN_STAGES) {
      const {events, boss} = blitzEncounter(stage, stage.id, rankFor(stage.id));
      const crates = events.flatMap(e => e.type === 'barrel' && e.reward.kind === 'weapon'
        ? [{at:e.at, tier:e.reward.tier}] : []);
      expect(crates.slice(0, 2).map(e => e.tier), stage.name).toEqual([5, 6]);
      expect(crates[1].at - crates[0].at).toBeGreaterThan(2);
      expect(boss.at - crates[1].at).toBeGreaterThan(2);
    }
  });

  it('increases actual plasma penetration, mortar blast radius and total salvo damage', () => {
    for (const tier of [5, 6] as const) {
      const sim = new GameSim();
      sim.startCampaignStage(CAMPAIGN_STAGES[0], createDefaultArmoryState(), true, true);
      sim.weaponTier = tier;
      sim.step();
      const shots = sim.projectiles;
      const multiplier = tier === 5 ? 1.4 : 1.8;
      expect(shots.length).toBe(tier === 5 ? 8 : 3);
      expect(shots[0].pierceLeft).toBe(tier === 5 ? 6 : 2);
      expect(shots[0].splashRadius).toBe(tier === 5 ? 0 : 3.5);
      const fullVolley = 2 * shots.reduce((sum, p) => sum + p.damage, 0);
      expect(fullVolley).toBeCloseTo(WEAPON_SPECS[tier].damage * effectiveSquadCount(44) * sim.damageMult * multiplier);
      expect(sim.fireCooldown).toBeCloseTo(1 / (2 * 1.25 * WEAPON_SPECS[tier].fireRate * sim.fireRateMult) - 1/60);
    }
  });

  it('displays the applied Blitz bonuses and keeps saved ranks compatible with Classic and Pure', () => {
    const armory = createDefaultArmoryState();
    armory.upgrades.startSquad = armory.upgrades.damage = armory.upgrades.fireRate = 2;
    const sim = new GameSim();
    sim.startCampaignStage(CAMPAIGN_STAGES[0], armory, false, true);
    expect(sim.soldiers).toBe(230);
    expect(sim.damageMult).toBeCloseTo(1.65 * 1.32);
    expect(sim.fireRateMult).toBeCloseTo(1.48 * 1.24);
    expect(ARMORY_UPGRADE_DEFS.slice(0,3).map(d => d.formatBonus(2, true))).toEqual(['+10 soldiers', '+32% DMG', '+24% ROF']);
    sim.startCampaignStage(CAMPAIGN_STAGES[0], armory, false);
    expect(sim.soldiers).toBe(5);
    expect(sim.damageMult).toBeCloseTo(1.2);
    expect(sim.fireRateMult).toBeCloseTo(1.16);
    sim.startCampaignStage(CAMPAIGN_STAGES[0], armory, true, true);
    expect(sim.soldiers).toBe(220);
    expect(sim.damageMult).toBeCloseTo(1.65);
  });
});

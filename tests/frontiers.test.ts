import { describe, expect, it, vi } from 'vitest';
import { CAMPAIGN_STAGES, getStageById } from '../src/data/stages';
import { CHAPTERS, buildFrontier } from '../src/data/frontiers';
import { createDefaultArmoryState, loadArmoryState } from '../src/sim/armory';
import { atRank, CAMPAIGN_SIZE, rankFor, RANKS } from '../src/sim/difficulty';
import { generateEndlessWave } from '../src/sim/endless';
import { GameSim } from '../src/sim/engine';
import { HOSTILES, applyAuras } from '../src/sim/roster';
import { FIXED_DT, type EnemyEntity } from '../src/sim/types';

const expansion = CAMPAIGN_STAGES.slice(18);

describe('The Thirteen Frontiers', () => {
  it('adds 100 distinct and repeatable encounters in ten chapters', () => {
    expect(CAMPAIGN_STAGES).toHaveLength(CAMPAIGN_SIZE);
    expect(expansion).toHaveLength(100);
    expect(CHAPTERS).toHaveLength(13);
    expect(new Set(expansion.map(s => s.name)).size).toBe(100);
    const layouts = new Set<string>();
    expansion.forEach((s, i) => {
      expect(s.id).toBe(19 + i);
      expect(s.act).toBe(4 + Math.floor(i / 10));
      expect(s).toEqual(buildFrontier(i));
      expect(s.events.every(e => e.at >= 0 && e.at < s.boss.at)).toBe(true);
      // Ignore names, pair IDs, stats and timing when comparing tactical layouts.
      layouts.add(s.events.map(e => e.type === 'pack' ? e.kind :
        e.type === 'gate' ? e.op : e.type === 'barrel' ? e.reward.kind : e.type).join('/'));
    });
    expect(layouts.size).toBe(100);
    expect(new Set(expansion.map(s => s.boss.kind)).size).toBe(4);
  });

  it('introduces two new hostiles per chapter and mixes them with veterans', () => {
    expect(new Set(HOSTILES).size).toBe(24);
    for (const stage of expansion) {
      const known = 4 + (stage.act - 3) * 2;
      const enemies = new Set(stage.events.flatMap(e =>
        e.type === 'pack' && e.kind !== 'neutral' ? [e.kind] : []));
      expect(enemies.has(HOSTILES[known - 1])).toBe(true);
      expect(enemies.has(HOSTILES[known - 2])).toBe(true);
      expect([...enemies].every(kind => HOSTILES.indexOf(kind) < known)).toBe(true);
      expect(enemies.size).toBeGreaterThan(2);
    }
  });

  it('rotates the full roster through Endless and remixes partners on the next cycle', () => {
    const seen = new Set<string>();
    const waves = Array.from({length: 12}, (_, i) => generateEndlessWave(i + 1, 100, 4));
    for (const {events, boss} of waves) {
      events.forEach((e, i) => {
        expect(e.at).toBeGreaterThanOrEqual(events[i - 1]?.at ?? 4);
        expect(e.at).toBeLessThan(boss.at);
        if (e.type === 'pack') seen.add(e.kind);
      });
    }
    expect(seen).toEqual(new Set(HOSTILES));
    const kinds = (i: number) => waves[i].events.flatMap(e => e.type === 'pack' ? [e.kind] : []);
    expect(kinds(1)).toContain('pikeman');
    expect(kinds(11)).toContain('medic');
    expect(kinds(11)).not.toContain('pikeman');
  });

  it('covers 24 ranks and scales combat without changing the authored level', () => {
    expect(RANKS).toHaveLength(24);
    expect(new Set(CAMPAIGN_STAGES.map(s => rankFor(s.id))).size).toBe(24);
    const base = getStageById(70);
    const original = structuredClone(base);
    let previous = atRank(base, 1);
    for (let rank = 2; rank <= 24; rank++) {
      const level = atRank(base, rank);
      expect(level.boss.hp).toBeGreaterThan(previous.boss.hp);
      expect(level.scrollSpeed).toBeGreaterThan(previous.scrollSpeed);
      expect(level.goldReward).toBeGreaterThan(previous.goldReward);
      previous = level;
    }
    expect(atRank(base, 0)).toEqual(original);
    expect(base).toEqual(original);
    expect(atRank(base, 99).rank).toBe(24);
    expect(atRank(base, NaN).rank).toBe(rankFor(base.id));
  });

  it('unlocks Copper March for returning winners and preserves progress beyond 18', () => {
    const saved = { highestUnlocked: 18, stageStars: {18: 0} };
    vi.stubGlobal('localStorage', {getItem: () => JSON.stringify(saved)});
    try {
      expect(loadArmoryState().highestUnlocked).toBe(18);
      saved.stageStars[18] = 2;
      expect(loadArmoryState().highestUnlocked).toBe(19);
      saved.highestUnlocked = 101;
      expect(loadArmoryState().highestUnlocked).toBe(101);
      saved.highestUnlocked = 999;
      expect(loadArmoryState().highestUnlocked).toBe(118);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('caps a converted gate even during sustained firing', () => {
    const sim = new GameSim();
    sim.startCampaignStage({...expansion[0], startSoldiers: 40,
      events: [{type:'gate', at:0, x:0, width:5, op:'add', value:-2, shootable:true, maxGain:12}],
    }, createDefaultArmoryState(), true);
    for (let i = 0; i < 600; i++) sim.step(FIXED_DT);
    expect(sim.soldiers).toBe(52);
  });

  it('layers support auras without stacking heals or buffing neutral recruits', () => {
    const sim = new GameSim();
    sim.startCampaignStage({...expansion[0],
      events: [{type:'pack', at:0, kind:'raider', count:1, x:0, spreadX:1, spreadZ:1, hp:100}],
    }, createDefaultArmoryState(), true);
    sim.step(FIXED_DT);
    const troop = (kind: EnemyEntity['kind']): EnemyEntity => ({...sim.enemies[0], kind, hp:50});
    const target = troop('raider'), recruit = troop('neutral');
    applyAuras([troop('medic'), troop('medic'), troop('drummer'), troop('warder'), target, recruit], 1);
    expect(target.hp).toBeCloseTo(65);
    expect(target.rallied && target.warded).toBe(true);
    expect(recruit.hp).toBe(50);
    expect(recruit.rallied || recruit.warded).toBe(false);
    applyAuras([target], 1);
    expect(target.rallied || target.warded || target.healing).toBe(false);
  });
});

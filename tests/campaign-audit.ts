import { CAMPAIGN_STAGES } from '../src/data/stages';
import { CHAPTERS } from '../src/data/frontiers';
import { createDefaultArmoryState } from '../src/sim/armory';
import { GameSim } from '../src/sim/engine';
import { FIXED_DT, type StageConfig } from '../src/sim/types';
import { pickSmartX } from './strategy';

// The three routes share the same automatic Overdrive trigger.
function run(stage: StageConfig, decisionTicks: number) {
  const sim = new GameSim();
  sim.startCampaignStage(stage, createDefaultArmoryState(), true);
  let peak = sim.soldiers;
  for (let tick = 0; tick < 6000 && sim.status === 'playing'; tick++) {
    if (decisionTicks && tick % decisionTicks === 0) sim.setTargetX(pickSmartX(sim));
    sim.step(FIXED_DT);
    if (sim.overdriveCharge >= 100 && (sim.boss || sim.enemies.length >= 8)) sim.triggerOverdrive();
    sim.consumeEvents();
    peak = Math.max(peak, sim.soldiers);
  }
  return { win: sim.status === 'victory', peak, bossTime: sim.time - stage.boss.at };
}

const failures: number[] = [];
const summary = CHAPTERS.slice(3).map((chapter, index) => {
  const stages = CAMPAIGN_STAGES.filter(s => s.act === index + 4);
  let fast = 0, slow = 0, center = 0, peak = 0, seconds = 0;
  for (const stage of stages) {
    const a = run(stage, 1);
    const b = run(stage, 12);
    if (!a.win || !b.win) failures.push(stage.id);
    fast += Number(a.win);
    slow += Number(b.win);
    center += Number(run(stage, 0).win);
    peak = Math.max(peak, a.peak, b.peak);
    if (a.win) seconds += a.bossTime;
  }
  return { chapter, fast, slow, center, peak, meanBossSeconds: +(seconds / fast).toFixed(1) };
});
console.table(summary);
if (failures.length) throw new Error('Route failures in stages ' + failures.join(', '));

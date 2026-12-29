import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { CAMPAIGN_STAGES } from '../src/data/stages';
import { createDefaultArmoryState } from '../src/sim/armory';
import { GameSim } from '../src/sim/engine';
import { PLAYER_Z } from '../src/sim/types';
import { HUD } from '../src/ui/HUD';
import { ArmyReport } from '../src/ui/ArmyReport';

const armory = createDefaultArmoryState();
const noop = () => {};

function hud(sim: GameSim) {
  return renderToStaticMarkup(createElement(HUD, {
    snap: sim.getSnapshot(), blitz: sim.blitz, muted: true,
    onToggleMute: noop, onPause: noop, onOverdrive: noop,
  }));
}

for (const blitz of [true, false]) {
  it(`shows a full active ring at the start of a ${blitz ? 'Blitz' : 'Classic'} Volley`, () => {
    const sim = new GameSim();
    sim.startEndless(armory, blitz);
    sim.overdriveCharge = 100;
    expect(hud(sim)).toContain('volley-hint');
    expect(sim.triggerOverdrive()).toBe(true);
    expect(sim.triggerOverdrive()).toBe(false);
    expect(sim.overdriveTimer).toBe(blitz ? 1.85 : 3.2);
    expect(hud(sim)).toContain('--active-pct:100%');
    sim.overdriveTimer /= 2;
    expect(hud(sim)).toContain('--active-pct:50%');
    expect(sim.getSnapshot().volleys).toBe(1);
    sim.startEndless(armory, blitz);
    expect(sim.getSnapshot().volleys).toBe(0);
  });
}

it('tracks the high water mark and casualties even beyond the visible ranks', () => {
  const sim = new GameSim();
  sim.startCampaignStage(CAMPAIGN_STAGES[0], armory, true, true);
  const gate = sim.gates.find(g => g.op === 'add')!;
  Object.assign(gate, { x: 0, z: PLAYER_Z, value: 320 });
  sim.step();
  expect(sim.soldiers).toBe(540);
  expect(hud(sim)).not.toContain('in reserve');
  sim.gates.push({ ...gate, id: -2, consumed: false, z: PLAYER_Z, value: 80 });
  sim.step();
  expect(hud(sim)).toContain('80 in reserve');
  expect(sim.getSnapshot()).toMatchObject({ startingSoldiers: 220, peakSoldiers: 620, recruited: 400 });
  sim.gates.push({ ...gate, id: -1, consumed: false, z: PLAYER_Z, value: -900 });
  sim.step();
  expect(sim.status).toBe('defeat');
  expect(hud(sim)).not.toContain('in reserve');
  expect(sim.getSnapshot()).toMatchObject({ soldiers: 0, peakSoldiers: 620, recruited: 400 });
  const report = renderToStaticMarkup(createElement(ArmyReport, { snap: sim.getSnapshot(), blitz: true }));
  expect(report).toContain('620</strong>Lost');
  sim.startEndless(armory);
  expect(sim.getSnapshot()).toMatchObject({ startingSoldiers: 2, peakSoldiers: 2, recruited: 0 });
});

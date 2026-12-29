// Run separately from Vitest with npx vite-node tests/blitz-audit.ts > blitz.csv
import { CAMPAIGN_STAGES, getStageById } from '../src/data/stages';
import { ARMORY_UPGRADE_DEFS, createDefaultArmoryState, MAX_UPGRADE_RANK } from '../src/sim/armory';
import { GameSim } from '../src/sim/engine';
import { FIXED_DT, MAX_BLITZ_SOLDIERS, OVERDRIVE_CHARGE_MAX, PLAYER_Z } from '../src/sim/types';
import { pickSmartX } from './strategy';

// Cover every act, with extra attention to past bottlenecks and the finale.
const sample = [1, 7, 13, 18, 19, 29, 39, 49, 59, 69, 70, 79, 85, 89, 99, 103, 106, 109, 117, 118];
declare const process: { argv: string[] };
const full = process.argv.includes('--full');
const routes = full
  ? ['200ms', '500ms', 'recruits', 'power', 'idle'] as const
  : ['200ms', '500ms', 'noVolley', 'maxArmory', 'recruits', 'power'] as const;
type Route = (typeof routes)[number];

function run(id: number, route: Route) {
  const sim = new GameSim();
  const armory = createDefaultArmoryState();
  if (route === 'maxArmory') {
    for (const { key } of ARMORY_UPGRADE_DEFS) armory.upgrades[key] = MAX_UPGRADE_RANK;
  }
  sim.startCampaignStage(getStageById(id), armory, route !== 'maxArmory', true);
  if (sim.stageId !== id) throw new Error('Unknown stage ' + id);
  const start = sim.soldiers;
  const opening = sim.gates.filter(g => g.pairId === 'blitz');
  const target = route === 'recruits' ? 'add' : route === 'power' ? 'stat' : null;
  const interval = route === '200ms' ? 12 : 30;
  let attacks = 0;
  let choice = 'miss';
  let peak = start, gained = 0, contact = 0, strikes = 0, blocks = 0, volleys = 0, tells = 0, overCap = 0;
  const times = { gain: 0, loss: 0, gate: 0, plasma: 0, mortar: 0, boss: 0 };
  for (let tick = 0; tick < 85 / FIXED_DT && sim.status === 'playing'; tick++) {
    if (route !== 'idle' && tick % interval === 0) {
      // Prioritize this lane for the final ~1 second before the opening pair.
      const gate = opening.find(g => g.op === target && !g.consumed && g.z >= PLAYER_Z - 6 && g.z < PLAYER_Z);
      sim.setTargetX(gate?.x ?? pickSmartX(sim));
    }
    sim.step(FIXED_DT);
    if (route !== 'noVolley' && sim.overdriveCharge >= OVERDRIVE_CHARGE_MAX &&
        (sim.boss || sim.enemies.length >= 8)) sim.triggerOverdrive();

    if (sim.enemies.some(e => !e.dead && e.melee !== undefined)) contact++;
    peak = Math.max(peak, sim.soldiers);
    if (sim.soldiers > MAX_BLITZ_SOLDIERS) overCap++;
    for (const event of sim.consumeEvents()) {
      switch (event.kind) {
        case 'squad_gain':
          times.gain ||= sim.time;
          gained += event.amount;
          break;
        case 'squad_loss': times.loss ||= sim.time; break;
        case 'gate_trigger': {
          const gate = opening.find(g => g.id === event.id);
          if (gate) {
            times.gate = sim.time;
            choice = gate.op;
          }
          break;
        }
        case 'weapon_upgrade':
          if (event.tier === 5) times.plasma ||= sim.time;
          if (event.tier === 6) times.mortar ||= sim.time;
          break;
        case 'boss_spawn': times.boss = sim.time; break;
        case 'boss_telegraph': tells++; break;
        case 'boss_impact': if (event.attackType) attacks++; break;
        case 'overdrive': volleys++; break;
        case 'melee_hit':
          strikes++;
          if (event.blocked) blocks++;
          break;
      }
    }
  }
  if (sim.status !== 'victory' && sim.status !== 'defeat') throw new Error('Timeout ' + id + ' ' + route);
  return {
    id, rank: sim.rank, route, status: sim.status, stars: sim.stars, duration: sim.time, choice,
    ...times, contact: contact * FIXED_DT, strikes, blocks, volleys, tells, attacks, start, gained,
    lost: start + gained - sim.soldiers, peak, overCap: overCap * FIXED_DT, end: sim.soldiers,
  };
}

// Standard output is a CSV. Print a quick comparison to standard error.
type Result = ReturnType<typeof run>;
const results: Result[] = [];
for (const id of full ? CAMPAIGN_STAGES.map(s => s.id) : sample) {
  for (const route of routes) {
    const row = run(id, route);
    if (!results.length) console.log(Object.keys(row).join(','));
    results.push(row);
    console.log(Object.values(row).map(v => typeof v === 'number' ? +v.toFixed(3) : v).join(','));
  }
}

console.error('Route | Wins | Plasma | Mortar | Mean contact (s) | Mean strikes | Mean losses | Wins before first boss attack');
for (const route of routes) {
  const rows = results.filter(row => row.route === route);
  const wins = rows.filter(row => row.status === 'victory');
  const mean = (key: 'contact' | 'strikes' | 'lost') =>
    (rows.reduce((total, row) => total + row[key], 0) / rows.length).toFixed(2);
  console.error([
    route, wins.length + '/' + rows.length,
    rows.filter(row => row.plasma).length, rows.filter(row => row.mortar).length,
    mean('contact'), mean('strikes'), mean('lost'), wins.filter(row => !row.attacks).length,
  ].join(' | '));
}

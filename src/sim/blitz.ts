import { profile } from './roster';
import type { BossConfig, StageTimelineEvent } from './types';

interface Encounter {
  events: StageTimelineEvent[];
  boss: BossConfig;
}

export const BLITZ_START = 220;
export const GUARDS_PER_RALLY = 20;
export const RALLY_RECRUITS = 10;
// Five soldiers share a stream of fire. Losses still remove individual bodies.
export const FIRE_TEAM = 5;

// Keep the authored lane puzzles and specialists. Add a close-range vanguard,
// then alternate full-width ranks with flanking detachments between objectives.
export function blitzEncounter(encounter: Encounter, id: number, rank: number, start = 0, endless = false) {
  const pressure = (rank - 1) / 23;
  const speed = 5.55 + pressure * .55;
  const flank = id % 2 ? -1 : 1;
  const events: StageTimelineEvent[] = [];
  const pace = endless ? 1 : 1.14;
  const at = (time: number) => start + (time - start) * pace;
  const patterns = ['line', 'wedge', 'pincer', 'diagonal'] as const;
  const hp = 6 + pressure * 5;
  const damage = 16 + pressure * 4;

  // Attack from inside the camera frustum on frame one. Small spacing keeps
  // distinct files visible. Keep the first lines in their lanes for dodging.
  for (let row = 0; row < 18; row++) {
    const heavy = row === 1 || row % 5 === 4;
    const kind = heavy ? 'shield' : (row + id) % 4 === 0 ? 'runner' : 'raider';
    events.push({
      type: 'pack', kind, at: start, spawnZ: -3.85 - row * 1.03,
      x: 0, count: 17, columns: 17, front: patterns[(id - 1) % 4], spreadX: 8.45, spreadZ: 0,
      hp: hp * (heavy ? 17 : 1), damage: damage * (heavy ? 1.15 : 1),
      speed: 4.15 + pressure * .4, steerSpeed: .2,
    });
  }
  // From Storm Crossing onward, a larger column can survive the detour to
  // the first weapon. Keep the displayed choice stable across rank overrides.
  const recruits = !endless && id >= 69 ? 110 : 75;
  events.push(
    {type: 'gate', at: start, spawnZ: -26, pairId: 'blitz', x: 2.5 * flank, width: 4, op: 'add', value: recruits},
    {type: 'gate', at: start, spawnZ: -26, pairId: 'blitz', x: -2.5 * flank, width: 4, op: 'stat',
      value: 0, statType: id % 3 ? 'damage' : 'fireRate', statValue: id % 3 ? .35 : .28},
  );

  for (const original of encounter.events) {
    const time = at(original.at);
    if (original.type === 'pack' && original.kind !== 'neutral') {
      const p = profile(original.kind);
      const special = !!p.shot || p.gear === 'staff';
      const count = special ? Math.min(5, original.count + 1) : Math.min(65, original.count * 2 + 6);
      events.push({
        ...original, at: time, count,
        hp: Math.min(original.hp * 2.15, 62 * p.hp) + hp,
        damage: (original.damage ?? p.damage) * (1.4 + pressure * .65),
        spreadZ: Math.max(original.spreadZ, count / 5.5), steerSpeed: original.steerSpeed ?? p.turn,
        speed: Math.min(5.4, original.speed ?? 4.7 * p.speed),
      });
    } else if (original.type === 'barrel') {
      const reward = original.reward;
      events.push({
        ...original, at: time, hp: Math.min(140, original.hp * 2 + 14),
        reward: reward.kind === 'weapon' ? {kind: 'weapon', tier: reward.tier === 6 ? 6 : 5}
          : reward.kind === 'soldiers' ? {kind: 'soldiers', amount: (reward.amount + 9) * FIRE_TEAM} : reward,
      });
    } else if (original.type === 'gate' && original.shootable) {
      events.push({...original, at: time, maxGain: 100});
    } else if (original.type === 'gate' && original.op === 'add' && original.value > 0) {
      events.push({...original, at: time, value: original.value * FIRE_TEAM});
    } else {
      events.push({...original, at: time});
    }
  }

  // Each mission offers both upgrades. Place the second crate between the
  // original objectives to keep the strongest weapon attainable in Act I.
  const weapons = events.filter(e => e.type === 'barrel' && e.reward.kind === 'weapon')
    .sort((a,b) => a.at - b.at);
  const first = weapons[0];
  if (first?.type === 'barrel') first.reward = {kind: 'weapon', tier: 5};
  const second = weapons[1];
  if (second?.type === 'barrel') second.reward = {kind: 'weapon', tier: 6};
  else {
    const middle = at(encounter.boss.at) - start;
    let t = start + middle * .53;
    while (events.some(e => (e.type === 'gate' || e.type === 'barrel') && Math.abs(e.at-t) < .68)
      && t < start + middle - 4) t += .35;
    events.push({type: 'barrel', at: t, x: flank * 2.35, hp: 64 + rank * 2, reward: {kind: 'weapon', tier: 6}});
  }

  // Two late missions offer mid-road rescues before the shield columns meet.
  if (!endless && (id === 103 || id === 106)) {
    events.push({type: 'pack', at: 1.55, kind: 'neutral', count: 10, x: 0, hp: 1,
      value: id === 106 ? 10 : 4, spreadX: 4.2, spreadZ: 2.3});
  }

  const bossAt = at(encounter.boss.at);
  // Fill quiet stretches with alternating reinforcement lanes. Leave a
  // readable interval between gates and keep the final choice before the boss.
  const transit = 52 / speed;
  let nextSide = -flank;
  for (let t = start; t + transit < bossAt - 1; t += .5) {
    if (events.some(e => e.type === 'gate' && Math.abs(e.at - t) < 2.6)) continue;
    events.push({type: 'gate', at: t, x: nextSide * 2.6, width: 3.5, op: 'add', value: 65});
    nextSide *= -1;
    t += 5;
  }

  // Place kegs just in front of the columns to reward cross-lane aim.
  for (let wave = 0, t = start + .45; t < bossAt - 4; t += 2.55 - pressure * .25, wave++) {
    const side = (wave % 2 ? -1 : 1) * flank;
    const broad = (wave + id) % 3 !== 2;
    const columns = broad ? 17 : 11;
    const rows = 10 + Math.floor(pressure * 2) + (wave % 2);
    events.push({
      type: 'pack', at: t, kind: broad ? 'raider' : 'runner', x: broad ? 0 : side * 2,
      count: columns * rows, columns, front: patterns[(id + wave) % 4], spreadX: broad ? 8.45 : 5.3, spawnZ: -31, spreadZ: (rows - 1) * .98,
      speed: (broad ? 4.6 : 4.9) + pressure * .45, steerSpeed: .34,
      hp: hp * (3.2 + wave * .23), damage: damage * 1.35,
    });
    // Two ranks of plated guards march just ahead of alternate columns.
    if (wave % 2 === 0) {
      events.push({type: 'pack', kind: 'shield', at: t, x: 0, spawnZ: -24.6,
        count: 34, columns: 17, spreadX: 8.45, spreadZ: 1.15,
        speed: 4.6 + pressure * .45, steerSpeed: .12,
        hp: hp * (29 + wave * 2.5), damage: damage * 1.4});
    }
    if (wave % 3 === 0 && !events.some(e => e.type === 'barrel' && Math.abs(e.at - t) < .75)) {
      events.push({type: 'barrel', at: t, x: side * 2.4, hp: 18, spawnZ: -35,
        reward: {kind: 'explosive', radius: 6.4, damage: 95}});
    }
  }
  const boss = {...encounter.boss, at: bossAt, hp: Math.round(
    endless ? Math.max(4200, encounter.boss.hp * 1.3) :
      9500 + 9300 * pressure + encounter.boss.hp * .82
  )};
  events.sort((a,b) => a.at-b.at);
  return {events, boss, speed};
}

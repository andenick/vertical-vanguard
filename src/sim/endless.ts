import { HOSTILES, ROSTER } from './roster';
import type {
  BiomeId,
  BossConfig,
  BossKind,
  EndlessPerk,
  StageTimelineEvent,
  WeaponTier,
} from './types';

export const ENDLESS_PERKS: EndlessPerk[] = [
  {
    id: 'twin_volley',
    title: 'Twin Volley',
    desc: '+1 extra projectile per soldier every burst.',
    icon: 'twin',
    badge: '+1 SHOT',
  },
  {
    id: 'gate_breaker',
    title: 'Gate Breaker',
    desc: 'Shootable red gates tick up +2 faster per hit.',
    icon: 'gate',
    badge: '+2 GATE',
  },
  {
    id: 'pierce_plus',
    title: 'Piercing Steel',
    desc: 'All bullets pierce +1 additional target.',
    icon: 'pierce',
    badge: '+1 PIERCE',
  },
  {
    id: 'explosive_crits',
    title: 'Powder Rounds',
    desc: 'Slain enemies erupt for splash damage.',
    icon: 'explosive',
    badge: 'AOE BLAST',
  },
  {
    id: 'reinforce_15',
    title: 'Veteran Reinforcements',
    desc: 'Deploy +15 armored blue riflemen immediately.',
    icon: 'squad',
    badge: '+15 TROOPS',
  },
  {
    id: 'overclock_rof',
    title: 'Rapid Loader',
    desc: 'Squad fire rate increased by +30%.',
    icon: 'rate',
    badge: '+30% ROF',
  },
  {
    id: 'barrel_buster',
    title: 'Barrel Breaker',
    desc: '+50% bonus damage against barrels.',
    icon: 'barrel',
    badge: '+50% BRL',
  },
  {
    id: 'vanguard_shield',
    title: 'Bastion Plating',
    desc: '+25% max soldier HP and instant energy shield.',
    icon: 'shield',
    badge: '+25% HP',
  },
];

export function rollEndlessPerks(seed: number, activePerkIds: string[]): EndlessPerk[] {
  const pool = ENDLESS_PERKS.filter((p) => {
    if (p.id === 'twin_volley' || p.id === 'explosive_crits') {
      return !activePerkIds.includes(p.id);
    }
    return true;
  });
  const picked: EndlessPerk[] = [];
  let s = Math.abs(Math.floor(seed * 9973 + 17));
  const working = [...pool];
  while (picked.length < 3 && working.length > 0) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const idx = s % working.length;
    picked.push(working.splice(idx, 1)[0]);
  }
  return picked;
}

export function getEndlessBiome(wave: number): BiomeId {
  const cycle = ['town', 'forest', 'bridge'] as const;
  return cycle[(wave - 1) % cycle.length];
}

export function generateEndlessWave(
  wave: number,
  currentDps: number,
  baseStartTime: number,
): { events: StageTimelineEvent[]; boss: BossConfig; endAt: number } {
  const safeDps = Math.max(8, currentDps);
  const biome = getEndlessBiome(wave);
  const scrollSpeed = Math.min(8.2, 5.8 + (wave - 1) * 0.25);
  const t0 = baseStartTime;
  const events: StageTimelineEvent[] = [];

  const desiredTier = Math.min(6, 1 + Math.floor((wave + 1) / 1.5)) as WeaponTier;
  const barrelBaseHp = Math.round(Math.max(8, safeDps * 0.28));
  const gateFlipBudget = Math.max(6, Math.round(safeDps * 0.55));
  const packHp = Math.max(3, Math.round(safeDps * 0.08 + wave * 1.6));

  // Opening pair: barrel vs shootable red gate
  const leftSide = wave % 2 === 1 ? -2.7 : 2.7;
  events.push({
    type: 'barrel',
    at: t0 + 1.0,
    x: leftSide,
    hp: barrelBaseHp,
    reward: { kind: 'weapon', tier: desiredTier },
  });
  events.push({
    type: 'gate',
    at: t0 + 1.0,
    x: -leftSide,
    width: 3.4,
    op: 'add',
    value: -Math.min(45, Math.round(gateFlipBudget * 0.6)),
    shootable: true,
  });

  // Pack 1
  events.push({
    type: 'pack',
    at: t0 + 5.0,
    kind: wave % 3 === 0 ? 'runner' : 'raider',
    x: -leftSide * 0.6,
    count: Math.min(18, 6 + wave * 2),
    spreadX: 3.6,
    spreadZ: 3.0,
    hp: packHp,
    damage: 14 + wave,
  });

  // Mid explosive keg + shield line
  events.push({
    type: 'barrel',
    at: t0 + 10.5,
    x: 0,
    hp: Math.max(6, Math.round(barrelBaseHp * 0.7)),
    reward: { kind: 'explosive', radius: 4.0, damage: packHp * 4 },
  });
  events.push({
    type: 'pack',
    at: t0 + 11.4,
    kind: 'shield',
    x: -2.0,
    count: Math.min(10, 3 + Math.floor(wave * 0.8)),
    spreadX: 2.8,
    spreadZ: 1.5,
    hp: Math.round(packHp * 2.2),
    damage: 18 + wave,
  });
  events.push({
    type: 'pack',
    at: t0 + 12.2,
    kind: 'bombardier',
    x: 2.4,
    count: Math.min(4, 1 + Math.floor(wave / 2)),
    spreadX: 2.2,
    spreadZ: 1.4,
    hp: Math.round(packHp * 1.4),
    damage: 16 + wave,
  });

  // Split bridge divider with binary math/stat gate decision
  const pairId = `endless_pair_${wave}`;
  if (biome === 'bridge' || wave >= 2) {
    events.push({
      type: 'divider',
      at: t0 + 17.5,
      x: 0,
      length: 22,
      halfWidth: 0.45,
    });
  }
  events.push({
    type: 'gate',
    at: t0 + 19.5,
    pairId,
    x: -2.55,
    width: 4.0,
    op: wave % 2 === 0 ? 'mul' : 'stat',
    value: wave % 2 === 0 ? 2 : 0,
    statType: wave % 2 === 0 ? undefined : 'fireRate',
    statValue: wave % 2 === 0 ? undefined : 0.18,
    shootable: false,
  });
  events.push({
    type: 'gate',
    at: t0 + 19.5,
    pairId,
    x: 2.55,
    width: 4.0,
    op: 'add',
    value: 6 + wave * 3,
    shootable: false,
  });

  // Pre-boss reinforcement barrels & surge
  events.push({
    type: 'barrel',
    at: t0 + 24.5,
    x: -2.8,
    hp: Math.round(barrelBaseHp * 1.25),
    reward: { kind: 'soldiers', amount: 4 + wave },
  });
  events.push({
    type: 'barrel',
    at: t0 + 24.5,
    x: 2.8,
    hp: Math.round(barrelBaseHp * 1.15),
    reward: { kind: 'fireRate', bonus: 0.15 },
  });
  events.push({
    type: 'pack',
    at: t0 + 28.5,
    kind: 'raider',
    x: 0,
    count: Math.min(26, 10 + wave * 2),
    spreadX: 6.4,
    spreadZ: 4.0,
    hp: Math.round(packHp * 1.15),
    damage: 14 + wave,
  });

  // Keep the first draft accessible. Reuse the campaign's ten pairs across
  // the opening and final packs, changing partners after each full rotation.
  if (wave >= 2) {
    const cycle = Math.floor((wave - 2) / 10);
    const pair = (wave - 2) % 10;
    const partners = [
      HOSTILES[4 + pair * 2],
      HOSTILES[5 + ((pair + cycle) % 10) * 2],
    ];
    for (const [slot, kind] of partners.entries()) {
      const profile = ROSTER[kind];
      events.push({
        type: 'pack',
        at: t0 + (slot === 0 ? 5.25 : 28.75),
        x: slot === 0 ? leftSide * 0.55 : -leftSide * 0.5,
        kind,
        count: Math.min(profile.shot || profile.gear === 'staff' ? 2 : 5, 1 + Math.floor(wave / 4)),
        spreadX: 2.4,
        spreadZ: 1.6,
        hp: Math.round(packHp * profile.hp),
        damage: profile.damage + wave,
      });
    }
    // Endless consumes events in order, without the campaign's initial sort.
    events.sort((a, b) => a.at - b.at);
  }

  const bossOrder: BossKind[] = [
    'orc_warlord',
    'crimson_juggernaut',
    'inferno_demon',
    'siege_colossus',
  ];
  const bossNames: Record<BossKind, string> = {
    orc_warlord: 'Ironhide Orc Warlord',
    crimson_juggernaut: 'Crimson Juggernaut',
    inferno_demon: 'Inferno Bridge Demon',
    siege_colossus: 'Siege Colossus',
  };
  const bossKind = bossOrder[(wave - 1) % bossOrder.length];
  const bossHp = Math.round(Math.max(180, safeDps * (8.5 + Math.min(6, wave * 0.6))));
  const bossAt = t0 + 34.0;
  // ScrollSpeed reference kept to avoid unused var warnings in tuning checks
  void scrollSpeed;

  return {
    events,
    boss: {
      kind: bossKind,
      name: `${bossNames[bossKind]} Lv.${wave}`,
      hp: bossHp,
      at: bossAt,
      width: 2.9,
      breachZ: 2.4,
    },
    endAt: bossAt,
  };
}

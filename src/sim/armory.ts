import { FIRE_TEAM } from './blitz';
import { CAMPAIGN_SIZE } from './difficulty';
import type { ArmoryState, ArmoryUpgrades } from './types';

export const SAVE_STORAGE_KEY = 'v1_vertical_vanguard_save';

export const UPGRADE_COSTS = [60, 140, 260, 440, 700] as const;
export const MAX_UPGRADE_RANK = 5;

export interface UpgradeDef {
  key: keyof ArmoryUpgrades;
  label: string;
  desc: string;
  formatBonus: (rank: number, blitz?: boolean) => string;
}

export const ARMORY_UPGRADE_DEFS: UpgradeDef[] = [
  {
    key: 'startSquad',
    label: 'Starting Squad',
    desc: 'Bonus riflemen deployed at stage start.',
    formatBonus: (r, blitz) => blitz ? `+${r * FIRE_TEAM} soldiers` : `+${r} soldier${r === 1 ? '' : 's'}`,
  },
  {
    key: 'damage',
    label: 'Rifled Barrels',
    desc: 'Increases all weapon damage.',
    formatBonus: (r, blitz) => `+${r * (blitz ? 16 : 10)}% DMG`,
  },
  {
    key: 'fireRate',
    label: 'Trigger Discipline',
    desc: 'Increases squad attack speed.',
    formatBonus: (r, blitz) => `+${r * (blitz ? 12 : 8)}% ROF`,
  },
  {
    key: 'gatePower',
    label: 'Gate Breaker',
    desc: 'Red gates flip faster per bullet hit.',
    formatBonus: (r) => `+${(10 + r * 4) / 10} / hit`,
  },
  {
    key: 'barrelBreaker',
    label: 'Siege Rounds',
    desc: 'Bonus damage against wooden barrels.',
    formatBonus: (r) => `+${r * 15}% vs barrels`,
  },
  {
    key: 'armor',
    label: 'Vanguard Plate',
    desc: 'Extra frontline health per soldier.',
    formatBonus: (r) => `+${r * 15}% HP`,
  },
];

export function createDefaultArmoryState(): ArmoryState {
  return {
    gold: 0,
    stageStars: {},
    highestUnlocked: 1,
    endlessBestWave: 0,
    endlessBestKills: 0,
    upgrades: {
      startSquad: 0,
      damage: 0,
      fireRate: 0,
      gatePower: 0,
      barrelBreaker: 0,
      armor: 0,
    },
    muted: false,
    controlMode: 'drag',
  };
}

export function getUpgradeCost(rank: number): number | null {
  if (rank < 0 || rank >= MAX_UPGRADE_RANK) return null;
  return UPGRADE_COSTS[rank];
}

export function purchaseUpgrade(state: ArmoryState, key: keyof ArmoryUpgrades): ArmoryState {
  const rank = state.upgrades[key];
  const cost = getUpgradeCost(rank);
  if (cost === null || state.gold < cost) return state;
  return {
    ...state,
    gold: state.gold - cost,
    upgrades: {
      ...state.upgrades,
      [key]: rank + 1,
    },
  };
}

export function getArmoryModifiers(armory: ArmoryState, pureMode: boolean, blitz = false) {
  if (pureMode) {
    return {
      bonusSoldiers: 0,
      damageMult: 1,
      fireRateMult: 1,
      gatePower: 1,
      barrelMult: 1,
      armorMult: 1,
    };
  }
  const u = armory.upgrades;
  return {
    bonusSoldiers: u.startSquad * (blitz ? FIRE_TEAM : 1),
    damageMult: 1 + u.damage * (blitz ? .16 : .1),
    fireRateMult: 1 + u.fireRate * (blitz ? .12 : .08),
    gatePower: 1 + u.gatePower * 0.4,
    barrelMult: 1 + u.barrelBreaker * 0.15,
    armorMult: 1 + u.armor * 0.15,
  };
}

export function loadArmoryState(defaultControl: ArmoryState['controlMode'] = 'drag'): ArmoryState {
  const fresh = () => ({ ...createDefaultArmoryState(), controlMode: defaultControl });
  try {
    if (typeof localStorage === 'undefined') return fresh();
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return fresh();
    const parsed = JSON.parse(raw) as Partial<ArmoryState>;
    const clampRank = (v: unknown) =>
      typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(MAX_UPGRADE_RANK, Math.floor(v))) : 0;

    return {
      gold: typeof parsed.gold === 'number' && Number.isFinite(parsed.gold) ? Math.max(0, Math.floor(parsed.gold)) : 0,
      stageStars: parsed.stageStars && typeof parsed.stageStars === 'object' ? parsed.stageStars : {},
      highestUnlocked:
        typeof parsed.highestUnlocked === 'number' && Number.isFinite(parsed.highestUnlocked)
          ? Math.max(1, Math.min(CAMPAIGN_SIZE, Math.floor(parsed.highestUnlocked) + (parsed.highestUnlocked === 18 && Number(parsed.stageStars?.[18]) > 0 ? 1 : 0)))
          : 1,
      endlessBestWave:
        typeof parsed.endlessBestWave === 'number' && Number.isFinite(parsed.endlessBestWave)
          ? Math.max(0, Math.floor(parsed.endlessBestWave))
          : 0,
      endlessBestKills:
        typeof parsed.endlessBestKills === 'number' && Number.isFinite(parsed.endlessBestKills)
          ? Math.max(0, Math.floor(parsed.endlessBestKills))
          : 0,
      upgrades: {
        startSquad: clampRank(parsed.upgrades?.startSquad),
        damage: clampRank(parsed.upgrades?.damage),
        fireRate: clampRank(parsed.upgrades?.fireRate),
        gatePower: clampRank(parsed.upgrades?.gatePower),
        barrelBreaker: clampRank(parsed.upgrades?.barrelBreaker),
        armor: clampRank(parsed.upgrades?.armor),
      },
      muted: Boolean(parsed.muted),
      controlMode: parsed.controlMode === 'direct' ? 'direct' : 'drag',
    };
  } catch {
    return fresh();
  }
}

export function saveArmoryState(state: ArmoryState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

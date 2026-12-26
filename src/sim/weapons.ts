import type { WeaponTier } from './types';

export interface WeaponSpec {
  tier: WeaponTier;
  name: string;
  shortName: string;
  fireRate: number;
  damage: number;
  pellets: number;
  spreadX: number;
  pierce: number;
  splash: number;
  speed: number;
  colorHex: number;
  accentHex: number;
}

export const WEAPON_SPECS: Record<WeaponTier, WeaponSpec> = {
  1: {
    tier: 1,
    name: 'Service Rifle',
    shortName: 'RIFLE',
    fireRate: 2.6,
    damage: 1.0,
    pellets: 1,
    spreadX: 0,
    pierce: 1,
    splash: 0,
    speed: 46,
    colorHex: 0xffcf4a,
    accentHex: 0xffeaa1,
  },
  2: {
    tier: 2,
    name: 'Rapid Carbine',
    shortName: 'CARBINE',
    fireRate: 4.3,
    damage: 1.0,
    pellets: 1,
    spreadX: 0,
    pierce: 1,
    splash: 0,
    speed: 50,
    colorHex: 0xffbe33,
    accentHex: 0xfff0ad,
  },
  3: {
    tier: 3,
    name: 'Scatter Blunderbuss',
    shortName: 'SCATTER',
    fireRate: 2.3,
    damage: 0.92,
    pellets: 3,
    spreadX: 0.14,
    pierce: 1,
    splash: 0,
    speed: 44,
    colorHex: 0xff9e2c,
    accentHex: 0xffe094,
  },
  4: {
    tier: 4,
    name: 'Gatling Minigun',
    shortName: 'MINIGUN',
    fireRate: 7.4,
    damage: 0.85,
    pellets: 1,
    spreadX: 0.04,
    pierce: 1,
    splash: 0,
    speed: 56,
    colorHex: 0xffd84d,
    accentHex: 0xffffff,
  },
  5: {
    tier: 5,
    name: 'Arc Plasma Lance',
    shortName: 'PLASMA',
    fireRate: 3.1,
    damage: 1.65,
    pellets: 1,
    spreadX: 0,
    pierce: 3,
    splash: 0,
    speed: 62,
    colorHex: 0x35e0ff,
    accentHex: 0xd9f9ff,
  },
  6: {
    tier: 6,
    name: 'Siege Mortar',
    shortName: 'MORTAR',
    fireRate: 1.9,
    damage: 3.2,
    pellets: 1,
    spreadX: 0,
    pierce: 1,
    splash: 2.3,
    speed: 42,
    colorHex: 0xff6229,
    accentHex: 0xffe37d,
  },
};

export function effectiveSquadCount(count: number): number {
  if (count <= 0) return 0;
  if (count <= 40) return count;
  return 40 + 25 * Math.log(1 + (count - 40) / 25);
}

export function computeSquadDps(
  soldiers: number,
  tier: WeaponTier,
  fireRateMult: number,
  damageMult: number,
  twinVolley = false,
): number {
  const spec = WEAPON_SPECS[tier];
  const nEff = effectiveSquadCount(soldiers);
  const pellets = spec.pellets + (twinVolley ? 1 : 0);
  return nEff * spec.damage * pellets * spec.fireRate * fireRateMult * damageMult;
}

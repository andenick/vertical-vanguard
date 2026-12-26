import type { BiomeId } from '../sim/types';

export interface BiomePalette {
  id: BiomeId;
  name: string;
  skyTop: string;
  skyBottom: string;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  ambientColor: number;
  ambientIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  sunColor: number;
  sunIntensity: number;
  roadBase: string;
  roadAccent: string;
  roadLine: string;
  curbColor: number;
  groundColor: number;
  foliageA: number;
  foliageB: number;
  wallColor: number;
  roofColor: number;
  waterColor: number;
}

export const BIOME_PALETTES: Record<BiomeId, BiomePalette> = {
  town: {
    id: 'town',
    name: 'Cobblestone Town',
    skyTop: '#7cb5ec',
    skyBottom: '#e9d6b3',
    fogColor: 0xd9c9a8,
    fogNear: 30,
    fogFar: 66,
    ambientColor: 0xfff5e0,
    ambientIntensity: 0.45,
    hemiSky: 0xdff1ff,
    hemiGround: 0x7c6244,
    hemiIntensity: 0.85,
    sunColor: 0xfff1cf,
    sunIntensity: 1.55,
    roadBase: '#d4ba8d',
    roadAccent: '#bfa072',
    roadLine: '#a1845a',
    curbColor: 0x9b896d,
    groundColor: 0x7b944f,
    foliageA: 0x45732c,
    foliageB: 0x5c8b34,
    wallColor: 0xdfd0b4,
    roofColor: 0xa6442d,
    waterColor: 0x2e7fb8,
  },
  forest: {
    id: 'forest',
    name: 'Dark Pine Trail',
    skyTop: '#56786b',
    skyBottom: '#c0cab8',
    fogColor: 0x8ea08c,
    fogNear: 28,
    fogFar: 64,
    ambientColor: 0xe3efe3,
    ambientIntensity: 0.42,
    hemiSky: 0xc2d8c7,
    hemiGround: 0x3b4831,
    hemiIntensity: 0.85,
    sunColor: 0xf4ecd2,
    sunIntensity: 1.38,
    roadBase: '#877860',
    roadAccent: '#71634e',
    roadLine: '#5c503e',
    curbColor: 0x5a5746,
    groundColor: 0x3d5c2b,
    foliageA: 0x234721,
    foliageB: 0x2f5e2a,
    wallColor: 0x6f5842,
    roofColor: 0x4c4f44,
    waterColor: 0x26596e,
  },
  bridge: {
    id: 'bridge',
    name: 'Ancient Stone Bridge',
    skyTop: '#5f99d8',
    skyBottom: '#dcebf7',
    fogColor: 0xc5daf0,
    fogNear: 32,
    fogFar: 70,
    ambientColor: 0xf0f6ff,
    ambientIntensity: 0.48,
    hemiSky: 0xd4ebff,
    hemiGround: 0x607080,
    hemiIntensity: 0.9,
    sunColor: 0xffffff,
    sunIntensity: 1.65,
    roadBase: '#e4e2d9',
    roadAccent: '#d3d0c4',
    roadLine: '#a9a597',
    curbColor: 0x8d8e8c,
    groundColor: 0x4d733e,
    foliageA: 0x2f5b28,
    foliageB: 0x437835,
    wallColor: 0xc7c3b8,
    roofColor: 0x5f6b78,
    waterColor: 0x1d68a8,
  },
};

// Light, terrain and foliage for each of the ten frontier chapters.
const seasons: Partial<BiomePalette>[] = [
  {sunColor:0xffcf94, foliageA:0xbd601f, foliageB:0xdf9536, groundColor:0x92914b,roofColor:0x865135},
  {fogColor:0x8bbaa9, foliageA:0x145841, foliageB:0x3b8464,roadBase:'#937555'},
  {waterColor:0x157f91, sunColor:0xffe0b5, fogColor:0xffebc4},
  {roofColor:0x47536d,wallColor:0xbbb5a4,roadBase:'#b9b4aa',roadAccent:'#9f978e'},
  {hemiSky:0x8e99cb,fogColor:0x9d8dad, sunColor:0xffad79,foliageA:0x2e3741,foliageB:0x59475b},
  {fogColor:0x778da8, waterColor:0x234364, roadBase:'#a4afbe',roadAccent:'#96a0af',sunColor:0xc6d8ff},
  {roofColor:0x943318,groundColor:0x76613d,foliageA:0x883a16,foliageB:0xd67924,sunColor:0xffbd86,fogColor:0xf3b888},
  {groundColor:0xaabcca,fogColor:0xddeeff,roadBase:'#c7c4bc',roadAccent:'#a8a9a9',sunColor:0xe7f4ff},
  {waterColor:0x172d48,roadBase:'#a29f9f',roadAccent:'#989391',fogColor:0x8892b4,sunColor:0xffb06b},
  {roofColor:0x5f2347,wallColor:0xf4d4af,foliageA:0xb55232,foliageB:0xe8ae47,fogColor:0xffdbc5,sunColor:0xffdaa1},
];

export function campaignPalette(biome:BiomeId,stage:number) {
  return {...BIOME_PALETTES[biome], ...seasons[Math.floor((stage-19)/10)]};
}

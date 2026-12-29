export const ROAD_HALF_WIDTH = 5.0;
export const ROAD_WIDTH = ROAD_HALF_WIDTH * 2;
export const PLAYER_Z = 4.0;
export const SPAWN_Z = -48.0;
export const FIRE_RANGE_Z = -32.0;
export const DESPAWN_Z = 9.0;
export const FIXED_DT = 1 / 60;
export const BASE_SOLDIER_HP = 20;
export const MAX_RENDERED_SOLDIERS = 60;
// Blitz adds a separate lightweight second pool behind the detailed front ranks.
export const MAX_BLITZ_SOLDIERS = 540;
export const OVERDRIVE_CHARGE_MAX = 100;
export const OVERDRIVE_DURATION = 3.2;
export const volleyDuration = (blitz: boolean) => blitz ? 1.85 : OVERDRIVE_DURATION;

export type BiomeId = 'town' | 'forest' | 'bridge';
export type WeaponTier = 1 | 2 | 3 | 4 | 5 | 6;
export type GateOp = 'add' | 'mul' | 'div' | 'stat';
export type StatGateType = 'fireRate' | 'damage' | 'pierce' | 'gatePower';
export type EnemyKind = import('./roster').Hostile | 'neutral';
export type BossKind = 'orc_warlord' | 'crimson_juggernaut' | 'inferno_demon' | 'siege_colossus';
export type GameMode = 'campaign' | 'endless';
export type SimStatus = 'idle' | 'playing' | 'card_draft' | 'victory' | 'defeat';

export type BarrelReward =
  | { kind: 'soldiers'; amount: number }
  | { kind: 'weapon'; tier: WeaponTier }
  | { kind: 'fireRate'; bonus: number }
  | { kind: 'explosive'; radius: number; damage: number }
  | { kind: 'hero'; power: number };

export interface GateEntity {
  id: number;
  pairId?: string;
  maxGain?: number;
  x: number;
  baseX: number;
  z: number;
  width: number;
  op: GateOp;
  value: number;
  shootable: boolean;
  statType?: StatGateType;
  statValue?: number;
  slideAmp: number;
  slideFreq: number;
  slidePhase: number;
  consumed: boolean;
  hitFlash: number;
  label: string;
}

export interface BarrelEntity {
  id: number;
  x: number;
  z: number;
  radius: number;
  hp: number;
  maxHp: number;
  reward: BarrelReward;
  consumed: boolean;
  hitFlash: number;
  rollAngle: number;
}

export interface DividerEntity {
  id: number;
  x: number;
  zStart: number;
  zEnd: number;
  halfWidth: number;
}

export interface EnemyEntity {
  /** Seconds to the next melee strike, only while in contact. */
  melee?: number;
  warded?: boolean;
  rallied?: boolean;
  healing?: boolean;
  id: number;
  kind: EnemyKind;
  x: number;
  z: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  steerSpeed: number;
  damage: number;
  value: number;
  bombTimer: number;
  hitFlash: number;
  dead: boolean;
  wobblePhase: number;
}

export interface HazardEntity {
  launchX: number;
  launchZ: number;
  id: number;
  x: number;
  z: number;
  radius: number;
  damage: number;
  telegraphDuration: number;
  elapsed: number;
  exploded: boolean;
  source: 'bombardier' | 'boss' | 'artillery';
  zoneKind: 'circle' | 'lane';
  width: number;
  length: number;
}

export interface BossLockedZone {
  kind: 'lane' | 'circle';
  x: number;
  z: number;
  width: number;
  length: number;
  radius: number;
}

export type BossAIState = 'approach' | 'march' | 'telegraph' | 'execute' | 'recover';

export interface BossState {
  id: number;
  kind: BossKind;
  name: string;
  x: number;
  z: number;
  width: number;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
  state: BossAIState;
  stateTimer: number;
  telegraphDuration: number;
  attackType: 'cleave' | 'charge' | 'fireballs' | 'wall_sweep' | 'boulder' | 'shield_summon';
  attackIndex: number;
  lockedZones: BossLockedZone[];
  shielded: boolean;
  shieldTimer: number;
  hitFlash: number;
  breachZ: number;
  breachCooldown: number;
  startZ: number;
}

export interface ProjectileEntity {
  id: number;
  x: number;
  z: number;
  prevZ: number;
  vx: number;
  vz: number;
  damage: number;
  gatePower: number;
  barrelMult: number;
  pierceLeft: number;
  splashRadius: number;
  tier: WeaponTier;
  isHero: boolean;
  alive: boolean;
  hitIds: number[];
}

export interface StageGateSpawn {
  spawnZ?: number;
  type: 'gate';
  at: number;
  pairId?: string;
  maxGain?: number;
  x: number;
  width: number;
  op: GateOp;
  value: number;
  shootable?: boolean;
  statType?: StatGateType;
  statValue?: number;
  slideAmp?: number;
  slideFreq?: number;
  slidePhase?: number;
}

export interface StageBarrelSpawn {
  spawnZ?: number;
  type: 'barrel';
  at: number;
  x: number;
  hp: number;
  radius?: number;
  reward: BarrelReward;
}

export interface StageEnemyPackSpawn {
  spawnZ?: number;
  columns?: number;
  front?: 'wedge' | 'pincer' | 'diagonal' | 'line';
  type: 'pack';
  at: number;
  kind: EnemyKind;
  x: number;
  count: number;
  spreadX: number;
  spreadZ: number;
  hp: number;
  speed?: number;
  steerSpeed?: number;
  damage?: number;
  value?: number;
}

export interface StageDividerSpawn {
  type: 'divider';
  at: number;
  x?: number;
  length: number;
  halfWidth?: number;
}

export type StageTimelineEvent =
  | StageGateSpawn
  | StageBarrelSpawn
  | StageEnemyPackSpawn
  | StageDividerSpawn;

export interface BossConfig {
  kind: BossKind;
  name: string;
  hp: number;
  at: number;
  width?: number;
  breachZ?: number;
}

export interface StageConfig {
  id: number;
  act: number;
  rank?: number;
  escort?: import('./roster').Hostile;
  name: string;
  subtitle: string;
  biome: BiomeId;
  scrollSpeed: number;
  startSoldiers: number;
  parTimeSec: number;
  goldReward: number;
  events: StageTimelineEvent[];
  boss: BossConfig;
}

export interface ArmoryUpgrades {
  startSquad: number;
  damage: number;
  fireRate: number;
  gatePower: number;
  barrelBreaker: number;
  armor: number;
}

export interface ArmoryState {
  gold: number;
  stageStars: Record<number, number>;
  highestUnlocked: number;
  endlessBestWave: number;
  endlessBestKills: number;
  upgrades: ArmoryUpgrades;
  muted: boolean;
  controlMode: 'drag' | 'direct';
}

export interface EndlessPerk {
  id: string;
  title: string;
  desc: string;
  icon: 'twin' | 'gate' | 'pierce' | 'explosive' | 'squad' | 'rate' | 'barrel' | 'shield';
  badge: string;
}

export type SimEvent =
  | { kind: 'melee_hit'; x: number; z: number; blocked: boolean }
  | { kind: 'shot'; tier: WeaponTier; count: number; isHero?: boolean }
  | { kind: 'barrel_hit'; id: number; x: number; z: number }
  | { kind: 'barrel_break'; id: number; x: number; z: number; reward: BarrelReward; label: string }
  | { kind: 'gate_hit'; id: number; x: number; z: number; value: number; positive: boolean }
  | { kind: 'gate_flip'; id: number; x: number; z: number; value: number }
  | { kind: 'gate_shatter'; id: number; x: number; z: number; width: number; positive: boolean }
  | { kind: 'gate_trigger'; id: number; x: number; z: number; label: string; positive: boolean }
  | { kind: 'enemy_hit'; id: number; x: number; z: number; kindType: EnemyKind }
  | { kind: 'enemy_kill'; id: number; x: number; z: number; kindType: EnemyKind }
  | { kind: 'explosion'; x: number; z: number; radius: number; intensity: number }
  | { kind: 'squad_gain'; amount: number; x: number; z: number }
  | { kind: 'squad_loss'; amount: number; x: number; z: number }
  | { kind: 'weapon_upgrade'; tier: WeaponTier; name: string; x: number; z: number }
  | { kind: 'hero_spawn'; x: number; z: number }
  | { kind: 'boss_spawn'; kindType: BossKind; name: string; x: number; z: number }
  | { kind: 'boss_telegraph'; x: number; z: number; zones: BossLockedZone[] }
  | { kind: 'boss_impact'; attackType?: BossState['attackType']; x: number; z: number; zones: BossLockedZone[] }
  | { kind: 'boss_kill'; kindType: BossKind; x: number; z: number }
  | { kind: 'overdrive'; x: number; z: number }
  | { kind: 'victory'; stars: number; goldEarned: number }
  | { kind: 'defeat' };

export interface SimSnapshot {
  startingSoldiers: number;
  peakSoldiers: number;
  recruited: number;
  volleys: number;
  rank: number;
  status: SimStatus;
  mode: GameMode;
  stageId: number;
  stageName: string;
  biome: BiomeId;
  time: number;
  scrollDistance: number;
  scrollSpeed: number;
  playerX: number;
  squadWidth: number;
  soldiers: number;
  frontHp: number;
  maxSoldierHp: number;
  heroActive: boolean;
  weaponTier: WeaponTier;
  weaponName: string;
  kills: number;
  guardsDefeated: number;
  remainingThreat: number;
  initialThreat: number;
  boss: BossState | null;
  overdriveCharge: number;
  overdriveActive: boolean;
  overdriveTimer: number;
  shieldActive: boolean;
  wave: number;
  goldEarned: number;
  stars: number;
  draftOptions: EndlessPerk[];
  activePerks: string[];
  fireRateMult: number;
  damageMult: number;
  gatePower: number;
  barrelMult: number;
  bonusPierce: number;
  twinVolley: boolean;
  explosiveCrits: boolean;
  pureMode: boolean;
}

import { Frontline, contactZ, SWING_SECONDS } from './frontline';
import { BLITZ_START, FIRE_TEAM, GUARDS_PER_RALLY, RALLY_RECRUITS, blitzEncounter } from './blitz';
import { advanceEnemy, applyAuras, profile, type Hostile } from './roster';
import { rankFor } from './difficulty';
import { getArmoryModifiers } from './armory';
import { createBoss, stepBoss } from './bosses';
import { collectProjectileHits } from './collision';
import { generateEndlessWave, getEndlessBiome, rollEndlessPerks } from './endless';
import { clampPlayerX, computeSquadWidth, deployedWidth, getActiveDivider } from './formation';
import {
  BASE_SOLDIER_HP,
  DESPAWN_Z,
  FIRE_RANGE_Z,
  FIXED_DT,
  OVERDRIVE_CHARGE_MAX,
  volleyDuration,
  PLAYER_Z,
  ROAD_HALF_WIDTH,
  SPAWN_Z,
  type ArmoryState,
  type BarrelEntity,
  type BarrelReward,
  type BiomeId,
  type BossConfig,
  type BossState,
  type DividerEntity,
  type EndlessPerk,
  type EnemyEntity,
  type GameMode,
  type GateEntity,
  type GateOp,
  type HazardEntity,
  type ProjectileEntity,
  type SimEvent,
  type SimSnapshot,
  type StageConfig,
  type StageTimelineEvent,
  type WeaponTier,
} from './types';
import { computeSquadDps, effectiveSquadCount, WEAPON_SPECS } from './weapons';

export function formatGateLabel(gate: Pick<GateEntity, 'op' | 'value' | 'statType' | 'statValue'>): string {
  if (gate.op === 'add') {
    const v = Math.round(gate.value);
    return v >= 0 ? `+${v}` : `${v}`;
  }
  if (gate.op === 'mul') {
    return `×${gate.value}`;
  }
  if (gate.op === 'div') {
    return `÷${gate.value}`;
  }
  if (gate.op === 'stat') {
    const pct = Math.round((gate.statValue ?? 0.2) * 100);
    if (gate.statType === 'fireRate') return `ROF +${pct}%`;
    if (gate.statType === 'damage') return `DMG +${pct}%`;
    if (gate.statType === 'pierce') return `PIERCE +${gate.statValue ?? 1}`;
    if (gate.statType === 'gatePower') return `GATE +${gate.statValue ?? 1}`;
  }
  return '';
}

export function formatBarrelLabel(reward: BarrelReward): string {
  switch (reward.kind) {
    case 'soldiers':
      return `+${reward.amount}`;
    case 'weapon':
      return WEAPON_SPECS[reward.tier].shortName;
    case 'fireRate':
      return `ROF +${Math.round(reward.bonus * 100)}%`;
    case 'explosive':
      return 'BOOM';
    case 'hero':
      return 'CHAMPION';
  }
}

export class GameSim {
  status: SimSnapshot['status'] = 'idle';
  mode: GameMode = 'campaign';
  stageId = 1;
  rank = 1;
  blitz = false;
  private bank = 0;
  private shellTimer = 0;
  private readonly frontline = new Frontline();
  private rocketTimer = 0;
  private escort?: Hostile;
  private escortPhase = 1;
  private shotScale = 1;
  stageName = 'Village Gates';
  biome: BiomeId = 'town';
  pureMode = false;

  time = 0;
  scrollDistance = 0;
  scrollSpeed = 6.0;
  parTimeSec = 55;
  baseGoldReward = 80;

  playerX = 0;
  targetX = 0;
  squadWidth = 1.2;
  soldiers = 2;
  private startingSoldiers = 2;
  private peakSoldiers = 2;
  private recruited = 0;
  private volleys = 0;
  maxSoldierHp = BASE_SOLDIER_HP;
  frontHp = BASE_SOLDIER_HP;
  heroActive = false;
  heroFireCooldown = 0;
  weaponTier: WeaponTier = 1;

  fireRateMult = 1;
  damageMult = 1;
  gatePower = 1;
  barrelMult = 1;
  bonusPierce = 0;
  twinVolley = false;
  explosiveCrits = false;
  shieldActive = false;
  shieldTimer = 0;

  overdriveCharge = 0;
  overdriveTimer = 0;
  fireCooldown = 0;

  kills = 0;
  guardsDefeated = 0;
  initialThreat = 0;
  remainingThreat = 0;
  goldEarned = 0;
  stars = 0;

  wave = 1;
  draftOptions: EndlessPerk[] = [];
  activePerks: string[] = [];

  gates: GateEntity[] = [];
  barrels: BarrelEntity[] = [];
  dividers: DividerEntity[] = [];
  enemies: EnemyEntity[] = [];
  hazards: HazardEntity[] = [];
  projectiles: ProjectileEntity[] = [];
  boss: BossState | null = null;

  private nextEntityId = 1;
  private timeline: StageTimelineEvent[] = [];
  private timelineCursor = 0;
  private pendingBoss: BossConfig | null = null;
  private bossSpawned = false;
  private events: SimEvent[] = [];
  private currentArmory: ArmoryState | null = null;

  get formationWidth(): number {
    return this.blitz ? deployedWidth(this.soldiers, this.playerX, getActiveDivider(this.dividers)) : this.squadWidth;
  }

  private get fireTeams(): number {
    return this.blitz ? this.soldiers / FIRE_TEAM : this.soldiers;
  }

  private allocId(): number {
    return this.nextEntityId++;
  }

  private emit(ev: SimEvent): void {
    this.events.push(ev);
  }

  consumeEvents(): SimEvent[] {
    if (this.events.length === 0) return [];
    const out = this.events;
    this.events = [];
    return out;
  }

  private resetCommon(armory: ArmoryState, pureMode: boolean, blitz: boolean) {
    this.blitz = blitz;
    this.bank = 0;
    this.rocketTimer = .4;
    this.shellTimer = 4.2;
    this.currentArmory = armory;
    this.pureMode = pureMode;
    const mods = getArmoryModifiers(armory, pureMode, blitz);
    this.rank = 1;
    this.shotScale = 1;
    this.escort = undefined;
    this.escortPhase = 1;
    this.time = 0;
    this.scrollDistance = 0;
    this.playerX = 0;
    this.targetX = 0;
    this.weaponTier = 1;
    this.fireRateMult = mods.fireRateMult;
    this.damageMult = mods.damageMult;
    this.gatePower = mods.gatePower;
    this.barrelMult = mods.barrelMult;
    this.maxSoldierHp = Math.round(BASE_SOLDIER_HP * mods.armorMult) / (blitz ? FIRE_TEAM : 1);
    this.frontHp = this.maxSoldierHp;
    this.heroActive = false;
    this.heroFireCooldown = 0;
    this.bonusPierce = 0;
    this.twinVolley = false;
    this.explosiveCrits = false;
    this.shieldActive = false;
    this.shieldTimer = 0;
    this.overdriveCharge = 0;
    this.overdriveTimer = 0;
    this.fireCooldown = 0.08;
    this.kills = 0;
    this.guardsDefeated = 0;
    this.recruited = 0;
    this.volleys = 0;
    this.goldEarned = 0;
    this.stars = 0;
    this.wave = 1;
    this.draftOptions = [];
    this.activePerks = [];
    this.gates = [];
    this.barrels = [];
    this.dividers = [];
    this.enemies = [];
    this.hazards = [];
    this.projectiles = [];
    this.boss = null;
    this.bossSpawned = false;
    this.timelineCursor = 0;
    this.events = [];
    this.nextEntityId = 1;
    if (blitz) {
      this.weaponTier = 4;
      this.fireCooldown = 0;
      this.fireRateMult *= 1.48;
      this.damageMult *= 1.65;
      this.bonusPierce = 1;
      this.overdriveCharge = 35;
    }
    return mods;
  }

  startCampaignStage(stage: StageConfig, armory: ArmoryState, pureMode = false, blitz = false): void {
    const mods = this.resetCommon(armory, pureMode, blitz);
    this.mode = 'campaign';
    this.stageId = stage.id;
    this.rank = stage.rank ?? rankFor(stage.id);
    this.shotScale = 1.019 ** (this.rank - rankFor(stage.id));
    this.escort = stage.escort;
    this.stageName = stage.name;
    this.biome = stage.biome;
    this.scrollSpeed = stage.scrollSpeed;
    this.parTimeSec = stage.parTimeSec;
    this.baseGoldReward = stage.goldReward;

    this.soldiers = (blitz ? BLITZ_START : stage.startSoldiers) + mods.bonusSoldiers;
    this.startingSoldiers = this.peakSoldiers = this.soldiers;
    if (blitz) {
      const battle = blitzEncounter(stage, stage.id, this.rank);
      this.scrollSpeed = battle.speed;
      this.parTimeSec = Math.round(battle.boss.at + 10 + this.rank * .24);
      stage = { ...stage, events: battle.events, boss: battle.boss };
    }
    this.squadWidth = computeSquadWidth(this.fireTeams);

    this.timeline = [...stage.events].sort((a, b) => a.at - b.at);
    this.pendingBoss = { ...stage.boss };

    let totalEnemies = 0;
    for (const ev of this.timeline) {
      if (ev.type === 'pack' && ev.kind !== 'neutral') {
        totalEnemies += ev.count;
      }
    }
    this.initialThreat = Math.max(1, totalEnemies + 1); // +1 for boss marker
    this.remainingThreat = this.initialThreat;
    this.status = 'playing';
    if (this.blitz) this.spawnDueEvents();
  }

  startEndless(armory: ArmoryState, blitz = false): void {
    const mods = this.resetCommon(armory, false, blitz);
    this.mode = 'endless';
    this.stageId = 0;
    this.stageName = 'Endless Gauntlet';
    this.biome = getEndlessBiome(1);
    this.scrollSpeed = 6.0;
    this.soldiers = (blitz ? BLITZ_START : 2) + mods.bonusSoldiers;
    this.startingSoldiers = this.peakSoldiers = this.soldiers;
    this.squadWidth = computeSquadWidth(this.fireTeams);
    this.timeline = [];
    this.enqueueEndlessWave(1, 0);
    this.status = 'playing';
    if (this.blitz) this.spawnDueEvents();
  }

  private enqueueEndlessWave(wave: number, startTime: number): void {
    this.wave = wave;
    if (this.blitz) {
      this.rank = Math.min(24, wave * 2);
      this.shellTimer = 4.2;
    }
    this.biome = getEndlessBiome(wave);
    this.scrollSpeed = Math.min(8.2, 5.8 + (wave - 1) * 0.25);
    const dps = computeSquadDps(
      this.fireTeams,
      this.weaponTier,
      this.fireRateMult,
      this.damageMult,
      this.twinVolley,
    );
    const classic = generateEndlessWave(wave, dps, startTime);
    const seg = this.blitz ? blitzEncounter(classic, wave, Math.min(24, wave * 2), startTime, true) : classic;
    if ('speed' in seg) this.scrollSpeed = seg.speed;
    this.timeline = seg.events;
    this.timelineCursor = 0;
    this.pendingBoss = seg.boss;
    this.bossSpawned = false;
    this.boss = null;
    let total = 0;
    for (const ev of seg.events) {
      if (ev.type === 'pack' && ev.kind !== 'neutral') total += ev.count;
    }
    this.initialThreat = Math.max(1, total + 1);
    this.remainingThreat = this.initialThreat;
  }

  pickEndlessPerk(perkId: string): void {
    if (this.status !== 'card_draft') return;
    if (!this.draftOptions.some((o) => o.id === perkId)) return;
    this.activePerks.push(perkId);
    switch (perkId) {
      case 'twin_volley':
        this.twinVolley = true;
        break;
      case 'gate_breaker':
        this.gatePower += 2;
        break;
      case 'pierce_plus':
        this.bonusPierce += 1;
        break;
      case 'explosive_crits':
        this.explosiveCrits = true;
        break;
      case 'reinforce_15':
        this.gainSoldiers(15);
        break;
      case 'overclock_rof':
        this.fireRateMult *= 1.3;
        break;
      case 'barrel_buster':
        this.barrelMult *= 1.5;
        break;
      case 'vanguard_shield':
        this.maxSoldierHp = Math.round(this.maxSoldierHp * 1.25);
        this.frontHp = this.maxSoldierHp;
        this.shieldActive = true;
        this.shieldTimer = 8.0;
        break;
    }
    this.draftOptions = [];
    if (this.blitz) {
      // Keep the previous salvo out of the next wave's spawn area.
      this.projectiles = [];
      this.hazards = [];
      this.enemies = [];
      this.fireCooldown = this.heroFireCooldown = this.rocketTimer = .5;
    }
    this.enqueueEndlessWave(this.wave + 1, this.time + 0.5);
    this.status = 'playing';
    if (this.blitz) this.spawnDueEvents();
  }

  setTargetX(x: number): void {
    this.targetX = Math.max(-ROAD_HALF_WIDTH, Math.min(ROAD_HALF_WIDTH, x));
  }

  triggerOverdrive(): boolean {
    if (this.status !== 'playing') return false;
    if (this.overdriveCharge < OVERDRIVE_CHARGE_MAX || this.overdriveTimer > 0) return false;
    this.overdriveCharge = 0;
    this.overdriveTimer = volleyDuration(this.blitz);
    this.volleys++;
    this.shieldActive = true;
    this.shieldTimer = Math.max(this.shieldTimer, this.overdriveTimer);
    this.emit({ kind: 'overdrive', x: this.playerX, z: PLAYER_Z });
    return true;
  }

  private gainSoldiers(amount: number): void {
    const add = Math.max(0, Math.round(amount));
    if (add === 0) return;
    this.soldiers += add;
    this.recruited += add;
    this.peakSoldiers = Math.max(this.peakSoldiers, this.soldiers);
    this.emit({ kind: 'squad_gain', amount: add, x: this.playerX, z: PLAYER_Z });
  }

  private finishDefeat(): void {
    if (this.status !== 'playing') return;
    this.soldiers = 0;
    this.frontHp = 0;
    this.status = 'defeat';
    // Endless banks each cleared wave here. Add kill gold once when the run ends.
    this.goldEarned += Math.round(this.kills * (this.blitz ? .15 : 1.5));
    this.emit({ kind: 'defeat' });
  }

  private damagePlayer(amount: number): void {
    if (this.status !== 'playing') return;
    if (this.shieldActive || this.overdriveTimer > 0) return;
    let remaining = amount;
    let lostCount = 0;
    while (remaining > 0 && this.soldiers > 0) {
      if (this.frontHp > remaining) {
        this.frontHp -= remaining;
        remaining = 0;
      } else {
        remaining -= this.frontHp;
        this.soldiers -= 1;
        lostCount += 1;
        this.frontHp = this.maxSoldierHp;
      }
    }
    if (lostCount > 0) {
      this.emit({ kind: 'squad_loss', amount: lostCount, x: this.playerX, z: PLAYER_Z });
    }
    if (this.soldiers <= 0) this.finishDefeat();
  }

  private applyGateOperation(gate: GateEntity): void {
    let positive = true;
    if (gate.op === 'add') {
      const v = Math.round(gate.value);
      if (v >= 0) {
        this.gainSoldiers(v);
      } else {
        positive = false;
        this.soldiers = Math.max(0, this.soldiers + v);
        this.emit({ kind: 'squad_loss', amount: Math.abs(v), x: gate.x, z: gate.z });
        if (this.soldiers <= 0) this.finishDefeat();
      }
    } else if (gate.op === 'mul') {
      const delta = Math.round(this.soldiers * (gate.value - 1));
      this.gainSoldiers(Math.max(1, delta));
    } else if (gate.op === 'div') {
      positive = false;
      const next = Math.max(1, Math.floor(this.soldiers / Math.max(1, gate.value)));
      const lost = this.soldiers - next;
      this.soldiers = next;
      if (lost > 0) {
        this.emit({ kind: 'squad_loss', amount: lost, x: gate.x, z: gate.z });
      }
    } else if (gate.op === 'stat') {
      const val = gate.statValue ?? 0.2;
      if (gate.statType === 'fireRate') this.fireRateMult *= 1 + val;
      else if (gate.statType === 'damage') this.damageMult *= 1 + val;
      else if (gate.statType === 'pierce') this.bonusPierce += Math.round(val);
      else if (gate.statType === 'gatePower') this.gatePower += val;
    }

    this.emit({
      kind: 'gate_trigger',
      id: gate.id,
      x: gate.x,
      z: gate.z,
      label: gate.label,
      positive,
    });
  }

  private spawnDueEvents(): void {
    while (this.timelineCursor < this.timeline.length && this.timeline[this.timelineCursor].at <= this.time) {
      this.spawnTimelineEvent(this.timeline[this.timelineCursor++]);
    }
  }

  private spawnTimelineEvent(ev: StageTimelineEvent): void {
    if (ev.type === 'gate') {
      const gate: GateEntity = {
        id: this.allocId(),
        pairId: ev.pairId,
        maxGain: ev.maxGain,
        x: ev.x,
        baseX: ev.x,
        z: ev.spawnZ ?? SPAWN_Z,
        width: ev.width,
        op: ev.op as GateOp,
        value: ev.value,
        shootable: Boolean(ev.shootable),
        statType: ev.statType,
        statValue: ev.statValue,
        slideAmp: ev.slideAmp ?? 0,
        slideFreq: ev.slideFreq ?? 1.2,
        slidePhase: ev.slidePhase ?? 0,
        consumed: false,
        hitFlash: 0,
        label: '',
      };
      gate.label = formatGateLabel(gate);
      this.gates.push(gate);
    } else if (ev.type === 'barrel') {
      this.barrels.push({
        id: this.allocId(),
        x: ev.x,
        z: ev.spawnZ ?? SPAWN_Z,
        radius: ev.radius ?? 0.92,
        hp: ev.hp,
        maxHp: ev.hp,
        reward: ev.reward,
        consumed: false,
        hitFlash: 0,
        rollAngle: 0,
      });
    } else if (ev.type === 'divider') {
      this.dividers.push({
        id: this.allocId(),
        x: ev.x ?? 0,
        zStart: SPAWN_Z - ev.length,
        zEnd: SPAWN_Z,
        halfWidth: ev.halfWidth ?? 0.42,
      });
    } else if (ev.type === 'pack') {
      const count = ev.count;
      const cols = ev.columns ?? Math.max(1, Math.ceil(Math.sqrt(count * (ev.spreadX / Math.max(0.8, ev.spreadZ)))));
      const rows = Math.ceil(count / cols);
      for (let i = 0; i < count; i++) {
        const r = Math.floor(i / cols);
        const c = i % cols;
        const inRow = r === rows - 1 ? count - r * cols : cols;
        const ox = inRow > 1 ? ((c / (inRow - 1)) - 0.5) * ev.spreadX : 0;
        const oz = rows > 1 ? ((r / (rows - 1)) - 0.5) * ev.spreadZ : 0;
        const front = ev.front === 'wedge' ? -Math.abs(ox) * .68 :
          ev.front === 'pincer' ? Math.abs(ox) * .68 - 2.9 :
          ev.front === 'diagonal' ? ox * .36 - 1.6 : 0;
        const jitterX = Math.sin(i * 12.9898 + ev.at * 7.1) * (ev.columns ? .035 : .12);
        const jitterZ = Math.cos(i * 4.1414 + ev.at * 3.7) * (ev.columns ? .035 : .12);
        const unit = profile(ev.kind);
        const defaultSpeed = this.scrollSpeed * unit.speed;
        const defaultRadius = ev.kind === 'neutral' ? 0.65 : ev.kind === 'runner' || ev.kind === 'bombardier' ? .45 : Math.min(.68, .45 * unit.size);
        this.enemies.push({
          id: this.allocId(),
          kind: ev.kind,
          x: Math.max(-ROAD_HALF_WIDTH + 0.7, Math.min(ROAD_HALF_WIDTH - 0.7, ev.x + ox + jitterX)),
          z: (ev.spawnZ ?? SPAWN_Z) + oz + front + jitterZ,
          radius: ev.columns ? .29 : defaultRadius,
          hp: ev.hp,
          maxHp: ev.hp,
          speed: ev.speed ?? defaultSpeed,
          steerSpeed: ev.steerSpeed ?? unit.turn,
          damage: ev.damage ?? unit.damage,
          value: ev.value ?? (ev.kind === 'neutral' ? 1 : 0),
          bombTimer: unit.shot ? unit.shot.delay + (i % 3) * 0.6 : 0,
          hitFlash: 0,
          dead: false,
          wobblePhase: i * 0.73,
        });
      }
    }
  }

  private triggerExplosion(x: number, z: number, radius: number, damage: number): void {
    this.emit({ kind: 'explosion', x, z, radius, intensity: radius > 3 ? 1.4 : 1.0 });
    const r2 = radius * radius;

    for (const e of this.enemies) {
      if (e.dead || e.kind === 'neutral') continue;
      const dx = e.x - x;
      const dz = e.z - z;
      if (dx * dx + dz * dz <= r2) {
        this.damageEnemy(e, damage, false);
      }
    }

    for (const b of this.barrels) {
      if (b.consumed) continue;
      const dx = b.x - x;
      const dz = b.z - z;
      if (dx * dx + dz * dz <= r2 && (Math.abs(dx) > 0.05 || Math.abs(dz) > 0.05)) {
        this.damageBarrel(b, damage * 0.55);
      }
    }

    for (const g of this.gates) {
      if (g.consumed || !g.shootable) continue;
      const dx = g.x - x;
      const dz = g.z - z;
      if (dx * dx + dz * dz <= r2 * 1.15) {
        this.hitShootableGate(g, 6);
      }
    }

    if (this.boss && this.boss.hp > 0) {
      const dx = this.boss.x - x;
      const dz = this.boss.z - z;
      if (dx * dx + dz * dz <= (radius + this.boss.width * 0.5) ** 2) {
        this.damageBoss(damage * 0.85);
      }
    }
  }

  private damageBarrel(b: BarrelEntity, dmg: number): void {
    if (b.consumed) return;
    b.hp -= dmg;
    b.hitFlash = 1;
    this.emit({ kind: 'barrel_hit', id: b.id, x: b.x, z: b.z });
    if (b.hp <= 0) {
      b.consumed = true;
      const reward = b.reward;
      this.emit({
        kind: 'barrel_break',
        id: b.id,
        x: b.x,
        z: b.z,
        reward,
        label: formatBarrelLabel(reward),
      });
      this.overdriveCharge = Math.min(OVERDRIVE_CHARGE_MAX, this.overdriveCharge + 7);

      if (reward.kind === 'soldiers') {
        this.gainSoldiers(reward.amount);
      } else if (reward.kind === 'weapon') {
        if (reward.tier > this.weaponTier) {
          this.weaponTier = reward.tier;
          this.emit({
            kind: 'weapon_upgrade',
            tier: reward.tier,
            name: WEAPON_SPECS[reward.tier].name,
            x: b.x,
            z: b.z,
          });
        } else {
          this.damageMult *= this.blitz ? 1.35 : 1.18;
          if (this.blitz) this.emit({kind: 'weapon_upgrade', tier: this.weaponTier, name: '+35% damage', x: b.x, z: b.z});
        }
      } else if (reward.kind === 'fireRate') {
        this.fireRateMult *= 1 + reward.bonus;
      } else if (reward.kind === 'explosive') {
        this.triggerExplosion(b.x, b.z, reward.radius, reward.damage);
      } else if (reward.kind === 'hero') {
        this.heroActive = true;
        this.damageMult *= 1 + reward.power * 0.1;
        this.gainSoldiers(3);
        this.emit({ kind: 'hero_spawn', x: this.playerX, z: PLAYER_Z });
      }
    }
  }

  private hitShootableGate(g: GateEntity, gain: number): void {
    if (g.consumed || !g.shootable) return;
    const prev = g.value;
    g.value = Math.min(g.maxGain ?? Infinity, g.value + gain);
    if (g.value === g.maxGain) g.shootable = false;
    g.hitFlash = 1;
    g.label = formatGateLabel(g);
    if (prev < 0 && g.value >= 0) {
      this.emit({ kind: 'gate_flip', id: g.id, x: g.x, z: g.z, value: Math.round(g.value) });
      this.overdriveCharge = Math.min(OVERDRIVE_CHARGE_MAX, this.overdriveCharge + 6);
    } else {
      this.emit({ kind: 'gate_hit', id: g.id, x: g.x, z: g.z, value: g.value, positive: g.value >= 0 });
    }
  }

  private damageEnemy(e: EnemyEntity, dmg: number, allowCritBlast = true): void {
    if (e.dead || e.kind === 'neutral') return;
    const talent = profile(e.kind).talent;
    const plate = talent === 'armor' && e.hp > e.maxHp * .5;
    e.hp -= dmg * (e.warded ? .62 : 1) * (plate ? .68 : 1);
    e.hitFlash = 1;
    this.emit({ kind: 'enemy_hit', id: e.id, x: e.x, z: e.z, kindType: e.kind });
    if (e.hp <= 0) {
      e.dead = true;
      this.kills += 1;
      if (this.blitz && e.kind === 'shield') {
        this.guardsDefeated++;
        if (this.guardsDefeated % GUARDS_PER_RALLY === 0) this.gainSoldiers(RALLY_RECRUITS);
      }
      this.remainingThreat = Math.max(1, this.remainingThreat - 1);
      this.overdriveCharge = Math.min(OVERDRIVE_CHARGE_MAX, this.overdriveCharge + (this.blitz ? (this.overdriveTimer > 0 ? 0 : .22) : 3.5));
      this.emit({ kind: 'enemy_kill', id: e.id, x: e.x, z: e.z, kindType: e.kind });
      if (talent === 'blast') this.triggerExplosion(e.x, e.z, 2.8, e.maxHp * 2.2);
      if (talent === 'split' && e.z < PLAYER_Z - 1) {
        this.spawnEscort('runner', e.z, e.x, e.maxHp * .32);
      }
      if (allowCritBlast && this.explosiveCrits) {
        this.triggerExplosion(e.x, e.z, 2.2, Math.max(4, dmg * 0.65));
      }
    }
  }

  private spawnEscort(kind:Hostile, z:number, x:number, hp:number) {
    const unit = profile(kind);
    for (const side of [-1,1]) {
      const id = this.allocId();
      this.enemies.push({
        id, kind, x:Math.max(-4.4,Math.min(4.4,x + side * 1.3)), z, hp, maxHp:hp,
        radius: .45 * unit.size, speed: this.scrollSpeed * unit.speed,
        steerSpeed:unit.turn, damage:unit.damage*this.shotScale, value:0,
        bombTimer:unit.shot?.delay ?? 0, hitFlash:0, dead:false, wobblePhase:id*.73,
      });
    }
    this.remainingThreat+=2;
    this.initialThreat+=2;
  }

  private damageBoss(dmg: number): void {
    if (!this.boss || this.boss.hp <= 0) return;
    const mult = this.boss.shielded ? 0.55 : 1.0;
    this.boss.hp -= dmg * mult;
    this.boss.hitFlash = 1;
    if (this.boss.hp <= 0) {
      const deadBoss = this.boss;
      deadBoss.hp = 0;
      this.remainingThreat = 0;
      this.kills += 1;
      this.emit({ kind: 'boss_kill', kindType: deadBoss.kind, x: deadBoss.x, z: deadBoss.z });
      this.emit({ kind: 'explosion', x: deadBoss.x, z: deadBoss.z, radius: 5.0, intensity: 1.8 });

      if (this.mode === 'campaign') {
        this.status = 'victory';
        const underPar = this.time <= this.parTimeSec;
        const closePar = this.time <= this.parTimeSec * 1.3;
        if (this.soldiers >= (this.blitz ? 250 : 10) && underPar) this.stars = 3;
        else if (this.soldiers >= (this.blitz ? 90 : 4) || closePar) this.stars = 2;
        else this.stars = 1;
        this.goldEarned = Math.round(this.baseGoldReward * (0.7 + this.stars * 0.25) + Math.round(this.kills * (this.blitz ? .15 : 1)));
        this.emit({ kind: 'victory', stars: this.stars, goldEarned: this.goldEarned });
      } else {
        this.goldEarned += 45 + this.wave * 20;
        this.draftOptions = rollEndlessPerks(this.time + this.wave * 13, this.activePerks);
        this.status = 'card_draft';
      }
    }
  }

  private fireVolley(): void {
    const spec = WEAPON_SPECS[this.weaponTier];
    const nEff = effectiveSquadCount(this.fireTeams);
    // Keep projectile entity count crisp and readable even with huge armies while preserving 100% exact DPS
    // Alternate interleaved half-volleys to make automatic fire continuous.
    const visualStreams = Math.min(this.soldiers, this.blitz ? (this.weaponTier === 6 ? 6 : 16) : 8);
    const banks = this.blitz && visualStreams > 1 ? 2 : 1;
    const velocity = spec.speed * (this.blitz ? 1.35 : 1);
    const dmgScale = nEff / visualStreams;
    const plasma = this.blitz && this.weaponTier === 5;
    const siege = this.blitz && this.weaponTier === 6;
    const totalPellets = spec.pellets + (this.twinVolley ? 1 : 0);
    const spreadSpan = Math.min(this.squadWidth * 0.85, Math.max(0.15, (visualStreams - 1) * 0.48));

    for (let s = this.bank % banks; s < visualStreams; s += banks) {
      const ox = visualStreams === 1 ? 0 : ((s / (visualStreams - 1)) - 0.5) * spreadSpan;
      const sx = Math.max(-ROAD_HALF_WIDTH + 0.2, Math.min(ROAD_HALF_WIDTH - 0.2, this.playerX + ox));
      for (let p = 0; p < totalPellets; p++) {
        const pSpread =
          totalPellets === 1 ? 0 : ((p / (totalPellets - 1)) - 0.5) * spec.spreadX * (spec.pellets > 1 ? 2 : 1.1);
        const jitter = spec.pellets === 1 && spec.spreadX > 0 ? Math.sin(this.time * 47 + s * 3.1) * spec.spreadX : 0;
        this.projectiles.push({
          id: this.allocId(),
          x: sx,
          z: PLAYER_Z - 0.5,
          prevZ: PLAYER_Z - 0.2,
          vx: (pSpread + jitter) * velocity,
          vz: -velocity,
          damage: spec.damage * dmgScale * this.damageMult * (plasma ? 1.4 : siege ? 1.8 : 1),
          gatePower: (this.gatePower * dmgScale) / Math.max(1, totalPellets),
          barrelMult: this.barrelMult,
          pierceLeft: spec.pierce + this.bonusPierce + (plasma ? 2 : 0),
          splashRadius: siege ? 3.5 : spec.splash,
          tier: this.weaponTier,
          isHero: false,
          alive: true,
          hitIds: [],
        });
      }
    }

    this.bank++;
    this.emit({ kind: 'shot', tier: this.weaponTier, count: Math.ceil(visualStreams / banks) });
  }

  step(dtInput = FIXED_DT): void {
    if (this.status !== 'playing') return;
    const dt = Math.min(0.05, Math.max(0, dtInput));
    this.time += dt;

    if (this.overdriveTimer > 0) {
      this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);
    }
    if (this.shieldTimer > 0) {
      this.shieldTimer -= dt;
      if (this.shieldTimer <= 0 && this.overdriveTimer <= 0) {
        this.shieldActive = false;
      }
    }

    this.spawnDueEvents();

    // Spawn boss on schedule
    if (this.pendingBoss && !this.bossSpawned && this.time >= this.pendingBoss.at) {
      this.bossSpawned = true;
      this.boss = createBoss(this.allocId(), this.pendingBoss);
      if (this.blitz) this.boss.breachZ = -2;
      this.emit({
        kind: 'boss_spawn',
        kindType: this.boss.kind,
        name: this.boss.name,
        x: this.boss.x,
        z: this.boss.z,
      });
    }

    // Freeze road scrolling softly when fighting the boss arena
    const laneScroll = this.boss ? this.scrollSpeed * 0.28 : this.scrollSpeed;
    this.scrollDistance += laneScroll * dt;

    // Move dividers
    for (const d of this.dividers) {
      d.zStart += laneScroll * dt;
      d.zEnd += laneScroll * dt;
    }
    this.dividers = this.dividers.filter((d) => d.zStart <= DESPAWN_Z + 4);

    // Move player toward targetX respecting active divider
    const activeDivider = getActiveDivider(this.dividers, PLAYER_Z);
    const rawWidth = computeSquadWidth(this.fireTeams);
    const clamped = clampPlayerX(this.targetX, this.playerX, rawWidth, activeDivider);
    const moveAlpha = 1 - Math.exp(-26 * dt);
    const nextX = this.playerX + (clamped.x - this.playerX) * moveAlpha;
    this.playerX = clampPlayerX(nextX, this.playerX, rawWidth, activeDivider).x;
    this.squadWidth = clamped.effectiveWidth;

    // Update gates & trigger crossing
    for (const g of this.gates) {
      if (g.consumed) continue;
      g.z += laneScroll * dt;
      if (g.hitFlash > 0) g.hitFlash = Math.max(0, g.hitFlash - dt * 6);
      if (g.slideAmp > 0) {
        g.x = g.baseX + Math.sin(this.time * g.slideFreq + g.slidePhase) * g.slideAmp;
      }
      if (Math.abs(g.z - PLAYER_Z) <= 0.58) {
        const halfW = g.width * 0.5 + (this.blitz && g.pairId ? 0 : this.squadWidth * 0.2);
        if (Math.abs(this.playerX - g.x) <= halfW) {
          g.consumed = true;
          // Paired-gate mutual exclusion: shatter sibling atomically on trigger
          if (g.pairId) {
            for (const sib of this.gates) {
              if (!sib.consumed && sib.pairId === g.pairId && sib.id !== g.id) {
                sib.consumed = true;
                this.emit({
                  kind: 'gate_shatter', id: sib.id, x: sib.x, z: sib.z, width: sib.width,
                  positive: sib.op === 'stat' || sib.op === 'mul' || (sib.op === 'add' && sib.value >= 0),
                });
              }
            }
          }
          this.applyGateOperation(g);
          if (this.status !== 'playing') return;
        }
      } else if (g.z > DESPAWN_Z) {
        g.consumed = true;
      }
    }
    this.gates = this.gates.filter((g) => !g.consumed);

    // Update barrels & contact damage/pickup
    for (const b of this.barrels) {
      if (b.consumed) continue;
      b.z += laneScroll * dt;
      b.rollAngle += laneScroll * dt * 1.15;
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt * 6);

      if (Math.abs(b.z - PLAYER_Z) <= b.radius + 0.55) {
        if (Math.abs(b.x - this.playerX) <= b.radius + this.squadWidth * 0.35) {
          // Dense waves can intercept every round aimed at a weapon.
          // Driving into its lane still lets the front rank collect it.
          if (this.blitz && b.reward.kind === 'weapon') {
            this.damageBarrel(b, b.hp);
            continue;
          }
          b.consumed = true;
          if (b.reward.kind === 'explosive') {
            this.triggerExplosion(b.x, b.z, b.reward.radius, b.reward.damage);
            this.damagePlayer(18);
          } else {
            this.damagePlayer(Math.min(26, Math.max(8, Math.round(b.hp * 0.7))));
          }
          if (this.status !== 'playing') return;
        }
      } else if (b.z > DESPAWN_Z) {
        b.consumed = true;
      }
    }
    this.barrels = this.barrels.filter((b) => !b.consumed);

    // Auto-fire cadence
    const spec = WEAPON_SPECS[this.weaponTier];
    const overdriveMult = this.overdriveTimer > 0 ? 2.0 : 1.0;
    this.fireCooldown -= dt;
    if (this.fireCooldown <= 0 && this.soldiers > 0) {
      this.fireVolley();
      const banks = this.blitz && this.soldiers > 1 ? 2 : 1;
      const boost = this.blitz && this.weaponTier >= 5 ? 1.25 : 1;
      const interval = 1 / (spec.fireRate * this.fireRateMult * overdriveMult * banks * boost);
      this.fireCooldown = this.blitz ? Math.max(0, this.fireCooldown + interval) : interval;
    }

    // Shoulder launchers fire outwards so a squad can carve a path in a crowd
    // without losing focus on the gate or armored target directly ahead.
    if (this.blitz && (this.rocketTimer -= dt) <= 0) {
      this.rocketTimer += this.overdriveTimer > 0 ? .42 : .84;
      for (const side of [-1, 1]) {
        this.projectiles.push({
          id: this.allocId(), x: this.playerX + side * this.squadWidth * .33,
          z: PLAYER_Z - .65, prevZ: PLAYER_Z - .65, vx: side * 3.6, vz: -49,
          damage: (19 + this.rank * .85) * this.damageMult, gatePower: 2,
          barrelMult: this.barrelMult, pierceLeft: 1, splashRadius: 2.8,
          tier: 6, isHero: false, alive: true, hitIds: [],
        });
      }
      this.emit({kind: 'shot', tier: 6, count: 2});
    }

    // Optional Champion Hero bonus piercing bolt
    if (this.heroActive && this.soldiers > 0) {
      this.heroFireCooldown -= dt;
      if (this.heroFireCooldown <= 0) {
        this.heroFireCooldown = 0.72 / overdriveMult;
        this.projectiles.push({
          id: this.allocId(),
          x: this.playerX,
          z: PLAYER_Z - 0.7,
          prevZ: PLAYER_Z - 0.3,
          vx: 0,
          vz: -58,
          damage: 4.5 * this.damageMult,
          gatePower: 2.5,
          barrelMult: this.barrelMult,
          pierceLeft: 4,
          splashRadius: 0,
          tier: 5,
          isHero: true,
          alive: true,
          hitIds: [],
        });
        this.emit({ kind: 'shot', tier: 5, count: 1, isHero: true });
      }
    }

    applyAuras(this.enemies, dt);

    // Blitz fights at close range so players see each incoming formation before
    // cutting through it. Longer range resumes as the boss enters the arena.
    const range = this.blitz ? (this.boss ? -23 : -14.5 - this.rank * .125) : FIRE_RANGE_Z;

    // Advance projectiles with swept AABB collision (no tunneling!)
    for (const p of this.projectiles) {
      if (!p.alive) continue;
      p.prevZ = p.z;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      if (p.z < range || Math.abs(p.x) > ROAD_HALF_WIDTH + 1.5) {
        p.alive = false;
        continue;
      }

      const hits = collectProjectileHits(p, this.enemies, this.barrels, this.gates, this.boss);
      for (const h of hits) {
        if (!p.alive) break;
        p.hitIds.push(h.ref.id);
        if (p.splashRadius > 0) {
          this.triggerExplosion(p.x, h.hitZ, p.splashRadius, p.damage);
          p.alive = false;
          break;
        }
        if (h.kind === 'enemy') {
          this.damageEnemy(h.ref, p.damage);
        } else if (h.kind === 'barrel') {
          this.damageBarrel(h.ref, p.damage * p.barrelMult);
        } else if (h.kind === 'gate') {
          this.hitShootableGate(h.ref, p.gatePower);
        } else if (h.kind === 'boss') {
          this.damageBoss(p.damage);
        }
        if (this.status !== 'playing') return;
        p.pierceLeft -= 1;
        if (p.pierceLeft <= 0) {
          p.alive = false;
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.alive);

    const beforeContact = this.soldiers;
    if (this.blitz) this.frontline.advance(this.enemies, this.playerX, this.formationWidth, this.soldiers, dt);
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 6);
      if (!this.blitz || e.kind === 'neutral') advanceEnemy(e, this.playerX, dt);
      const unit = profile(e.kind);
      const shot = unit.shot;
      if (shot && e.z > -22 && e.z < -4) {
        e.bombTimer -= dt;
        if (e.bombTimer <= 0) {
          e.bombTimer = shot.repeat;
          const aim = this.playerX + (shot.pattern === 'lead' ? Math.sign(this.targetX-this.playerX)*1.25 : 0);
          const offsets = shot.pattern === 'fork' ? [-1.85,1.85] : shot.pattern === 'fan' ? [-2.8,0,2.8] : [0];
          for (const offset of offsets) {
            const x = aim + offset;
            if (offset && Math.abs(x)>4.85) continue;
            this.hazards.push({
              launchX:e.x, launchZ:e.z, id:this.allocId(), x:Math.max(-3.6, Math.min(3.6,x)), z:PLAYER_Z,
              radius:shot.radius, damage:shot.damage*this.shotScale*(this.blitz ? 3 : 1), telegraphDuration:shot.fuse,
              elapsed:0, exploded:false, source:'bombardier', zoneKind:'circle', width:0, length:0,
            });
          }
        }
      }

      if (this.blitz && e.kind !== 'neutral') {
        if (e.melee !== undefined && e.melee <= 0) {
          e.melee += SWING_SECONDS;
          if (unit.talent === 'drain' && !this.shieldActive) this.overdriveCharge = Math.max(0,this.overdriveCharge-8);
          this.damagePlayer(e.damage);
          this.emit({kind:'melee_hit', x:e.x, z:e.z, blocked:this.shieldActive});
          if (this.status !== 'playing') return;
        }
        continue;
      }

      if (Math.abs(e.z - PLAYER_Z) <= e.radius + 0.5) {
        if (Math.abs(e.x - this.playerX) <= e.radius + this.squadWidth * 0.42) {
          e.dead = true;
          if (e.kind === 'neutral') {
            this.gainSoldiers(e.value || 1);
          } else {
            this.remainingThreat = Math.max(1, this.remainingThreat - 1);
            if (unit.talent === 'drain' && !this.shieldActive) this.overdriveCharge = Math.max(0,this.overdriveCharge-20);
            this.damagePlayer(e.damage);
            if (this.status !== 'playing') return;
          }
        }
      } else if (e.z > DESPAWN_Z) {
        e.dead = true;
        if (e.kind !== 'neutral') {
          this.remainingThreat = Math.max(1, this.remainingThreat - 1);
        }
      }
    }
    this.enemies = this.enemies.filter((e) => !e.dead);

    // Lock the target once, then give the player a full dodge window. Avoid
    // overlapping the boss tells, simultaneous mortars or forced divider lanes.
    if (this.blitz && !this.boss) {
      this.shellTimer -= dt;
      const divided = this.dividers.some(d => d.zStart < PLAYER_Z + 1.2 &&
        d.zEnd > PLAYER_Z - 1.2 - 2.2 * this.scrollSpeed);
      if (this.shellTimer <= 0 && !divided && !this.hazards.length) {
        const pressure = (this.rank - 1) / 23;
        this.hazards.push({
          id: this.allocId(), source: 'artillery', zoneKind: 'circle',
          x: this.playerX, z: PLAYER_Z, radius: 1.75 + pressure * .28,
          launchX: this.playerX < 0 ? 5 : -5, launchZ: -18,
          damage: Math.max(95 + this.rank * 3, this.fireTeams * BASE_SOLDIER_HP * .13),
          telegraphDuration: 2.1 - pressure * .24,
          elapsed: 0, exploded: false, width: 0, length: 0,
        });
        this.shellTimer = 7.6 - pressure * .8;
      }
    }

    // Step hazards (Bombardier mortars)
    for (const h of this.hazards) {
      if (h.exploded) continue;
      h.elapsed += dt;
      if (h.elapsed >= h.telegraphDuration) {
        h.exploded = true;
        const dx = this.playerX - h.x;
        const dz = PLAYER_Z - h.z;
        if (dx * dx + dz * dz <= (h.radius + 0.45) ** 2) {
          this.damagePlayer(h.damage);
          if (this.status !== 'playing') return;
        }
        this.emit({ kind: 'explosion', x: h.x, z: h.z, radius: h.radius, intensity: 0.7 });
      }
    }
    this.hazards = this.hazards.filter((h) => !h.exploded);

    // Step boss
    if (this.boss && this.boss.hp > 0) {
      stepBoss({
        boss: this.boss,
        approachSpeed: this.blitz ? 7.8 : undefined,
        playerX: this.playerX,
        dt,
        damagePlayer: (amt) => this.damagePlayer(amt*this.shotScale*(this.blitz ? 10 + this.rank * .26 : 1)),
        spawnBarrel: (x, z, hp, reward) => {
          this.barrels.push({
            id: this.allocId(),
            x,
            z,
            radius: 0.9,
            hp,
            maxHp: hp,
            reward,
            consumed: false,
            hitFlash: 0,
            rollAngle: 0,
          });
        },
        spawnEnemy: (kind, x, z, hp, speed, damage) => {
          this.enemies.push({
            id: this.allocId(),
            kind,
            x,
            z: this.blitz ? Math.min(contactZ(this.soldiers), z) : z,
            radius: 0.45,
            hp,
            maxHp: hp,
            speed,
            steerSpeed: 1.8,
            damage,
            value: 0,
            bombTimer: 0,
            hitFlash: 0,
            dead: false,
            wobblePhase: this.nextEntityId * .73,
          });
        },
        emit: (ev) => this.emit(ev),
      });
      if (this.blitz && this.boss.phase > this.escortPhase) {
        // Give each phase a guard line that physically intercepts the barrage.
        this.spawnTimelineEvent({
          type: 'pack', at: this.time, kind: 'shield', count: 26, columns: 13,
          x: 0, spawnZ: Math.min(-7, this.boss.z + 2.8), spreadX: 8.4, spreadZ: 1.4,
          hp: 14 + this.rank * 1.5, speed: 4.3, damage: 34, steerSpeed: .32,
        });
        this.initialThreat += 26;
        this.remainingThreat += 26;
      }
      if ((this.escort || this.blitz) && this.boss.phase > this.escortPhase) {
        this.escortPhase = this.boss.phase;
        if (this.escort) this.spawnEscort(this.escort, Math.min(-8,this.boss.z-1), this.boss.x, 10 + this.rank*1.8);
      }
    }

    // A casualty or rescue can reflow the entire formation during this tick.
    if (this.blitz && this.soldiers !== beforeContact) {
      const line = contactZ(this.soldiers);
      for (const enemy of this.enemies) {
        if (enemy.kind !== 'neutral') enemy.z = Math.min(line, enemy.z);
      }
    }
    void this.currentArmory;
  }

  getSnapshot(): SimSnapshot {
    return {
      status: this.status,
      mode: this.mode,
      stageId: this.stageId,
      rank: this.rank,
      stageName: this.stageName,
      biome: this.biome,
      time: this.time,
      scrollDistance: this.scrollDistance,
      scrollSpeed: this.scrollSpeed,
      playerX: this.playerX,
      squadWidth: this.squadWidth,
      soldiers: this.soldiers,
      startingSoldiers: this.startingSoldiers,
      peakSoldiers: this.peakSoldiers,
      recruited: this.recruited,
      volleys: this.volleys,
      frontHp: this.frontHp,
      maxSoldierHp: this.maxSoldierHp,
      heroActive: this.heroActive,
      weaponTier: this.weaponTier,
      weaponName: WEAPON_SPECS[this.weaponTier].name,
      kills: this.kills,
      guardsDefeated: this.guardsDefeated,
      remainingThreat: this.remainingThreat,
      initialThreat: this.initialThreat,
      boss: this.boss ? { ...this.boss, lockedZones: [...this.boss.lockedZones] } : null,
      overdriveCharge: this.overdriveCharge,
      overdriveActive: this.overdriveTimer > 0,
      overdriveTimer: this.overdriveTimer,
      shieldActive: this.shieldActive || this.overdriveTimer > 0,
      wave: this.wave,
      goldEarned: this.goldEarned,
      stars: this.stars,
      draftOptions: this.draftOptions,
      activePerks: [...this.activePerks],
      fireRateMult: this.fireRateMult,
      damageMult: this.damageMult,
      gatePower: this.gatePower,
      barrelMult: this.barrelMult,
      bonusPierce: this.bonusPierce,
      twinVolley: this.twinVolley,
      explosiveCrits: this.explosiveCrits,
      pureMode: this.pureMode,
    };
  }
}

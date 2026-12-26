import * as THREE from 'three';
import { BIOME_PALETTES, type BiomePalette } from '../data/biomes';
import { AttackModels } from './attacks';
import { SquadModels } from './squad';
import { formatBarrelLabel, type GameSim } from '../sim/engine';
import {
  ROAD_HALF_WIDTH,
  PLAYER_Z,
  ROAD_WIDTH,
  type BiomeId,
  type BossKind,
  type SimEvent,
} from '../sim/types';
import { WEAPON_SPECS } from '../sim/weapons';
import { BiomePropManager } from './biomeProps';
import {
  clearTextureCaches,
  createRoadTexture,
  getBarrelTexture,
  getGateTexture,
  getNumberBadgeTexture,
} from './gateTextures';
import { buildBossRig, buildFortress, buildHeroChampionMesh, buildRewardIconMesh } from './models';
import { VFXSystem } from './vfx';

export interface FloatingCallout {
  id: number;
  text: string;
  xPct: number;
  yPct: number;
  color: string;
  born: number;
}

interface BarrelVisual {
  group: THREE.Group;
  body: THREE.Mesh;
  icon: THREE.Group;
  badge: THREE.Sprite;
  lastHpText: string;
}

interface GateVisual {
  group: THREE.Group;
  pane: THREE.Mesh;
  lastKey: string;
}

export class BattleRenderer {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private container: HTMLElement;
  private resizeObserver: ResizeObserver;

  private sunLight: THREE.DirectionalLight;
  private ambientLight: THREE.AmbientLight;
  private hemiLight: THREE.HemisphereLight;
  private roadMesh: THREE.Mesh;
  private roadTex: THREE.CanvasTexture | null = null;
  private activeBiome: BiomeId | null = null;

  private propMgr = new BiomePropManager();
  private vfx = new VFXSystem();

  // Instanced pools
  private squad = new SquadModels();
  private enemyBodyPool: THREE.InstancedMesh;
  private enemyHeadPool: THREE.InstancedMesh;
  private enemyShieldPool: THREE.InstancedMesh;
  private enemyHpPool: THREE.InstancedMesh;
  private bulletPool: THREE.InstancedMesh;

  private heroMesh: THREE.Group;
  private squadBadge: THREE.Sprite;
  private squadHpBg: THREE.Mesh;
  private squadHpFill: THREE.Mesh;
  private shieldBubble: THREE.Mesh;
  private overdriveRing: THREE.Mesh;

  private barrelVisuals = new Map<number, BarrelVisual>();
  private gateVisuals = new Map<number, GateVisual>();
  private dividerVisuals = new Map<number, THREE.Mesh>();
  private fortress?: ReturnType<typeof buildFortress>;
  private attacks = new AttackModels();
  private bossRig: {
    kind: BossKind;
    root: THREE.Group;
    shieldMesh: THREE.Mesh;
    leftArm: THREE.Group;
    rightArm: THREE.Group;
  } | null = null;

  private shakeMag = 0;
  private lastScrollDist = 0;
  private dummy = new THREE.Object3D();
  private lastBadgeText = '';
  private calloutId = 1;
  private calloutCb?: (c: FloatingCallout) => void;
  private tempVec = new THREE.Vector3();

  constructor(container: HTMLElement, onCallout?: (c: FloatingCallout) => void) {
    this.container = container;
    this.calloutCb = onCallout;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(47, 9 / 16, 0.5, 160);
    this.camera.position.set(0, 17.8, 16.4);
    this.camera.lookAt(0, 0.2, -5.6);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    container.appendChild(this.renderer.domElement);

    // Lighting
    this.ambientLight = new THREE.AmbientLight(0xfff5e0, 0.45);
    this.hemiLight = new THREE.HemisphereLight(0xdff1ff, 0x7c6244, 0.85);
    this.sunLight = new THREE.DirectionalLight(0xfff1cf, 1.55);
    this.sunLight.position.set(14, 24, 16);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 75;
    this.sunLight.shadow.camera.left = -14;
    this.sunLight.shadow.camera.right = 14;
    this.sunLight.shadow.camera.top = 24;
    this.sunLight.shadow.camera.bottom = -28;
    this.scene.add(this.ambientLight, this.hemiLight, this.sunLight);

    // Scrolling road surface
    this.roadMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(ROAD_WIDTH, 76),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 }),
    );
    this.roadMesh.rotation.x = -Math.PI * 0.5;
    this.roadMesh.position.set(0, 0, -24);
    this.roadMesh.receiveShadow = true;
    this.scene.add(this.roadMesh);

    this.scene.add(this.propMgr.group);
    this.scene.add(this.vfx.group);

    this.scene.add(this.squad.group, this.attacks.group);

    // Enemy instanced pools
    const maxEnemies = 220;
    this.enemyBodyPool = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.44, 0.58, 0.34),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }),
      maxEnemies,
    );
    this.enemyBodyPool.castShadow = true;

    this.enemyHeadPool = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.19, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }),
      maxEnemies,
    );

    this.enemyShieldPool = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.58, 0.68, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x4b525c, roughness: 0.35, metalness: 0.72 }),
      80,
    );

    this.enemyHpPool = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.7, 0.12),
      new THREE.MeshBasicMaterial({ color: 0xf43a3a, side: THREE.DoubleSide }),
      maxEnemies,
    );

    // Projectile instanced pool
    this.bulletPool = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.13, 0.12, 0.92),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      360,
    );

    this.scene.add(
      this.enemyBodyPool,
      this.enemyHeadPool,
      this.enemyShieldPool,
      this.enemyHpPool,
      this.bulletPool,
    );

    // Hero Champion & squad badges
    this.heroMesh = buildHeroChampionMesh();
    this.heroMesh.visible = false;
    this.scene.add(this.heroMesh);

    this.squadBadge = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getNumberBadgeTexture('3', 'squad'),
        depthTest: false,
      }),
    );
    this.squadBadge.scale.set(1.5, 0.9, 1);
    this.squadBadge.renderOrder = 20;
    this.scene.add(this.squadBadge);

    this.squadHpBg = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.22),
      new THREE.MeshBasicMaterial({ color: 0x16201a, side: THREE.DoubleSide }),
    );
    this.squadHpBg.rotation.x = -0.65;
    this.squadHpFill = new THREE.Mesh(
      new THREE.PlaneGeometry(1.98, 0.14),
      new THREE.MeshBasicMaterial({ color: 0x45f061, side: THREE.DoubleSide }),
    );
    this.squadHpFill.position.z = 0.01;
    this.squadHpBg.add(this.squadHpFill);
    this.scene.add(this.squadHpBg);

    this.shieldBubble = new THREE.Mesh(
      new THREE.SphereGeometry(1.6, 16, 12),
      new THREE.MeshBasicMaterial({
        color: 0x40e3ff,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
    );
    this.shieldBubble.visible = false;
    this.scene.add(this.shieldBubble);

    this.overdriveRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.45, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffd23d,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.overdriveRing.rotation.x = -Math.PI * 0.5;
    this.overdriveRing.visible = false;
    this.scene.add(this.overdriveRing);

    this.applyBiome('town');
    this.resize();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
  }

  private applyBiome(biomeId: BiomeId): void {
    if (this.activeBiome === biomeId) return;
    this.activeBiome = biomeId;
    const p: BiomePalette = BIOME_PALETTES[biomeId];
    this.scene.background = new THREE.Color(p.fogColor);
    this.scene.fog = new THREE.Fog(p.fogColor, p.fogNear, p.fogFar);
    this.ambientLight.color.setHex(p.ambientColor);
    this.ambientLight.intensity = p.ambientIntensity;
    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.hemiLight.intensity = p.hemiIntensity;
    this.sunLight.color.setHex(p.sunColor);
    this.sunLight.intensity = p.sunIntensity;

    if (this.roadTex) this.roadTex.dispose();
    this.roadTex = createRoadTexture(p);
    (this.roadMesh.material as THREE.MeshStandardMaterial).map = this.roadTex;
    (this.roadMesh.material as THREE.MeshStandardMaterial).needsUpdate = true;

    this.propMgr.build(p);
  }

  resize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    // Guarantee a 30.5° horizontal field on phones. Retain lane depth on wide screens.
    const halfWidth = Math.tan(THREE.MathUtils.degToRad(30.5 / 2));
    this.camera.fov = Math.max(48, THREE.MathUtils.radToDeg(2 * Math.atan(halfWidth / this.camera.aspect)));
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private emitCallout(text: string, wx: number, wz: number, color: string): void {
    if (!this.calloutCb) return;
    this.tempVec.set(wx, 2.2, wz).project(this.camera);
    const xPct = Math.max(10, Math.min(90, (this.tempVec.x * 0.5 + 0.5) * 100));
    const yPct = Math.max(14, Math.min(82, (-this.tempVec.y * 0.5 + 0.5) * 100));
    this.calloutCb({
      id: this.calloutId++,
      text,
      xPct,
      yPct,
      color,
      born: performance.now(),
    });
  }

  processEvents(events: SimEvent[]): void {
    for (const ev of events) {
      if (ev.kind === 'shot' && !ev.isHero) {
        this.squad.fire();
      } else if (ev.kind === 'barrel_hit') {
        this.vfx.spawnBurst(ev.x, 0.7, ev.z, 0xc79256, 3, 3.8, 0.55);
      } else if (ev.kind === 'barrel_break') {
        this.vfx.spawnBurst(ev.x, 0.9, ev.z, 0xa86f38, 12, 6.2, 0.95);
        this.vfx.spawnUpgradeAura(ev.x, ev.z, ev.reward.kind === 'explosive' ? 0xff7722 : 0x38e2ff);
        this.emitCallout(ev.label, ev.x, ev.z, ev.reward.kind === 'weapon' ? '#ffd84d' : '#6beeff');
        this.shakeMag = Math.max(this.shakeMag, 0.14);
      } else if (ev.kind === 'gate_flip') {
        this.vfx.spawnUpgradeAura(ev.x, ev.z, 0x3de0ff);
        this.emitCallout('BLUE!', ev.x, ev.z, '#63ebff');
        this.shakeMag = Math.max(this.shakeMag, 0.18);
      } else if (ev.kind === 'gate_shatter') {
        const tint = ev.positive ? 0x4edcff : 0xff5342;
        for (let column = 0; column < 7; column++) {
          const x = ev.x + ev.width * (column - 3) / 7;
          this.vfx.spawnBurst(x, 0.55, ev.z, tint, 3, 3.6, 1.4);
          this.vfx.spawnBurst(x, 1.75, ev.z, column % 2 ? tint : 0xfff6cb, 2, 2.4, 1.1);
        }
      } else if (ev.kind === 'gate_trigger') {
        this.vfx.spawnUpgradeAura(ev.x, ev.z, ev.positive ? 0x3de0ff : 0xff3b3b);
        this.emitCallout(ev.label, ev.x, ev.z, ev.positive ? '#72f0ff' : '#ff6b6b');
      } else if (ev.kind === 'enemy_kill') {
        this.vfx.spawnBurst(ev.x, 0.65, ev.z, ev.kindType === 'shield' ? 0x6f7a88 : 0xd63636, 7, 4.8, 0.78);
      } else if (ev.kind === 'explosion') {
        this.vfx.spawnExplosion(ev.x, ev.z, ev.radius);
        this.shakeMag = Math.max(this.shakeMag, 0.34 * Math.min(1.4, ev.intensity));
      } else if (ev.kind === 'weapon_upgrade') {
        this.vfx.spawnUpgradeAura(ev.x, ev.z, 0xffd24d);
        this.emitCallout(`${ev.name.toUpperCase()}!`, ev.x, ev.z - 1.5, '#ffe066');
      } else if (ev.kind === 'squad_gain' && ev.amount >= 3) {
        this.vfx.spawnUpgradeAura(ev.x, ev.z, 0x4de6ff);
      } else if (ev.kind === 'squad_loss') {
        this.shakeMag = Math.max(this.shakeMag, 0.25);
        this.vfx.spawnBurst(ev.x, 0.8, ev.z, 0xff3b3b, 9, 5.2, 0.8);
      } else if (ev.kind === 'boss_spawn') {
        this.shakeMag = Math.max(this.shakeMag, 0.42);
        this.emitCallout(ev.name.toUpperCase(), 0, -10, '#ffae42');
      } else if (ev.kind === 'boss_telegraph') {
        this.attacks.lock(ev.x, ev.z);
      } else if (ev.kind === 'boss_impact') {
        this.shakeMag = Math.max(this.shakeMag, 0.38);
        for (const z of ev.zones) {
          const hitZ = ev.attackType === 'boulder' ? PLAYER_Z : z.z;
          this.vfx.spawnExplosion(z.x, hitZ, z.kind === 'circle' ? z.radius : z.width * 0.65);
        }
      } else if (ev.kind === 'overdrive') {
        this.vfx.spawnUpgradeAura(ev.x, ev.z, 0xffd645);
        this.emitCallout('OVERDRIVE!', ev.x, ev.z, '#ffe45e');
        this.shakeMag = Math.max(this.shakeMag, 0.26);
      } else if (ev.kind === 'boss_kill') {
        this.shakeMag = Math.max(this.shakeMag, 0.6);
        this.vfx.spawnExplosion(ev.x, ev.z, 5.5);
      }
    }
  }

  render(sim: GameSim, dt: number, isTitleAttract = false): void {
    this.applyBiome(sim.biome);

    const scrollDelta = sim.scrollDistance - this.lastScrollDist;
    this.lastScrollDist = sim.scrollDistance;

    // Scroll road texture & props
    if (this.roadTex) {
      this.roadTex.offset.y = (sim.scrollDistance * 0.095) % 1;
    }
    this.propMgr.update(sim.scrollDistance, sim.time);
    this.vfx.update(dt, scrollDelta);

    // Camera framing + attract sway + micro shake
    this.shakeMag = Math.max(0, this.shakeMag - dt * 1.45);
    const sx = (Math.random() - 0.5) * this.shakeMag;
    const sy = (Math.random() - 0.5) * this.shakeMag * 0.8;
    const bossPull = sim.boss ? 1.8 : 0;
    const attractX = isTitleAttract ? Math.sin(performance.now() * 0.0005) * 1.2 : sim.playerX * 0.08;
    this.camera.position.set(attractX + sx, 17.8 + bossPull * 0.55 + sy, 16.4 + bossPull);
    this.camera.lookAt(attractX * 0.35, 0.2, isTitleAttract ? -3.4 : -5.6 - bossPull * 0.6);

    this.syncPlayerSquad(sim, dt, isTitleAttract);
    this.syncEnemies(sim);
    this.syncProjectiles(sim);
    this.syncBarrels(sim, dt);
    this.syncGates(sim);
    this.syncDividers(sim);
    this.attacks.update(sim.hazards, sim.boss);
    this.syncBoss(sim, dt);

    this.renderer.render(this.scene, this.camera);
  }

  private syncPlayerSquad(sim: GameSim, dt: number, title: boolean): void {
    const z = title ? 0.5 : PLAYER_Z;
    this.squad.update(sim, z, dt, this.camera, title);
    const limit = ROAD_HALF_WIDTH - 1.25;
    const badgeX = THREE.MathUtils.clamp(sim.playerX, -limit, limit);

    this.heroMesh.visible = sim.heroActive && sim.soldiers > 0;
    if (this.heroMesh.visible) {
      this.heroMesh.position.set(sim.playerX, Math.abs(Math.sin(sim.time * 8)) * 0.08, PLAYER_Z - 0.1);
    }

    const badgeText = `${sim.soldiers}`;
    if (badgeText !== this.lastBadgeText) {
      this.lastBadgeText = badgeText;
      (this.squadBadge.material as THREE.SpriteMaterial).map = getNumberBadgeTexture(badgeText, 'squad');
      (this.squadBadge.material as THREE.SpriteMaterial).needsUpdate = true;
    }
    this.squadBadge.visible = sim.soldiers > 0;
    this.squadBadge.position.set(badgeX, 2.85, z - 0.4);

    // Frontline green squad health bar (matches App Store Shots 7-8)
    this.squadHpBg.visible = sim.soldiers > 0;
    this.squadHpBg.position.set(badgeX, 2.0, z - 0.65);
    const ratio = Math.max(0.04, Math.min(1, sim.frontHp / Math.max(1, sim.maxSoldierHp)));
    this.squadHpFill.scale.x = ratio;
    this.squadHpFill.position.x = -(1 - ratio) * 0.99;

    this.shieldBubble.visible = sim.shieldActive && sim.soldiers > 0;
    if (this.shieldBubble.visible) {
      this.shieldBubble.position.set(sim.playerX, 0.8, PLAYER_Z);
      const sc = Math.max(1.0, sim.squadWidth * 0.56);
      this.shieldBubble.scale.set(sc, 0.9, Math.min(2.0, sc * 0.85));
    }

    this.overdriveRing.visible = sim.overdriveTimer > 0 && sim.soldiers > 0;
    if (this.overdriveRing.visible) {
      this.overdriveRing.position.set(sim.playerX, 0.14, PLAYER_Z);
      this.overdriveRing.scale.setScalar(1.25 + Math.sin(sim.time * 18) * 0.15);
    }
  }

  private syncEnemies(sim: GameSim): void {
    const enemies = sim.enemies;
    const count = Math.min(enemies.length, 220);
    let shieldCount = 0;

    this.enemyBodyPool.count = count;
    this.enemyHeadPool.count = count;
    this.enemyHpPool.count = count;

    for (let i = 0; i < count; i++) {
      const e = enemies[i];
      const wob = Math.abs(Math.sin(e.wobblePhase)) * 0.08;
      const scale = e.kind === 'shield' ? 1.25 : e.kind === 'bombardier' ? 1.15 : e.kind === 'runner' ? 0.92 : 1.0;

      const bodyColor =
        e.hitFlash > 0.25
          ? 0xffffff
          : e.kind === 'neutral'
            ? 0x8792a1
            : e.kind === 'shield'
              ? 0x6f1a24
              : e.kind === 'bombardier'
                ? 0xd6641d
                : e.kind === 'runner'
                  ? 0xe03a28
                  : 0xb82126;

      this.dummy.position.set(e.x, 0.36 * scale + wob, e.z);
      this.dummy.rotation.set(0, 0, Math.sin(e.wobblePhase) * 0.08);
      this.dummy.scale.setScalar(scale);
      this.dummy.updateMatrix();
      this.enemyBodyPool.setMatrixAt(i, this.dummy.matrix);
      this.enemyBodyPool.setColorAt(i, new THREE.Color(bodyColor));

      this.dummy.position.set(e.x, 0.8 * scale + wob, e.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.setScalar(scale);
      this.dummy.updateMatrix();
      this.enemyHeadPool.setMatrixAt(i, this.dummy.matrix);
      this.enemyHeadPool.setColorAt(
        i,
        new THREE.Color(e.hitFlash > 0.25 ? 0xffffff : e.kind === 'neutral' ? 0xc8d0db : 0x7b171b),
      );

      if (e.kind === 'shield' && shieldCount < 80) {
        this.dummy.position.set(e.x, 0.45 * scale + wob, e.z + 0.32);
        this.dummy.scale.setScalar(1.0);
        this.dummy.updateMatrix();
        this.enemyShieldPool.setMatrixAt(shieldCount, this.dummy.matrix);
        shieldCount++;
      }

      // Red mini HP bar above damaged or armored units
      const showHp = e.kind !== 'neutral' && (e.hp < e.maxHp || e.kind === 'shield' || e.kind === 'bombardier');
      if (showHp) {
        const ratio = Math.max(0.08, e.hp / Math.max(1, e.maxHp));
        this.dummy.position.set(e.x, 1.32 * scale, e.z);
        this.dummy.rotation.set(-0.65, 0, 0);
        this.dummy.scale.set(ratio * scale, 1, 1);
      } else {
        this.dummy.position.set(0, -100, 0);
        this.dummy.scale.set(0.001, 0.001, 0.001);
      }
      this.dummy.updateMatrix();
      this.enemyHpPool.setMatrixAt(i, this.dummy.matrix);
    }

    this.enemyShieldPool.count = shieldCount;
    this.enemyBodyPool.instanceMatrix.needsUpdate = true;
    this.enemyHeadPool.instanceMatrix.needsUpdate = true;
    this.enemyShieldPool.instanceMatrix.needsUpdate = true;
    this.enemyHpPool.instanceMatrix.needsUpdate = true;
    if (this.enemyBodyPool.instanceColor) this.enemyBodyPool.instanceColor.needsUpdate = true;
    if (this.enemyHeadPool.instanceColor) this.enemyHeadPool.instanceColor.needsUpdate = true;
  }

  private syncProjectiles(sim: GameSim): void {
    const projs = sim.projectiles;
    const count = Math.min(projs.length, 360);
    this.bulletPool.count = count;

    for (let i = 0; i < count; i++) {
      const p = projs[i];
      const spec = WEAPON_SPECS[p.tier];
      this.dummy.position.set(p.x, 0.56, p.z);
      this.dummy.rotation.set(0, Math.atan2(p.vx, p.vz), 0);
      const sx = p.isHero ? 1.8 : p.tier === 6 ? 2.4 : p.tier === 5 ? 1.5 : 1.0;
      const sz = (Math.hypot(p.vx, p.vz) / 46) * (p.isHero ? 1.55 : 1);
      this.dummy.scale.set(sx, sx, sz);
      this.dummy.updateMatrix();
      this.bulletPool.setMatrixAt(i, this.dummy.matrix);
      this.bulletPool.setColorAt(i, new THREE.Color(p.isHero ? 0x70f3ff : spec.colorHex));
    }
    this.bulletPool.instanceMatrix.needsUpdate = true;
    if (this.bulletPool.instanceColor) this.bulletPool.instanceColor.needsUpdate = true;
  }

  private syncBarrels(sim: GameSim, dt: number): void {
    const alive = new Set<number>();
    for (const b of sim.barrels) {
      alive.add(b.id);
      let vis = this.barrelVisuals.get(b.id);
      if (!vis) {
        const group = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({
          map: getBarrelTexture(b.reward.kind === 'explosive', b.reward.kind === 'hero'),
          roughness: 0.65,
        });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(b.radius * 0.72, b.radius * 0.72, b.radius * 1.65, 14), mat);
        body.rotation.z = Math.PI * 0.5;
        body.position.y = b.radius * 0.72;
        body.castShadow = true;
        body.receiveShadow = true;

        const icon = buildRewardIconMesh(b.reward);
        icon.position.set(0, b.radius * 1.48, 0);

        const hpText = `${Math.max(1, Math.ceil(b.hp))}`;
        const badge = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: getNumberBadgeTexture(hpText, 'barrel'),
            depthTest: false,
          }),
        );
        badge.scale.set(1.25, 0.75, 1);
        badge.position.set(0, b.radius * 0.75, b.radius * 0.85);
        badge.renderOrder = 15;

        group.add(body, icon, badge);
        group.position.set(b.x, 0, b.z);
        this.scene.add(group);
        vis = { group, body, icon, badge, lastHpText: hpText };
        this.barrelVisuals.set(b.id, vis);
        void formatBarrelLabel(b.reward);
      }

      const bounce = b.hitFlash > 0 ? 1 + b.hitFlash * 0.14 : 1.0;
      vis.group.position.set(b.x, 0, b.z);
      vis.group.scale.set(bounce, bounce, bounce);
      vis.body.rotation.x = b.rollAngle;
      vis.icon.rotation.y += dt * 1.4;

      const hpText = `${Math.max(1, Math.ceil(b.hp))}`;
      if (hpText !== vis.lastHpText) {
        vis.lastHpText = hpText;
        (vis.badge.material as THREE.SpriteMaterial).map = getNumberBadgeTexture(hpText, 'barrel');
        (vis.badge.material as THREE.SpriteMaterial).needsUpdate = true;
      }
    }

    for (const [id, vis] of this.barrelVisuals.entries()) {
      if (!alive.has(id)) {
        this.scene.remove(vis.group);
        this.barrelVisuals.delete(id);
      }
    }
  }

  private syncGates(sim: GameSim): void {
    const alive = new Set<number>();
    for (const g of sim.gates) {
      alive.add(g.id);
      const positive = g.op === 'stat' || g.op === 'mul' || (g.op === 'add' && g.value >= 0);
      const texKey = `${g.label}|${positive ? 1 : 0}`;
      let vis = this.gateVisuals.get(g.id);
      if (!vis) {
        const group = new THREE.Group();
        const pane = new THREE.Mesh(
          new THREE.PlaneGeometry(g.width, 2.35),
          new THREE.MeshBasicMaterial({
            map: getGateTexture(g.label, positive, g.op === 'stat'),
            transparent: true,
            opacity: 0.92,
            side: THREE.DoubleSide,
          }),
        );
        pane.position.y = 1.25;

        const postMat = new THREE.MeshStandardMaterial({ color: 0x3b3e44, roughness: 0.4, metalness: 0.7 });
        const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.6, 8), postMat);
        postL.position.set(-g.width * 0.5, 1.3, 0);
        const postR = postL.clone();
        postR.position.x = g.width * 0.5;
        group.add(pane, postL, postR);
        this.scene.add(group);
        vis = { group, pane, lastKey: texKey };
        this.gateVisuals.set(g.id, vis);
      }

      if (vis.lastKey !== texKey) {
        vis.lastKey = texKey;
        (vis.pane.material as THREE.MeshBasicMaterial).map = getGateTexture(g.label, positive, g.op === 'stat');
        (vis.pane.material as THREE.MeshBasicMaterial).needsUpdate = true;
      }
      const scalePop = g.hitFlash > 0 ? 1 + g.hitFlash * 0.08 : 1;
      vis.group.position.set(g.x, 0, g.z);
      vis.group.scale.set(scalePop, scalePop, 1);
    }

    for (const [id, vis] of this.gateVisuals.entries()) {
      if (!alive.has(id)) {
        this.scene.remove(vis.group);
        this.gateVisuals.delete(id);
      }
    }
  }

  private syncDividers(sim: GameSim): void {
    const alive = new Set<number>();
    for (const d of sim.dividers) {
      alive.add(d.id);
      const len = Math.max(1, d.zEnd - d.zStart);
      let mesh = this.dividerVisuals.get(d.id);
      if (!mesh) {
        mesh = new THREE.Mesh(
          new THREE.BoxGeometry(d.halfWidth * 2, 0.95, 1),
          new THREE.MeshStandardMaterial({ color: 0x9b9a94, roughness: 0.72, metalness: 0.1 }),
        );
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.scene.add(mesh);
        this.dividerVisuals.set(d.id, mesh);
      }
      mesh.scale.set(1, 1, len);
      mesh.position.set(d.x, 0.45, (d.zStart + d.zEnd) * 0.5);
    }
    for (const [id, mesh] of this.dividerVisuals.entries()) {
      if (!alive.has(id)) {
        this.scene.remove(mesh);
        this.dividerVisuals.delete(id);
      }
    }
  }

  private syncBoss(sim: GameSim, dt: number): void {
    const boss = sim.boss;
    if (sim.mode === 'campaign' && sim.stageId === 18 && boss) {
      if (!this.fortress) {
        this.fortress = buildFortress();
        this.scene.add(this.fortress);
      }
      this.fortress.visible = true;
      this.fortress.position.z = boss.z - 10;
    } else if (this.fortress) {
      this.fortress.visible = false;
    }
    if (!boss || boss.hp <= 0) {
      if (this.bossRig) {
        this.scene.remove(this.bossRig.root);
        this.bossRig = null;
      }
      return;
    }

    if (!this.bossRig || this.bossRig.kind !== boss.kind) {
      if (this.bossRig) this.scene.remove(this.bossRig.root);
      const built = buildBossRig(boss.kind);
      this.scene.add(built.root);
      this.bossRig = { kind: boss.kind, ...built };
    }

    const r = this.bossRig;
    const scalePop = boss.hitFlash > 0 ? 1 + boss.hitFlash * 0.045 : 1.0;
    r.root.position.set(boss.x, Math.abs(Math.sin(sim.time * 4.5)) * 0.14, boss.z);
    r.root.scale.setScalar(scalePop);
    r.shieldMesh.visible = boss.shielded;

    // Telegraph arm raise animation
    const raise = boss.state === 'telegraph' ? -1.45 : boss.state === 'execute' ? 0.8 : Math.sin(sim.time * 3) * 0.2;
    r.rightArm.rotation.x += (raise - r.rightArm.rotation.x) * Math.min(1, dt * 10);
    r.leftArm.rotation.x = Math.sin(sim.time * 3 + 1.5) * 0.18;
  }

  dispose(): void {
    this.resizeObserver.disconnect();
    this.fortress?.geometry.dispose();
    this.fortress?.material.dispose();
    this.attacks.dispose();
    this.squad.dispose();
    this.propMgr.dispose();
    this.vfx.dispose();
    if (this.roadTex) this.roadTex.dispose();
    clearTextureCaches();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

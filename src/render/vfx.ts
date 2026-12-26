import * as THREE from 'three';

const PARTICLES = 320;
const RINGS = 12;
const SCORCHES = 10;

function particle() {
  return {
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
    life: 0, maxLife: 0, scale: 0, angle: 0,
    spark: false, color: new THREE.Color(),
  };
}

// The same geometry serves each pool. Unique materials allow independent fading.
function effectPool(group: THREE.Group, geometry: THREE.BufferGeometry, size: number) {
  return Array.from({ length: size }, () => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      transparent: true, depthWrite: false, toneMapped: false,
    }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    group.add(mesh);
    return { mesh, life: 0, duration: 1, start: 0, end: 0 };
  });
}

export class VFXSystem {
  group = new THREE.Group();
  private readonly particles = Array.from({ length: PARTICLES }, particle);
  private readonly instanced = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.24, 0.24, 0.24),
    new THREE.MeshBasicMaterial({ toneMapped: false }),
    PARTICLES,
  );
  private readonly dummy = new THREE.Object3D();
  private readonly rings = effectPool(this.group, new THREE.RingGeometry(.88, 1, 36), RINGS);
  private readonly scorches = effectPool(this.group, new THREE.CircleGeometry(1, 18), SCORCHES);
  private nextParticle = 0;
  private nextRing = 0;
  private nextScorch = 0;
  private frameParticles = 0;
  private frameExplosions = 0;
  private readonly reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor() {
    this.instanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.instanced.count = 0;
    // The active bounds move constantly as volleys land across the road.
    this.instanced.frustumCulled = false;
    this.group.add(this.instanced);
  }

  spawnBurst(x: number, y: number, z: number, colorHex: number, count: number, speed = 5.5, scale = 1.0): void {
    // Spread the budget over many small impacts. Reserve extra particles for
    // larger rewards/explosions when an entire formation goes down together.
    const limit = this.reduced ? (count >= 10 ? 32 : 18) : (count >= 10 ? 100 : 56);
    const requested = count >= 10 ? count : Math.min(count, 4);
    const budget = Math.min(requested, limit - this.frameParticles);
    const amount = this.reduced ? Math.ceil(budget / 3) : budget;
    if (amount <= 0) return;
    this.frameParticles += amount;
    const phase = Math.random() * Math.PI * 2;
    for (let i = 0; i < amount; i++) {
      const p = this.particles[this.nextParticle];
      this.nextParticle = (this.nextParticle + 1) % PARTICLES;
      const angle = phase + i * 2.4;
      const spd = speed * (0.48 + Math.random() * 0.65) * (this.reduced ? .45 : 1);
      p.spark = i % 3 === 0 || count <= 2;
      p.x = x;
      p.y = y;
      p.z = z;
      p.angle = angle;
      p.vx = Math.sin(angle) * spd;
      p.vz = Math.cos(angle) * spd;
      p.vy = spd * (.35 + Math.random() * .7);
      p.life = 0;
      p.maxLife = (p.spark ? .1 : .22) + Math.random() * .13;
      p.scale = scale * (.72 + Math.random() * .53);
      const chip = count === 7 && i === 2;
      p.color.setHex(p.spark && i === 0 ? 0xffed9e : chip ? 0x5d4b39 : colorHex);
    }
  }

  spawnRing(x: number, y: number, z: number, colorHex: number, startScale: number, endScale: number, maxLife = 0.45): void {
    const ring = this.rings[this.nextRing];
    this.nextRing = (this.nextRing + 1) % RINGS;
    ring.mesh.visible = true;
    ring.mesh.material.color.setHex(colorHex);
    ring.mesh.material.opacity = .9;
    ring.mesh.position.set(x, y, z);
    ring.mesh.scale.setScalar(startScale);
    ring.life = 0;
    ring.duration = maxLife;
    ring.start = startScale;
    ring.end = endScale;
  }

  spawnExplosion(x: number, z: number, radius: number): void {
    if (++this.frameExplosions > 5) return;
    const size = Math.min(1.25, .55 + radius * .15);
    this.spawnBurst(x, .7, z, 0xffb020, 14, 9 * size, 1.35 * size);
    this.spawnBurst(x, .85, z, 0xff5121, 10, 6.8 * size, 1.7 * size);
    this.spawnBurst(x, .45, z, 0x50332a, 6, 5.1 * size, size);
    this.spawnRing(x, .15, z, 0xffd462, .25, radius * 1.05, .26);
    const scorch = this.scorches[this.nextScorch];
    this.nextScorch = (this.nextScorch + 1) % SCORCHES;
    scorch.mesh.position.set(x, .04, z);
    scorch.mesh.scale.setScalar(radius * .62);
    scorch.mesh.material.color.setHex(0x251508);
    scorch.mesh.material.opacity = .46;
    scorch.mesh.visible = true;
    scorch.life = 0;
    scorch.duration = 1.4;
  }

  spawnUpgradeAura(x: number, z: number, colorHex = 0x38e2ff): void {
    this.spawnRing(x, .22, z, colorHex, .8, 2.6, .4);
    if (!this.reduced) this.spawnRing(x, .65, z, colorHex, .45, 1.9, .32);
    this.spawnBurst(x, .9, z, colorHex, 14, 4.6, .95);
  }

  update(dt: number, scrollDelta: number): void {
    this.frameParticles = this.frameExplosions = 0;
    let visible = 0;
    const d = this.dummy;
    for (const p of this.particles) {
      if (p.life >= p.maxLife) continue;
      p.life += dt;
      if (p.life >= p.maxLife) continue;
      p.vy -= 18 * dt;
      p.x += p.vx * dt;
      p.y = Math.max(.06, p.y + p.vy * dt);
      p.z += p.vz * dt;
      const t = 1 - p.life / p.maxLife;
      const size = p.scale * t;
      d.position.set(p.x, p.y, p.z);
      if (p.spark) {
        d.rotation.set(-.52, p.angle, 0, 'YXZ');
        d.scale.set(.53 * size, .53 * size, 3.8 * size);
      } else {
        d.rotation.set(p.life * 10, p.angle + p.life * 6, 0, 'YXZ');
        d.scale.set(.7 * size, size, 1.2 * size);
      }
      d.updateMatrix();
      this.instanced.setMatrixAt(visible, d.matrix);
      this.instanced.setColorAt(visible++, p.color);
    }
    this.instanced.count = visible;
    if (visible) {
      this.instanced.instanceMatrix.needsUpdate = true;
      if (this.instanced.instanceColor) this.instanced.instanceColor.needsUpdate = true;
    }
    for (const r of this.rings) {
      if (!r.mesh.visible) continue;
      r.life += dt;
      const t = Math.max(0, 1 - r.life / r.duration);
      r.mesh.visible = t > 0;
      r.mesh.scale.setScalar(r.end - (r.end - r.start) * t * t);
      r.mesh.position.y += dt * .7;
      r.mesh.material.opacity = (this.reduced ? .48 : .9) * t;
    }
    for (const s of this.scorches) {
      if (!s.mesh.visible) continue;
      s.life += dt;
      s.mesh.position.z += scrollDelta;
      s.mesh.visible = s.life < s.duration && s.mesh.position.z < 12;
      s.mesh.material.opacity = .46 * Math.max(0, 1 - s.life / s.duration);
    }
  }

  clear(): void {
    for (const p of this.particles) p.maxLife = 0;
    this.frameParticles = this.frameExplosions = 0;
    this.instanced.count = 0;
    for (const effect of [...this.rings, ...this.scorches]) effect.mesh.visible = false;
  }

  dispose(): void {
    this.clear();
    for (const pool of [this.rings, this.scorches]) {
      pool[0].mesh.geometry.dispose();
      for (const effect of pool) effect.mesh.material.dispose();
    }
    this.instanced.dispose();
    this.instanced.geometry.dispose();
    this.instanced.material.dispose();
  }
}

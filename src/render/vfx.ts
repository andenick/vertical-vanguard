import * as THREE from 'three';

const PARTICLES = 320;
const RINGS = 12;
const SCORCHES = 10;

const BLASTS = 6;
const clamp = (value: number) => Math.max(0, Math.min(1, value));

// Two shared masks for billowing fire and soot. Bake the turbulent edges and
// hot filaments once so the phone only samples one texture per sprite.
export function makeBlastTextures() {
  const size = 128;
  const fire = new Uint8Array(size * size * 4);
  const smoke = new Uint8Array(size * size * 4);
  const field = new Float32Array(128 * 128);
  let seed = 717;
  for (let i = 0; i < field.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    field[i] = seed / 4294967296 - .5;
  }
  const noise = (x: number, y: number) => {
    const ix = Math.floor(x), iy = Math.floor(y);
    let u = x - ix, v = y - iy;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    const a = (iy & 127) * 128, b = ((iy + 1) & 127) * 128;
    const l = ix & 127, r = (ix + 1) & 127;
    return (field[a + l] * (1 - u) + field[a + r] * u) * (1 - v)
      + (field[b + l] * (1 - u) + field[b + r] * u) * v;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + .5) * 2 / size - 1;
      const v = (y + .5) * 2 / size - 1;
      const r = Math.sqrt(u * u + v * v);
      if (r >= 1) continue;
      const swirl = noise(u * 4, v * 4);
      const tu = u * 7 + swirl, tv = v * 7 - swirl;
      const detail = noise(tu, tv) + .52 * noise(tu * 2, tv * 2) + .28 * noise(tu * 4, tv * 4);
      const curl = .45 * swirl + .29 * detail + .1 * noise(tu * 8, tv * 8);
      const edge = clamp((1 - r) * 6);
      const heat = clamp(1.14 - 1.24 * r + curl * 1.7);
      const i = 4 * (x + y * size);
      fire[i] = 171 + 84 * clamp(heat * 4);
      fire[i + 1] = 21 + 234 * clamp(heat * 1.33 - .12);
      fire[i + 2] = 12 + 205 * clamp(heat * 2.4 - 1.5);
      fire[i + 3] = 255 * edge * clamp((.84 - r + curl) * 5);
      const ash = 38 + 103 * clamp(.46 + .54 * detail + .26 * v);
      smoke[i] = ash + 14;
      smoke[i + 1] = ash;
      smoke[i + 2] = ash * .91;
      smoke[i + 3] = 255 * edge * clamp((.8 - r + curl) * 4);
    }
  }
  function texture(bytes: Uint8Array) {
    const map = new THREE.DataTexture(bytes, size, size);
    map.colorSpace = THREE.SRGBColorSpace;
    map.magFilter = map.minFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    return map;
  }
  return { fire: texture(fire), smoke: texture(smoke) };
}

function plume(group: THREE.Group, map: THREE.DataTexture, order: number) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map, transparent: true, depthWrite: false, toneMapped: false,
  }));
  sprite.renderOrder = order;
  sprite.visible = false;
  group.add(sprite);
  return sprite;
}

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
    new THREE.OctahedronGeometry(.136),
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
  private readonly maps = makeBlastTextures();
  private readonly blasts = Array.from({ length: BLASTS }, () => ({
    fire: plume(this.group, this.maps.fire, 2),
    smoke: plume(this.group, this.maps.smoke, 1),
    age: 2, x: 0, z: 0, radius: 0, spin: 0, size: 0,
  }));
  private readonly reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor() {
    // Reuse the uneven soot mask on the road so charred edges break up
    // along the cobblestones instead of leaving perfect black discs.
    for (const scorch of this.scorches) scorch.mesh.material.map = this.maps.smoke;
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
    // Merge neighboring shells in the same salvo. A much larger blast can
    // always break through an earlier impact, e.g. when a boss goes down.
    let slot = this.blasts[0];
    for (const b of this.blasts) {
      const dx = x - b.x, dz = z - b.z;
      const separation = Math.min(3, .55 * (b.radius + radius));
      if (b.age < .135 && dx * dx + dz * dz < separation * separation && radius <= b.radius * 1.32) {
        b.size = Math.min(b.size + .07, b.radius * 1.42 + 1.25, 7.5);
        return;
      }
      if (b.age > slot.age) slot = b;
    }
    if (slot.age < .095 && radius <= slot.radius * 1.32) return;
    slot.age = 0;
    slot.radius = radius;
    slot.size = Math.min(7, 1 + radius * 1.23) * (this.reduced ? .76 : 1);
    slot.spin = Math.random() * 2 - 1;
    slot.x = x;
    slot.z = z;
    const size = Math.min(1.6, .65 + radius * .2);
    this.spawnBurst(x, .7, z, 0xffce4e, 18, 14 * size, .89 * size);
    this.spawnBurst(x, .85, z, 0xff6427, 10, 8.7 * size, .78 * size);
    this.spawnBurst(x, .45, z, 0x50332a, 10, 7.4 * size, .62 * size);
    this.spawnRing(x, .15, z, 0xffe28c, .42, radius * 1.25, .32);
    const scorch = this.scorches[this.nextScorch];
    this.nextScorch = (this.nextScorch + 1) % SCORCHES;
    scorch.mesh.position.set(x, .04, z);
    scorch.mesh.scale.setScalar(radius * .82);
    scorch.mesh.rotation.z = slot.spin * 3;
    scorch.mesh.material.color.setHex(0x251508);
    scorch.mesh.material.opacity = .54;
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
    this.frameParticles = 0;
    for (const b of this.blasts) {
      if (b.age >= .69) continue;
      b.age += dt;
      const age = b.age;
      const peak = clamp(age / .155);
      const spread = 1 - (1 - peak) ** 3;
      const scale = b.size;
      const t = clamp(age / .34);
      const visibility = this.reduced ? .55 : 1;
      // Bright, rapidly expanding front, then an upward curl of darker smoke.
      b.fire.visible = t < 1;
      if (b.fire.visible) {
        const width = scale * (.22 + .78 * spread) * (1 - t * t * .26);
        b.fire.scale.set(width, width * (.9 + t * .22), 1);
        b.fire.position.set(b.x, .46 + scale * (.1 + t * .18), b.z);
        b.fire.material.rotation = b.spin * (3 + t * .62);
        b.fire.material.color.setRGB(1, 1 - t * .72, 1 - t * .85);
        b.fire.material.opacity = visibility * .94 * (1 - t * t);
      }
      const drift = clamp(age / .69);
      b.smoke.visible = drift < 1;
      if (b.smoke.visible) {
        const width = scale * (.43 + .76 * spread + drift * .44);
        b.smoke.scale.set(width, width * .94, 1);
        b.smoke.position.set(b.x + b.spin * drift * .7, .48 + scale * (.12 + drift * .46), b.z);
        b.smoke.material.rotation = b.spin * (1 - drift);
        b.smoke.material.opacity = visibility * .8 * clamp(age / .1) * (1 - drift) ** 1.4;
      }
    }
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
        d.scale.set(.49 * size, .49 * size, 4 * size);
      } else {
        d.rotation.set(p.life * 10, p.angle + p.life * 6, 0, 'YXZ');
        d.scale.set(.53 * size, .69 * size, 1.4 * size);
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
      s.mesh.material.opacity = .54 * Math.max(0, 1 - s.life / s.duration);
    }
  }

  clear(): void {
    for (const p of this.particles) p.maxLife = 0;
    this.frameParticles = 0;
    this.instanced.count = 0;
    for (const b of this.blasts) {
      b.age = 2;
      b.fire.visible = b.smoke.visible = false;
    }
    for (const effect of [...this.rings, ...this.scorches]) effect.mesh.visible = false;
  }

  dispose(): void {
    this.clear();
    for (const pool of [this.rings, this.scorches]) {
      pool[0].mesh.geometry.dispose();
      for (const effect of pool) effect.mesh.material.dispose();
    }
    for (const b of this.blasts) {
      b.fire.material.dispose();
      b.smoke.material.dispose();
    }
    this.maps.fire.dispose();
    this.maps.smoke.dispose();
    this.instanced.dispose();
    this.instanced.geometry.dispose();
    this.instanced.material.dispose();
  }
}

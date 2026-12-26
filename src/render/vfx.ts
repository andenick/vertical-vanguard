import * as THREE from 'three';

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
  gravity: number;
}

interface ExpandingRing {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
}

interface ScorchDecal {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

export class VFXSystem {
  group = new THREE.Group();
  private particles: Particle[] = [];
  private maxParticles = 320;
  private instanced: THREE.InstancedMesh;
  private dummy = new THREE.Object3D();
  private rings: ExpandingRing[] = [];
  private scorches: ScorchDecal[] = [];

  constructor() {
    const geo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.instanced = new THREE.InstancedMesh(geo, mat, this.maxParticles);
    this.instanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.instanced.count = 0;
    this.group.add(this.instanced);
  }

  spawnBurst(x: number, y: number, z: number, colorHex: number, count: number, speed = 5.5, scale = 1.0): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) {
        this.particles.shift();
      }
      const angle = Math.random() * Math.PI * 2;
      const elev = Math.random() * 0.8 + 0.35;
      const spd = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x,
        y,
        z,
        vx: Math.cos(angle) * spd,
        vy: elev * spd,
        vz: Math.sin(angle) * spd,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.3,
        scale: scale * (0.6 + Math.random() * 0.8),
        color: new THREE.Color(colorHex),
        gravity: 16,
      });
    }
  }

  spawnRing(x: number, y: number, z: number, colorHex: number, startScale: number, endScale: number, maxLife = 0.45): void {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.96, 24),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    mesh.rotation.x = -Math.PI * 0.5;
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(startScale);
    this.group.add(mesh);
    this.rings.push({ mesh, life: 0, maxLife, startScale, endScale });
  }

  spawnExplosion(x: number, z: number, radius: number): void {
    this.spawnBurst(x, 0.7, z, 0xffa629, 22, 8.5, 1.35);
    this.spawnBurst(x, 0.9, z, 0xff3b0f, 16, 6.2, 1.6);
    this.spawnBurst(x, 0.5, z, 0x3b2820, 10, 4.5, 1.2);
    this.spawnRing(x, 0.14, z, 0xffa82b, 0.4, radius * 1.1, 0.36);

    const scorch = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.65, 18),
      new THREE.MeshBasicMaterial({
        color: 0x1e140e,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    );
    scorch.rotation.x = -Math.PI * 0.5;
    scorch.position.set(x, 0.04, z);
    this.group.add(scorch);
    this.scorches.push({ mesh: scorch, life: 0, maxLife: 1.8 });
  }

  spawnUpgradeAura(x: number, z: number, colorHex = 0x38e2ff): void {
    this.spawnRing(x, 0.25, z, colorHex, 0.9, 2.7, 0.52);
    this.spawnRing(x, 0.85, z, 0x7ef2ff, 0.6, 2.1, 0.46);
    this.spawnBurst(x, 1.0, z, colorHex, 14, 4.2, 0.85);
  }

  update(dt: number, scrollDelta: number): void {
    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.05, p.y + p.vy * dt);
      p.z += p.vz * dt;
    }

    this.instanced.count = this.particles.length;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const t = 1 - p.life / p.maxLife;
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(p.life * 8, p.life * 5, 0);
      this.dummy.scale.setScalar(p.scale * t);
      this.dummy.updateMatrix();
      this.instanced.setMatrixAt(i, this.dummy.matrix);
      this.instanced.setColorAt(i, p.color);
    }
    this.instanced.instanceMatrix.needsUpdate = true;
    if (this.instanced.instanceColor) this.instanced.instanceColor.needsUpdate = true;

    // Update rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt;
      if (r.life >= r.maxLife) {
        this.group.remove(r.mesh);
        r.mesh.geometry.dispose();
        (r.mesh.material as THREE.Material).dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const p = r.life / r.maxLife;
      const eased = 1 - (1 - p) * (1 - p);
      r.mesh.scale.setScalar(r.startScale + (r.endScale - r.startScale) * eased);
      r.mesh.position.y += dt * 1.4;
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - p);
    }

    // Update scorch marks scrolling along with road
    for (let i = this.scorches.length - 1; i >= 0; i--) {
      const s = this.scorches[i];
      s.life += dt;
      s.mesh.position.z += scrollDelta;
      if (s.life >= s.maxLife || s.mesh.position.z > 12) {
        this.group.remove(s.mesh);
        s.mesh.geometry.dispose();
        (s.mesh.material as THREE.Material).dispose();
        this.scorches.splice(i, 1);
        continue;
      }
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - s.life / s.maxLife);
    }
  }

  clear(): void {
    this.particles = [];
    this.instanced.count = 0;
    for (const r of this.rings) {
      this.group.remove(r.mesh);
      r.mesh.geometry.dispose();
      (r.mesh.material as THREE.Material).dispose();
    }
    this.rings = [];
    for (const s of this.scorches) {
      this.group.remove(s.mesh);
      s.mesh.geometry.dispose();
      (s.mesh.material as THREE.Material).dispose();
    }
    this.scorches = [];
  }

  dispose(): void {
    this.clear();
    this.instanced.geometry.dispose();
    (this.instanced.material as THREE.Material).dispose();
  }
}

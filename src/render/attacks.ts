import * as THREE from 'three';
import { PLAYER_Z, type BossState, type HazardEntity } from '../sim/types';
import { ModelParts } from './geometry';

function floorMark(geometry: THREE.BufferGeometry, color: number, opacity: number) {
  const mark = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, depthWrite: false,
  }));
  mark.rotation.x = -Math.PI / 2;
  return mark;
}

function buildMortar() {
  const ring = floorMark(new THREE.RingGeometry(0.85, 1, 32), 0xff2f2f, 0.88);
  const fill = floorMark(new THREE.CircleGeometry(1, 32), 0xff451f, 0.35);
  const parts = new ModelParts();
  parts.add(new THREE.SphereGeometry(0.26, 10, 8), 0x272436, 0, 0, 0);
  parts.add(new THREE.CylinderGeometry(0.27, 0.27, 0.13, 10), 0xff7a13, 0, 0, 0);
  const shell = new THREE.Mesh(parts.build(), new THREE.MeshStandardMaterial({ vertexColors: true }));
  shell.castShadow = true;
  const group = new THREE.Group();
  group.add(ring, fill, shell);
  return { group, ring, fill, shell };
}

function buildBossAttack() {
  const circle = floorMark(new THREE.CircleGeometry(1, 32), 0xff2b1f, 0);
  const lane = floorMark(new THREE.PlaneGeometry(), 0xff2b1f, 0);
  const rock = new ModelParts();
  rock.add(new THREE.DodecahedronGeometry(1.05), 0x564955, 0, 0, 0);
  // A tilted bronze band makes rotation visible even at a distance.
  rock.add(new THREE.TorusGeometry(0.94, 0.085, 5, 16).rotateY(1.1), 0xffad35, 0, 0, 0);
  const boulder = new THREE.Mesh(rock.build(), new THREE.MeshStandardMaterial({ vertexColors: true }));
  boulder.castShadow = true;
  const flames = [0xfff496, 0xffae24, 0xff671a, 0xf23b16, 0xa82716].map((color, i) => {
    const flame = new THREE.Mesh(new THREE.IcosahedronGeometry(0.48 - 0.075 * i, 1),
      new THREE.MeshBasicMaterial({ color, toneMapped: false }));
    return flame;
  });
  const group = new THREE.Group();
  group.add(circle, lane, boulder, ...flames);
  return { group, circle, lane, boulder, flames };
}

// Progress comes from the simulation clock, so pause and slow frames cannot desync impact.
function arc(out: THREE.Vector3, x: number, y: number, z: number, target: { x: number; z: number }, t: number, height: number) {
  out.set(
    THREE.MathUtils.lerp(x, target.x, t),
    THREE.MathUtils.lerp(y, 0.2, t) + 4 * height * t * (1 - t),
    THREE.MathUtils.lerp(z, target.z, t),
  );
}

export class AttackModels {
  readonly group = new THREE.Group();
  private mortars: ReturnType<typeof buildMortar>[] = [];
  private attacks: ReturnType<typeof buildBossAttack>[] = [];
  private launchX = 0;
  private launchZ = 0;

  lock(x: number, z: number) {
    this.launchX = x;
    this.launchZ = z;
  }

  update(hazards: readonly HazardEntity[], boss: BossState | null) {
    // Reuse meshes up to peak simultaneous telegraphs, including their floor marks.
    while (this.mortars.length < hazards.length) {
      const m = buildMortar();
      this.group.add(m.group);
      this.mortars.push(m);
    }
    for (let i = 0; i < this.mortars.length; i++) {
      const m = this.mortars[i];
      const h = hazards[i];
      m.group.visible = !!h && !h.exploded;
      if (!m.group.visible) continue;
      const t = Math.min(1, h.elapsed / h.telegraphDuration);
      m.ring.position.set(h.x, 0.06, h.z);
      m.fill.position.set(h.x, 0.07, h.z);
      m.ring.scale.setScalar(h.radius);
      m.fill.scale.setScalar(h.radius * Math.max(0.1, t));
      arc(m.shell.position, h.launchX, 1, h.launchZ, h, t, 5);
      m.shell.rotation.x = t * 9;
    }

    const active = boss && boss.hp > 0 && (boss.state === 'telegraph' || boss.state === 'execute');
    const count = active ? boss.lockedZones.length : 0;
    while (this.attacks.length < count) {
      const a = buildBossAttack();
      this.group.add(a.group);
      this.attacks.push(a);
    }
    for (let i = 0; i < this.attacks.length; i++) {
      const a = this.attacks[i];
      a.group.visible = i < count;
      if (!boss || !a.group.visible) continue;
      const zone = boss.lockedZones[i];
      const impact = boss.state === 'execute';
      const t = impact ? 1 : THREE.MathUtils.clamp(1 - boss.stateTimer / boss.telegraphDuration, 0, 1);
      a.circle.visible = zone.kind === 'circle';
      a.lane.visible = !a.circle.visible;
      const mark = a.circle.visible ? a.circle : a.lane;
      mark.material.color.setHex(impact ? 0xffd046 : 0xff2b1f);
      mark.material.opacity = 0.26 + t * 0.42;
      mark.position.set(zone.x, 0.08, zone.z);
      if (a.circle.visible) mark.scale.setScalar(zone.radius);
      else mark.scale.set(zone.width, zone.length, 1);

      a.boulder.visible = !impact && boss.attackType === 'boulder';
      if (a.boulder.visible) {
        const distance = (PLAYER_Z - this.launchZ) * t;
        a.boulder.position.set(zone.x, 0.96, this.launchZ + distance);
        a.boulder.rotation.x = distance / 0.96;
      }
      for (let j = 0; j < a.flames.length; j++) {
        const flame = a.flames[j];
        const phase = t - j * 0.032;
        flame.visible = !impact && boss.attackType === 'fireballs' && phase >= 0;
        if (flame.visible) arc(flame.position, this.launchX, 3, this.launchZ, zone, phase, 3.6);
      }
    }
  }

  dispose() {
    this.group.traverse(obj => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        obj.material.dispose();
      }
    });
  }
}

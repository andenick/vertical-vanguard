import * as THREE from 'three';
import { computeFormationOffsets } from '../sim/formation';
import type { GameSim } from '../sim/engine';
import { MAX_RENDERED_SOLDIERS, type WeaponTier } from '../sim/types';
import { WEAPON_SPECS } from '../sim/weapons';
import { ModelParts } from './geometry';

const steel = 0x60748c;
const dark = 0x202739;
const brass = 0xffbd4c;
const armor = [0x268aff, 0xc4e3ff, 0xffc03a].map(c => new THREE.Color(c));

function buildArmor() {
  const parts = new ModelParts();
  parts.box(0.34, 0.38, 0.26, 0xffffff, 0, 0.47, 0);
  parts.box(0.36, 0.08, 0.29, 0x708099, 0, 0.34, 0);
  for (const side of [-1, 1]) {
    parts.box(0.13, 0.14, 0.34, 0xb8cbe4, side * 0.2, 0.5, -0.1);
    parts.add(new THREE.IcosahedronGeometry(0.137), 0xffffff, side * 0.2, 0.61, 0);
  }
  parts.add(new THREE.SphereGeometry(0.224, 10, 5, 0, Math.PI * 2, 0, 1.92), 0xffffff, 0, 0.82, 0);
  parts.add(new THREE.CylinderGeometry(0.205, 0.24, 0.08, 12), 0xdbeaff, 0, 0.765, 0);
  return parts.build();
}

function buildTrim() {
  const parts = new ModelParts();
  parts.box(0.26, 0.17, 0.23, dark, 0, 0.68, 0);
  // Polished ridge with chevrons and side clasps, visible from above.
  parts.box(0.06, 0.065, 0.29, brass, 0, 1.015, 0);
  for (const side of [-1,1]) {
    parts.box(.072,.06,.18,brass,side*.249,.708,.022);
    parts.add(new THREE.BoxGeometry(.132,.044,.055).rotateZ(.46 * side),
      0xf9f2c5, .055 * side, .84, .204);
  }
  parts.box(0.19, 0.23, 0.09, dark, 0, 0.51, 0.15);
  parts.box(0.16, 0.05, 0.1, brass, 0, 0.55, 0.16);
  return parts.build();
}

function buildWeapon(tier: WeaponTier) {
  const parts = new ModelParts();
  // Local -Z is the bore axis. Keep the muzzle coordinate with its geometry.
  function tube(start: number, end: number, radius: number, color: number, tip = radius, x = 0, y = 0) {
    const cylinder = new THREE.CylinderGeometry(tip, radius, end - start, 10);
    parts.add(cylinder.rotateX(-Math.PI / 2), color, x, y, -(start + end) / 2);
  }
  let muzzle: number;
  switch (tier) {
    case 1:
      parts.box(0.13, 0.15, 0.48, 0x905532, 0, 0, -0.14);
      tube(0.31, 0.88, 0.054, dark);
      tube(0.77, 0.86, 0.068, brass);
      muzzle = 0.88;
      break;
    case 2:
      parts.box(0.155, 0.18, 0.46, dark, 0, 0, -0.15);
      parts.box(0.09, 0.08, 0.23, brass, 0, 0.115, -0.22);
      tube(0.36, 0.73, 0.084, steel);
      tube(0.59, 0.75, 0.096, dark);
      muzzle = 0.75;
      break;
    case 3:
      tube(-0.08, 0.42, 0.095, 0x874625);
      tube(0.32, 0.8, 0.084, brass, 0.19);
      tube(0.76, 0.83, 0.202, dark);
      muzzle = 0.83;
      break;
    case 4:
      tube(-0.07, 0.32, 0.18, dark);
      tube(0.21, 0.35, 0.19, brass);
      for (let i = 0; i < 3; i++) {
        const a = i * 2 * Math.PI / 3;
        tube(0.32, 0.98, 0.062, i === 0 ? 0xbfcbd9 : steel, 0.062, 0.098 * Math.cos(a), 0.098 * Math.sin(a));
      }
      tube(0.73, 0.81, 0.17, brass);
      muzzle = 0.98;
      break;
    case 5:
      tube(-0.05, 0.42, 0.11, dark);
      tube(0.31, 1.15, 0.092, 0x27efff, 0.04);
      for (const side of [-1, 1]) parts.box(0.045, 0.1, 0.62, steel, side * 0.125, 0, -0.64);
      muzzle = 1.15;
      break;
    case 6:
      tube(-0.08, 0.74, 0.18, 0x343943, 0.2);
      tube(0.22, 0.31, 0.2, brass);
      tube(0.63, 0.8, 0.218, 0xe55a29);
      muzzle = 0.8;
      break;
  }
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true, metalness: 0.35, roughness: 0.38,
    emissive: tier === 5 ? 0x007799 : 0,
  });
  return { mesh: new THREE.InstancedMesh(parts.build(), material, MAX_RENDERED_SOLDIERS), muzzle };
}

function buildFlashes() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, 'white');
  glow.addColorStop(0.3, '#ffffffcc');
  glow.addColorStop(1, '#ffffff00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = 'white';
  for (const angle of [0, Math.PI / 2]) {
    ctx.setTransform(1, 0, 0, 1, 32, 32);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, -31);
    ctx.lineTo(4, 0);
    ctx.lineTo(0, 31);
    ctx.lineTo(-4, 0);
    ctx.fill();
  }
  const mat = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(canvas), blending: THREE.AdditiveBlending,
    transparent: true, depthWrite: false, toneMapped: false,
  });
  return new THREE.InstancedMesh(new THREE.PlaneGeometry(), mat, MAX_RENDERED_SOLDIERS);
}

export class SquadModels {
  readonly group = new THREE.Group();
  private body = new THREE.InstancedMesh(buildArmor(), new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.38, metalness: 0.18,
  }), MAX_RENDERED_SOLDIERS);
  private trim = new THREE.InstancedMesh(buildTrim(), new THREE.MeshStandardMaterial({ vertexColors: true }), MAX_RENDERED_SOLDIERS);
  private boots = new THREE.InstancedMesh(
    new THREE.BoxGeometry(.14,.32,.2).translate(0,-.14,0),
    new THREE.MeshStandardMaterial({ color: 0x26364e }), MAX_RENDERED_SOLDIERS*2,
  );
  private slots: ReturnType<typeof computeFormationOffsets> = [];
  private lastWidth = -1;
  private lastCount = -1;
  private weapons = ([1, 2, 3, 4, 5, 6] as const).map(buildWeapon);
  private flash = buildFlashes();
  private dummy = new THREE.Object3D();
  private shotAge = Infinity;

  constructor() {
    this.body.castShadow = true;
    this.group.add(this.body, this.trim, this.boots, this.flash, ...this.weapons.map(w => w.mesh));
    // Formation moves across the whole road, including after an empty frame.
    for (const mesh of this.group.children) mesh.frustumCulled = false;
  }

  fire() {
    this.shotAge = 0;
  }

  update(sim: GameSim, z: number, dt: number, camera: THREE.Camera, title: boolean) {
    if (title) this.shotAge = Infinity;
    const formationWidth = title ? Math.max(2.85, sim.squadWidth) : sim.squadWidth;
    if (this.lastCount !== sim.soldiers || this.lastWidth !== formationWidth) {
      this.slots = computeFormationOffsets(sim.soldiers, formationWidth);
      this.lastWidth = formationWidth;
      this.lastCount = sim.soldiers;
    }
    const slots = this.slots;
    // Fit helmets and shoulder plates into tightly packed rows without changing hitboxes.
    const spacing = slots.length > 1 ? slots[1].ox - slots[0].ox : 1;
    const scaleX = THREE.MathUtils.clamp(spacing / 0.63, 0.49, 1);
    const scaleY = 0.46 + 0.54 * scaleX;
    const strideTime = title ? performance.now() * .005 : sim.time * 15;
    this.boots.count = 0;
    // Front ranks flash as a single firing line, then successive rows follow.
    // This keeps the formation readable during sustained minigun bursts.
    const frontZ = slots[0]?.oz || 0;
    const tier = sim.weaponTier;
    const weapon = this.weapons[tier - 1];
    for (const w of this.weapons) w.mesh.visible = w === weapon;
    const kick = Math.max(0, 1 - this.shotAge / 0.14) ** 2;
    const pitch = (tier === 6 ? 0.35 : 0.055) + kick * 0.15;
    const tipY = Math.sin(pitch) * weapon.muzzle;
    const tipZ = Math.cos(pitch) * weapon.muzzle;
    const spin = tier === 4 ? sim.time * 19 : 0;
    const d = this.dummy;
    this.body.count = this.trim.count = weapon.mesh.count = slots.length;
    this.flash.count = 0;
    this.flash.material.color.setHex(WEAPON_SPECS[tier].accentHex);
    this.flash.material.opacity = .91;

    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      const x = sim.playerX + slot.ox;
      const stride = Math.sin(strideTime + i * 0.36 + slot.oz);
      const y = Math.abs(stride) * (title ? 0.025 : 0.054);
      const age = this.shotAge - (slot.oz - frontZ)*.025;
      const light = age < 0 ? 0 : Math.max(0, 1 - age/.062);
      const bz = z + slot.oz;
      d.position.set(x, y, bz);
      d.rotation.set(kick * 0.07, 0, 0);
      d.scale.set(scaleX, scaleY, scaleY);
      d.updateMatrix();
      this.body.setMatrixAt(i, d.matrix);
      this.body.setColorAt(i, armor[slot.tier]);
      this.trim.setMatrixAt(i, d.matrix);

      for (let side=-1; side<=1; side+=2) {
        d.position.set(x + side*.098*scaleX, y + .31*scaleY, bz);
        d.rotation.set(side*stride*.53,0,0);
        d.updateMatrix();
        this.boots.setMatrixAt(this.boots.count++, d.matrix);
      }

      d.position.set(x + 0.185 * scaleX, y + 0.56*scaleY, bz - 0.17 + kick * 0.14);
      d.scale.set(scaleX, scaleX, 1);
      d.rotation.set(pitch, 0, spin);
      d.updateMatrix();
      weapon.mesh.setMatrixAt(i, d.matrix);
      if (light) {
        d.position.y += tipY;
        d.position.z -= tipZ;
        d.quaternion.copy(camera.quaternion);
        d.scale.setScalar(light * (slot.oz === frontZ ? .88 : .34));
        d.updateMatrix();
        this.flash.setMatrixAt(this.flash.count++, d.matrix);
      }
    }
    this.body.instanceMatrix.needsUpdate = this.trim.instanceMatrix.needsUpdate = true;
    if (this.body.instanceColor) this.body.instanceColor.needsUpdate = true;
    weapon.mesh.instanceMatrix.needsUpdate = true;
    this.boots.instanceMatrix.needsUpdate = true;
    if (this.flash.count) this.flash.instanceMatrix.needsUpdate = true;
    this.shotAge += dt;
  }

  dispose() {
    this.flash.material.map?.dispose();
    for (const mesh of [this.body, this.trim, this.boots, this.flash, ...this.weapons.map(w => w.mesh)]) {
      mesh.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}

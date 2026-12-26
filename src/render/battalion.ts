import * as THREE from 'three';
import type { FormationSlot } from '../sim/formation';
import { MAX_BLITZ_SOLDIERS, MAX_RENDERED_SOLDIERS, type WeaponTier } from '../sim/types';

export const POSES = 8;
export const TIERS = 6;
export const WIDTH = 112, HEIGHT = 192;
const capacity = MAX_BLITZ_SOLDIERS - MAX_RENDERED_SOLDIERS;

// Paint the rear view once at high resolution. The figures use the same helmet,
// shoulder plates, neck, harness and weapon colors as the articulated ranks.
// Each cell is padded to keep neighboring poses apart when mipmapped.
export function marchSheet() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * POSES;
  canvas.height = HEIGHT * TIERS;
  const ctx = canvas.getContext('2d')!;
  const navy = '#071434', cobalt = '#1253cc', iron = '#273a53', brass = '#f8c665';
  function plate(x: number, y: number, w: number, h: number, fill: string, radius = 2) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, radius);
    else ctx.rect(x, y, w, h);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function dome(x: number, y: number, r: number, h: number) {
    const color = ctx.createRadialGradient(x-r*.4, y-h*.5, 1, x, y, r);
    color.addColorStop(0, '#a0d6ff');
    color.addColorStop(.22, '#0889d9');
    color.addColorStop(.63, '#004198');
    color.addColorStop(1, '#00133e');
    ctx.beginPath();
    ctx.ellipse(x, y, r, h, 0, 0, 2*Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }
  for (let tier = 1; tier <= TIERS; tier++) {
    for (let frame = 0; frame < POSES; frame++) {
      const step = Math.sin(frame * 2*Math.PI / POSES);
      ctx.setTransform(1,0,0,1,frame*WIDTH + WIDTH/2, (tier-1)*HEIGHT);
      // Split stride, dark ankle guards, and a highlight on the leading boot.
      for (const side of [-1,1]) {
        const lift = side * step * 11;
        plate(side*13-10, 116+lift, 20, 42, navy, 8);
        plate(side*13-10, 139+lift, 20, 25, '#11162b', 7);
        plate(side*13-8, 144+lift, 16, 5, '#506078');
      }
      ctx.translate(step*2, -4*Math.abs(step));
      // Rifle at the right shoulder. Broad mortar mouth and cyan lance
      // distinguish the late upgrades even among several hundred helmets.
      const barrel = [0,8,12,18,16,10,22][tier];
      const muzzle = [0,24,32,25,17,10,21][tier];
      plate(32-barrel/2, muzzle, barrel, 85, tier===5 ? '#5cf7ff' : iron);
      plate(33-barrel/2, muzzle+4, 4, 57, tier===5 ? '#fff' : '#adbbca');
      plate(31-barrel/2, muzzle, barrel+2, 7, tier===6 ? '#ff7643' : brass);
      if (tier===4) plate(23,34,18,7,navy);
      plate(-28,78,56,60,navy,12);
      plate(-26,88,52,49,cobalt,9);
      plate(-25,120,50,9,'#273954');
      for (const side of [-1,1]) {
        plate(side*34-9,76,18,36,iron,7);
        dome(side*32,82,16,21);
        plate(side*31-8,91,16,5,'#83b9ff');
        plate(side*24-5,111,10,17,'#416289');
      }
      // Exposed nape and ears above a high collar. A square field pack
      // separates each torso from the next row's helmet.
      plate(-15,66,30,24,'#be8059',7);
      plate(-28,64,56,14,'#f2b276',7);
      plate(-20,84,40,11,navy,6);
      plate(-17,91,34,30,'#122949',5);
      plate(-12,99,24,8,'#759fc4');
      plate(-4,97,8,12,brass);
      dome(0,56,32,35);
      plate(-29,77,58,9,'#0c367e',4);
      plate(-15,77,30,5,'#88caff');
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export class Battalion {
  private material = new THREE.MeshBasicMaterial({
    map: marchSheet(), alphaTest: .34, alphaToCoverage: true, toneMapped: false,
  });
  readonly mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(), this.material, capacity);
  readonly shadows = new THREE.InstancedMesh(
    new THREE.CircleGeometry(.405, 8).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({color: 0x140f21, transparent: true, opacity: .33, depthWrite: false}),
    MAX_BLITZ_SOLDIERS,
  );
  private march = { value: 0 };
  private weapon = { value: 0 };
  private matrix = new THREE.Matrix4();
  private scale = new THREE.Vector3();
  private previous?: readonly FormationSlot[];

  constructor() {
    this.mesh.frustumCulled = false;
    this.mesh.count = this.shadows.count = 0;
    this.shadows.frustumCulled = false;
    this.shadows.renderOrder = -2;
    this.shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // One draw for every reserve soldier. The GPU chooses the stride from
    // position and time. No CPU pose loop or atlas uploads while marching.
    this.material.onBeforeCompile = shader => {
      shader.uniforms.uMarch = this.march;
      shader.uniforms.uWeapon = this.weapon;
      shader.vertexShader = 'uniform float uMarch, uWeapon;\n' + shader.vertexShader.replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
        float stride = floor(mod(uMarch+instanceMatrix[3].x*2.8+instanceMatrix[3].z*3.9, ${POSES}.0));
        vMapUv = (vMapUv + vec2(stride,uWeapon)) / vec2(${POSES}.0,${TIERS}.0);`,
      );
    };
  }

  update(slots: readonly FormationSlot[], x: number, z: number, sx: number, sy: number,
         phase: number, tier: WeaponTier) {
    const count = Math.max(0, Math.min(capacity, slots.length - MAX_RENDERED_SOLDIERS));
    this.mesh.count = count;
    this.shadows.count = slots.length;
    if (!slots.length) return;
    this.mesh.position.set(x,0,z);
    this.shadows.position.copy(this.mesh.position);
    this.march.value = phase * POSES / (Math.PI * 2);
    this.weapon.value = TIERS - tier;
    if (this.previous === slots) return;
    this.previous = slots;
    this.matrix.makeScale(sx, 1, .66*sy);
    for (let i=0; i<slots.length; i++) {
      const {ox,oz} = slots[i];
      this.matrix.setPosition(ox+.024,.014,oz+.015);
      this.shadows.setMatrixAt(i, this.matrix);
    }
    this.shadows.instanceMatrix.needsUpdate = true;
    this.matrix.makeRotationX(-.95).scale(this.scale.set(.79*sx, 1.17*sy, 1));
    for (let i = 0; i < count; i++) {
      const { ox, oz } = slots[MAX_RENDERED_SOLDIERS+i];
      this.matrix.setPosition(ox, .44*sy, oz-.05);
      this.mesh.setMatrixAt(i, this.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.shadows.dispose();
    this.shadows.geometry.dispose();
    this.shadows.material.dispose();
    this.mesh.dispose();
    this.mesh.geometry.dispose();
    this.material.map?.dispose();
    this.material.dispose();
  }
}

import * as THREE from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import type {BiomePalette} from '../data/biomes';

// One indexed template per shape. Flat shading reconstructs face normals
// per fragment so box corners can share eight vertices instead of 24.
function template(shape: THREE.BufferGeometry) {
  shape.deleteAttribute('normal');
  shape.deleteAttribute('uv');
  return mergeVertices(shape);
}
const cube = template(new THREE.BoxGeometry());
const leaf = template(new THREE.IcosahedronGeometry(1, 0));
const bud = template(new THREE.OctahedronGeometry(1));
const pine = template(new THREE.ConeGeometry(1, 1, 8));
const grass = template(new THREE.ConeGeometry(1, 1, 3, 1, true));
const trunk = template(new THREE.CylinderGeometry(.4, 1, 1, 6, 1, true));
const roof = Array.from({length: 10}, (_, i) => {
  const r = 2.87 - i * .28;
  return template(new THREE.CylinderGeometry(Math.max(0, r - .35), r, .23, 4).rotateY(Math.PI/4));
});

// Temporary arrays live only while building one row on a biome change.
// Both banks share the same draw, vertex tint and material.
class Row {
  positions: number[] = [];
  colors: number[] = [];
  indices: number[] = [];
  tint = new THREE.Color();

  add(shape: THREE.BufferGeometry, color: number, x: number, y: number, z: number,
      sx = 1, sy = 1, sz = 1, yaw = 0, tilt = 0) {
    const start = this.positions.length / 3;
    const points = shape.getAttribute('position');
    const indices = shape.index!;
    const tint = this.tint.setHex(color);
    const cos = Math.cos(yaw), sin = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
    for (let i = 0; i < points.count; i++) {
      const dx = points.getX(i) * sx, dy = points.getY(i) * sy, dz = points.getZ(i) * sz;
      const rx = ct * dx - st * dy;
      this.positions.push(x + cos * rx + sin * dz, y + st * dx + ct * dy, z + cos * dz - sin * rx);
      this.colors.push(tint.r, tint.g, tint.b);
    }
    for (let i = 0; i < indices.count; i++) this.indices.push(start + indices.getX(i));
  }

  box(w: number, h: number, d: number, color: number, x: number, y: number, z: number) {
    this.add(cube, color, x, y, z, w, h, d);
  }

  build() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals(); // shadow bias, independent of face shading
    geometry.computeBoundingSphere();
    return geometry;
  }
}

function bank(p: Row, b:BiomePalette, row:number, side:number, outer: boolean) {
  let seed=(row+3)*173+(side+1)*79;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const timber=0x563426, rock=0x989080;
  const ice=b.groundColor===0xaabcca;
  const foliage=[b.foliageA,b.foliageB,new THREE.Color(b.foliageA).lerp(new THREE.Color(0xffdb6d),.14).getHex()];
  function crown(x:number,y:number,z:number,r:number,tint:number) {
    p.add(r < .14 ? bud : leaf, tint, x, y, z, r, r*.84, r, random()*6);
  }
  function tree(x:number,z:number,s:number) {
    p.add(trunk,timber,x,s*1.2,z,.29*s,2.4*s,.29*s);
    if (outer) {
      if (b.id === 'forest') {
        p.add(pine,foliage[0],x,2.5*s,z,1.62*s,3.6*s,1.62*s);
        p.add(pine,ice ? 0xdce9f2 : foliage[1],x,4*s,z,1.05*s,2.7*s,1.05*s);
      } else {
        crown(x,2.6*s,z,1.65*s,foliage[0]);
        crown(x+.4,3.38*s,z,1.22*s,foliage[1]);
      }
      return;
    }
    if (b.id==='forest') {
      for(let i=0;i<5;i++){
        const width=(1.46-i*.217)*s, y=(1.97+i*.56)*s;
        p.add(pine,foliage[i%3],x,y,z,width,1.95*s,width,i);
        if(ice)p.add(pine,0xdce9f2,x,y+.29*s,z,width*.8,1.56*s,width*.8,i);
      }
    } else {
      for(let i=0;i<7;i++){
        const a=i*2.4, r=(.4+random()*.58)*s;
        const dx=Math.cos(a)*r,dz=Math.sin(a)*r;
        p.add(trunk,timber,x+dx*.48,s*1.85,z+dz*.48,.145,s*1.7,.145,-a,-.55);
        crown(x+dx,(2.3+random()*.68)*s,z+dz,s*(.78+random()*.43),foliage[i%3]);
      }
      crown(x,3.45*s,z,s,foliage[2]);
    }
  }
  function cottage(x:number,z:number,h:number) {
    const radius=1.66;
    p.box(3.32,h,3.32,b.wallColor,x,h/2,z);
    p.box(3.49,.54,3.49,rock,x,.25,z);
    for(const level of [.6,h*.54,h-.08])p.box(3.45,.15,3.45,timber,x,level,z);
    for(const dx of [-radius,0,radius])for(const dz of [-radius,radius])
      p.box(.16,h,.16,timber,x+dx,h/2,z+dz);
    for(const dx of [-.82,.82]){
      for(const y of [h*.29,h*.75]){
        p.box(.79,.94,.19,timber,x+dx,y,z+1.68);
        p.box(.58,.69,.2,0xffcb72,x+dx,y,z+1.7);
        p.box(.065,.74,.25,timber,x+dx,y,z+1.71);
        p.box(.64,.07,.25,timber,x+dx,y,z+1.71);
        p.box(.94,.11,.33,0x915736,x+dx,y-.46,z+1.72);
      }
      p.box(.19,.79,.92,timber,x-side*1.67,h*.76,z+dx);
      p.box(.22,.6,.71,0xefad55,x-side*1.68,h*.76,z+dx);
    }
    p.box(.24,1.65,.95,0x462e28,x-side*1.7,.86,z);
    p.box(.75,.2,1.32,rock,x-side*1.9,.1,z);
    p.box(3.93,.2,3.93,timber,x,h,z);
    // Overlapping hips catch highlights along the tile lips.
    for(let i=0;i<10;i++){
      const c=p.tint.setHex(b.roofColor).multiplyScalar(.83+random()*.4);
      p.add(roof[i],c.getHex(),x,h+.14+i*.182,z);
    }
    p.box(.6,1.92,.62,0x955946,x+.94,h+1.19,z-.63);
    p.box(.76,.22,.76,0x644032,x+.94,h+2.13,z-.63);
    p.box(.45,.05,.46,0x241820,x+.94,h+2.25,z-.63);
  }
  // The outer bank is only needed in wide frames and near the horizon.
  if (outer) {
    for (let i=1; i<4; i++) {
      const x=side*(11+i*3.15+random()*1.1), z=random()*4-2;
      if (b.id==='town' && i===2 && row%3!==0) {
        const h=2.87+random();
        p.box(3.32,h,3.32,b.wallColor,x,h/2,z);
        p.add(pine,b.roofColor,x,h+.7,z,2.44,2.25,2.44);
      } else tree(x,z,1+random()*.86);
    }
    return;
  }
  const house=b.id==='town'&&row%2===(side===1?1:0);
  if(house)cottage(side*(7.95+random()*.7),0,3.1+random()*.9);
  else tree(side*7.28,0,.81+random()*.4);
  tree(side*(11+random()*1.1),random()*4-2,1+random()*.86);
  for(let i=0;i<21;i++){
    const x=side*(5.27+random()**2*5.8),z=random()*6.4-3.2;
    const r=.09+random()*.32;
    crown(x,r*.33,z,r,i%6===0?rock:foliage[i%3]);
    if(i%3===0)for(let j=0;j<4;j++){
      p.add(grass,foliage[2],x+random()*.35,r*.54,z+random()*.27,.06,.45+random()*.27,.06,0,random()-.5);
    }
    if(i%4===0)crown(x,r*1.23,z,.076,i%8?0xffce50:0xfff5df);
  }
  // The far bank, split-rail fences and boundary stones emphasize forward motion.
  for(let j=0;j<6;j++){
    p.box(.34,.22,1.05,b.curbColor,side*5.05,.06,(j-2.5)*1.083);
  }
  if(!house){
    for(const dz of [-2.4,0,2.4])p.box(.17,.99,.18,timber,side*5.73,.46,dz);
    for(const y of [.36,.77])p.box(.12,.135,5.18,0x986743,side*5.73,y,0);
  }
}

export function countryRow(b: BiomePalette, row: number) {
  const p = new Row();
  for (const side of [-1, 1]) bank(p, b, row, side, false);
  const coreCount = p.indices.length;
  for (const side of [-1, 1]) bank(p, b, row, side, true);
  return {geometry: p.build(), coreCount};
}

export function meadow(b:BiomePalette) {
  const tile=document.createElement('canvas');
  tile.width=tile.height=512;
  const ctx=tile.getContext('2d')!;
  ctx.fillStyle='#'+b.groundColor.toString(16).padStart(6,'0');
  ctx.fillRect(0,0,512,512);
  let seed=73;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<25000;i++){
    ctx.fillStyle=i%2?'#f9e26440':'#12292144';
    ctx.fillRect(rnd()*512,rnd()*512,1+rnd()*4,1+rnd()*3);
  }
  const map=new THREE.CanvasTexture(tile);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  map.repeat.set(9,11);
  return map;
}

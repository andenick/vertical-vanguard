import * as THREE from 'three';
import {ModelParts} from './geometry';
import type {BiomePalette} from '../data/biomes';

// Bake each roadside strip once. The twelve strips wrap, so the work per frame
// stays constant regardless of how far the player travels.
export function countryStrip(b:BiomePalette, row:number, side:number) {
  const p=new ModelParts();
  let seed=(row+3)*173+(side+1)*79;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const timber=0x563426, rock=0x989080;
  const ice=b.groundColor===0xaabcca;
  const foliage=[b.foliageA,b.foliageB,new THREE.Color(b.foliageA).lerp(new THREE.Color(0xffdb6d),.14).getHex()];
  function crown(x:number,y:number,z:number,r:number,tint:number) {
    p.add(new THREE.IcosahedronGeometry(r,0).scale(1,.84,1).rotateY(random()*6),tint,x,y,z);
  }
  function tree(x:number,z:number,s:number) {
    p.add(new THREE.CylinderGeometry(.115*s,.29*s,2.4*s,7),timber,x,s*1.2,z);
    if (b.id==='forest') {
      for(let i=0;i<5;i++){
        const width=(1.46-i*.217)*s, y=(1.97+i*.56)*s;
        p.add(new THREE.ConeGeometry(width,1.95*s,9).rotateY(i),foliage[i%3],x,y,z);
        if(ice)p.add(new THREE.ConeGeometry(width*.8,1.56*s,9).rotateY(i),0xdce9f2,x,y+.29*s,z);
      }
    } else {
      for(let i=0;i<7;i++){
        const a=i*2.4, r=(.4+random()*.58)*s;
        const dx=Math.cos(a)*r,dz=Math.sin(a)*r;
        p.add(new THREE.CylinderGeometry(.05,.145,s*1.7,5).rotateZ(-.55).rotateY(-a),timber,x+dx*.48,s*1.85,z+dz*.48);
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
      const r=2.87-i*.28;
      const c=new THREE.Color(b.roofColor).multiplyScalar(.83+random()*.4);
      p.add(new THREE.CylinderGeometry(Math.max(0,r-.35),r,.23,4).rotateY(Math.PI/4),c.getHex(),x,h+.14+i*.182,z);
    }
    p.box(.6,1.92,.62,0x955946,x+.94,h+1.19,z-.63);
    p.box(.76,.22,.76,0x644032,x+.94,h+2.13,z-.63);
    p.box(.45,.05,.46,0x241820,x+.94,h+2.25,z-.63);
  }
  const house=b.id==='town'&&row%2===(side===1?1:0);
  if(house)cottage(side*(7.95+random()*.7),0,3.1+random()*.9);
  else tree(side*7.28,0,.81+random()*.4);
  for(let i=0;i<4;i++){
    const x=side*(11+i*3.15+random()*1.1),z=random()*4-2;
    if(b.id==='town'&&i===2&&row%3!==0)cottage(x,z,2.87+random());
    else tree(x,z,1+random()*.86);
  }
  for(let i=0;i<27;i++){
    const x=side*(5.27+random()**2*5.8),z=random()*6.4-3.2;
    const r=.09+random()*.32;
    crown(x,r*.33,z,r,i%6===0?rock:foliage[i%3]);
    if(i%3===0)for(let j=0;j<5;j++){
      p.add(new THREE.ConeGeometry(.06,.45+random()*.27,4).rotateZ(random()-.5),foliage[2],x+random()*.35,r*.54,z+random()*.27);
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
  const mesh=new THREE.Mesh(p.build(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.87}));
  mesh.receiveShadow=mesh.castShadow=true;
  return mesh;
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

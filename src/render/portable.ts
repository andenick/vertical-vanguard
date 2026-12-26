import type { GameSim } from '../sim/engine';
import type { EnemyEntity, SimEvent } from '../sim/types';
import {SWING_SECONDS} from '../sim/frontline';
import {profile} from '../sim/roster';
import { campaignPalette } from '../data/biomes';
import {computeFormationOffsets} from '../sim/formation';
import {createRoadTexture, getGateTexture, getNumberBadgeTexture, clearTextureCaches} from './gateTextures';
import {formatBarrelLabel} from '../sim/engine';
import { makeBlastTextures } from './vfx';
import { marchSheet, WIDTH, HEIGHT, POSES } from './battalion';
import { WEAPON_SPECS } from '../sim/weapons';

// Use the same procedural fire and smoke as the 3D renderer, with no GPU context.
function blastSheets() {
  const maps = makeBlastTextures();
  const copy = (texture: typeof maps.fire) => {
    const canvas = document.createElement('canvas');
    canvas.width = texture.image.width;
    canvas.height = texture.image.height;
    const ctx = canvas.getContext('2d')!;
    const image = ctx.createImageData(canvas.width, canvas.height);
    const pixels = texture.image.data;
    image.data.set(new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength));
    ctx.putImageData(image, 0, 0);
    texture.dispose();
    return canvas;
  };
  return { fire: copy(maps.fire), smoke: copy(maps.smoke) };
}

export class PortableRenderer {
  canvas=document.createElement('canvas');
  ctx=this.canvas.getContext('2d')!;
  private road?: ReturnType<typeof createRoadTexture>;
  private biome?: string;
  private readonly plumes = blastSheets();
  private readonly soldiers = marchSheet();
  private readonly blasts = Array.from({ length: 6 }, () => ({ x: 0, z: 0, radius: 0, age: 1 }));
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private slots: ReturnType<typeof computeFormationOffsets> = [];
  private candidates: EnemyEntity[] = [];
  private count = -1;
  private width = 0;
  private battalion = false;
  bursts: {x:number; z:number; age:number; color:string; label:string}[]=[];
  constructor(el:HTMLElement) {el.appendChild(this.canvas)}
  dispose(){this.canvas.remove();this.soldiers.dispose();clearTextureCaches();this.road?.dispose()}
  private explode(x: number, z: number, radius: number) {
    let slot = this.blasts[0];
    for (const b of this.blasts) {
      const separation = Math.min(3, .55 * (b.radius + radius));
      if (b.age < .135 && (x - b.x) ** 2 + (z - b.z) ** 2 < separation ** 2 && radius <= b.radius * 1.32) return;
      if (b.age > slot.age) slot = b;
    }
    if (slot.age < .095 && radius <= slot.radius * 1.32) return;
    slot.x = x;
    slot.z = z;
    slot.radius = radius;
    slot.age = 0;
  }
  processEvents(events: SimEvent[]){
    let sparks = 0;
    for(const e of events) {
      if (e.kind === 'explosion') {
        this.explode(e.x, e.z, e.radius);
        continue;
      }
      if (e.kind === 'boss_impact') {
        for (const zone of e.zones) this.explode(zone.x, e.attackType === 'boulder' ? 4 : zone.z,
          zone.kind === 'circle' ? zone.radius : zone.width * .65);
        continue;
      }
      if(e.kind !== 'gate_shatter' && e.kind !== 'gate_trigger' &&
        e.kind !== 'barrel_break' && e.kind !== 'weapon_upgrade' && e.kind !== 'enemy_kill') continue;
      // A weapon crate also emits a more descriptive upgrade event in the same tick.
      if (e.kind === 'barrel_break' && e.reward.kind === 'weapon' &&
          events.some(a => a.kind === 'weapon_upgrade' && a.x === e.x && a.z === e.z)) continue;
      if (e.kind === 'enemy_kill' && (++sparks > 3 || this.bursts.length > 15)) continue;
      this.bursts.push({x:e.x,z:e.z,age:0,color:'positive' in e && e.positive?'#58dfff':'#ffb342',label:'label' in e ? e.label : 'name' in e ? e.name : ''});
    }
  }
  render(s:GameSim,dt:number,title:boolean){
    const c=this.ctx,w=this.canvas.clientWidth,h=this.canvas.clientHeight;
    if(!w||!h)return;
    if (title) {
      this.bursts.length = 0;
      for (const blast of this.blasts) blast.age = 1;
    }
    const ratio = Math.min(1.5, window.devicePixelRatio || 1);
    if (this.canvas.width !== Math.round(w * ratio) || this.canvas.height !== Math.round(h * ratio)) {
      this.canvas.width = Math.round(w * ratio);
      this.canvas.height = Math.round(h * ratio);
    }
    c.setTransform(ratio,0,0,ratio,0,0);
    const b=campaignPalette(s.biome,s.stageId),ground=s.biome==='bridge'?b.waterColor:b.groundColor;
    const paletteKey = s.biome + b.roadBase;
    if(!this.road || this.biome!==paletteKey){this.road?.dispose();this.road=createRoadTexture(b);this.biome=paletteKey;}
    const hex=(n:number)=>'#'+n.toString(16).padStart(6,'0');
    const rect=(x:number,y:number,a:number,b:number,k:string|CanvasGradient)=>{c.fillStyle=k;c.fillRect(x,y,a,b)};
    const oval=(x:number,y:number,a:number,b:number,k:string)=>{c.fillStyle=k;c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill()};
    const text=(x:number,y:number,t:string,size:number,k='#fff')=>{c.textAlign='center';c.font='900 '+size+'px system-ui';c.strokeStyle='#22150e';c.lineWidth=3;c.strokeText(t,x,y);c.fillStyle=k;c.fillText(t,x,y)};
    const sc=(z:number)=>Math.min(w,h*.64)/(11.8+(4-z)*.48), X=(x:number,z:number)=>w/2+x*sc(z),Y=(z:number)=>h*(.77+1.18*(z-4)/(33-z));
    rect(0,0,w,h,hex(ground));
    for(let y=0;y<h;y+=2){
      const v=(y/h-.77)/1.18, z=(33*v+4)/(1+v);
      c.drawImage(this.road.image,0,Math.floor(((z-s.scrollDistance)%10+10)%10*51.2),512,1,X(-5,z),y,10*sc(z),2.2);
    }
    for(let i=0;i<18;i++)for(const side of [-1,1]){
      const z=(i*4+s.scrollDistance)%72-60, x=X(side*6.45,z),y=Y(z),u=sc(z);
      oval(x,y,1.2*u,.4*u,'#0003');
      if(s.biome==='bridge'){
        rect(x-.35*u,y-2*u,.7*u,2*u,'#ddd7c5');rect(x-.55*u,y-2.2*u,1.1*u,.35*u,'#fffaf2');
      }else if(s.biome==='town'&&i%2===0){
        rect(x-1.1*u,y-2*u,2.2*u,2*u,'#e8c799');rect(x-.32*u,y-u,.64*u,u,'#74412a');
        c.fillStyle='#a6442d';c.beginPath();c.moveTo(x-1.45*u,y-1.9*u);c.lineTo(x,y-3.35*u);c.lineTo(x+1.45*u,y-1.9*u);c.fill();
      }else{rect(x-.2*u,y-1.8*u,.4*u,1.8*u,'#604123');oval(x,y-1.8*u,1.1*u,1.35*u,hex(b.foliageA));oval(x-.2*u,y-2.1*u,.9*u,.92*u,hex(b.foliageB))}
    }
    const fog=c.createLinearGradient(0,0,0,155);fog.addColorStop(0,hex(b.fogColor));fog.addColorStop(1,hex(b.fogColor)+'00');rect(0,0,w,155,fog);
    for(const d of s.dividers)rect(X(d.x-d.halfWidth,d.zEnd),Y(d.zStart),2*d.halfWidth*sc(d.zEnd),Y(d.zEnd)-Y(d.zStart),'#747578');
    for(const a of [...s.hazards,...(s.boss?.lockedZones||[])]){
      if('kind' in a && a.kind==='lane')rect(X(a.x-a.width/2,4),Y(a.z-a.length/2),a.width*sc(4),Y(a.z+a.length/2)-Y(a.z-a.length/2),'#f1261a99');
      else oval(X(a.x,a.z),Y(a.z),a.radius*sc(a.z),.83*a.radius*sc(a.z),'#ff19199c');
    }
    const person=(x:number,z:number,color:string,scale=1)=>{
      let u=sc(z)*scale,px=X(x,z),py=Y(z);
      oval(px,py,u*.37,u*.13,'#0005');
      rect(px-u*.19,py-u*.42,.38*u,.4*u,'#202139');
      rect(px-u*.26,py-u*.68,.52*u,.46*u,color);
      oval(px,py-.78*u,.26*u,.27*u,'#392a2a');oval(px,py-.85*u,.25*u,.23*u,color);oval(px-.065*u,py-.92*u,.12*u,.065*u,'#ffffff88');
    };
    // Paint back to front, keeping the closest units during a surge.
    const crowd = this.candidates;
    crowd.length = 0;
    for (const e of s.enemies) if (!e.dead && e.z >= -36 && e.z <= 7) crowd.push(e);
    crowd.sort((a,b) => a.z - b.z);
    for (let i=Math.max(0,crowd.length-480); i<crowd.length; i++) {
      const e = crowd[i];
      const unit=profile(e.kind);
      const u=sc(e.z)*unit.size, px=X(e.x,e.z), py=Y(e.z);
      if (e.melee !== undefined) {
        const lunge = Math.max(0, 1 - Math.min(e.melee, SWING_SECONDS-e.melee) / .18);
        rect(px-.05*u,py-.12*u,.10*u,(.24+.53*lunge)*u,'#fff3be');
        if (lunge > .4) oval(px,py+.44*u,.20*u,.14*u,s.shieldActive ? '#5ce8ff' : '#ff9038');
      }
      person(e.x,e.z,e.hitFlash > .3 ? '#ffe7ad' : hex(unit.color),unit.size);
      if(unit.gear==='shield'){
        oval(px,py-.4*u,u*.28,u*.27,'#efbb50');
        oval(px,py-.4*u,u*.22,u*.21,'#323d55');
      } else if (unit.gear==='staff' || unit.gear==='spear') {
        rect(px+.21*u,py-1.4*u,.055*u,u*1.2,'#694127');
        oval(px+.23*u,py-1.4*u,.11*u,.13*u,unit.gear==='staff'?'#5affef':'#eeeeff');
      }
    }
    for(const g of s.gates){
      const u=sc(g.z),x=X(g.x,g.z),y=Y(g.z);
      for(const side of [-1,1])rect(x+side*g.width*u/2-2,y-u*2.2,4,u*2.2,'#372b29');
      c.drawImage(getGateTexture(g.label,g.op==='mul'||g.op==='stat'||(g.op==='add'&&g.value>=0),g.op==='stat').image,x-u*g.width/2,y-2.1*u,g.width*u,u*2);
    }
    for(const b of s.barrels){
      if (Y(b.z) < 70) continue;
      const u=sc(b.z),x=X(b.x,b.z),y=Y(b.z);
      rect(x-u*.72,y-1.1*u,1.44*u,u*1.1,b.reward.kind==='explosive'?'#b32924':'#865030');
      for(const side of [-1,1])rect(x+side*.55*u,y-1.1*u,3,u*1.1,'#37251f');
      text(x,y-u*.26,String(Math.ceil(b.hp)),14);text(x,y-u*1.25,formatBarrelLabel(b.reward),11,'#ffe389');
    }
    if(s.boss && s.boss.hp>0)person(s.boss.x,s.boss.z,'#702d30',4);
    for (const p of s.projectiles) {
      const x = X(p.x,p.z), y = Y(p.z);
      const shell = p.splashRadius > 0;
      const width = shell ? 6 : p.tier === 5 ? 4 : 2.4;
      const length = (shell ? 1.2 : 1.05) * sc(p.z);
      rect(x-width/2, y, width, length, shell ? '#ff682c' : hex(WEAPON_SPECS[p.tier].colorHex));
      rect(x-width*.24, y, width*.48, length*.8, '#fff5cc');
    }
    for (const blast of this.blasts) {
      if (blast.age >= .69) continue;
      blast.age += dt;
      const t = Math.min(1, blast.age / .34);
      const fade = Math.min(1, blast.age / .69);
      const spread = 1 - (1 - Math.min(1, blast.age / .155)) ** 3;
      const u = sc(blast.z);
      const scale = Math.min(7, 1 + 1.23 * blast.radius) * u * (this.reduced ? .76 : 1);
      const x = X(blast.x,blast.z), y = Y(blast.z);
      const radius = u * blast.radius * (1 - (1 - t) ** 2);
      c.globalAlpha = 1 - t;
      c.strokeStyle = '#ffe48a';
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(x,y,radius,radius*.77,0,0,2*Math.PI);
      c.stroke();
      const smoke = scale * (.43 + .76 * spread + fade * .44);
      c.globalAlpha = (this.reduced ? .32 : .64) * (1 - fade);
      c.drawImage(this.plumes.smoke,x-smoke*.5,y-smoke*(.54+fade*.4),smoke,smoke);
      if (t < 1) {
        const fire = scale * (.22 + .78 * spread) * (1 - t*t*.26);
        c.globalAlpha = (this.reduced ? .5 : .94) * (1 - t*t);
        c.drawImage(this.plumes.fire,x-fire*.5,y-fire*(.57+t*.17),fire,fire);
      }
      c.globalAlpha = 1;
    }
    const z = title ? .5 : 4;
    const blitz = title || s.blitz;
    const width = title ? 5.15 : s.formationWidth;
    if (s.soldiers !== this.count || width !== this.width || blitz !== this.battalion) {
      this.slots = computeFormationOffsets(s.soldiers, width, blitz);
      this.count = s.soldiers;
      this.width = width;
      this.battalion = blitz;
    }
    const spacing = this.slots.length > 1 ? this.slots[1].ox - this.slots[0].ox : 1;
    const sx = blitz ? Math.max(.19, Math.min(.69, spacing / .69)) : Math.max(.49, Math.min(1, spacing / .63));
    const sy = blitz ? Math.min(.54, .305 + sx*.48) : .46 + .54*sx;
    const stride = (title ? performance.now() * .005 : s.time * 15) * POSES / (2*Math.PI);
    const atlas = this.soldiers.image;

    if (s.shieldActive) oval(X(s.playerX,z),Y(z),width*.56*sc(z),2.6*sc(z),'#4edfff88');
    for (const sl of this.slots) {
      const row = z + sl.oz;
      const tw = sx * .79 * sc(row), th = sy * 1.26 * sc(row);
      const pose = Math.floor(stride + sl.ox*2.8 + sl.oz*3.9 + POSES * 5) % POSES;
      const px = X(s.playerX + sl.ox, row);
      c.drawImage(atlas,pose*WIDTH,(s.weaponTier-1)*HEIGHT,WIDTH,HEIGHT,px-tw*.5,Y(row)-th*.87,tw,th);
      if (sl.tier === 2) rect(px-tw*.25,Y(row)-th*.58,tw*.5,th*.12,'#ffd153');
    }
    const mid=X(Math.max(-3.75,Math.min(3.75,s.playerX)),z);
    if (s.soldiers > 0) {
      const rear = !title && blitz && h > 660;
      const badgeY = rear ? Y(z+2.2) : Y(z + (this.slots[0]?.oz ?? 0)) - 49;
      c.drawImage(getNumberBadgeTexture(String(s.soldiers),'squad').image,mid-23,badgeY,46,28);
      rect(mid-25,badgeY+28,50,5,'#27231f');
      rect(mid-24,badgeY+29,48*s.frontHp/s.maxSoldierHp,3,'#64ef73');
    }
    for (const a of s.hazards) {
      if (a.source !== 'artillery') continue;
      const x=X(a.x,4), y=Y(4), r=(a.radius+.45)*sc(4);
      c.beginPath(); c.ellipse(x,y,r,r*.83,0,0,Math.PI*2);
      c.lineWidth=6; c.strokeStyle='#ff341a'; c.stroke();
      if(!s.shieldActive && Math.abs(s.playerX-a.x)<=a.radius+.45) text(x,y-r-22,'DODGE',16,'#ffad5e');
    }
    this.bursts=this.bursts.filter(e=>(e.age+=dt)<.5);
    for(const e of this.bursts){
      c.globalAlpha=1-2*e.age;c.strokeStyle=e.color;c.lineWidth=3;c.beginPath();c.arc(X(e.x,e.z),Y(e.z),4+e.age*46,0,2*Math.PI);c.stroke();
      if (e.label) {
        const half = Math.min(w / 2, e.label.length * 5.4 + 6);
        const x = Math.max(half, Math.min(w-half, X(e.x,e.z)));
        text(x,Math.max(78, Y(e.z)-e.age*100),e.label,16);
      }
      c.globalAlpha=1;
    }
  }
}

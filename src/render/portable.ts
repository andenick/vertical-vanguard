import type { GameSim } from '../sim/engine';
import type { SimEvent } from '../sim/types';
import {profile} from '../sim/roster';
import { campaignPalette } from '../data/biomes';
import {computeFormationOffsets} from '../sim/formation';
import {createRoadTexture, getGateTexture, getNumberBadgeTexture, clearTextureCaches} from './gateTextures';
import {formatBarrelLabel} from '../sim/engine';
import {WEAPON_SPECS} from '../sim/weapons';

export class PortableRenderer {
  canvas=document.createElement('canvas');
  ctx=this.canvas.getContext('2d')!;
  private road?: ReturnType<typeof createRoadTexture>;
  private biome?: string;
  bursts: {x:number; z:number; age:number; color:string; label:string}[]=[];
  constructor(el:HTMLElement) {el.appendChild(this.canvas)}
  dispose(){this.canvas.remove();clearTextureCaches();this.road?.dispose()}
  processEvents(events: SimEvent[]){
    let sparks = 0;
    for(const e of events) {
      if(e.kind !== 'gate_shatter' && e.kind !== 'gate_trigger' && e.kind !== 'explosion' &&
        e.kind !== 'barrel_break' && e.kind !== 'weapon_upgrade' && e.kind !== 'enemy_kill') continue;
      if (e.kind === 'enemy_kill' && (++sparks > 3 || this.bursts.length > 15)) continue;
      this.bursts.push({x:e.x,z:e.z,age:0,color:'positive' in e && e.positive?'#58dfff':'#ffb342',label:'label' in e ? e.label : 'name' in e ? e.name : ''});
    }
  }
  render(s:GameSim,dt:number,title:boolean){
    const c=this.ctx,w=this.canvas.clientWidth,h=this.canvas.clientHeight;
    if(!w||!h)return;
    if(this.canvas.width!==w*2||this.canvas.height!==h*2){this.canvas.width=w*2;this.canvas.height=h*2}
    c.setTransform(2,0,0,2,0,0);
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
    const person=(x:number,z:number,color:string,friendly=false,scale=1)=>{
      let u=sc(z)*scale,px=X(x,z),py=Y(z);
      oval(px,py,u*.37,u*.13,'#0005');
      rect(px-u*.19,py-u*.42,.38*u,.4*u,'#202139');
      rect(px-u*.26,py-u*.68,.52*u,.46*u,color);
      if(friendly)rect(px+.18*u,py-u*1.35,.11*u,u,hex(WEAPON_SPECS[s.weaponTier].colorHex));
      oval(px,py-.78*u,.26*u,.27*u,'#392a2a');oval(px,py-.85*u,.25*u,.23*u,color);oval(px-.065*u,py-.92*u,.12*u,.065*u,'#ffffff88');
    };
    for(const g of s.gates){
      const u=sc(g.z),x=X(g.x,g.z),y=Y(g.z);
      for(const side of [-1,1])rect(x+side*g.width*u/2-2,y-u*2.2,4,u*2.2,'#372b29');
      c.drawImage(getGateTexture(g.label,g.op==='mul'||g.op==='stat'||(g.op==='add'&&g.value>=0),g.op==='stat').image,x-u*g.width/2,y-2.1*u,g.width*u,u*2);
    }
    for(const e of s.enemies) {
      if(e.z < -36 || e.z > 7 || e.dead) continue;
      const unit=profile(e.kind);
      const u=sc(e.z)*unit.size, px=X(e.x,e.z), py=Y(e.z);
      person(e.x,e.z,e.hitFlash > .3 ? '#ffe7ad' : hex(unit.color),false,unit.size);
      if(unit.gear==='shield'){
        oval(px,py-.4*u,u*.28,u*.27,'#efbb50');
        oval(px,py-.4*u,u*.22,u*.21,'#323d55');
      } else if (unit.gear==='staff' || unit.gear==='spear') {
        rect(px+.21*u,py-1.4*u,.055*u,u*1.2,'#694127');
        oval(px+.23*u,py-1.4*u,.11*u,.13*u,unit.gear==='staff'?'#5affef':'#eeeeff');
      }
    }
    for(const b of s.barrels){
      const u=sc(b.z),x=X(b.x,b.z),y=Y(b.z);
      rect(x-u*.72,y-1.1*u,1.44*u,u*1.1,b.reward.kind==='explosive'?'#b32924':'#865030');
      for(const side of [-1,1])rect(x+side*.55*u,y-1.1*u,3,u*1.1,'#37251f');
      text(x,y-u*.26,String(Math.ceil(b.hp)),14);text(x,y-u*1.25,formatBarrelLabel(b.reward),11,'#ffe389');
    }
    if(s.boss && s.boss.hp>0)person(s.boss.x,s.boss.z,'#702d30',false,4);
    for(const p of s.projectiles)rect(X(p.x,p.z)-2,Y(p.z)-20,4,16,hex(WEAPON_SPECS[p.tier].colorHex));
    const z=title?.5:4;
    if(s.shieldActive)oval(X(s.playerX,z),Y(z),1.65*sc(z),1.7*sc(z),'#4edfff88');
    for(const sl of computeFormationOffsets(s.soldiers,title?2.85:s.squadWidth))person(s.playerX+sl.ox,z+sl.oz,sl.tier===2?'#ffc225':sl.tier===1?'#b5dafa':'#1d63dc',true);
    const mid=X(Math.max(-3.75,Math.min(3.75,s.playerX)),z);
    c.drawImage(getNumberBadgeTexture(String(s.soldiers),'squad').image,mid-23,Y(z)-76,46,28);
    rect(mid-30,Y(z)-48,60,6,'#27231f');rect(mid-29,Y(z)-47,58*s.frontHp/s.maxSoldierHp,4,'#64ef73');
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
      if(e.label)text(X(e.x,e.z),Y(e.z)-e.age*100,e.label,16);c.globalAlpha=1;
    }
  }
}

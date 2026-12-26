import type { EnemyEntity } from './types';

type Move = 'pursue' | 'weave' | 'rush' | 'flank' | 'hold' | 'rage';
type Talent = 'heal' | 'rally' | 'ward' | 'split' | 'drain' | 'armor' | 'blast';
type Gear = 'blade' | 'shield' | 'spear' | 'staff' | 'bow' | 'hammer' | 'bomb';
interface Shot { delay: number; repeat: number; radius: number; fuse: number; damage: number; pattern?: 'lead' | 'fork' | 'fan' }
interface Profile {
  name:string; hint:string; color:number; gear:Gear; hp:number; speed:number; turn:number;
  damage:number; size:number; move:Move; talent?:Talent; shot?:Shot;
}
function unit(name:string, hint:string, color:number, gear:Gear, hp:number, speed:number,
  turn:number, damage:number, size:number, move:Move='pursue', talent?:Talent, shot?:Shot):Profile {
  return {name,hint,color,gear,hp,speed,turn,damage,size,move,talent,shot};
}

export const ROSTER = {
  raider:unit('Raider','Closes in from the center. Pierce the line.',0xb42528,'blade',1,1.08,1.35,14,1),
  shield:unit('Shield guard','Slow, heavy front line. Break it early.',0x741d2b,'shield',2.3,.85,1.35,22,1.25),
  runner:unit('Runner','Fast pursuit. Sweep across its path.',0xe44c28,'blade',.7,1.48,2.1,16,.92),
  bombardier:unit('Bombardier','Locks a mortar circle. Move after the mark.',0xe87919,'bomb',1.5,.92,.5,14,1.15,'pursue',undefined,{delay:1.8,repeat:3.2,radius:1.55,fuse:1.15,damage:20}),
  duelist:unit('Duelist','Sidesteps volleys. Lead the crossing.',0xc73455,'blade',.95,1.17,1.45,17,1,'weave'),
  pikeman:unit('Pikeman','Holds its lane, then charges in a straight line.',0x813a24,'spear',1.2,.91,0,24,1.08,'rush'),
  slinger:unit('Slinger','Rapid small stones. Keep moving.',0xc58434,'bow',.7,.84,.4,11,.9,'hold',undefined,{delay:.45,repeat:1.7,radius:.83,fuse:.83,damage:11}),
  medic:unit('Field surgeon','Heals nearby troops. Pick off the green crest.',0x1f8466,'staff',1.3,.88,.65,10,1,'pursue','heal'),
  brute:unit('Iron brute','Armored until wounded. Focus sustained fire.',0x803637,'hammer',2.55,.8,.9,32,1.47,'pursue','armor'),
  sapper:unit('Powder sapper','Rushes the last stretch. Shoot to detonate the pack.',0xec531d,'bomb',.85,1.14,1.7,34,.98,'rush','blast'),
  ranger:unit('Outrider','Flanks and aims ahead of you. Reverse direction.',0x95712d,'bow',1,1.02,1.4,16,1,'flank',undefined,{delay:.7,repeat:2.6,radius:1.2,fuse:.94,damage:17,pattern:'lead'}),
  knight:unit('Black knight','Armored charge. Sidestep at close range.',0x39465b,'shield',2.1,.93,1.4,28,1.28,'rush','armor'),
  drummer:unit('War drummer','Speeds up allies near the banner. Cut it down first.',0xa53185,'staff',1.4,.89,.5,13,1.08,'hold','rally'),
  arbalist:unit('Arbalist','Targets two lanes. Stay in the gap.',0x983756,'bow',1.18,.82,.5,14,1,'hold',undefined,{delay:.75,repeat:3.1,radius:1.03,fuse:1.14,damage:18,pattern:'fork'}),
  berserker:unit('Berserker','Accelerates as health drops. Finish it quickly.',0xdc3330,'hammer',1.6,1.05,1.9,28,1.2,'rage'),
  warder:unit('Ward keeper','Protects nearby allies from shots. Target the staff.',0x6546ac,'staff',1.45,.81,1,15,1.12,'pursue','ward'),
  lancer:unit('Mist lancer','Cuts in from the flank with a long spear.',0x586e8f,'spear',1.3,1.38,2.8,27,1.14,'flank'),
  alchemist:unit('Alchemist','Wide blast with a long warning. Leave the ring.',0x849724,'bomb',1.18,.87,.4,17,1.1,'weave',undefined,{delay:.62,repeat:3.2,radius:2.15,fuse:1.48,damage:32}),
  assassin:unit('Night knife','Weaves in fast and drains Overdrive on contact.',0x48285a,'blade',.82,1.52,2.2,19,.9,'weave','drain'),
  summoner:unit('Bone caller','Releases two runners on death. Save a volley.',0x7c4f9b,'staff',1.55,.83,.72,23,1.15,'hold','split'),
  sentinel:unit('Sentinel','Armored gunner fires small paired blasts.',0x455666,'shield',2.4,.77,.6,26,1.35,'hold','armor',{delay:.7,repeat:2.6,radius:.88,fuse:1,damage:19,pattern:'fork'}),
  pyromancer:unit('Fire adept','Three delayed impacts. Find the outside lane.',0xff6120,'staff',1.35,.86,.5,21,1,'pursue',undefined,{delay:.88,repeat:3.4,radius:1.08,fuse:1.32,damage:25,pattern:'fan'}),
  reaver:unit('Ash reaver','Wounds trigger a sprint. Contact saps Overdrive.',0x883242,'spear',1.85,1.18,2.4,32,1.22,'rage','drain'),
  marshal:unit('High marshal','Rallies a charging escort and leads its shots.',0xb89737,'hammer',2.7,.87,1.15,32,1.44,'rush','rally',{delay:.85,repeat:2.9,radius:1.48,fuse:1.1,damage:25,pattern:'lead'}),
};
export type Hostile = keyof typeof ROSTER;
export const HOSTILES = Object.keys(ROSTER) as Hostile[];
export const RECRUIT = unit('Recruit','Rescue to enlist.',0x919fac,'blade',1,1.08,0,0,1,'hold');
export const profile = (kind:Hostile|'neutral')=>kind==='neutral'?RECRUIT:ROSTER[kind];

export function advanceEnemy(e:EnemyEntity, playerX:number, dt:number) {
  const p=profile(e.kind);
  const rush=p.move==='rush' && e.z>-9 ? 1.85 : p.move==='rage' ? 2-e.hp/e.maxHp : 1;
  e.z += e.speed * rush * (e.rallied ? 1.24 : 1) * dt;
  e.wobblePhase += dt * 9;
  if (e.z <= -24 || e.z >= 3.5 || !e.steerSpeed) return;
  const target=p.move==='flank' && e.z < -8 ? (e.id%2?3.8:-3.8) : playerX;
  const steer=Math.max(-p.turn, Math.min(p.turn, (target-e.x)*1.1));
  const sway=p.move==='weave' ? Math.cos(e.wobblePhase*.36)*3.4 : 0;
  const dx=Math.max(-e.steerSpeed,Math.min(e.steerSpeed,(target-e.x)*1.1));
  e.x=Math.max(-5+e.radius,Math.min(5-e.radius,e.x+((p.move==='weave'?steer:dx)+sway)*dt));
}

export function applyAuras(enemies:EnemyEntity[], dt:number) {
  for (const e of enemies) e.warded=e.rallied=e.healing=false;
  for (const source of enemies) {
    if (source.dead) continue;
    const aura=profile(source.kind).talent;
    if (aura!=='ward' && aura!=='heal' && aura!=='rally') continue;
    for (const e of enemies) {
      if (e===source || e.dead || e.kind==='neutral' || (source.x-e.x)**2+(source.z-e.z)**2>16) continue;
      if (aura==='heal' && !e.healing && e.hp<e.maxHp) {
        e.hp=Math.min(e.maxHp,e.hp+e.maxHp*.15*dt);
        e.healing=true;
      }
      if(aura==='ward')e.warded=true;
      if(aura==='rally')e.rallied=true;
    }
  }
}

import { rankFor } from '../sim/difficulty';
import { HOSTILES, ROSTER, type Hostile } from '../sim/roster';
import type { BiomeId, BossKind, StageConfig, StageTimelineEvent, WeaponTier } from '../sim/types';

export const CHAPTERS = [
  'Sunlit Town','Pine Trail','Ancient Bridge','Copper March','Briar Hollow','Saltwatch',
  'High Bastion','Duskwood','Storm Crossing','Ember District','Frostpine','Blackwater','Crownfall',
];
const paths: BiomeId[] = ['town','forest','bridge','town','forest','bridge','town','forest','bridge','town'];
const bosses: BossKind[] = ['orc_warlord','crimson_juggernaut','inferno_demon','siege_colossus'];
const captains = ['Axe Lord','Iron Rider','Flame Keeper','Stone Titan'];
const places = ['Copper','Briar','Salt','Kestrel','Amber','Storm','Cinder','Frost','Raven','Royal'];
const landmarks = [
  'Orchard Market Mill Turnpike Quarry Hamlet Rampart Canal Foundry Citadel',
  'Glen Hideout Thicket Ferns Burrows Gorge Ravine Cairn Clearing Sanctuary',
  'Quay Wharf Marina Rapids Harbor Inlet Shallows Jetty Narrows Beacon',
  'Towers Outwall Barracks Armory Court Belfry Stairway Stockade Vault Keep',
  'Orchids Meadow Brook Hollow Trail Boughs Brambles Copse Crossing Shrine',
  'Causeway Locks Ferries Aqueduct Torrent Viaduct Span Weir Floodgate Spire',
  'Terrace Chapel Kilns Furnace Forge Crucible Arsenal Courtyard Garrison Throne',
  'Summit Timberline Pines Lookout Basin Crevasse Ridge Avalanche Pass Glacier',
  'Reef Bayou Estuary Tributary Channel Cascade Strait Crossing Abyss Tempest',
  'Gardens Stables Circus Mint Library Plaza Temple Cathedral Palace Crown',
];

// Each order is a playable sequence. Uppercase letters place formations, lowercase
// letters specify lane decisions, supply routes, obstacles and explosive chains.
const orders = [
  'A g B s C h D', 'B d g A R b C A', 'C b A s B m D R', 'A R f B g C h D',
  'B C g A b D R s B', 'A m R d g B C h D', 'C A f D s B m R A',
  'B R g C b A d f D B', 'A B m C g R D h A C', 'C A d g B R b D f A B',
];
const cadence = [2.85,2.6,2.4,2.7,2.55,2.42,2.54,2.38,2.4,2.43];
const tier: WeaponTier[] = [4,3,5,4,5,3,4,5,4,5];

export function buildFrontier(index:number):StageConfig {
  const chapter=Math.floor(index/10), mission=index%10, id=index+19, act=chapter+4;
  const rank=rankFor(id);
  const pressure=(rank-4)/20;
  const flank=(index*7+chapter)%3===0?-1:1;
  // Two new specialists per chapter, plus a rotating counter from earlier chapters.
  const first=4+chapter*2;
  const formation:Record<string,Hostile>={
    A:HOSTILES[first+mission%2], B:HOSTILES[first+1-mission%2],
    C:HOSTILES[(index*7+chapter*3+1)%first],
    D:HOSTILES[(index*3+chapter+2)%first], R:mission%3===0?'runner':mission%3===1?'shield':'raider',
  };
  const events:StageTimelineEvent[]=[];
  const bossIndex=mission===9 ? (chapter===9?3:chapter%4) : (mission+chapter*3)%4;
  const opener=tier[(mission+chapter)%10];
  const speed=5.95+pressure*1.25+mission*.032;
  const hp=8+pressure*15+mission*.48;
  const reserve=8+Math.floor(chapter*.45);
  function pack(at:number,kind:Hostile,x:number,strength:number){
    const p=ROSTER[kind];
    const specialist=p.shot||p.gear==='staff';
    const mass=(7+pressure*11+mission*.56)*strength;
    const count=specialist ? Math.min(4,Math.ceil(mass/8)) : Math.max(2,Math.round(mass/Math.sqrt(p.hp)));
    events.push({type:'pack',at,kind,x,count,spreadX:x===0?7.2:3.6,spreadZ:1.4+count*.14,
      hp:Math.round(hp*p.hp*strength),damage:Math.round(p.damage*(.84+pressure*.36))});
  }
  events.push({type:'barrel',at:.3,x:flank*2.25,hp:8+chapter,reward:{kind:'weapon',tier:opener}},
    {type:'barrel',at:1.65,x:-flank*2.15,hp:10+chapter,reward:{kind:'soldiers',amount:reserve}});
  let at=3.2;
  let lane=flank;
  const sequence=orders[mission].split(' ');
  // The middle route changes with the terrain. Preserve the opening lesson and final assault.
  if (chapter%3===1 && !sequence.includes('m')) sequence.splice(2,0,mission%2?'m':'b');
  if (chapter%3===2 && !sequence.includes('d')) sequence.splice(2,0,'d');
  if (chapter>=5) sequence.splice(sequence.length-1,0,mission%3===1?'A':mission%3===2?'R':'B');
  if ((chapter>=4 && mission===7) || (chapter>=8 && mission===6)) {
    events.push({type:'pack',at:4.5,kind:'neutral',count:5,hp:1,value:2,x:0,spreadX:3.2,spreadZ:2.8});
  }
  for (const [step,order] of sequence.entries()) {
    const side=lane*2.45;
    if(formation[order]){
      const heavy=step===sequence.length-1;
      const x=(step+chapter)%3===1?side:0;
      pack(at,formation[order],x,heavy?1.25:step===0?.75:1);
      // Pincers and mixed squads begin after the introductory missions.
      if((chapter>=1||mission>=4)&&(step+chapter+mission)%3===0){
        pack(at+.3,formation.R,-side,.68);
      }
      if(chapter>=4 && heavy){
        const availablePairs = Math.min(chapter, 6);
        const veteran = HOSTILES[6 + ((chapter + mission) % availablePairs) * 2];
        pack(at+.7, veteran, -side, .75);
      }
    } else if(order==='g'||order==='f'){
      const pairId='route-'+id+'-'+step;
      events.push({type:'gate',at,pairId,x:side,width:4,op:order==='g'?'mul':'stat',value:2,
        statType:mission%2?'fireRate':'damage',statValue:.38},
        {type:'gate',at,pairId,x:-side,width:4,op:'add',value:order==='f'?reserve+5:-(15+rank),shootable:order==='g',maxGain:reserve+7});
    } else if(order==='m'){
      events.push({type:'gate',at,x:0,width:3.4,op:'add',value:-16-rank,shootable:true,
        maxGain:reserve*2,slideAmp:1.35+pressure,slideFreq:.8+mission*.08});
    } else if(order==='d'){
      events.push({type:'divider',at,x:0,length:13+chapter,halfWidth:.39});
    } else if(order==='b'){
      events.push({type:'barrel',at,x:side,hp:hp*.8,reward:{kind:'explosive',radius:5.4,damage:hp*4}});
      pack(at+.42,formation.R,side,.86);
    } else if(order==='s'){
      events.push({type:'barrel',at,x:side,hp:hp*1.25,reward:{kind:'weapon',tier:opener===5?6:5}},
        {type:'barrel',at,x:-side,hp:hp,reward:{kind:'fireRate',bonus:.25}});
    } else if(order==='h'){
      events.push({type:'barrel',at,x:-side,hp:hp*1.6,reward:{kind:'hero',power:2}},
        {type:'pack',at:at+1,kind:'neutral',x:side,spreadX:2,spreadZ:2,count:4,hp:1,value:2});
    }
    at+=order==='d'?1.18:cadence[mission]+Math.sin(step*7+index)*.24;
    if((step+chapter)%3!==0)lane*=-1;
  }
  const name=id===118?'The Last Crown':places[chapter]+' '+landmarks[chapter].split(' ')[mission];
  const bossAt=at+4.4;
  return {
    id,act,rank,name,subtitle:ROSTER[formation.A].name + ' · ' + ROSTER[formation.A].hint,biome:paths[chapter],scrollSpeed:speed,
    startSoldiers:10+Math.floor(pressure*4),parTimeSec:Math.ceil(bossAt+15),goldReward:360+rank*23+mission*8,
    events,escort:chapter>=2||mission===9?formation.B:undefined,
    boss:{kind:bosses[bossIndex],name:id===118?'The Undying King':places[chapter]+' '+captains[bossIndex],
      at:bossAt,hp:Math.round((1600+pressure*3650+mission*106)*(mission===9?1.18:1)),width:3.2},
  };
}

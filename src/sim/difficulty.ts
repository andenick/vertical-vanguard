import type { StageConfig } from './types';
import {profile} from './roster';

export const CAMPAIGN_SIZE = 118;
export const RANKS = ['Scout','Outpost','Patrol','Watch','Skirmish','Advance','Crossfire','Ambush',
  'Raid','Pursuit','Blockade','Assault','Encirclement','Onslaught','Siege','Breach',
  'Invasion','Tempest','Warfront','Cataclysm','Last Stand','Eclipse','Inferno','Armageddon'];
export const rankFor = (id:number)=>Math.min(RANKS.length,Math.ceil(id/5));

// A selected rank is absolute. At the recommended rank the authored encounter is unchanged.
export function atRank(stage:StageConfig, selected:number):StageConfig {
  const base=rankFor(stage.id);
  const rank=Number.isFinite(selected)&&selected>0 ? Math.min(RANKS.length,Math.max(1,Math.floor(selected))) : base;
  const delta=rank-base;
  if(!delta)return {...stage,rank};
  const vitality=1.038**delta, speed=1.009**delta;
  return {...stage,rank,scrollSpeed:stage.scrollSpeed*speed,
    goldReward:Math.round(stage.goldReward*1.021**delta),
    boss:{...stage.boss,hp:Math.round(stage.boss.hp*vitality)},
    events:stage.events.map(e=>e.type!=='pack'||e.kind==='neutral'?e:{
      ...e,hp:Math.max(1,e.hp*vitality),count:Math.max(1,Math.round(e.count*1.013**delta)),
      damage:(e.damage??profile(e.kind).damage)*1.019**delta,
      speed:e.speed===undefined?undefined:e.speed*speed,
    })};
}

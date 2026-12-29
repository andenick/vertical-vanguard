import { GUARDS_PER_RALLY, RALLY_RECRUITS } from '../sim/blitz';
import { BattleMode } from './BattleIcons';
import { useEffect, useState } from 'react';
import { CAMPAIGN_STAGES, getStageById } from '../data/stages';
import { CHAPTERS } from '../data/frontiers';
import { RANKS, rankFor } from '../sim/difficulty';
import { HOSTILES, ROSTER } from '../sim/roster';
import type { ArmoryState } from '../sim/types';
import { ModalDialog } from './ModalDialog';

interface StageSelectModalProps {
  blitz?: boolean;
  onToggleBlitz?: () => void;
  open: boolean;
  armory: ArmoryState;
  pureMode: boolean;
  rank: number;
  onRank: (rank:number) => void;
  onTogglePure: () => void;
  onSelectStage: (stageId: number) => void;
  onClose: () => void;
}

const chapters=CHAPTERS.map((name,i)=>({
  name, stages:CAMPAIGN_STAGES.filter(s=>s.act===i+1),
}));

export function StageSelectModal({blitz=true,onToggleBlitz,open,armory,pureMode,rank,onRank,onTogglePure,onSelectStage,onClose}:StageSelectModalProps) {
  const [chapter,setChapter]=useState(0);
  const [guide,setGuide]=useState(false);
  useEffect(()=>{
    if(open){
      setChapter(getStageById(armory.highestUnlocked).act-1);
      setGuide(false);
    }
  },[open,armory.highestUnlocked]);
  const stages=chapters[chapter].stages;
  const threats=new Set(stages.flatMap(s=>s.events.flatMap(e=>e.type==='pack'?[e.kind]:[])));

  if (blitz) {
    threats.add('raider');
    threats.add('shield');
    threats.add('runner');
  }

  return (
    <ModalDialog open={open} onClose={onClose} titleId="stage-modal-title" dismissible className="modal-wide campaign-map">
      <div className="modal-header">
        <h1 id="stage-modal-title" className="modal-title">{guide?'Field guide':'Campaign'}</h1>
        <button className="atlas-tab" onClick={()=>setGuide(!guide)}>{guide?'Stages':'Field guide'}</button>
        <button id="btn-close-stages" type="button" className="modal-close-btn" onClick={onClose} aria-label="Close stage select">✕</button>
      </div>
      {!guide && <BattleMode blitz={blitz} onToggle={onToggleBlitz}/>}
      <label className="map-select">Chapter
        <select id="chapter-select" value={chapter} onChange={e=>setChapter(Number(e.target.value))}>
          {chapters.map(({name,stages:list},i)=>
            <option key={name} value={i}>{list[0].id}–{list[list.length-1].id} · {name}</option>)}
        </select>
      </label>
      {guide ? <section className="field-guide" key={chapter}>
        <h2 className="act-heading">{threats.size-(threats.has('neutral')?1:0)} threats in {CHAPTERS[chapter]}</h2>
        {HOSTILES.slice().sort((a,b)=>Number(threats.has(b))-Number(threats.has(a))).map(kind=>{
          const foe=ROSTER[kind];
          return <article key={kind}>
            <i style={{background:'#'+foe.color.toString(16).padStart(6,'0')}}/>
            <div><strong>{foe.name}</strong> {threats.has(kind)&&<small>IN CHAPTER</small>}
              <p>{blitz && kind === 'shield'
                ? `Break through the shield wall. Every ${GUARDS_PER_RALLY} guards you defeat brings ${RALLY_RECRUITS} new soldiers.`
                : foe.hint}</p></div>
          </article>
        })}
      </section> : <>
        <label className="map-select">Difficulty
          <select id="rank-select" value={rank} onChange={e=>onRank(Number(e.target.value))}>
            <option value={0}>Campaign curve</option>
            {RANKS.map((r,i)=><option value={i+1} key={r}>{i+1} · {r}</option>)}
          </select>
        </label>
        <label className="pure-toggle-label">
          <input id="toggle-pure-mode" type="checkbox" checked={pureMode} onChange={onTogglePure}/>
          Pure Puzzle Mode
          <small>Any stage, no upgrades. Choices apply when you start.</small>
        </label>
        {chapter<3 && <button className="atlas-tab frontier" onClick={()=>{setChapter(3);if(!pureMode)onTogglePure()}}>
          Explore new stages 19–118 · Pure mode
        </button>}
        <div className="stage-grid" key={chapter}>
          {stages.map(s=>{
            const stars=armory.stageStars[s.id]??0;
            const locked=!pureMode && s.id>armory.highestUnlocked;
            return <button key={s.id} id={`btn-stage-${s.id}`} type="button" disabled={locked}
              aria-current={s.id===armory.highestUnlocked?'step':undefined}
              className={`stage-tile ${locked?'is-locked':''} ${stars===3?'is-mastered':''}`}
              onClick={()=>onSelectStage(s.id)}>
              <span className="stage-num">{s.id} <small>{locked?'Locked':'Rank '+(rank||rankFor(s.id))}</small></span>
              <span className="stage-name">{s.name}</span>
              <span className="stage-stars" aria-label={`${stars} of 3 stars`}>
                {[1,2,3].map(k=><span key={k} className={k<=stars?'star-on':'star-off'}>★</span>)}
              </span>
            </button>
          })}
        </div>
      </>}
    </ModalDialog>
  );
}

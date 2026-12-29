import { BattleMode, Crest, Emblem } from './BattleIcons';
import { CAMPAIGN_SIZE } from '../sim/difficulty';
import type { ArmoryState } from '../sim/types';

interface TitleScreenProps {
  rank: number;
  pureMode: boolean;
  blitz?: boolean;
  onToggleBlitz?: () => void;
  armory: ArmoryState;
  nextStageId: number;
  totalStars: number;
  onPlayCampaign: () => void;
  onOpenStages: () => void;
  onPlayEndless: () => void;
  onOpenArmory: () => void;
  onToggleControlMode: () => void;
}

export function TitleScreen({
  rank,
  pureMode,
  armory,
  blitz = true,
  onToggleBlitz,
  nextStageId,
  totalStars,
  onPlayCampaign,
  onOpenStages,
  onPlayEndless,
  onOpenArmory,
  onToggleControlMode,
}: TitleScreenProps) {
  return (
    <div className="title-overlay">
      <div className="title-top-stats">
        <div className="resource-pill" id="title-gold-pill">
          <span className="coin-dot" aria-hidden="true" />
          <strong>{armory.gold}</strong>
          {armory.gold < 1000 && <span className="pill-label">GOLD</span>}
        </div>
        <Crest/>
        <div className="resource-pill" id="title-stars-pill">
          <span className="star-glyph" aria-hidden="true">★</span>
          <strong>{totalStars}/{3*CAMPAIGN_SIZE}</strong>
        </div>
      </div>

      <div className="title-hero">
        <h1 className="game-title"><span>Vertical</span> Vanguard</h1>
      </div>

      <nav className="title-actions" aria-label="Main menu">
        <BattleMode blitz={blitz} onToggle={onToggleBlitz}/>
        <button id="btn-play-campaign" type="button" className="btn-primary btn-lg" onClick={onPlayCampaign}>
          <Emblem name="swords" size={28}/>
          <span>Play stage {nextStageId}
            {(pureMode || rank > 0) && <small className="play-settings">
              {[pureMode && 'Pure', rank > 0 && `Rank ${rank}`].filter(Boolean).join(' · ')}
            </small>}
          </span>
        </button>

        <div className="title-secondary-row">
          <button id="btn-stage-select" type="button" className="btn-stone" onClick={onOpenStages}>
            <Emblem name="map"/>Stages
          </button>
          <button id="btn-endless" type="button" className="btn-crimson" onClick={onPlayEndless}>
            <Emblem name="endless"/><span>Endless
              {armory.endlessBestWave > 0 && <small className="play-settings">Best wave {armory.endlessBestWave}</small>}
            </span>
          </button>
          <button id="btn-armory" type="button" className="btn-gold" onClick={onOpenArmory}>
            <Emblem name="armory"/>Armory
          </button>
        </div>

        <button
          id="btn-control-mode"
          type="button"
          className="btn-ghost-sm"
          onClick={onToggleControlMode}
        >
          <Emblem name="touch" size={16}/>{armory.controlMode === 'drag' ? 'Relative Drag' : 'Direct Follow'}<span className="key-tip"> · A/D / Arrows · Space</span>
        </button>
      </nav>
    </div>
  );
}

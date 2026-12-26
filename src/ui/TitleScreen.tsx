import { CAMPAIGN_SIZE } from '../sim/difficulty';
import type { ArmoryState } from '../sim/types';

interface TitleScreenProps {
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
  armory,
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
          <span className="pill-label">GOLD</span>
        </div>
        <div className="resource-pill" id="title-stars-pill">
          <span className="star-glyph" aria-hidden="true">★</span>
          <strong>{totalStars}/{3*CAMPAIGN_SIZE}</strong>
        </div>
      </div>

      <div className="title-hero">
        <h1 className="game-title">VERTICAL VANGUARD</h1>
        <p className="game-subtitle">The Thirteen Frontiers</p>
      </div>

      <nav className="title-actions" aria-label="Main menu">
        <button id="btn-play-campaign" type="button" className="btn-primary btn-lg" onClick={onPlayCampaign}>
          {nextStageId === 1 ? 'PLAY CAMPAIGN' : `PLAY STAGE ${nextStageId}`}
        </button>

        <div className="title-secondary-row">
          <button id="btn-stage-select" type="button" className="btn-stone" onClick={onOpenStages}>
            STAGES ({CAMPAIGN_SIZE})
          </button>
          <button id="btn-endless" type="button" className="btn-crimson" onClick={onPlayEndless}>
            ENDLESS
          </button>
        </div>

        <button id="btn-armory" type="button" className="btn-gold" onClick={onOpenArmory}>
          BATTLE ARMORY
        </button>

        <button
          id="btn-control-mode"
          type="button"
          className="btn-ghost-sm"
          onClick={onToggleControlMode}
        >
          Controls: {armory.controlMode === 'drag' ? 'Relative Drag' : 'Direct Follow'} · A/D / Arrows · Space
        </button>
      </nav>
    </div>
  );
}

import { ArmyReport } from './ArmyReport';
import type { SimSnapshot } from '../sim/types';
import { ModalDialog } from './ModalDialog';

interface ResultModalProps {
  blitz: boolean;
  open: boolean;
  snap: SimSnapshot;
  hasNextStage: boolean;
  onNextStage: () => void;
  onRetry: () => void;
  onOpenArmory: () => void;
  onTitle: () => void;
}

export function ResultModal({
  blitz,
  open,
  snap,
  hasNextStage,
  onNextStage,
  onRetry,
  onOpenArmory,
  onTitle,
}: ResultModalProps) {
  const won = snap.status === 'victory';

  return (
    <ModalDialog open={open} titleId="result-modal-title" dismissible={false}>
      <div className="result-wrap">
        {snap.mode === 'campaign' && <span className="result-stage">Stage {snap.stageId} · {snap.stageName}</span>}
        <h1 id="result-modal-title" className={`result-heading ${won ? 'is-win' : 'is-loss'}`}>
          {won ? 'VICTORY' : snap.mode === 'endless' ? `WAVE ${snap.wave} FALLEN` : 'SQUAD DEFEATED'}
        </h1>

        {won && (
          <div className="result-stars" aria-label={`${snap.stars} of 3 stars earned`}>
            {[1, 2, 3].map((k) => (
              <span key={k} className={`result-star ${k <= snap.stars ? 'is-earned' : ''}`}>★</span>
            ))}
          </div>
        )}

        <div className="result-stats-grid">
          <div className="stat-box">
            <span className="stat-val">{snap.time.toFixed(1)}s</span>
            <span className="stat-lbl">Time</span>
          </div>
          <div className="stat-box">
            <span className="stat-val">{snap.kills}</span>
            <span className="stat-lbl">Slain</span>
          </div>
          <div className="stat-box">
            <span className="stat-val">{snap.soldiers}</span>
            <span className="stat-lbl">Survivors</span>
          </div>
          <div className="stat-box is-gold">
            <span className="stat-val">+{snap.goldEarned}</span>
            <span className="stat-lbl">Gold</span>
          </div>
        </div>

        {open && <ArmyReport snap={snap} blitz={blitz}/>}

        <div className="result-actions">
          {won && hasNextStage && (
            <button id="btn-result-next" type="button" className="btn-primary btn-lg" autoFocus onClick={onNextStage}>
              NEXT STAGE
            </button>
          )}
          <button
            id="btn-result-retry"
            type="button"
            className={won && hasNextStage ? 'btn-stone' : 'btn-primary btn-lg'}
            autoFocus={!(won && hasNextStage)}
            onClick={onRetry}
          >
            {snap.mode === 'endless' ? 'PLAY AGAIN' : 'RETRY STAGE'}
          </button>
          <div className="result-row-sub">
            <button id="btn-result-armory" type="button" className="btn-gold" onClick={onOpenArmory}>
              ARMORY
            </button>
            <button id="btn-result-menu" type="button" className="btn-stone" onClick={onTitle}>
              MAIN MENU
            </button>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}

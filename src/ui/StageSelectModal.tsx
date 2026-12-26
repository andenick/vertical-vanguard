import { CAMPAIGN_STAGES } from '../data/stages';
import type { ArmoryState } from '../sim/types';
import { ModalDialog } from './ModalDialog';

interface StageSelectModalProps {
  open: boolean;
  armory: ArmoryState;
  pureMode: boolean;
  onTogglePure: () => void;
  onSelectStage: (stageId: number) => void;
  onClose: () => void;
}

const ACTS = [
  { act: 1 as const, title: 'Act I · Sunlit Cobblestone Town', biome: 'town' },
  { act: 2 as const, title: 'Act II · Dark Pine Forest Trail', biome: 'forest' },
  { act: 3 as const, title: 'Act III · Ancient Stone Bridge', biome: 'bridge' },
];

export function StageSelectModal({
  open,
  armory,
  pureMode,
  onTogglePure,
  onSelectStage,
  onClose,
}: StageSelectModalProps) {
  return (
    <ModalDialog open={open} onClose={onClose} titleId="stage-modal-title" dismissible className="modal-wide">
      <div className="modal-header">
        <h1 id="stage-modal-title" className="modal-title">Campaign Stages</h1>
        <button id="btn-close-stages" type="button" className="modal-close-btn" onClick={onClose} aria-label="Close stage select">
          ✕
        </button>
      </div>

      <div className="pure-toggle-bar">
        <label className="pure-toggle-label" htmlFor="toggle-pure-mode">
          <input
            id="toggle-pure-mode"
            type="checkbox"
            checked={pureMode}
            onChange={onTogglePure}
          />
          <span>Pure Puzzle Mode</span>
          <small>Disable Armory bonuses for raw balanced stats</small>
        </label>
      </div>

      <div className="acts-scroll">
        {ACTS.map(({ act, title, biome }) => {
          const stages = CAMPAIGN_STAGES.filter((s) => s.act === act);
          return (
            <section key={act} className={`act-section act-${biome}`}>
              <h2 className="act-heading">{title}</h2>
              <div className="stage-grid">
                {stages.map((s) => {
                  const stars = armory.stageStars[s.id] ?? 0;
                  const unlocked = s.id <= armory.highestUnlocked || pureMode;
                  return (
                    <button
                      key={s.id}
                      id={`btn-stage-${s.id}`}
                      disabled={!unlocked}
                      type="button"
                      className={`stage-tile ${unlocked ? '' : 'is-locked'} ${stars === 3 ? 'is-mastered' : ''}`}
                      onClick={() => onSelectStage(s.id)}
                    >
                      <span className="stage-num">{s.id}</span>
                      <span className="stage-name">{s.name}</span>
                      <span className="stage-stars" aria-label={`${stars} of 3 stars`}>
                        {[1, 2, 3].map((k) => (
                          <span key={k} className={k <= stars ? 'star-on' : 'star-off'}>★</span>
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </ModalDialog>
  );
}

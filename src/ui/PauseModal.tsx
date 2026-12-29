import { ModalDialog } from './ModalDialog';
import { ArmyReport } from './ArmyReport';
import type { SimSnapshot } from '../sim/types';

interface PauseModalProps {
  snap: SimSnapshot;
  blitz: boolean;
  open: boolean;
  onResume: () => void;
  onRestart: () => void;
  onOpenStages: () => void;
  onTitle: () => void;
}

export function PauseModal({ open, snap, blitz, onResume, onRestart, onOpenStages, onTitle }: PauseModalProps) {
  return (
    <ModalDialog open={open} onClose={onResume} titleId="pause-modal-title" dismissible>
      <div className="modal-header">
        <h1 id="pause-modal-title" className="modal-title">Battle Paused</h1>
        <button id="btn-close-pause" type="button" className="modal-close-btn" onClick={onResume} aria-label="Resume battle">
          ✕
        </button>
      </div>
      {open && <ArmyReport snap={snap} blitz={blitz}/>}
      <div className="pause-actions">
        <button id="btn-resume" type="button" className="btn-primary btn-lg" autoFocus onClick={onResume}>
          RESUME
        </button>
        <button id="btn-pause-restart" type="button" className="btn-stone" onClick={onRestart}>
          RESTART
        </button>
        <button id="btn-pause-stages" type="button" className="btn-stone" onClick={onOpenStages}>
          STAGES
        </button>
        <button id="btn-pause-menu" type="button" className="btn-stone" onClick={onTitle}>
          MAIN MENU
        </button>
      </div>
    </ModalDialog>
  );
}

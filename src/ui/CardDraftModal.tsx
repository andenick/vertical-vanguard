import { useEffect } from 'react';
import type { EndlessPerk } from '../sim/types';
import { ModalDialog } from './ModalDialog';

interface CardDraftModalProps {
  open: boolean;
  wave: number;
  options: EndlessPerk[];
  onPick: (perkId: string) => void;
}

export function CardDraftModal({ open, wave, options, onPick }: CardDraftModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1' && options[0]) onPick(options[0].id);
      if (e.key === '2' && options[1]) onPick(options[1].id);
      if (e.key === '3' && options[2]) onPick(options[2].id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, options, onPick]);

  return (
    <ModalDialog open={open} titleId="draft-modal-title" dismissible={false} className="modal-wide">
      <div className="draft-header">
        <h1 id="draft-modal-title" className="modal-title">Wave {wave} Cleared!</h1>
        <p className="modal-lead">Choose one battle upgrade before Wave {wave + 1}.</p>
      </div>
      <div className="draft-cards">
        {options.map((perk, idx) => (
          <button
            key={perk.id}
            id={`btn-perk-${perk.id}`}
            type="button"
            className="draft-card"
            autoFocus={idx === 0}
            onClick={() => onPick(perk.id)}
          >
            <span className="draft-key">{idx + 1}</span>
            <span className="draft-badge">{perk.badge}</span>
            <strong className="draft-title">{perk.title}</strong>
            <span className="draft-desc">{perk.desc}</span>
          </button>
        ))}
      </div>
    </ModalDialog>
  );
}

import { ARMORY_UPGRADE_DEFS, getUpgradeCost, MAX_UPGRADE_RANK } from '../sim/armory';
import type { ArmoryState, ArmoryUpgrades } from '../sim/types';
import { ModalDialog } from './ModalDialog';

interface ArmoryModalProps {
  open: boolean;
  blitz: boolean;
  armory: ArmoryState;
  onBuy: (key: keyof ArmoryUpgrades) => void;
  onClose: () => void;
}

export function ArmoryModal({ open, blitz, armory, onBuy, onClose }: ArmoryModalProps) {
  return (
    <ModalDialog open={open} onClose={onClose} titleId="armory-modal-title" dismissible className="modal-wide">
      <div className="modal-header">
        <h1 id="armory-modal-title" className="modal-title">Battle Armory</h1>
        <div className="modal-header-right">
          <div className="resource-pill">
            <span className="coin-dot" aria-hidden="true" />
            <strong>{armory.gold}</strong>
          </div>
          <button id="btn-close-armory" type="button" className="modal-close-btn" onClick={onClose} aria-label="Close battle armory">
            ✕
          </button>
        </div>
      </div>

      <p className="modal-lead">{blitz ? 'Blitz' : 'Classic'} bonuses · Ranks carry over between modes.</p>

      <div className="armory-list">
        {ARMORY_UPGRADE_DEFS.map((def) => {
          const rank = armory.upgrades[def.key];
          const cost = getUpgradeCost(rank);
          const maxed = cost === null;
          const canAfford = cost !== null && armory.gold >= cost;

          return (
            <div key={def.key} className="armory-row">
              <div className="armory-info">
                <div className="armory-title-line">
                  <strong>{def.label}</strong>
                </div>
                <p className="armory-desc">{def.desc}</p>
                <div className="armory-pips" aria-label={`Rank ${rank} of ${MAX_UPGRADE_RANK}`}>
                  {Array.from({ length: MAX_UPGRADE_RANK }).map((_, idx) => (
                    <span key={idx} className={`pip ${idx < rank ? 'is-filled' : ''}`} />
                  ))}
                </div>
                <div className="armory-bonus" key={rank}>
                  {rank > 0 && def.formatBonus(rank, blitz)}
                  {!maxed && <span>{rank > 0 ? ' → ' : 'Next '}{def.formatBonus(rank + 1, blitz)}</span>}
                </div>
              </div>

              <button
                id={`btn-upgrade-${def.key}`}
                type="button"
                className={`armory-buy-btn ${maxed ? 'is-maxed' : canAfford ? 'is-ready' : 'is-poor'}`}
                aria-label={maxed ? def.label + ' fully upgraded' : `Upgrade ${def.label} to ${def.formatBonus(rank + 1, blitz)} for ${cost} gold`}
                disabled={maxed || !canAfford}
                onClick={() => onBuy(def.key)}
              >
                {maxed ? 'MAX' : <><span className="coin-dot" aria-hidden="true"/>{cost}</>}
              </button>
            </div>
          );
        })}
      </div>
    </ModalDialog>
  );
}

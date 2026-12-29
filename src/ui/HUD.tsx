import { GUARDS_PER_RALLY, RALLY_RECRUITS } from '../sim/blitz';
import { WEAPON_SPECS } from '../sim/weapons';
import { Emblem } from './BattleIcons';
import type { SimSnapshot } from '../sim/types';
import { MAX_BLITZ_SOLDIERS, OVERDRIVE_CHARGE_MAX, volleyDuration } from '../sim/types';

interface HUDProps {
  blitz?: boolean;
  snap: SimSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onOverdrive: () => void;
}

export function HUD({ blitz=true, snap, muted, onToggleMute, onPause, onOverdrive }: HUDProps) {
  const guardProgress = snap.guardsDefeated % GUARDS_PER_RALLY;
  const isBoss = Boolean(snap.boss && snap.boss.hp > 0);
  const barCurrent = isBoss ? Math.ceil(snap.boss!.hp) : snap.remainingThreat;
  const barMax = isBoss ? Math.max(1, snap.boss!.maxHp) : Math.max(1, snap.initialThreat);
  const barPct = Math.max(0, Math.min(100, (barCurrent / barMax) * 100));
  const odPct = Math.min(100, (snap.overdriveCharge / OVERDRIVE_CHARGE_MAX) * 100);
  const activePct = Math.min(100, Math.max(0, 100 * snap.overdriveTimer / volleyDuration(blitz)));
  const odReady = odPct >= 100 && !snap.overdriveActive;

  return (
    <div className="hud-layer" aria-label="Battle heads-up display">
      <div className="hud-top-row">
        <div className="hud-left-stack">
          <div className="hud-chip" id="hud-stage-badge">
            {snap.mode === 'endless' ? `WAVE ${snap.wave}` : `STAGE ${snap.stageId}`}
            {snap.pureMode ? <span className="hud-pure-tag">PURE</span> : null}
          </div>
          <span className="hud-rank">
            {blitz ? 'Blitz' : 'Classic'}{snap.mode === 'campaign' && ` · R${snap.rank}`}
          </span>
        </div>

        <div className={`hud-threat-wrap ${isBoss ? 'is-boss' : ''}`} id="hud-threat-bar">
          {blitz && !isBoss && (
            <div className="rally-meter" aria-label={`${guardProgress} of ${GUARDS_PER_RALLY} shield guards defeated for ${RALLY_RECRUITS} reinforcements`}>
              <Emblem name="classic" size={13}/> Guards {guardProgress}/{GUARDS_PER_RALLY}
              <strong key={Math.floor(snap.guardsDefeated / GUARDS_PER_RALLY)}>+{RALLY_RECRUITS} <Emblem name="squad" size={13}/></strong>
              <i style={{transform: `scaleX(${guardProgress / GUARDS_PER_RALLY})`}}/>
            </div>
          )}
          {isBoss && <span className="hud-boss-name">{snap.boss!.name}</span>}
          <div className="hud-skull-emblem" aria-hidden="true">
            <svg viewBox="0 0 36 36" width="30" height="30">
              <path d="M8 10 C4 6, 3 2, 7 3 C9 4, 11 7, 13 9 Z" fill="#efe6cf" stroke="#2c1d13" strokeWidth="1.5" />
              <path d="M28 10 C32 6, 33 2, 29 3 C27 4, 25 7, 23 9 Z" fill="#efe6cf" stroke="#2c1d13" strokeWidth="1.5" />
              <circle cx="18" cy="18" r="10.5" fill="#f5ead4" stroke="#2c1d13" strokeWidth="1.8" />
              <circle cx="14" cy="17" r="2.6" fill="#2b1710" />
              <circle cx="22" cy="17" r="2.6" fill="#2b1710" />
              <polygon points="18,19.5 16.2,23 19.8,23" fill="#2b1710" />
              <rect x="13" y="25" width="10" height="4.5" rx="1.2" fill="#f5ead4" stroke="#2c1d13" strokeWidth="1.5" />
            </svg>
          </div>
          <div className="hud-bar-track" role="meter"
            aria-label={isBoss ? 'Boss health' : 'Enemies remaining'}
            aria-valuemin={0} aria-valuemax={barMax} aria-valuenow={barCurrent}>
            <div className="hud-bar-fill" style={{ transform: `scaleX(${barPct/100})` }} />
            {isBoss && [65, 32].map(percent => (
              <span key={percent} aria-hidden="true" className="hud-phase-notch" style={{ left: `${percent}%` }} />
            ))}
            <span className="hud-bar-label">{barCurrent}</span>
          </div>
        </div>

        <div className="hud-right-actions">
          <button
            id="btn-mute-toggle"
            type="button"
            className="hud-icon-btn"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {muted ? (
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                <path d="M18.8 5.2a9.5 9.5 0 0 1 0 13.6" />
              </svg>
            )}
          </button>
          <button
            id="btn-pause"
            type="button"
            className="hud-icon-btn"
            onClick={onPause}
            aria-label="Pause battle"
            title="Pause (Esc)"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
          </button>
        </div>
      </div>

      <div className="hud-bottom-bar">
        <div className="squad-strip">
          {snap.shieldActive && <div className="hud-status-banner" id="hud-overdrive-banner">
            {snap.overdriveActive ? `2× FIRE + SHIELD · ${snap.overdriveTimer.toFixed(1)}s` : 'SHIELD ACTIVE'}
          </div>}
          <div className="hud-sub-stats">
            <span className="hud-squad-pill" aria-label={`${snap.soldiers} soldiers`}>
              <Emblem name="squad" size={18}/>{snap.soldiers}
            </span>
            <span className="hud-kills" aria-label={`${snap.kills} enemies defeated`}><Emblem name="swords" size={18}/>{snap.kills}</span>
          </div>
          <div className="hud-weapon-pill" key={snap.weaponTier} title={snap.weaponName}>
            <Emblem name="ammo" size={15}/>{WEAPON_SPECS[snap.weaponTier].shortName}
            <span className="weapon-rating" aria-label={`Tier ${snap.weaponTier}`}>
              {[1,2,3,4,5,6].map(k=><i key={k} className={k <= snap.weaponTier ? 'lit' : ''}/>)}
            </span>
          </div>
          {blitz && snap.soldiers > MAX_BLITZ_SOLDIERS && (
            <div className="reserve-count">{snap.soldiers - MAX_BLITZ_SOLDIERS} in reserve</div>
          )}
        </div>
        <button
          id="btn-overdrive"
          type="button"
          className={`overdrive-btn ${odReady ? 'is-ready' : ''} ${snap.overdriveActive ? 'is-active' : ''}`}
          onClick={onOverdrive}
          disabled={!odReady}
          aria-label={snap.overdriveActive ? 'Volley active' : odReady ? 'Activate Volley for double fire and a shield' : `Volley charging ${Math.floor(odPct)} percent`}
          style={{ '--od-pct': `${odPct}%`, '--active-pct': `${activePct}%` } as React.CSSProperties}
        >
          <span className="overdrive-inner">
            <Emblem name="blitz" size={16}/>
            <span className="overdrive-label">{snap.overdriveActive ? 'MAX' : odReady ? 'FIRE!' : `${Math.floor(odPct)}%`}</span>
            <span className="overdrive-sub">VOLLEY</span>
          </span>
        </button>
        {odReady && snap.volleys === 0 && (
          <span className="volley-hint">2× fire + shield</span>
        )}
      </div>
    </div>
  );
}

import { MAX_BLITZ_SOLDIERS, OVERDRIVE_CHARGE_MAX, type SimSnapshot } from '../sim/types';
import { getStageById } from '../data/stages';
import { Emblem } from './BattleIcons';

function fieldOrder(snap: SimSnapshot, blitz: boolean) {
  if (snap.status === 'victory') return '';
  if (snap.status === 'playing' && blitz && snap.soldiers > MAX_BLITZ_SOLDIERS)
    return 'Reserves add firepower and fill gaps in your ranks. They count toward your total.';
  if (snap.volleys === 0 && snap.overdriveCharge >= OVERDRIVE_CHARGE_MAX)
    return 'When Volley is ready, tap FIRE! to shield your troops and double their fire rate.'
  if (snap.boss) return 'Wait for the boss to mark a lane, then move clear and fire back.';
  if (blitz && snap.weaponTier === 4)
    return 'Sweep the front line. If the crowd blocks your shots, steer into a weapon crate to claim it.';
  if (snap.mode === 'campaign' && snap.stageId >= 19) return getStageById(snap.stageId).subtitle;
  return 'Guns fire automatically. Hold your aim on a red gate to turn it blue.';
}

export function ArmyReport({ snap, blitz }: { snap: SimSnapshot; blitz: boolean }) {
  const order = fieldOrder(snap, blitz);
  const lost = snap.startingSoldiers + snap.recruited - snap.soldiers;
  return (
    <section className="army-report" aria-label="Army report">
      <div className="army-totals">
        <span><strong><Emblem name="squad" size={16}/>{snap.peakSoldiers}</strong>Peak army</span>
        <span><strong>+{snap.recruited}</strong>Recruited</span>
        <span><strong>{lost}</strong>Lost</span>
        <span><strong>{snap.volleys}</strong>Volleys</span>
      </div>
      {order && <p>{order}</p>}
    </section>
  );
}

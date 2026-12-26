import { describe, expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../src/data/stages';
import { createDefaultArmoryState } from '../src/sim/armory';
import { isPointInBossZone } from '../src/sim/bosses';
import { GameSim } from '../src/sim/engine';
import { getActiveDivider } from '../src/sim/formation';
import { FIXED_DT, PLAYER_Z, ROAD_HALF_WIDTH } from '../src/sim/types';

function pickSmartX(sim: GameSim): number {
  const divider = getActiveDivider(sim.dividers, PLAYER_Z);
  const minX = divider ? (sim.playerX < divider.x ? -ROAD_HALF_WIDTH + 0.8 : divider.x + 0.9) : -ROAD_HALF_WIDTH + 0.8;
  const maxX = divider ? (sim.playerX < divider.x ? divider.x - 0.9 : ROAD_HALF_WIDTH - 0.8) : ROAD_HALF_WIDTH - 0.8;

  const isSafe = (cx: number): boolean => {
    for (const h of sim.hazards) {
      const dx = cx - h.x;
      const dz = PLAYER_Z - h.z;
      if (dx * dx + dz * dz < (h.radius + 0.9) ** 2) return false;
    }
    if (sim.boss && sim.boss.state === 'telegraph') {
      for (const z of sim.boss.lockedZones) {
        if (isPointInBossZone(cx, PLAYER_Z, z, 0.75)) return false;
      }
    }
    // Avoid smashing into very high-HP barrels close by
    for (const b of sim.barrels) {
      if (b.z > PLAYER_Z - 3.6 && b.z < PLAYER_Z + 1.0 && b.hp > 6 && Math.abs(cx - b.x) < b.radius + 0.6) {
        return false;
      }
    }
    return true;
  };

  let bestX = Math.max(minX, Math.min(maxX, sim.playerX));
  let bestScore = -1e9;

  for (let cx = minX; cx <= maxX + 0.01; cx += 0.35) {
    let score = isSafe(cx) ? 0 : -5000;

    // Prefer beneficial math gates approaching soon
    for (const g of sim.gates) {
      if (g.z < PLAYER_Z - 18 || g.z > PLAYER_Z + 0.8) continue;
      if (g.x < minX - 0.5 || g.x > maxX + 0.5) continue;
      const closeness = 1 / Math.max(1.2, PLAYER_Z - g.z + 1.5);
      const distX = Math.abs(cx - g.x);
      const inside = distX < g.width * 0.45;
      if (g.op === 'mul') {
        score += (inside ? 1200 : -20 * distX) * closeness;
      } else if (g.op === 'div') {
        if (inside) score -= 2400 * closeness;
      } else if (g.op === 'add' && g.value >= 0) {
        score += (inside ? 450 + g.value * 12 : -8 * distX) * closeness;
      } else if (g.op === 'stat') {
        score += (inside ? 600 : -10 * distX) * closeness;
      } else if (g.op === 'add' && g.value < 0 && g.shootable) {
        // Shoot early if approaching, dodge if still deeply negative right before contact
        if (g.z < PLAYER_Z - 4.5 && g.value > -35) {
          score += Math.max(0, 220 - distX * 65) * closeness;
        } else if (g.z >= PLAYER_Z - 4.5 && inside) {
          score -= 1800 * closeness;
        }
      }
    }

    // Prioritize weapon / hero / explosive / soldier barrels ahead
    for (const b of sim.barrels) {
      if (b.z > PLAYER_Z - 1.5 || b.z < -30) continue;
      const closeness = 1 / Math.max(2, PLAYER_Z - b.z);
      const distX = Math.abs(cx - b.x);
      const weight =
        b.reward.kind === 'weapon' && b.reward.tier > sim.weaponTier
          ? 900
          : b.reward.kind === 'hero'
            ? 850
            : b.reward.kind === 'explosive'
              ? 420
              : b.reward.kind === 'fireRate'
                ? 520
                : 340;
      score += Math.max(0, weight - distX * 150) * closeness;
    }

    // Target boss when active and safe
    if (sim.boss && sim.boss.hp > 0) {
      score += Math.max(0, 480 - Math.abs(cx - sim.boss.x) * 110);
    }

    // Clear oncoming enemies threatening the frontline
    for (const e of sim.enemies) {
      if (e.dead) continue;
      if (e.kind === 'neutral') {
        if (e.z > PLAYER_Z - 16) {
          score += Math.max(0, 200 - Math.abs(cx - e.x) * 70);
        }
        continue;
      }
      if (e.z > -18 && e.z < PLAYER_Z + 0.2) {
        const threat = 1 / Math.max(0.9, PLAYER_Z - e.z + 0.5);
        score += Math.max(0, 140 - Math.abs(cx - e.x) * 45) * threat;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestX = cx;
    }
  }

  return bestX;
}

describe('Campaign stage solvability (Pure Mode, 0 Armory upgrades)', () => {
  const armory = createDefaultArmoryState();

  for (const stage of CAMPAIGN_STAGES) {
    it(`Stage ${stage.id}: ${stage.name} is winnable with 0 Armory upgrades`, () => {
      const sim = new GameSim();
      sim.startCampaignStage(stage, armory, true);
      const maxTicks = 60 * 110;
      for (let t = 0; t < maxTicks && sim.status === 'playing'; t++) {
        sim.setTargetX(pickSmartX(sim));
        sim.step(FIXED_DT);
        if (sim.overdriveCharge >= 100 && (sim.boss || sim.enemies.length >= 8)) {
          sim.triggerOverdrive();
        }
      }
      if (sim.status !== 'victory') {
        console.log(
          `FAILED Stage ${stage.id} (${stage.name}): status=${sim.status}, t=${sim.time.toFixed(1)}, soldiers=${sim.soldiers}, weapon=T${sim.weaponTier}, bossHp=${sim.boss ? Math.round(sim.boss.hp) : 'none'}/${stage.boss.hp}`,
        );
      }
      expect(sim.status).toBe('victory');
    });
  }
});

describe('Endless Gauntlet', () => {
  it('progresses into perk card draft and resumes next wave cleanly', () => {
    const sim = new GameSim();
    const armory = createDefaultArmoryState();
    sim.startEndless(armory);
    let sawDraft = false;

    for (let t = 0; t < 60 * 95; t++) {
      if (sim.status === 'card_draft') {
        sawDraft = true;
        expect(sim.draftOptions.length).toBe(3);
        sim.pickEndlessPerk(sim.draftOptions[0].id);
        expect(sim.status).toBe('playing');
        expect(sim.wave).toBeGreaterThanOrEqual(2);
        break;
      }
      if (sim.status !== 'playing') break;
      sim.setTargetX(pickSmartX(sim));
      sim.step(FIXED_DT);
      if (sim.overdriveCharge >= 100) sim.triggerOverdrive();
    }

    expect(Number.isNaN(sim.playerX)).toBe(false);
    expect(Number.isNaN(sim.soldiers)).toBe(false);
    expect(sawDraft).toBe(true);
  });
});

import {
  MAX_RENDERED_SOLDIERS,
  PLAYER_Z,
  ROAD_HALF_WIDTH,
  type DividerEntity,
} from './types';

export interface FormationSlot {
  ox: number;
  oz: number;
  tier: 0 | 1 | 2;
}

export function computeSquadWidth(count: number, maxAllowedWidth = 6.2): number {
  const clamped = Math.max(1, Math.min(count, 64));
  return Math.min(maxAllowedWidth, 0.7 + 0.34 * Math.sqrt(clamped));
}

export function getActiveDivider(dividers: DividerEntity[], z = PLAYER_Z): DividerEntity | null {
  for (let i = 0; i < dividers.length; i++) {
    const d = dividers[i];
    if (d.zStart <= z + 1.2 && d.zEnd >= z - 1.2) {
      return d;
    }
  }
  return null;
}

export function clampPlayerX(
  desiredX: number,
  currentX: number,
  squadWidth: number,
  activeDivider: DividerEntity | null,
): { x: number; effectiveWidth: number } {
  if (!activeDivider) {
    const effectiveWidth = Math.min(squadWidth, ROAD_HALF_WIDTH * 2 - 0.5);
    const half = effectiveWidth * 0.5;
    const x = Math.max(-ROAD_HALF_WIDTH + half, Math.min(ROAD_HALF_WIDTH - half, desiredX));
    return { x, effectiveWidth };
  }

  // Commit to whichever side of the stone median the squad center is already on.
  const onLeft = currentX < activeDivider.x;
  const laneMin = onLeft ? -ROAD_HALF_WIDTH : activeDivider.x + activeDivider.halfWidth;
  const laneMax = onLeft ? activeDivider.x - activeDivider.halfWidth : ROAD_HALF_WIDTH;
  const laneSpan = Math.max(1.0, laneMax - laneMin - 0.3);
  const effectiveWidth = Math.min(squadWidth, laneSpan);
  const half = effectiveWidth * 0.5;
  const x = Math.max(laneMin + half + 0.15, Math.min(laneMax - half - 0.15, desiredX));
  return { x, effectiveWidth };
}

export function computeFormationOffsets(count: number, squadWidth: number): FormationSlot[] {
  const n = Math.max(0, Math.floor(count));
  if (n === 0) return [];
  const renderCount = Math.min(n, MAX_RENDERED_SOLDIERS);
  const slots: FormationSlot[] = [];

  if (n === 1) {
    return [{ ox: 0, oz: 0, tier: 0 }];
  }

  // Pick crisp tight rows matching classic Total Battle squad layout
  let cols: number;
  if (renderCount <= 3) cols = renderCount;
  else if (renderCount <= 10) cols = Math.min(5, Math.ceil(renderCount / 2));
  else if (renderCount <= 24) cols = Math.min(6, Math.ceil(Math.sqrt(renderCount * 1.4)));
  else cols = Math.min(8, Math.ceil(Math.sqrt(renderCount * 1.5)));

  const rows = Math.ceil(renderCount / cols);
  const usableW = Math.max(0.6, squadWidth - 0.55);
  const spacingX = cols > 1 ? Math.min(0.92, usableW / (cols - 1)) : 0;
  const spacingZ = Math.min(0.84, 3.0 / Math.max(1, rows - 1));

  // Promote elite ranks visually when logical count exceeds visual cap
  const eliteRatio = n > MAX_RENDERED_SOLDIERS ? (n - MAX_RENDERED_SOLDIERS) / 60 : 0;
  const eliteGoldCount = Math.min(renderCount, Math.floor(eliteRatio * renderCount * 0.45));
  const eliteSilverCount = Math.min(
    renderCount - eliteGoldCount,
    n > MAX_RENDERED_SOLDIERS ? Math.floor(Math.min(1, eliteRatio + 0.25) * renderCount * 0.55) : 0,
  );

  let idx = 0;
  for (let r = 0; r < rows; r++) {
    const inRow = r === rows - 1 ? renderCount - idx : cols;
    const rowStagger = rows > 2 && r % 2 === 1 && inRow < cols ? spacingX * 0.2 : 0;
    const rowWidth = (inRow - 1) * spacingX;
    for (let c = 0; c < inRow; c++) {
      const ox = -rowWidth * 0.5 + c * spacingX + rowStagger;
      const oz = (r - (rows - 1) * 0.45) * spacingZ;
      let tier: 0 | 1 | 2 = 0;
      if (idx < eliteGoldCount) tier = 2;
      else if (idx < eliteGoldCount + eliteSilverCount) tier = 1;
      slots.push({ ox, oz, tier });
      idx++;
    }
  }
  return slots;
}

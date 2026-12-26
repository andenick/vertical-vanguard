import { describe, expect, it } from 'vitest';
import { campaignPalette } from '../src/data/biomes';
import { countryRow } from '../src/render/countryside';
import { BiomePropManager } from '../src/render/biomeProps';
import { AdaptiveQuality } from '../src/render/performance';

function frames(q: AdaptiveQuality, n: number, fps: number, active = true) {
  let changes = 0;
  for (let i = 0; i < n; i++) if (q.sample(1 / fps, active)) changes++;
  return changes;
}

describe('Mobile rendering budget', () => {
  it('drops shadows and resolution in steps without shrinking below one pixel per CSS unit', () => {
    const q = new AdaptiveQuality(true, 3);
    expect(q.pixelRatio).toBe(1.5);
    expect(q.shadows).toBe(true);
    expect(frames(q, 20, 30)).toBe(0);
    expect(frames(q, 20, 30)).toBe(1);
    expect(q.shadows).toBe(false);
    expect(q.pixelRatio).toBe(1.25);
    expect(frames(q, 40, 30)).toBe(0);
    expect(frames(q, 400, 30)).toBe(1);
    expect(q.pixelRatio).toBe(1);
    expect(frames(q, 20, 8)).toBe(0);
  });

  it('does not resize on one hitch, an inactive frame or a background tab gap', () => {
    const q = new AdaptiveQuality(true, 2);
    for (const gap of [0, 5, NaN, Infinity]) {
      expect(frames(q, 20, 24)).toBe(0);
      expect(q.sample(gap, true)).toBe(false);
    }
    expect(frames(q, 400, 30, false)).toBe(0);
    for (let i = 0; i < 20; i++) {
      expect(q.sample(.2, true)).toBe(false);
      expect(frames(q, 60, 60)).toBe(0);
    }
    expect(q.shadows).toBe(true);
  });

  it('requires sustained headroom and stays stable near the switching thresholds', () => {
    const q = new AdaptiveQuality(true, 2);
    expect(frames(q, 200, 20)).toBe(2);
    expect(frames(q, 500, 48)).toBe(0);
    expect(frames(q, 340, 60)).toBe(0);
    expect(frames(q, 200, 60)).toBe(1);
    expect(q.shadows).toBe(false);
    expect(frames(q, 600, 60)).toBe(1);
    expect(q.shadows).toBe(true);
    expect(q.pixelRatio).toBe(1.5);
  });

  it('avoids redundant levels at 1x and leaves desktop policy intact', () => {
    const q = new AdaptiveQuality(true, 1);
    expect(frames(q, 800, 20)).toBe(1);
    expect(q.pixelRatio).toBe(1);
    const desktop = new AdaptiveQuality(false, 3);
    expect(frames(desktop, 800, 20)).toBe(0);
    expect(desktop.pixelRatio).toBe(2);
    expect(desktop.shadows).toBe(true);
  });
});

describe('Scenery geometry budgets', () => {
  it.each([
    ['town', 1],
    ['forest', 7],
    ['forest', 90],
  ] as const)('bakes complete %s scenery (stage %i) with bounded indexed geometry', (id, stage) => {
    const palette = campaignPalette(id, stage);
    let vertices = 0;
    let triangles = 0;
    for (let row = 0; row < 12; row++) {
      const {geometry, coreCount} = countryRow(palette, row);
      const count = geometry.attributes.position.count;
      vertices += count;
      triangles += geometry.index!.count / 3;
      expect(geometry.attributes.color.count).toBe(count);
      expect(geometry.index!.array.every(i => i < count)).toBe(true);
      expect(geometry.boundingSphere!.radius).toBeGreaterThan(10);
      expect(coreCount % 3).toBe(0);
      expect(coreCount).toBeGreaterThan(0);
      expect(coreCount).toBeLessThan(geometry.index!.count);
      geometry.dispose();
    }
    // Count both sides and the entire horizon, even on narrow screens.
    expect(vertices).toBeLessThan(30000);
    expect(triangles).toBeLessThan(40000);
  });

  it('recycles a fixed set of bridge rows and retires them on a biome change', () => {
    const scenery = new BiomePropManager();
    scenery.build(campaignPalette('bridge', 13));
    const rows = [...scenery.group.children];
    // One draw per row plus water, foam and two parapets.
    expect(rows).toHaveLength(16);
    scenery.update(78_000, 360, .48);
    expect(scenery.group.children.every((obj, i) => obj === rows[i])).toBe(true);
    scenery.build(campaignPalette('bridge', 105));
    expect(rows.every(obj => obj.parent === null)).toBe(true);
    scenery.dispose();
    expect(scenery.group.children).toHaveLength(0);
  });
});

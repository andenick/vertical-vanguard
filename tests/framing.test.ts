import { expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { battleFov, squadBadgeX } from '../src/render/framing';
import { PLAYER_Z, ROAD_HALF_WIDTH } from '../src/sim/types';

it.each([[320, 812], [360, 800], [390, 844], [414, 896], [450, 800], [768, 1024]])(
  'keeps both curbs and the full badge inside %i by %i during play', (width, height) => {
    const aspect = width / height;
    const camera = new PerspectiveCamera(battleFov(aspect), aspect, 0.1, 140);
    for (const x of [-4.5, 0, 4.5]) for (const pull of [0, 1.8])
      for (const dx of [-0.3, 0.3]) for (const dy of [-0.24, 0.24]) {
        camera.position.set(x * .08 + dx, 17.8 + pull * .55 + dy, 16.4 + pull);
        camera.lookAt(x * .08 * .35, .2, -5.6 - pull * .6);
        camera.updateMatrixWorld();
        const badge = new Vector3(squadBadgeX(x), 2.25, PLAYER_Z + .2)
          .applyMatrix4(camera.matrixWorldInverse);
        for (const sign of [-1, 1]) {
          const curb = new Vector3(sign * ROAD_HALF_WIDTH, 0, PLAYER_Z).project(camera);
          expect(Math.abs(curb.x)).toBeLessThan(1);
          const edge = badge.clone().add(new Vector3(sign * .75, 0, 0))
            .applyMatrix4(camera.projectionMatrix);
          expect(Math.abs(edge.x)).toBeLessThan(1 - 16 / width);
        }
      }
  }
);

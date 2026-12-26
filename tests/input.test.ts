import { afterEach, expect, it, vi } from 'vitest';
import { InputController } from '../src/input/controller';

function setup() {
  const target = new EventTarget();
  vi.stubGlobal('window', target);
  const onMoveX = vi.fn();
  const onPause = vi.fn();
  const controller = new InputController(new EventTarget() as HTMLElement, () => 0, {
    onMoveX, onPause, onUnlockAudio: vi.fn(), onOverdrive: vi.fn(),
  });
  controller.setActive(true);
  const press = (key: string, repeat = false) =>
    target.dispatchEvent(Object.assign(new Event('keydown', { cancelable: true }), {key, repeat}));
  return { target, controller, onMoveX, onPause, press };
}

afterEach(() => vi.unstubAllGlobals());

it('consumes Escape once when pausing and allows native dialog dismissal while paused', () => {
  const { controller, onPause, press } = setup();
  expect(press('Escape')).toBe(false);
  press('Escape', true);
  expect(onPause).toHaveBeenCalledTimes(1);
  controller.setActive(false);
  expect(press('Escape')).toBe(true);
  controller.dispose();
});

it('stops steering when focus leaves the game before keyup', () => {
  const { controller, onMoveX, target, press } = setup();
  press('ArrowRight');
  controller.updateKeyboard(0.1, 0);
  expect(onMoveX).toHaveBeenCalledWith(1.35);
  target.dispatchEvent(new Event('blur'));
  controller.updateKeyboard(0.1, 0);
  expect(onMoveX).toHaveBeenCalledTimes(1);
  controller.dispose();
});

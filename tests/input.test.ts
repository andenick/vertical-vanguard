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

it.each([
  [390, 844, 110],
  [844, 390, 369],
  [450, 800, 127],
])('follows the left lane at %i by %i and keeps the first thumb in control', (width, height, lane) => {
  const target = new EventTarget();
  vi.stubGlobal('window', target);
  const el = Object.assign(new EventTarget(), {
    closest: () => null,
    getBoundingClientRect: () => ({ left: 17, width, height }),
  });
  const onMoveX = vi.fn();
  const input = new InputController(el as unknown as HTMLElement, () => 0, {
    onMoveX, onPause: vi.fn(), onUnlockAudio: vi.fn(), onOverdrive: vi.fn(),
  });
  input.setActive(true);
  input.setMode('direct');
  const touch = (pointerId: number, x: number, name = 'pointerdown') =>
    Object.assign(new Event(name), { pointerId, clientX: x + 17 });
  el.dispatchEvent(touch(1, lane));
  expect(onMoveX.mock.calls[0][0]).toBeCloseTo(-2.5, 1);
  el.dispatchEvent(touch(2, width));
  target.dispatchEvent(touch(2, width, 'pointerup'));
  target.dispatchEvent(touch(1, width - lane, 'pointermove'));
  expect(onMoveX).toHaveBeenCalledTimes(2);
  expect(onMoveX.mock.calls[1][0]).toBeCloseTo(2.5, 1);
  target.dispatchEvent(touch(1, lane, 'pointercancel'));
  input.setMode('drag');
  el.dispatchEvent(touch(3, width / 2));
  target.dispatchEvent(touch(3, lane, 'pointermove'));
  expect(onMoveX.mock.calls[2][0]).toBeCloseTo(-2.34, 1);
  input.dispose();
});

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

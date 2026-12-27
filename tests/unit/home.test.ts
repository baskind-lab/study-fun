// @vitest-environment happy-dom
/** What the home screen is built of: every door has its picture, a room of its own, and the fire is one round without a gap. */
import { expect, it, vi } from 'vitest';

await import('./quiet-app.ts');
const { DOORS, POP, doorPic } = await import('../../src/cabin/home-doors.ts');
const { enterRoom, goOut, roomBehind, roomPic } = await import('../../src/cabin/rooms.ts');
const { SUBJECTS } = await import('../../src/content/subjects.ts');
const { burn } = await import('../../src/cabin/fire.ts');

it('every door has a picture, a room of its own and things that jump out', () => {
  expect(new Set(DOORS.map(doorPic)).size).toBe(DOORS.length);
  expect(new Set(DOORS.map(roomBehind)).size).toBe(DOORS.length);
  for (const id of DOORS) expect(doorPic(id), id).toBeTruthy();

  for (const id of DOORS) expect(POP[id]?.length, id).toBeGreaterThan(5);
});
it('every subject has a room, and a part of a subject shares its room', () => {
  for (const { id } of SUBJECTS) expect(roomPic(id), id).toBeTruthy();
  for (const part of ['fin', 'logic', 'time']) expect(roomPic(part)).toBe(roomPic('math'));
});
it('a room stays until the child is back in the cabin', () => {
  const { classList, style } = document.documentElement;
  enterRoom('sci');
  expect(classList.contains('inroom')).toBe(true);
  expect(style.getPropertyValue('--behind')).toBe(roomBehind('sci'));
  goOut('river.webp', 'url(blur)');
  expect([classList.contains('inroom'), classList.contains('outdoors')]).toEqual([false, true]);
  expect(style.getPropertyValue('--behind')).toBe('url(river.webp), url(blur)');
  enterRoom();
  expect([classList.contains('inroom'), classList.contains('outdoors')]).toEqual([false, false]);
});
it('the fire burns in every one of its pictures, and none is much brighter than another', () => {
  const drawn: number[] = [];
  const pen = {
    createRadialGradient: () => ({ addColorStop() {} }),
    translate: (_: number, y: number) => drawn.push(y),
    save() {},
    restore() {},
    beginPath() {},
    rect() {},
    clip() {},
    ellipse() {},
    fill() {},
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen as never);
  const [stove, later] = [document.createElement('div'), document.createElement('div')];
  burn(stove);
  expect(drawn, 'the home screen does not wait for it').toEqual([]);
  vi.advanceTimersByTime(100);
  const canvas = stove.querySelector('canvas')!,
    tall = canvas.height / 32,
    counts = Array.from({ length: 32 }, (_, i) => drawn.filter((y) => y === i * tall).length);
  expect(Math.min(...counts)).toBeGreaterThan(60);
  expect(Math.max(...counts)).toBeLessThan(2 * Math.min(...counts));
  burn(later);
  expect(later.firstChild, 'the same fire, back at home').toBe(canvas);
});
it('a scroll that hides the address bar lays nothing out again; turning the phone does', async () => {
  const { onNewWidth } = await import('../../src/util.ts'),
    work = vi.fn<() => void>();
  onNewWidth(work);
  vi.stubGlobal('innerHeight', innerHeight + 56);
  dispatchEvent(new Event('resize'));
  expect(work).not.toHaveBeenCalled();
  vi.stubGlobal('innerWidth', innerWidth + 300);
  dispatchEvent(new Event('resize'));
  expect(work).toHaveBeenCalledOnce();
  vi.unstubAllGlobals();
});

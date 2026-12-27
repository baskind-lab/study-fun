// The sounds of the world outside: they play there, stop when it is left, and go off and on with the switch in the menu.
import { expect, test } from './site.mjs';

const playing = (page) => page.evaluate(() => globalThis.loops.size);
test.beforeEach(({ page }) =>
  page.addInitScript(() => {
    const loops = (globalThis.loops = new Set()),
      { start, stop } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function (...when) {
      if (this.loop) loops.add(this);
      start.apply(this, when);
    };
    AudioScheduledSourceNode.prototype.stop = function (...when) {
      loops.delete(this);
      stop.apply(this, when);
    };
    const { setTargetAtTime } = AudioParam.prototype;
    AudioParam.prototype.setTargetAtTime = function (to, ...how) {
      globalThis.volumes = [...(globalThis.volumes ?? []), to];
      return setTargetAtTime.call(this, to, ...how);
    };
  }),
);

test('nature is heard outside, and not in the cabin', async ({ site }) => {
  const { page } = site;
  await site.go('outside');
  await expect.poll(() => playing(page)).toBeGreaterThan(0);
  await site.go('');
  await expect.poll(() => playing(page)).toBe(0);
  await site.go('journey');
  await expect.poll(() => playing(page)).toBeGreaterThan(0);
});
test('the switch in the menu turns it off and on', async ({ site }) => {
  const { page } = site,
    toggle = async () => {
      await page.click('[popovertarget="menu"]');
      await page.click('[data-mute]');
    };
  await toggle();
  await page.keyboard.press('Escape');
  await site.go('outside', 500);
  expect(await playing(page)).toBe(0);
  await toggle();
  await expect.poll(() => playing(page)).toBeGreaterThan(0);
  await page.click('[data-mute]');
  await expect.poll(() => page.evaluate(() => globalThis.volumes.at(-1))).toBe(0);
});

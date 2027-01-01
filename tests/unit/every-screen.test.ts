// @vitest-environment happy-dom
/** What works on every screen: the ripple of a tap, the flag for mistakes, the pictures' fonts, new versions, and accessibility. */
import { screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const fonts: { name: string; range: string }[] = [];
vi.stubGlobal(
  'FontFace',
  // a function can be called with "new" as well
  function (_: string, url: string, { unicodeRange }: { unicodeRange: string }) {
    fonts.push({ name: url.match(/pics\/(.+)\.woff2/)![1]!, range: unicodeRange });
  },
);
Object.defineProperty(document, 'fonts', { value: { add() {}, addEventListener() {}, ready: Promise.resolve() } });

await import('./quiet-app.ts');
const { button, goBy, pass, render, seen, tidy, user } = await import('./pressing.ts');
const { newPlayer } = await import('./player.ts');
const { S } = await import('../../src/core.ts');
const { show } = await import('../../src/ui/screen.ts');
const { default: VisitCount } = await import('../../src/ui/VisitCount.svelte');
const { default: Accessibility } = await import('../../src/ui/Accessibility.svelte');
const { default: ReportedMistakes } = await import('../../src/ui/ReportedMistakes.svelte');
const feedback = await import('../../src/feedback.ts');
await import('../../src/cabin/pictures.ts');
await import('../../src/device/haptics.ts');
await import('../../src/a11y.ts');

beforeEach(() => {
  newPlayer();
  S.a11y = {};
  S.mute = false as never;
  localStorage.removeItem('reports');
});
afterEach(() => {
  tidy();
  document.querySelectorAll('dialog, .probe').forEach((d) => d.remove());
  vi.restoreAllMocks();
});
/** Something of the page's own, beside the screen. */
function put(html: string) {
  const box = document.createElement('div');
  box.className = 'probe';
  box.innerHTML = html;
  document.body.append(box);
  return box.firstElementChild as HTMLElement;
}

describe('a tap', () => {
  const vibrate = vi.fn();
  const press = (el: Element) => el.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 5 }));
  beforeEach(() => {
    vibrate.mockClear();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
  });
  it('shivers and spreads from the finger, and leaves nothing behind', async () => {
    const b = put('<button><b>כן</b></button>');
    press(b.firstElementChild!);
    expect(vibrate).toHaveBeenCalledExactlyOnceWith(8);
    expect(b.querySelectorAll('.ink')).toHaveLength(1);
    await pass(650);
    expect(b.querySelector('.inkwrap')).toBeNull();
  });
  it('is quiet on what cannot be pressed, without sound, and without movement', () => {
    press(put('<p>סתם</p>'));
    press(put('<button disabled>לא</button>'));
    expect(vibrate).not.toHaveBeenCalled();
    S.mute = true as never;
    S.a11y = { still: true };
    const b = put('<button>כן</button>');
    press(b);
    expect(vibrate).not.toHaveBeenCalled();
    expect(b.querySelector('.ink')).toBeNull();
  });
});

describe('a mistake that was found', () => {
  const report = async (hash: string, html: string, note = '') => {
    await goBy(() => (location.hash = hash));
    const app = document.querySelector('#app')!;
    app.innerHTML = html;
    feedback.reportMistake();
    if (note) await user.type(screen.getByPlaceholderText(/מה לא נכון/), note);
  };
  const send = () => user.click(screen.getByRole('button', { name: /שליחה/ }));
  it('in a game: the question goes with it, without the top bar', async () => {
    await report('game', '<h1>חיבור</h1><div class="top">נועם</div><div id="qp">כמה  זה? <b>2 + 2</b></div>', 'זה 4');
    await user.click(screen.getByLabelText(/שגיאת כתיב/));
    await send();
    expect(feedback.loadReports()).toMatchObject([
      { at: '#game', where: 'חיבור', kind: '✏️ שגיאת כתיב או ניקוד', note: 'זה 4', seen: 'כמה זה? 2 + 2' },
    ]);
  });
  it('elsewhere: nothing that was on the screen, which may tell who the child is', async () => {
    await report('report', '<h1 class="ttl">דוח</h1><p>נועם, 80%</p>');
    await send();
    expect(feedback.loadReports()).toMatchObject([{ where: 'דוח', seen: '', note: '' }]);
  });
  it('is not kept when it is given up', async () => {
    await report('shop', '<h1 class="ttl">החנות</h1>');
    await user.click(screen.getByRole('button', { name: 'ביטול' }));
    expect(feedback.loadReports()).toEqual([]);
    expect(document.querySelector('dialog')).toBeNull();
  });
  it('only the last fifty are kept', async () => {
    const old = Array.from({ length: 50 }, (_, t) => ({ t, at: '#shop', where: 'x', kind: 'k', note: '', seen: '' }));
    localStorage.setItem('reports', JSON.stringify(old));
    await report('daily', '<h1 class="ttl">המסלול</h1>');
    await send();
    const kept = feedback.loadReports();
    expect(kept).toHaveLength(50);
    expect([kept[0]!.t, kept.at(-1)!.where]).toEqual([1, 'המסלול']);
  });

  const two = [
    { t: 1, at: '#math-addsub', where: 'חיבור', kind: '❌ התשובה לא נכונה', note: 'הערה', seen: '2 + 2' },
    { t: 2, at: '#game', where: 'משחק', kind: '🤔 משהו אחר', note: '', seen: '' },
  ];
  it('a parent sees them, the newest first, with a link where there is somewhere to go', async () => {
    localStorage.setItem('reports', JSON.stringify(two));
    render(ReportedMistakes);
    expect(
      seen()
        .getAllByRole('listitem')
        .map((x) => x.querySelector('b')!.textContent),
    ).toEqual(['🤔 משהו אחר', '❌ התשובה לא נכונה']);
    expect(
      seen()
        .getAllByRole('link')
        .map((a) => a.getAttribute('href')),
    ).toEqual(['#math-addsub']);
    vi.stubGlobal('confirm', () => false);
    await user.click(button(/ניקוי/));
    expect(feedback.loadReports()).toHaveLength(2);
    vi.stubGlobal('confirm', () => true);
    await user.click(button(/ניקוי/));
    expect(feedback.loadReports()).toEqual([]);
    expect(seen().queryAllByRole('listitem')).toHaveLength(0);
  });
  it('they are sent by the phone’s own sheet, or copied to paste in a message', async () => {
    const share = vi.fn<(what: { text: string }) => Promise<void>>(async () => {}),
      copy = vi.fn<(text: string) => Promise<void>>(async () => {});
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: copy }, configurable: true });
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    await feedback.sendReports(two);
    expect(share.mock.calls[0]![0].text).toMatch(/מסך: חיבור \(#math-addsub\)\nהערה: הערה\nעל המסך: 2 \+ 2/);
    expect(copy).not.toHaveBeenCalled();
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    await feedback.sendReports(two);
    expect(copy.mock.calls[0]![0]).toBe(share.mock.calls[0]![0].text);
  });
});

it('a picture’s font is fetched when it is first written, once, and people of several parts have theirs from the start', async () => {
  expect(fonts[0]!.name).toBe('joined');
  const count = (name: string) => fonts.filter((f) => f.name === name).length;
  const name = '1f951'; // an avocado, on no screen yet
  expect(count(name)).toBe(0);
  const p = put('<p>🥑</p>');
  await pass(5);
  p.textContent = '🥑 ושוב 🥑';
  await pass(5);
  expect(count(name)).toBe(1);
  expect(fonts.find((f) => f.name === name)!.range).toBe('U+1f951');
});

describe('the accessibility settings', () => {
  const root = document.documentElement;
  it('each one is turned on and off, is kept, and all go back together', async () => {
    render(Accessibility);
    const contrast = button(/ניגודיות גבוהה/);
    await user.click(contrast);
    expect(root.classList).toContain('a-contrast');
    expect(contrast.getAttribute('aria-pressed')).toBe('true');
    expect(JSON.parse(localStorage.getItem('hmf1')!).a11y).toEqual({ contrast: true });
    await user.click(contrast);
    expect(root.classList).not.toContain('a-contrast');
    await user.click(button(/יותר זמן/));
    await user.click(button('גדול מאוד'));
    expect(S.zoom).toBe(1.3);
    await user.click(button(/איפוס/));
    expect([S.a11y, S.zoom]).toEqual([{}, 1]);
    expect(button('רגיל').getAttribute('aria-pressed')).toBe('true');
    expect(root.classList).not.toContain('a-slow');
  });
  it('a new screen names the page', async () => {
    await goBy(() => (location.hash = 'a11y'));
    show(Accessibility, {});
    await pass(50);
    expect(document.title).toBe('נגישות – לומדים עם חברים');
  });
});

it('a parent can leave this device out of the count', async () => {
  S.uncounted = false;
  render(VisitCount);
  await user.click(button(/נספר/));
  expect(S.uncounted).toBe(true);
  expect(button(/לא נספר/).getAttribute('aria-pressed')).toBe('false');
});

describe('a new version', () => {
  it('waits for the end of a game, and is looked for when the site is opened again', async () => {
    const heard: Record<string, () => void> = {},
      update = vi.fn(async () => {}),
      reload = vi.spyOn(location, 'reload').mockImplementation(() => {});
    vi.stubEnv('PROD', true);
    vi.stubGlobal('caches', { delete: async () => true });
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        controller: {},
        addEventListener: (name: string, f: () => void) => (heard[name] = f),
        register: async () => ({ update }),
      },
    });
    await goBy(() => (location.hash = 'game'));
    await import('../../src/update.ts');
    await pass(1);
    heard.controllerchange!();
    expect(reload).not.toHaveBeenCalled();
    document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
    expect(update).toHaveBeenCalledOnce();
    await pass(31 * 60_000);
    expect(update).toHaveBeenCalledTimes(2);
    await goBy(() => (location.hash = 'shop'));
    expect(reload).toHaveBeenCalledOnce();
    vi.unstubAllEnvs();
  });
});

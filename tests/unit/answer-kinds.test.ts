// @vitest-environment happy-dom
/** The ways to answer that are more than a tap: writing, weighing, saying aloud, choosing by keys; and the help after a mistake. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** What the microphone hears next. */
let heard: string[] = [];
vi.stubGlobal(
  'SpeechRecognition',
  class {
    onresult?: (e: unknown) => void;
    onend?: () => void;
    start() {
      if (heard.length) this.onresult?.({ results: [heard.map((transcript) => ({ transcript }))] });
      this.onend?.();
    }
  },
);
await import('./quiet-app.ts');
const { asked, button, children, pass, render, said, seen, tidy, user } = await import('./pressing.ts');
const { newPlayer } = await import('./player.ts');
const round = await import('../../src/round.ts');
const { stripN } = await import('../../src/content/nikud.ts');
const { default: WriteWord } = await import('../../src/ui/WriteWord.svelte');
const { default: Weigh } = await import('../../src/ui/Weigh.svelte');
const { default: SayWord } = await import('../../src/ui/SayWord.svelte');
const { default: Choices } = await import('../../src/ui/Choices.svelte');
const { default: HowToSolve } = await import('../../src/ui/HowToSolve.svelte');

const right = () => round.G!.i;
const ready = () => void (round.G!.busy = false);
beforeEach(() => {
  newPlayer();
  heard = [];
});
afterEach(tidy);

describe('writing a word', () => {
  const keys = [...'אבגדהוזחטיכלמנסעפצקרשתםןץףך'];
  const open = async (nik = false) => {
    const target = nik ? 'דָּג' : 'דג';
    const q = await asked('heb-write', 'write', { target, ans: target, nik, keys });
    const { container } = render(WriteWord, { q, children });
    return () => container.querySelector('#typed')!.textContent.replace(/\s/g, '');
  };
  it('letter by letter, with one taken back', async () => {
    const typed = await open();
    for (const k of ['ד', 'ב']) await user.click(button(k));
    await user.click(button(/מחיקה/));
    await user.click(button('ג'));
    expect(typed()).toBe('דג');
    await user.click(button(/בדיקה/));
    expect(right()).toBe(1);
  });
  it('on a real keyboard too, and Enter checks', async () => {
    const typed = await open();
    await user.keyboard('דxב{Backspace}ג');
    expect(typed()).toBe('דג');
    await user.keyboard('{Enter}');
    expect(right()).toBe(1);
  });
  it('who walks over the keys with Tab presses them with Enter, and that is not a mistake', async () => {
    const typed = await open();
    await user.keyboard('ד{Tab}');
    button('ג').focus();
    await user.keyboard('{Enter}');
    expect(typed()).toBe('דג');
    expect(round.G!.wrong).toBe(0);
    button(/בדיקה/).focus();
    await user.keyboard('{Enter}');
    expect(right()).toBe(1);
  });
  it('nothing written is not a mistake; a wrong word is, and the second time the hint is offered', async () => {
    await open();
    await user.click(button(/בדיקה/));
    expect(round.G!.wrong).toBe(0);
    await user.click(button('ג'));
    await user.click(button(/בדיקה/));
    expect(said()).toBe('נסו שוב 🙂');
    ready();
    await user.click(button(/בדיקה/));
    expect(said()).toContain('רמז');
    ready();
    await user.click(button(/רמז/));
    expect(stripN(said())).toBe('דג');
    await pass(2100);
    expect(said()).not.toContain('דג');
  });
  it('right letters with the wrong nikud are told apart, and the nikud can be wiped and put again', async () => {
    const typed = await open(true);
    for (const k of ['ד', 'ג']) await user.click(button(k));
    await user.click(button(/בדיקה/));
    expect(said()).toContain('האותיות נכונות');
    ready();
    const mark = (k: string) => document.querySelector<HTMLElement>(`.nkk[data-k="${k}"]`)!.click();
    await user.click(document.querySelector('[data-ci="0"]')!); // the mark goes to the letter that is chosen
    mark('\u05B7');
    await pass(1);
    expect(typed().normalize('NFC')).toBe('דַג'.normalize('NFC'));
    await user.click(button(/מחק ניקוד/));
    expect(typed()).toBe('דג');
    for (const k of ['\u05BC', '\u05B8']) {
      mark(k);
      await pass(1);
    }
    await user.click(button(/בדיקה/));
    expect(right()).toBe(1);
  });
  it('a word has room for fourteen letters', async () => {
    const typed = await open();
    await user.keyboard('א'.repeat(20));
    expect(typed()).toHaveLength(14);
  });
});

describe('weighing', () => {
  const open = async () => {
    const load = (v: number) => ({ v });
    const q = await asked('math-balance', 'scale', {
      weigh: { left: [load(2)], right: [load(7)], stock: [load(1), load(5), load(8)] },
    });
    const { container } = render(Weigh, { q, children });
    return () => container.querySelector('.weighed')!.textContent;
  };
  it('too light and too heavy are said, a heavy weight is a mistake only when it is put on, and level is right', async () => {
    const shown = await open();
    expect(shown()).toBe('2 < 7');
    await user.click(button('1'));
    await pass(950);
    expect(said()).toContain('קַל מִדַּי');
    expect(round.G!.wrong).toBe(0);
    await user.click(button('8'));
    expect(shown()).toBe('11 > 7');
    await pass(950);
    expect(said()).toContain('כָּבֵד מִדַּי');
    expect(round.G!.wrong).toBe(1);
    ready();
    await user.click(button('8'));
    await user.click(button('1'));
    await user.click(button('5'));
    expect(button('5').getAttribute('aria-pressed')).toBe('true');
    expect(shown()).toBe('7 = 7');
    await pass(950);
    expect(right()).toBe(1);
  });
});

describe('saying a word in English', () => {
  const open = async () => render(SayWord, { q: await asked('eng-esay', 'esay', { ans: 'cat' }), children });
  it('the right word goes on', async () => {
    await open();
    heard = ['Cat'];
    await user.click(button(/אוֹמְרִים/));
    await pass(10);
    expect(right()).toBe(1);
  });
  it('silence and another word are told apart, and after two tries the child may go on', async () => {
    await open();
    await user.click(button(/אוֹמְרִים/));
    await pass(10);
    expect(said()).toContain('לֹא שָׁמַעְתִּי');
    expect(seen().queryByRole('button', { name: /הָלְאָה/ })).toBeNull();
    ready();
    heard = ['window'];
    await user.click(button(/שׁוּב/));
    await pass(10);
    expect(said()).toContain('window');
    ready();
    await user.click(button(/הָלְאָה/));
    expect(right()).toBe(1);
  });
});

describe('choosing', () => {
  const opts = ['כלב', 'חתול', 'דג', 'סוס'].map((l) => ({ v: l, l, w: 1 as const, why: `זה ${l}` }));
  const open = async (talk?: string) => {
    const q = await asked('heb-letters', 'read', { opts, ans: 'דג', talk });
    render(Choices, { q, children });
  };
  it('a wrong answer says why, and the keys 1–4 answer', async () => {
    await open();
    await user.click(button('כלב'));
    expect(said()).toBe('זה כלב');
    expect(button('כלב').classList).toContain('no');
    ready();
    await user.keyboard('9');
    expect(round.G!.wrong).toBe(1);
    await user.keyboard('3');
    expect(button('דג').classList).toContain('ok');
    expect(right()).toBe(1);
  });
  it('by voice: what was said is chosen, and what is on no button is asked again', async () => {
    await open('he');
    heard = ['פיל'];
    await user.click(button(/אומרים בקול/));
    await pass(10);
    expect(said()).toContain('לא שמעתי טוב');
    heard = ['דָּג'];
    await user.click(button(/אומרים בקול/));
    await pass(10);
    expect(right()).toBe(1);
  });
});

it('how to solve: a step at a tap, to the last one', async () => {
  const q = await asked('math-addsub', 'carry', {}, 8);
  const { container } = render(HowToSolve, { q });
  expect(container.querySelectorAll('li')).toHaveLength(0);
  let steps = 0;
  while (container.querySelector('#how')) {
    await user.click(container.querySelector('#how')!);
    expect(container.querySelectorAll('li')).toHaveLength(++steps);
  }
  expect(steps).toBeGreaterThan(1);
  expect(container.querySelector('li:last-of-type')!.textContent).toContain(String(q.ans));
});

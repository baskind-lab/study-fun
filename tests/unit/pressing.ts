/** Parts of the screens, each alone, pressed as a child presses them: found by what is seen or read aloud (Testing Library). */
import { cleanup, render as mount, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { createRawSnippet } from 'svelte';
import { vi } from 'vitest';
import * as round from '../../src/round.ts';
import { SUB } from '../../src/content/subjects.ts';
import { ask } from '../../src/content/games.ts';
import { loadContent } from '../../src/content/knowledge.ts';
import { show } from '../../src/ui/screen.ts';
import VisitCount from '../../src/ui/VisitCount.svelte';
import type { Question } from '../../src/types.ts';

await loadContent();
export const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
export const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
/** Does what leads to another screen, and waits until its address has arrived (the event comes in its own time). */
export async function goBy(act: () => void) {
  const from = location.hash,
    there = new Promise((done) => addEventListener('hashchange', done, { once: true }));
  act();
  if (location.hash !== from) await there;
  await pass(1);
}
/** Only the part itself is looked at: the app shows a screen of its own beside it. */
let part = within(document.body);
export const render = ((...args: Parameters<typeof mount>) => {
  const shown = mount(...args);
  part = within(shown.container);
  return shown;
}) as typeof mount;
export const button = (name: string | RegExp) => part.getByRole<HTMLButtonElement>('button', { name });
export const seen = () => part;
/** What is said beside the answer, as a screen reader hears it. */
export const said = () =>
  part.queryAllByText((_, el) => !!el?.matches('[aria-live], [role=alert]'))[0]?.textContent ?? '';
export const tidy = () => {
  cleanup();
  part = screen;
};
export const children = createRawSnippet(() => ({ render: () => '<i></i>' }));
/** A round whose question is this one, on no screen but the part that is tested. */
export async function asked(topic: string, gen: string, fields: Partial<Question> = {}, level = 1) {
  const [s, t] = topic.split('-') as [string, string],
    q = Object.assign(ask(gen, level), fields);
  await goBy(() =>
    round.start(
      SUB[s]!,
      SUB[s]!.topics.find((x) => x.id === t)!,
      '',
    ),
  );
  show(VisitCount, {}); // the round's own screen gives way
  Object.assign(round.G!, { q, busy: false, wrong: 0, good: 0, i: 0, onRight: undefined, onMiss: undefined });
  return q;
}

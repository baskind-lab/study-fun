<!-- Coding: the hero stands on a trail in the woods, and goes to the treasure by the program that the child builds of blocks. -->
<script lang="ts">
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import { play } from '../cabin/films.ts';
  import { heroNow, standingPic } from '../cabin/heroes.ts';
  import { hearSteps } from '../cabin/nature-sounds.ts';
  import { NAMES, same, walk, type Cell, type CodeBlocks, type Way } from '../program.ts';
  import { still } from '../core.ts';
  import fern from '../images/trail/fern.webp';
  import fir from '../images/trail/fir.webp';
  import grass from '../images/trail/grass.webp';
  import dirt from '../images/trail/path.webp';
  import rock from '../images/trail/rock.webp';
  import stump from '../images/trail/stump.webp';
  import treasure from '../images/trail/treasure.webp';
  import { G, correct, miss } from '../round.ts';
  import type { Question } from '../types.ts';

  const HIGH = [2.3, 0.75, 0.8, 0.85]; // in cells

  let { q, children }: { q: Question; children: Snippet } = $props();
  const { cells, wide, high, way: first, blocks: kinds, most } = untrack(() => q.code!),
    // two rows of woods behind, one at each side and one in front
    [cols, rows] = [Math.max(wide, 4) + 2, high + 3],
    [left, top] = [(cols - wide) / 2, 2],
    turns = kinds.includes('ahead'),
    hero = heroNow(),
    trail = cells.map(([x, y]) => `${x + left + 0.5},${y + top + 0.5}`).join(' ');
  /** The woods around; only what is low stands in front of the trail. */
  const woods = Array.from({ length: rows * cols }, (_, i) => {
    const [x, y] = [(i % cols) - left, Math.floor(i / cols) - top],
      on = (at: Cell) => cells.some((c) => Math.abs(c[0] - at[0]) < 1 && same([c[0], at[1]], c)),
      any = (i * 7919 + cells.length * 31) % 97;
    if (on([x, y])) return;
    const kind = y < 0 || !(on([x, y - 1]) || on([x, y - 2]) || y >= high) ? 0 : 1 + (any % 4);
    if (kind > 3) return;
    return {
      src: [fir, fern, rock, stump][kind],
      x: x + left + 0.3 + (any % 5) / 10,
      y: y + top + 0.55 + (any % 4) / 10,
      high: HIGH[kind]! * (0.85 + (any % 7) / 20),
    };
  }).filter((x) => x !== undefined);

  let at = $state.raw(cells[0]!),
    way = $state<Way>(first),
    doing = $state<'rest' | 'walk' | 'away' | 'cheer' | 'sad'>('rest'),
    runs = $state(false),
    used = $state(0),
    fb = $state(''),
    icons = $state.raw<string[]>([]),
    code = $state.raw<CodeBlocks>();
  const PACE = still() ? 250 : 650;
  const gone = new AbortController();
  onDestroy(() => {
    gone.abort();
    code?.close();
  });
  const wait = (ms: number) =>
    new Promise<void>((done) => {
      setTimeout(() => !gone.signal.aborted && done(), ms);
    });

  async function open(box: HTMLElement) {
    const { iconOf, openBlocks } = await import('../cabin/code-blocks.ts');
    if (gone.signal.aborted) return;
    code = openBlocks(box, (n) => (used = n));
    icons = kinds.map(iconOf);
  }
  const moves = (picture: HTMLImageElement) => void play(picture, `${hero}-standing`, doing === 'sad' ? 'rest' : doing);
  async function run() {
    if (runs || G!.busy) return;
    const { walked, end } = walk(code!.program(), cells, first);
    if (!walked.length) return void (fb = 'קֹדֶם שָׂמִים בְּלוֹקִים מִתַּחַת לְ"מַתְחִילִים" 🙂');
    runs = true;
    fb = '';
    for (const step of walked) {
      code!.light(step.id);
      const goes = !same(step.at, at);
      if (goes) hearSteps(((at[0] + 1) / cols) * 100, ((step.at[0] + 1) / cols) * 100, PACE, false);
      way = step.way;
      doing = !goes ? 'rest' : way === 0 ? 'away' : 'walk';
      at = step.at;
      await wait(PACE);
    }
    doing = end === 'there' ? 'cheer' : 'rest';
    if (end === 'there') {
      code!.light();
      return correct();
    }
    if (end === 'off') {
      miss();
      fb = 'אוֹפְּס, יָצָאנוּ מֵהַשְּׁבִיל! הַבְּלוֹק הַמּוּאָר טָעָה. מְתַקְּנִים?';
    } else {
      G!.onMiss?.(); // on the right way, only not there yet
      fb = 'הַתׇּכְנִית נִגְמְרָה לִפְנֵי הָאוֹצָר. מָה עוֹד חָסֵר?';
    }
    await wait(1400);
    [at, way, doing, runs] = [cells[0]!, first, 'rest', false];
  }
</script>

{#snippet stands(src: string, x: number, y: number, high: number)}
  <img class="stands" {src} alt="" style="--x:{x};--y:{y};--high:{high}" />
{/snippet}
<div class="woods" style="--cols:{cols};--rows:{rows}" role="img" aria-label="שביל ביער, ובסופו תיבת אוצר">
  <div class="ground" style:--grass="url({grass})">
    <svg viewBox="0 0 {cols} {rows}">
      <defs>
        <pattern id="dirt" width="2.4" height="2.4" patternUnits="userSpaceOnUse">
          <image href={dirt} width="2.4" height="2.4" />
        </pattern>
        <filter id="rough" filterUnits="userSpaceOnUse" x="0" y="0" width={cols} height={rows}>
          <feTurbulence type="fractalNoise" baseFrequency="3" numOctaves="3" />
          <feDisplacementMap in="SourceGraphic" scale="0.16" />
        </filter>
      </defs>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round" filter="url(#rough)">
        <polyline points={trail} stroke="#2c1c0c" stroke-opacity="0.45" stroke-width="0.78" />
        <polyline points={trail} stroke="url(#dirt)" stroke-width="0.68" />
      </g>
      {#each cells as [x, y], i (i)}
        <circle cx={x + left + 0.5} cy={y + top + 0.5} r="0.09" fill="#fff3cf" fill-opacity="0.75" />
      {/each}
    </svg>
    {#each woods as { src, x, y, high }, i (i)}{@render stands(src!, x, y, high)}{/each}
    {@render stands(treasure, cells.at(-1)![0] + left + 0.5, cells.at(-1)![1] + top + 0.62, 0.8)}
    <div
      class={['stands', 'goes', { mirrored: way === 1 }]}
      style="--x:{at[0] + left + 0.5};--y:{at[1] + top + 0.66};--high:1.5;--ms:{runs ? PACE : 0}ms"
      data-at={at.join()}
      data-way={way}
    >
      <img src={standingPic(hero)} alt="" {@attach moves} />
    </div>
    {#if turns}
      <i
        class="faces"
        style="--x:{at[0] + left + 0.5};--y:{at[1] + top + 0.5};--ms:{runs ? PACE : 0}ms;rotate:{way * 90}deg"
      ></i>
    {/if}
  </div>
</div>
<div class="coded">
  <button class="btn2" id="run" disabled={!code || runs} onclick={run}>▶️ הַפְעָלָה</button>
  {#if most < 20}<b class={{ full: used >= most }}>{used}/{most} 🧩</b>{/if}
  <button
    class="btn2 alt"
    id="unblock"
    aria-label="מוחקים בלוק"
    disabled={!used || runs}
    onclick={() => code!.remove()}
  >
    🗑️
  </button>
</div>
<div id="fb" class="fb" aria-live="polite">{fb}</div>
{@render children()}
<div class="bench">
  <div class="stock kinds">
    {#each kinds as kind, i (kind)}
      <button data-kind={kind} disabled={!code || runs || used >= most} onclick={() => code!.add(kind)}>
        {#if icons[i]}<img src={icons[i]} alt="" />{/if}{kind === 'repeat' ? 'חוֹזְרִים' : NAMES[kind]}
      </button>
    {/each}
  </div>
  <div class={['program', { runs }]} {@attach (box) => void open(box)}></div>
</div>

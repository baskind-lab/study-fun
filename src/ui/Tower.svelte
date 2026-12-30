<!-- Building: a block of the stock hangs from the rope, and is let go over the tower, until it stands exactly as high as the flag. -->
<script lang="ts">
  import { onDestroy, type Snippet } from 'svelte';
  import type { TowerView } from '../cabin/tower-view.ts';
  import { slowX } from '../core.ts';
  import { tone } from '../sounds.ts';
  import { G, correct, miss } from '../round.ts';
  import type { Question } from '../types.ts';

  let { q, children }: { q: Question; children: Snippet } = $props();
  const { goal, stock } = $derived(q.tower!);
  let held = $state<number>(), // the block on the rope
    on = $state<number[]>([]),
    falls = $state(false),
    fb = $state(''),
    ready = $state(false),
    view = $state.raw<TowerView>(),
    again = 0,
    more = false; // the last change put a block on
  const sum = $derived(on.reduce((s, i) => s + stock[i]!, 0));
  const gone = new AbortController();
  onDestroy(() => {
    gone.abort();
    clearTimeout(again);
  });

  function open(canvas: HTMLCanvasElement) {
    void import('../cabin/tower-view.ts')
      .then(({ openTower }) => openTower(canvas, goal, 0.75 / slowX(), rested, gone.signal))
      .then((opened) => {
        view = opened;
        if (held !== undefined) view.hang(held, stock[held]!);
      })
      .catch(() => {}) // a device without 3D: the numbers are enough
      .finally(() => (ready = true));
  }
  function choose(i: number) {
    if (G!.busy) return;
    if (on.includes(i)) {
      if (falls) return;
      fb = '';
      on = on.filter((x) => x !== i);
      more = false;
      falls = !!view;
      view?.take(i);
      return;
    }
    if (!falls) fb = '';
    held = i; // the next one may be hung while the last still falls
    view?.hang(i, stock[i]!);
  }
  function drop() {
    if (held === undefined || falls || G!.busy) return;
    on = [...on, held];
    more = true;
    held = undefined;
    tone([[240, 0.08]]);
    if (!view) return rested([]);
    falls = true;
    view.drop();
  }
  function rested(fallen: number[]) {
    falls = false;
    if (fallen.length) {
      fb = 'אוֹפְּס, נָפַל! מְנַסִּים שׁוּב 🙂';
      falls = true;
      again = window.setTimeout(() => {
        for (const i of fallen) view?.take(i);
        on = on.filter((i) => !fallen.includes(i));
      }, 1200);
    } else if (sum === goal) correct();
    else if (sum > goal) {
      if (more) miss();
      fb = 'גָּבוֹהַּ מִדַּי! לוֹחֲצִים עַל קֻבִּיָּה כְּדֵי לְהוֹרִיד אוֹתָהּ';
    }
  }
</script>

<div class="yard">
  <canvas class="tower" aria-hidden="true" {@attach open}></canvas>
  <button class="btn2" id="drop" disabled={!ready || held === undefined || falls} onclick={drop}>לְשַׁחְרֵר! ⬇️</button>
</div>
<div class={['q', 'weighed', { okt: sum === goal && !falls }]} dir="ltr">
  <b class="eq">{on.length ? on.map((i) => stock[i]).join(' + ') : 0}{on.length > 1 ? ` = ${sum}` : ''}</b>
</div>
<div id="fb" class="fb" aria-live="polite">{fb}</div>
{@render children()}
<div class="stock">
  {#each stock as v, i (i)}
    <button class={{ held: held === i }} aria-pressed={on.includes(i)} onclick={() => choose(i)}>{v}</button>
  {/each}
</div>

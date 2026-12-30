<!-- Weighing: tap a weight to put it on the left pan, tap it again to take it off, until both sides weigh the same. -->
<script lang="ts">
  import { onDestroy, type Snippet } from 'svelte';
  import { H, W, openScales, type Load } from '../cabin/scales.ts';
  import { tone } from '../sounds.ts';
  import { G, correct, miss } from '../round.ts';
  import type { Question } from '../types.ts';

  let { q, children }: { q: Question; children: Snippet } = $props();
  const { left, right, stock, times = 1 } = $derived(q.weigh!),
    /** what falls at a tap on each of the stock */
    falls = $derived(stock.map((x) => Array.from({ length: times }, () => ({ ...x })))),
    weightOf = (loads: Load[]) => loads.reduce((sum, { v }) => sum + v, 0),
    goal = $derived(weightOf(right));
  let on = $state<number[]>([]),
    ok = $state(false),
    fb = $state(''),
    put = $state.raw<Awaited<ReturnType<typeof openScales>>>(),
    wait = 0,
    more = false; // the last tap put something on
  const pan = $derived([...left, ...on.flatMap((i) => falls[i]!)]),
    sum = $derived(weightOf(pan)),
    sign = $derived(sum < goal ? '<' : sum > goal ? '>' : '=');

  $effect(() => put?.(pan, right));
  onDestroy(() => clearTimeout(wait));

  function tap(i: number) {
    if (G!.busy) return;
    more = !on.includes(i);
    on = more ? [...on, i] : on.filter((x) => x !== i);
    fb = '';
    tone([[more ? 320 : 520, 0.06]]);
    clearTimeout(wait);
    wait = window.setTimeout(judge, 900); // the scales say it first
  }
  function judge() {
    if (G!.busy) return;
    if (sum === goal) {
      ok = true;
      correct();
    } else if (sum > goal) {
      if (more) miss();
      fb = 'כָּבֵד מִדַּי! לוֹחֲצִים שׁוּב כְּדֵי לְהוֹרִיד 🙂';
    } else if (on.length) fb = 'עוֹד קַל מִדַּי 🪶';
  }
</script>

<canvas
  class="scales"
  style:aspect-ratio="{W} / {H}"
  aria-hidden="true"
  {@attach (el) => void openScales(el).then((show) => (put = show))}
></canvas>
<div class={['q', 'weighed', { okt: ok }]} dir="ltr"><b class="eq">{sum} {sign} {goal}</b></div>
<div id="fb" class="fb" aria-live="polite">{fb}</div>
{@render children()}
<div class="stock">
  {#each stock as { v, pic }, i (i)}
    <button
      class={{ weight: !pic }}
      aria-pressed={on.includes(i)}
      aria-label={pic ? `${pic} ${i + 1}` : null}
      onclick={() => tap(i)}
    >
      {pic ?? v}
    </button>
  {/each}
</div>

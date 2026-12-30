<!-- Paying the exact price: tap coins and notes to put them on the counter, tap one there to take it back. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { tone } from '../sounds.ts';
  import { moneyClass, moneyFace } from '../content/money.ts';
  import { G, correct, miss } from '../round.ts';
  import type { Question } from '../types.ts';

  let { q, children }: { q: Question; children: Snippet } = $props();
  let paid = $state<number[]>([]),
    ok = $state(false),
    fb = $state('');
  const sum = $derived(paid.reduce((a, b) => a + b, 0));

  function add(v: number) {
    if (G!.busy) return;
    paid = [...paid, v].toSorted((a, b) => b - a);
    tone([[900, 0.05]]);
  }
  function take(i: number) {
    if (!G!.busy) paid = paid.toSpliced(i, 1);
  }
  function clear() {
    if (!G!.busy) paid = [];
  }
  function pay() {
    if (G!.busy) return;
    const more = sum - q.price!;
    if (!more) {
      ok = true;
      return correct();
    }
    miss();
    fb = more > 0 ? `שמתם ${more} ₪ יותר מדי 😮` : `חסר עוד ${-more} ₪ 🤏`;
  }
</script>

{#snippet money(v: number, tap: () => void, mark: Record<string, number>)}
  <button class={moneyClass(v)} {...mark} onclick={tap}>{@html moneyFace(v)}</button>
{/snippet}

<div class={['counter', { okt: ok }]}>
  {#each paid as v, i (i)}
    {@render money(v, () => take(i), { 'data-rm': i })}
  {:else}
    <span class="ph">לחצו על כסף כדי לשלם 👇</span>
  {/each}
</div>
<div class="q">שמתם: <b class="eq">{sum} ₪</b></div>
<div id="fb" class="fb" aria-live="polite">{fb}</div>
{@render children()}
<div class="purse">
  {#each q.denoms! as v (v)}{@render money(v, () => add(v), { 'data-add': v })}{/each}
</div>
<div class="kbc">
  <button class="bs" data-clr onclick={clear}>🔄 מהתחלה</button>
  <button class="okb" data-pay onclick={pay}>✔ משלמים</button>
</div>

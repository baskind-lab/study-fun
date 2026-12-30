<!-- 🃏 Memory pairs: find two cards that match; every card says its word when it turns. -->
<script lang="ts">
  import { pick, shuffle } from '../util.ts';
  import { sNo, sOk } from '../sounds.ts';
  import { speak } from '../device/voice.ts';
  import { memoryDone } from '../memory.ts';
  import type { Subject, Topic } from '../types.ts';
  import TopBar from './TopBar.svelte';

  let { s, t, l, back }: { s: Subject; t: Topic; l: number; back: string } = $props();

  const n = $derived(l <= 3 ? 3 : l <= 7 ? 4 : 6);
  let cards = $state(deal()),
    up = $state<number[]>([]), // the cards turned over and not yet matched
    got = $state<number[]>([]),
    tries = $state(0);

  function deal() {
    return shuffle(pick(t.pairs!(), n).flatMap((c) => [c, c]));
  }
  function again() {
    cards = deal();
    up = [];
    got = [];
    tries = 0;
  }
  function turn(i: number) {
    if (up.length === 2 || up.includes(i) || got.includes(i)) return;
    speak(cards[i]!.say, cards[i]!.lang);
    up = [...up, i];
    if (up.length < 2) return;
    tries++;
    const [a, z] = up as [number, number];
    if (cards[a]!.say !== cards[z]!.say) {
      setTimeout(() => {
        sNo();
        up = [];
      }, 1100);
      return;
    }
    sOk();
    got = [...got, a, z];
    up = [];
    if (got.length === cards.length) setTimeout(() => memoryDone(s, l, n, tries), 700);
  }
</script>

<TopBar {back} title={t.t} />
<div class="panel center">
  <h2>מוצאים זוגות 🃏</h2>
  <div class="memg" style:--n={n === 3 ? 3 : 4}>
    {#each cards as c, i (i)}
      {const shown = $derived(up.includes(i) || got.includes(i))}
      <button
        class={['memc', { up: shown, got: got.includes(i) }]}
        aria-label={shown ? c.say : `קלף ${i + 1}`}
        onclick={() => turn(i)}
      >
        <span class="mb" aria-hidden="true">?</span><span class="mf">
          {#if shown}{@html c.h}{/if}
        </span>
      </button>
    {/each}
  </div>
  {#if got.length === cards.length}<button class="btn2" id="again" onclick={again}>שוב 🔁</button>{/if}
</div>

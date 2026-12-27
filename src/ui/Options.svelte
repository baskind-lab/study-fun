<!-- A question's answer buttons: a picture, a word, or a math expression. marks: a button marked right ("ok") or wrong ("no"). -->
<script lang="ts">
  import type { QOption } from '../types.ts';

  let {
    opts,
    marks = {},
    pick,
  }: { opts: QOption[]; marks?: Record<number, 'ok' | 'no'>; pick: (i: number) => void } = $props();
</script>

<div class="opts">
  {#each opts as o, i (i)}
    <button
      class={['opt', marks[i], { word: o.w, clk: o.clk, en: o.en, emo: o.emo }]}
      data-k={i}
      aria-label={o.h && !/aria-label|>\s*[^\s<]/.test(o.h) ? `תשובה ${i + 1}` : undefined}
      onclick={() => pick(i)}
    >
      {#if o.h}{@html o.h}{:else if o.w || o.emo}{o.l}{:else}<span class="eq">{o.l}</span>{/if}
    </button>
  {/each}
</div>

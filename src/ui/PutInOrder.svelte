<!-- Putting in order: the words of a sentence, or the pictures of a story (each says what happens in it). A tap on a tile puts it in the line, and a tap there puts it back. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { shake } from '../util.ts';
  import { tone } from '../sounds.ts';
  import { speak } from '../device/voice.ts';
  import { G, correct, miss } from '../round.ts';
  import type { Question } from '../types.ts';

  let { q, children }: { q: Question; children: Snippet } = $props();
  const tiles = () => q.tiles!.map((w, i) => ({ w, i }));
  let line = $state.raw<{ w: string; i: number }[]>([]),
    left = $state.raw(tiles()),
    ok = $state(false),
    fb = $state(''),
    el = $state<HTMLElement>();

  function add(i: number) {
    if (G!.busy) return;
    line = [...line, left.find((t) => t.i === i)!];
    left = left.filter((t) => t.i !== i);
    if (!left.length) return check();
    if (q.scenes) speak(`${line.at(-1)!.w}.`);
    else tone([[700, 0.05]]);
  }
  function back(i: number) {
    if (G!.busy) return;
    left = [...left, line.find((t) => t.i === i)!];
    line = line.filter((t) => t.i !== i);
  }
  function check() {
    if (q.alts!.includes(line.map((t) => t.w).join(' '))) {
      ok = true;
      speak(q.target!);
      return correct();
    }
    miss();
    shake(el!);
    fb = 'נַסּוּ סֵדֶר אַחֵר 🙂';
  }
  function reset() {
    if (G!.busy) return;
    line = [];
    left = tiles();
  }
</script>

{#snippet tile(w: string)}{#if q.scenes}<b>{q.scenes[w]}</b>{/if}{w}{/snippet}

<div class={['sline', 'nk', { okt: ok, scenes: q.scenes }]} id="line" bind:this={el}>
  {#each line as t (t.i)}
    <button class="wtile in" onclick={() => back(t.i)}>{@render tile(t.w)}</button>
  {:else}
    <span class="ph">לַחֲצוּ עַל {q.scenes ? 'הַתְּמוּנוֹת' : 'הַמִּלִּים'} לְפִי הַסֵּדֶר 👇</span>
  {/each}
  {#if !left.length && !q.scenes}<span class="dotend">.</span>{/if}
</div>
<div id="fb" class="fb" aria-live="polite">{fb}</div>
{@render children()}
<div class={['tiles', 'nk', { scenes: q.scenes }]} id="tiles">
  {#each left as t (t.i)}<button class="wtile" onclick={() => add(t.i)}>{@render tile(t.w)}</button>{/each}
</div>
<div class="kbc"><button class="bs" data-clr onclick={reset}>🔄 מֵהַהַתְחָלָה</button></div>

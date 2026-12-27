<!-- A player's grade, in their menu; parents change it (behind the lock). -->
<script lang="ts">
  import { GRADES, grOf } from '../core.ts';
  import { satchelArt } from '../cabin/drawings.ts';
  import { adultGate } from '../parent-lock.ts';
  import { setGrade } from '../grades.ts';
  import { render } from '../app.ts';
  import type { Player } from '../types.ts';
  import GradePick from './GradePick.svelte';

  let { p }: { p: Player } = $props();
  let dlg = $state<HTMLDialogElement>();
  const gr = $derived(grOf(p));

  async function pick(g: number) {
    dlg!.close();
    if (g === gr || !(await adultGate())) return;
    setGrade(p, g);
    render(); // other topics
  }
</script>

<button id="grade" onclick={() => dlg!.showModal()}>{@html satchelArt}<span>{GRADES[gr]}</span></button>
<dialog class="flagd" aria-label="באיזו כיתה?" bind:this={dlg}>
  <form method="dialog">
    <h2>{@html satchelArt} באיזו כיתה?</h2>
    <p class="sub">הכיתה קובעת אילו נושאים מופיעים ומאיזו רמה מתחילים.</p>
    <GradePick cur={gr} {pick} />
    <button class="btn2 alt" value="">ביטול</button>
  </form>
</dialog>

<!-- The menu of the child who plays, under their picture: all that is theirs, and the way to another player. -->
<script lang="ts">
  import { bookArt, coinArt, exitArt, keyArt, pencilArt, reportArt, scrollArt } from '../cabin/drawings.ts';
  import { S, enter } from '../core.ts';
  import { go } from '../app.ts';
  import { pathOf, progress } from '../daily.ts';
  import { avHTML } from '../cabin/heroes.ts';
  import { newCode } from '../secret-code.ts';
  import { coinsOf } from '../shop.ts';
  import type { Player } from '../types.ts';
  import GradeButton from './GradeButton.svelte';
  import Menu from './Menu.svelte';

  let { p }: { p: Player } = $props();
  /** How many stops of today's path are done, out of how many. */
  const path = $derived(progress(p) === pathOf(p).length ? '✔' : `${progress(p)}/${pathOf(p).length}`);

  function leave() {
    enter();
    go('');
  }
</script>

{#snippet face()}{@html avHTML(p.avatar, 32)}{/snippet}
<Menu id="mine" {face} label="{p.name} – התפריט שלי, המסלול היומי {path}">
  <h2>{@html avHTML(p.avatar, 44)} {p.name}</h2>
  <a href="#daily">{@html scrollArt}<span>מסלול יומי {path}</span></a>
  <a href="#shop">{@html coinArt}<span>חנות <b class="coins">{coinsOf(p)}</b></span></a>
  <a href="#story">{@html bookArt}<span>הסיפור שלי</span></a>
  <a href="#draw">{@html pencilArt}<span>ציור חי</span></a>
  <a href="#report">{@html reportArt}<span>דוח להורים</span></a>
  <GradeButton {p} />
  {#if S.players.includes(p)}
    <button id="newcode" onclick={() => newCode(p)}>{@html keyArt}<span>החלפת קוד</span></button>
  {/if}
  <button data-exit onclick={leave}>{@html exitArt}<span>החלפת שחקן</span></button>
</Menu>

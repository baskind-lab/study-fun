<!-- The menu of the child who plays, under their picture: before what belongs to the site, what is theirs: the daily path, the coins and the shop, their own story and drawing, the report, the week's chest, the grade and the way out. -->
<script lang="ts">
  import { bookArt, coinArt, exitArt, pencilArt, reportArt, scrollArt } from '../cabin/drawings.ts';
  import { enter } from '../core.ts';
  import { go } from '../app.ts';
  import { chestReady } from '../chest.ts';
  import { pathOf, progress } from '../daily.ts';
  import { avHTML } from '../cabin/heroes.ts';
  import { coinsOf } from '../shop.ts';
  import type { Player } from '../types.ts';
  import GradeButton from './GradeButton.svelte';
  import Menu from './Menu.svelte';
  import WeeklyChest from './WeeklyChest.svelte';

  let { p }: { p: Player } = $props();
  /** How many stops of today's path are done, out of how many. */
  const path = $derived(progress(p) === pathOf(p).length ? '✔' : `${progress(p)}/${pathOf(p).length}`);

  function leave() {
    enter();
    go('');
  }
</script>

{#snippet face()}{@html avHTML(p.avatar, 32)}{/snippet}
<Menu {face} label="{p.name} – התפריט שלי, המסלול היומי {path}" ready={chestReady(p)}>
  <h2>{@html avHTML(p.avatar, 44)} {p.name}</h2>
  <a href="#daily">{@html scrollArt}<span>מסלול יומי {path}</span></a>
  <a href="#shop">{@html coinArt}<span>חנות <b class="coins">{coinsOf(p)}</b></span></a>
  <a href="#story">{@html bookArt}<span>הסיפור שלי</span></a>
  <a href="#draw">{@html pencilArt}<span>ציור חי</span></a>
  <a href="#report">{@html reportArt}<span>דוח להורים</span></a>
  <WeeklyChest />
  <GradeButton {p} />
  <button data-exit onclick={leave}>{@html exitArt}<span>יציאה</span></button>
</Menu>

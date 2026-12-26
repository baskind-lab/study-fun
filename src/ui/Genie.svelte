<!-- The genie of the old lamp: rises out of the smoke with a parchment, and tells what is written inside. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { lampArt } from '../cabin/drawings.ts';
  import { bringToLife } from '../cabin/films.ts';
  import { GENIE, friendPic } from '../cabin/heroes.ts';

  let { id, children }: { id: string; children: Snippet } = $props();
  let open = $state(false);
</script>

<div {id} class="genie" popover="auto" ontoggle={(e) => (open = e.newState === 'open')}>
  {#if open}
    <div class="gpic" aria-hidden="true" {@attach (el) => bringToLife(el)}>
      <span class="smoke"></span>
      {@html friendPic(GENIE)}
      <span class="lamp lit">{@html lampArt}</span>
    </div>
  {/if}
  <div class="gsays">{@render children()}</div>
</div>

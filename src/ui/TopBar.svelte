<!-- The top of every screen: the cabin's eave, with the menu of the child. Before anyone is in, without it. -->
<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import { me } from '../core.ts';
  import Eave from './Eave.svelte';
  import PlayerMenu from './PlayerMenu.svelte';

  const rest: ComponentProps<typeof Eave> = $props();
  const p = me();
</script>

{#snippet menu()}{#if p}<PlayerMenu {p} />{/if}{/snippet}
<Eave {...rest} {menu} />

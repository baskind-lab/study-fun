<!-- A menu in the top bar: a button, and a shelf that opens under it. -->
<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    id: string;
    /** what is on the button, and what it says to who cannot see it */
    face: Snippet;
    label: string;
    /** how many things stand in a row */
    row?: number;
    children: Snippet;
  }
  let { id, face, label, row = 4, children }: Props = $props();
</script>

<button class="menub" popovertarget={id} aria-label={label}>{@render face()}</button>
<nav {id} class="ledge" popover="auto" aria-label={label} style:--row={row}>{@render children()}</nav>

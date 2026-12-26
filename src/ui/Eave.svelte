<!-- The cabin's eave, the same on top of every screen: the way back on the right, a sign with the screen's name in the middle, and the menu on the left. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import Menu from './Menu.svelte';

  export interface Props {
    /** the screen the arrow leads to ('' is the doors), or what it does; only the very first screen has none */
    back?: string | (() => void);
    /** without one, the site's name */
    title?: string;
    /** the menu of whoever plays; without one, only what belongs to the site */
    menu?: Snippet;
    /** in place of the sign */
    children?: Snippet;
  }
  let { back, title, menu, children }: Props = $props();
</script>

<div class="top">
  {#if typeof back === 'function'}
    <button class="back" onclick={back} aria-label="חזרה"><b>➜</b></button>
  {:else if back != null}
    <a class="back" href="#{back}" aria-label="חזרה"><b>➜</b></a>
  {/if}
  {#if children}
    {@render children()}
  {:else if title}
    <h1 class="ttl">{title}</h1>
  {:else}
    <b class="ttl">לוֹמְדִים <span>בְּכֵיף!</span></b>
  {/if}
  {#if menu}{@render menu()}{:else}<Menu />{/if}
</div>

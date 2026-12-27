<!-- The cabin's eave, the same on top of every screen: the way back on the right, in the middle a sign with the way home and the screen's name, and on the left the menu of whoever plays and the menu of the site. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { backArt, homeArt } from '../cabin/drawings.ts';
  import SiteMenu from './SiteMenu.svelte';

  export interface Props {
    /** the screen the arrow leads to ('' is the doors), or what it does; the first screen has none */
    back?: string | (() => void);
    /** without one, the site's name */
    title?: string;
    /** the menu of whoever plays */
    menu?: Snippet;
    /** in a round: the share of it that is behind, 0 to 1 */
    behind?: number;
  }
  /** "Friends": every letter, with its points, is a wooden toy of its own. */
  const FRIENDS = ['חֲ', 'בֵ', 'רִ', 'י', 'ם'];
  let { back, title, menu, behind }: Props = $props();
</script>

<div class="top">
  <span class="corner">
    {#if typeof back === 'function'}
      <button class="back" onclick={back} aria-label="חזרה">{@html backArt}</button>
    {:else if back != null}
      <a class="back" href="#{back}" aria-label="חזרה">{@html backArt}</a>
    {/if}
  </span>
  <div class={['plank', { groove: behind !== undefined }]} style:--behind={behind}>
    <a class="home" href="#outside" aria-label="מסך הבית">{@html homeArt}</a>
    {#if title}
      <h1 class="ttl">{title}</h1>
    {:else}
      <b class="ttl">
        לוֹמְדִים עִם <span class="sr">{FRIENDS.join('')}</span><span class="fun" aria-hidden="true">
          {#each FRIENDS as letter (letter)}<i>{letter}</i>{/each}
        </span>
      </b>
    {/if}
  </div>
  {@render menu?.()}
  <SiteMenu />
</div>

<!-- The world outside, the same through the window, in front of the cabin and on the journey: its picture, which moves, the light of the hour on it and on whatever is in it, the stars and the lamps at night, and what falls from the sky. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { blurOf, depthOf, pictureOf } from '../cabin/outdoors.ts';
  import { still } from '../core.ts';
  import { outside, sky } from '../cabin/weather.svelte.ts';
  import type { Season } from '../types.ts';
  import { idle } from '../util.ts';

  let {
    season,
    scene,
    shine = 'night',
    children,
  }: {
    season: Season;
    scene: string;
    /** the picture of what shines at night */
    shine?: 'night' | 'lit';
    children?: Snippet;
  } = $props();
  const { looks, rain, snow } = $derived(outside()),
    here = $derived(looks === season); // a journey may still be in the season it began in

  /** The picture comes alive, where its depth is known. */
  const alive = (map: string | undefined) => (img: HTMLImageElement) => {
    if (!map || still()) return;
    const gone = new AbortController();
    // the screen first
    idle(() => {
      if (!gone.signal.aborted)
        void import('../cabin/living-view.ts').then(({ live }) => live(img, map, gone.signal)).catch(() => {});
    });
    return () => gone.abort();
  };
  const depth = $derived(depthOf(season, scene));
</script>

<div class="landscape" style:background-image={blurOf(season, scene)}>
  <img src={pictureOf(season, scene)} alt="" decoding="sync" {@attach alive(depth)} />
  {@render children?.()}
  <i class="air"></i>
  {#if sky.light === 'night'}
    <img class="shine" src={pictureOf(season, `${scene}-${shine}`)} alt="" {@attach alive(depth)} />
  {/if}
  {#if here && (rain || snow)}<i class={['falls', { rain, snow }]}></i>{/if}
</div>

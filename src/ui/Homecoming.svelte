<!-- The end of the journey: the hero comes back to the cabin, and the friends are glad. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { HEROES, heroNow, standingPic } from '../cabin/heroes.ts';
  import {
    areHere,
    blurOf,
    bring,
    cabinScene,
    pictureOf,
    viewOf,
    type CabinView,
    type Spot,
  } from '../cabin/outdoors.ts';
  import { goOut } from '../cabin/rooms.ts';
  import { outside } from '../cabin/weather.svelte.ts';
  import Landscape from './Landscape.svelte';
  import Walker from './Walker.svelte';

  const scene = cabinScene(false),
    { looks } = outside(),
    view = viewOf<CabinView>(looks, scene),
    /** where the friends wait, from the far one to the near one; and where the hero stops among them */
    WAITING: Spot[] = [
      [52, 72, 18],
      [71, 75, 19],
      [90, 81, 22],
      [84, 95, 29],
    ],
    HOME: Spot = [54, 93, 28],
    friends = HEROES.filter(({ id }) => id !== heroNow()).slice(0, WAITING.length),
    all = [pictureOf(looks, scene)!, ...friends.map(({ id }) => standingPic(id)), standingPic(heroNow())];
  goOut(pictureOf(looks, scene)!, blurOf(looks, scene));
  let whole = $state(areHere(all)),
    home = $state(false);
  onMount(() => {
    void bring(all).then(() => {
      whole = true;
      home = true;
    });
  });
</script>

<div class={['soil', { whole }]} style="--feet:0.97;--shape:0.625" style:background-image={blurOf(looks, scene)}>
  <Landscape season={looks} {scene}>
    {#each friends as { id }, i (id)}
      <Walker who={id} at={WAITING[i]!} shadow={view.shadow} cheer={home} />
    {/each}
    <Walker at={home ? HOME : view.away} shadow={view.shadow} cheer={home} snow={looks === 'winter'} lantern />
  </Landscape>
</div>

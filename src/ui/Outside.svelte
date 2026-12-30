<!-- The first screen: the hero in front of the cabin. In through the door to the subjects, or away on a journey. -->
<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity';
  import { creak } from '../cabin/door-creak.ts';
  import { hearNature, heardAt } from '../cabin/nature-sounds.ts';
  import {
    WIDE,
    at,
    blurOf,
    bring,
    buildPictures,
    cabinScene,
    pictureOf,
    viewOf,
    walkTo,
    type CabinView,
  } from '../cabin/outdoors.ts';
  import { goOut } from '../cabin/rooms.ts';
  import { outside, sky } from '../cabin/weather.svelte.ts';
  import { me, still } from '../core.ts';
  import { journeyOf, seasonOf } from '../journey.ts';
  import { idle } from '../util.ts';
  import Landscape from './Landscape.svelte';
  import TopBar from './TopBar.svelte';
  import Walker from './Walker.svelte';

  const wide = new MediaQuery(WIDE),
    { looks, hot, rain } = $derived(outside()),
    scene = $derived(cabinScene(wide.current)),
    view = $derived(viewOf<CabinView>(looks, scene));
  $effect(() => goOut(pictureOf(looks, scene)!, blurOf(looks, scene)));
  $effect(() => hearNature(heardAt(scene, looks, { night: sky.light === 'night', rain })));
  // the journey is next: it is brought while the child is still here
  const p = me()!;
  idle(() => {
    const trip = journeyOf(p); // whoever plays may have gone by now
    void bring(buildPictures(seasonOf(trip), trip.build, trip.n));
  });
  let to = $state<'door' | 'away'>();

  /** The hero walks there first. */
  function walk(e: MouseEvent, where: 'door' | 'away') {
    if (where === 'door') creak();
    if (still() || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    if (to) return;
    to = where;
    const { hash } = e.currentTarget as HTMLAnchorElement;
    setTimeout(() => location.hash === '#outside' && (location.hash = hash), walkTo(view.hero, view[where]).ms);
  }
</script>

<TopBar />
<div class="outside">
  <h1 class="where">לְאָן הוֹלְכִים?</h1>
  <div class={['vista', { wide: wide.current }]}>
    <Landscape season={looks} {scene}>
      {#if !hot}
        <span class="chimney" style="left:{view.smoke[0]}%;top:{view.smoke[1]}%">
          {#each { length: 7 } as _, i (i)}<i style:animation-delay="{-i * 1.3}s"></i>{/each}
        </span>
      {/if}
      <Walker at={view[to ?? 'hero']} shadow={view.shadow} toRight={wide.current} snow={looks === 'winter'} />
    </Landscape>
    <a
      class="way in"
      href={'#'}
      style={at(view.enter)}
      aria-label="נכנסים לבקתה: מתרגלים"
      onclick={(e) => walk(e, 'door')}
    >
      <span class="goto">📚 מְתַרְגְּלִים</span>
    </a>
    <a
      class="way"
      href="#journey"
      style={at(view.leave)}
      aria-label="יוצאים למסע: עונים ובונים"
      onclick={(e) => walk(e, 'away')}
    >
      <span class="goto">🔨 עוֹנִים וּבוֹנִים</span>
    </a>
  </div>
</div>

<!-- The place of a journey: the view, what is built so far, the part that has just come (or broke), and the hero. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { heroNow, standingPic } from '../cabin/heroes.ts';
  import { areHere, at, blurOf, bring, buildPictures, pictureOf, viewOf, type Spot } from '../cabin/outdoors.ts';
  import { goOut } from '../cabin/rooms.ts';
  import { BUILDING, TASKS, seasonOf } from '../journey.ts';
  import type { Player } from '../types.ts';
  import Landscape from './Landscape.svelte';
  import Walker from './Walker.svelte';

  let {
    trip,
    n,
    broke = false,
    next = false,
    comes = false,
  }: {
    trip: NonNullable<Player['trip']>;
    /** parts to show */
    n: number;
    /** the next part came and did not hold */
    broke?: boolean;
    /** the part to be earned now is seen through, in its place */
    next?: boolean;
    /** the hero comes here from the place before */
    comes?: boolean;
  } = $props();
  /** The parts that stand here already; only one that comes later is built before the child's eyes. */
  const stood = untrack(() => n);
  /** The parts that are ready: a new one takes its time, and only then the hero goes on to the next. */
  let ready = $state(untrack(() => n)),
    here = $state(untrack(() => !comes));
  $effect(() => {
    const id = setTimeout((to: number) => (ready = to), BUILDING, n);
    return () => clearTimeout(id);
  });
  /** News of the weather waits for the next visit: the view never changes before the child's eyes. */
  const season = $derived.by(() => {
      const now = trip;
      return untrack(() => seasonOf(now));
    }),
    view = $derived(viewOf(season, trip.build)),
    pic = $derived((part: string | number) => pictureOf(season, `${trip.build}-${part}`)),
    done = $derived(ready === TASKS),
    works = $derived(view.stops.findLast(([from]) => from <= ready)![1]),
    /** where the hero is now */
    stop = $derived<Spot>(done ? view.end : here ? works : [115, works[1], works[2]]),
    /** the lowest that the hero stands: the grass or the snow in front of them says little, and stays below the frame */
    feet = $derived(Math.max(...view.stops.map(([, [, y]]) => y)) + 3),
    /** the mill starts small: the view is close at first, and moves away as it grows */
    near = $derived(trip.build === 'mill' ? 1 + 0.25 * Math.max(0, 1 - ready / 7) : 1),
    before = $derived(view.parts.slice(0, n + +broke)),
    /** the view shows at once, when all of it has come, and the hero */
    all = $derived([...buildPictures(season, trip.build, n), standingPic(heroNow())]);
  $effect(() => goOut(pictureOf(season, trip.build)!, blurOf(season, trip.build)));
  let whole = $state(untrack(() => areHere(all)));
  $effect(() => {
    const next = buildPictures(season, trip.build, n + 1);
    void bring(all).then(() => {
      whole = here = true;
      void bring(next); // so that it is here when the task is done
    });
  });
</script>

<div
  class={['soil', { whole }]}
  style:--feet={feet / 100}
  style:scale={near}
  style:background-image={blurOf(season, trip.build)}
>
  <Landscape {season} scene={trip.build} shine={done ? 'lit' : 'night'}>
    {#each before as place, i (i)}
      <img
        class={['part', { grows: i >= stood && i < n, broke: i === n }]}
        style:--ms="{BUILDING}ms"
        src={pic(i + 1)}
        alt=""
        decoding="sync"
        style={at(place)}
      />
    {/each}
    <!-- what is to be built is seen through until it is ready; the last one is a surprise: with it more than the part itself changes -->
    {#if next && !broke && ready < TASKS - 1}
      <img class="part next" src={pic(ready + 1)} alt="" style={at(view.parts[ready]!)} />
    {/if}
    {#if done && view.sails}
      {const [x, y, w] = $derived(view.sails)}
      <img class="sails" src={pic('sails')} alt="" style="left:{x}%;top:{y}%;width:{w}%" />
    {/if}
    <Walker at={stop} shadow={view.shadow} cheer={done || n > ready} snow={season === 'winter'} lantern={ready > 0} />
    {#if view.front && ready >= (view.fenced ?? TASKS)}
      <img class="part" src={pic('front')} alt="" style={at(view.front)} />
    {/if}
  </Landscape>
</div>

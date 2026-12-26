<!-- The place of a journey: the view, what is built so far, the part that has just come (or broke), and the hero. -->
<script lang="ts" module>
  /** Pictures that have come already: a scene seen before is there at once, and does not fade in again. */
  const came = new Set<string>();
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { at, pictureOf, viewOf } from '../cabin/outdoors.ts';
  import { goOut } from '../cabin/rooms.ts';
  import { TASKS, seasonOf } from '../journey.ts';
  import type { Player } from '../types.ts';
  import Landscape from './Landscape.svelte';
  import Walker from './Walker.svelte';

  let {
    trip,
    n,
    broke = false,
    next = false,
  }: {
    trip: NonNullable<Player['trip']>;
    /** parts to show */
    n: number;
    /** the next part came and did not hold */
    broke?: boolean;
    /** the part to be earned now is seen through, in its place */
    next?: boolean;
  } = $props();
  /** The parts that stand here already; only one that comes later falls into its place. */
  const stood = untrack(() => n);
  /** Once a part has settled in its place, the hero goes on to the next. */
  let goes = $state(untrack(() => n));
  $effect(() => {
    const id = setTimeout((to: number) => (goes = to), 900, n);
    return () => clearTimeout(id);
  });
  /** News of the weather waits for the next visit: the view never changes before the child's eyes. */
  const season = $derived.by(() => {
      const here = trip;
      return untrack(() => seasonOf(here));
    }),
    view = $derived(viewOf(season, trip.build)),
    pic = $derived((part: string | number) => pictureOf(season, `${trip.build}-${part}`)),
    done = $derived(n === TASKS),
    /** the lowest that the hero stands: the grass or the snow in front of them says little, and stays below the frame */
    feet = $derived(Math.max(...view.stops.map(([, y]) => y)) + 3),
    /** the mill starts small: the view is close at first, and moves away as it grows */
    near = $derived(trip.build === 'mill' ? 1 + 0.25 * Math.max(0, 1 - n / 7) : 1),
    before = $derived(view.parts.slice(0, n + +broke)),
    /** the view shows at once, when all of it has come */
    all = $derived([
      pictureOf(season, trip.build)!,
      ...view.parts.slice(0, Math.min(TASKS, n + 1)).map((_, i) => pic(i + 1)!),
    ]);
  $effect(() => goOut(pictureOf(season, trip.build)!));
  let whole = $state(untrack(() => all.every((src) => came.has(src))));
  $effect(() => {
    const come = all.map((src) =>
      Object.assign(new Image(), { src })
        .decode()
        .then(() => came.add(src)),
    );
    void Promise.allSettled(come).then(() => (whole = true));
  });
</script>

<div class={['soil', { whole }]} style:--feet={feet / 100} style:scale={near}>
  <Landscape {season} scene={trip.build} shine={done ? 'lit' : 'night'}>
    {#each before as place, i (i)}
      <img
        class={['part', { lands: i >= stood, broke: i === n }]}
        src={pic(i + 1)}
        alt=""
        decoding="sync"
        style={at(place)}
      />
    {/each}
    <!-- the last one is a surprise: with it more than the part itself changes -->
    {#if next && !broke && n < TASKS - 1}
      <img class="part next" src={pic(n + 1)} alt="" style={at(view.parts[n]!)} />
    {/if}
    {#if done && view.sails}
      {const [x, y, w] = $derived(view.sails)}
      <img class="sails" src={pic('sails')} alt="" style="left:{x}%;top:{y}%;width:{w}%" />
    {/if}
    <Walker
      at={goes === TASKS ? view.end : view.stops[goes % view.stops.length]!}
      shadow={view.shadow}
      cheer={done}
      snow={season === 'winter'}
      lantern={goes > 0}
    />
    {#if done && view.front}<img class="part" src={pic('front')} alt="" style={at(view.front)} />{/if}
  </Landscape>
</div>

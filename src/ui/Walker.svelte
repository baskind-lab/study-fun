<!-- The child's hero from head to foot, in a picture of the world outside. When `at` changes they walk there, facing the way they go; standing, they look at what is there and not at the child. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { filmOf, play } from '../cabin/films.ts';
  import { sky } from '../cabin/weather.svelte.ts';
  import lanternPic from '../images/outdoors/lantern.webp';
  import { heroOf, standingPic } from '../cabin/heroes.ts';
  import { hearSteps } from '../cabin/nature-sounds.ts';
  import { walkTo, type Shadow, type Spot } from '../cabin/outdoors.ts';
  import { me, still } from '../core.ts';
  import { idle } from '../util.ts';

  let {
    at,
    shadow,
    cheer = false,
    snow = false,
    lantern = false,
    toRight,
  }: {
    at: Spot;
    shadow: Shadow;
    cheer?: boolean;
    /** what they walk on */
    snow?: boolean;
    /** they carry one, which is lit at night */
    lantern?: boolean;
    /** what they look at while they stand is on their right; the films are taken facing left */
    toRight?: boolean;
  } = $props();
  const id = heroOf((me()!.avatar ?? '').replace('h:', '')).id,
    friend = `${id}-standing`;
  let from = untrack(() => at),
    walk = $state.raw<ReturnType<typeof walkTo>>(),
    walks = $state(false);
  $effect.pre(() => {
    const to = at;
    if (to === from) return;
    const [left] = from,
      { ms } = (walk = walkTo(from, to));
    from = to;
    if (still()) return;
    untrack(() => hearSteps(left, to[0], ms, snow));
    walks = true;
    const there = setTimeout(() => (walks = false), ms);
    return () => clearTimeout(there);
  });
  /** On the way, and at its end, they look ahead; else at what is built. */
  const right = $derived(walk && (walks || cheer) ? walk.toRight : (toRight ?? at[0] < 45));
  const doing = $derived(walks ? (walk!.away ? 'away' : 'walk') : cheer ? 'cheer' : 'rest');
  const lit = $derived(lantern && sky.light === 'night'),
    place = $derived(`left:${at[0]}%;top:${at[1]}%;height:${at[2]}%;--ms:${walks ? walk!.ms : 0}ms`);
  const moves = (picture: HTMLImageElement) => void play(picture, friend, doing);
  // the first step does not wait for its film
  idle(() => ['walk', 'away'].forEach((film) => void filmOf(`friends/${friend}-${film}`)));
</script>

{#snippet picture(shade = false)}
  <img class={{ shade }} src={standingPic(id)} alt="" {@attach moves} />
{/snippet}
{#if lit}<i class="lamplight" style={place}></i>{/if}
<div
  class={['walker', { mirrored: right, lit }]}
  style="{place};--right:{shadow[0]};--down:{shadow[1]}"
  aria-hidden="true"
>
  {@render picture(true)}
  {@render picture()}
  {#if lit}<span class={['lantern', { walks }]}><img src={lanternPic} alt="" /></span>{/if}
</div>

<!-- The child's hero from head to foot, in a picture of the world outside. When `at` changes they walk there, facing the way they go; standing, they look at what is there and not at the child. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { filmOf, play } from '../cabin/films.ts';
  import { heroOf, standingPic } from '../cabin/heroes.ts';
  import { walkTo, type Shadow, type Spot } from '../cabin/outdoors.ts';
  import { me, still } from '../core.ts';
  import { idle } from '../util.ts';

  let {
    at,
    shadow,
    cheer = false,
    toRight,
  }: {
    at: Spot;
    shadow: Shadow;
    cheer?: boolean;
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
    const { ms } = (walk = walkTo(from, to));
    from = to;
    if (still()) return;
    walks = true;
    const there = setTimeout(() => (walks = false), ms);
    return () => clearTimeout(there);
  });
  /** On the way, and at its end, they look ahead; else at what is built. */
  const right = $derived(walk && (walks || cheer) ? walk.toRight : (toRight ?? at[0] < 45));
  const doing = $derived(walks ? (walk!.away ? 'away' : 'walk') : cheer ? 'cheer' : 'rest');
  const moves = (picture: HTMLImageElement) => void play(picture, friend, doing);
  // the first step does not wait for its film
  idle(() => ['walk', 'away'].forEach((film) => void filmOf(`friends/${friend}-${film}`)));
</script>

<div
  class={['walker', { mirrored: right }]}
  style="left:{at[0]}%;top:{at[1]}%;height:{at[2]}%;--ms:{walks
    ? walk!.ms
    : 0}ms;--right:{shadow[0]};--down:{shadow[1]}"
  aria-hidden="true"
>
  <img class="shade" src={standingPic(id)} alt="" {@attach moves} />
  <img src={standingPic(id)} alt="" {@attach moves} />
</div>

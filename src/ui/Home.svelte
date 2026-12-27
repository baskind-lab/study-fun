<!-- Home: a great window with the clock and a greeting sign in front of it, and a wall with a way in to each subject: four windows with shutters, and two doors with the stove between them. -->
<script lang="ts">
  import { me, still } from '../core.ts';
  import { creak } from '../cabin/door-creak.ts';
  import { others } from '../cabin/heroes.ts';
  import { one, rnd } from '../util.ts';
  import { topicKeys, topicOf } from '../daily.ts';
  import { topicsFor } from '../grades.ts';
  import { SUB } from '../content/subjects.ts';
  import { TONES } from '../cabin/drawings.ts';
  import { DOORS, FLOOR_DOORS, POP, doorPic } from '../cabin/home-doors.ts';
  import { roomBehind } from '../cabin/rooms.ts';
  import { outside } from '../cabin/weather.svelte.ts';
  import TopBar from './TopBar.svelte';
  import CuckooClock from './CuckooClock.svelte';
  import Search from './Search.svelte';
  import DictationNote from './DictationNote.svelte';
  import SeasonWindow from './SeasonWindow.svelte';
  import Pal from './Pal.svelte';
  import Stove from './Stove.svelte';
  import AirConditioner from './AirConditioner.svelte';

  /** `seek`: the search is open. */
  let { seek = false }: { seek?: boolean } = $props();
  const p = me()!,
    doors = DOORS.filter((id) => topicsFor(SUB[id]!).length);
  /** Where the child stopped, if it is still a topic of their stage. */
  const last = topicKeys().includes(p.last ?? '') ? topicOf(p.last!) : undefined;
  let opened = $state(''),
    query = $state(''),
    /** A friend opens one of the doors a crack and looks out. */
    peek = $state<{ id: string; pic: string } | null>(null);

  const friends = others((p.avatar ?? '').replace('h:', ''));
  let nav = $state<HTMLElement>();
  $effect(() => {
    let next = setTimeout(look, 5000);
    function look() {
      next = setTimeout(look, rnd(11, 17) * 1000);
      // one surprise at a time, and only at a door that is on the screen
      if (!nav || opened || document.hidden || still() || document.getElementById('visitor')) return;
      const seen = doors.filter((_, i) => {
        const { top, bottom } = nav!.querySelectorAll('.door')[i]!.getBoundingClientRect();
        return top >= 0 && bottom <= innerHeight;
      });
      if (seen.length) peek = { id: one(seen), pic: one(friends) };
    }
    return () => clearTimeout(next);
  });

  /** The years were not kind to the name boards: which screw came loose on each of the two doors (home.css). */
  const PLAQUES = ['hangs', 'loose'];
  /** What jumps out of an open door: the subject's letters, numbers or pictures, spread over the upper half circle. */
  const pops = (id: string) =>
    (POP[id] ?? []).map((t, i, all) => {
      const a = ((i + 0.5) / all.length) * Math.PI - Math.PI;
      return {
        t,
        dx: Math.round(Math.cos(a) * 70 + (Math.random() * 20 - 10)),
        dy: Math.round(Math.sin(a) * 95 - 20),
        r: Math.round(Math.random() * 60 - 30),
      };
    });
  /** Opens the door, lets its subject's things jump out, then goes in. */
  function open(e: MouseEvent, id: string) {
    if (opened === id) return e.preventDefault();
    if (e.ctrlKey || e.metaKey) return;
    creak();
    if (still()) return;
    e.preventDefault();
    opened = id;
    const from = location.hash;
    setTimeout(() => location.hash === from && (location.hash = id), 1100);
  }
</script>

<TopBar back={seek ? '' : 'outside'} title={seek ? 'חיפוש' : undefined} />
{#if seek}<Search bind:query />{/if}
<div class="lobby">
  <SeasonWindow />
  <div class="signs">
    <h1 class="sign">שָׁלוֹם {p.name}!</h1>
    {#if last}<a class="again" href="#{p.last}-play">ממשיכים: {last.t}</a>{/if}
  </div>
  <CuckooClock />
</div>
{#if !query.trim()}
  <DictationNote />
  <nav bind:this={nav} class="doors" aria-label="מקצועות">
    {#each doors as id, i (id)}
      {const win = $derived(!FLOOR_DOORS.includes(id))}
      <a
        class={['door', { win, open: opened === id, ajar: peek?.id === id && !opened }]}
        href="#{id}"
        style:--a={TONES[id]!}
        style:animation-delay="{i * 60}ms"
        onclick={(e) => open(e, id)}
      >
        <span class="dframe">
          <span class="droom" style:background-image={roomBehind(id)}></span>
          <span class="dinside" aria-hidden="true">
            {#if opened === id}
              {#each pops(id) as x, k (k)}
                <span
                  class="dpop"
                  style:--dx="{x.dx}px"
                  style:--dy="{x.dy}px"
                  style:--r="{x.r}deg"
                  style:animation-delay="{120 + k * 45}ms"
                >
                  {x.t}
                </span>
              {/each}
            {/if}
          </span>
          {#if peek?.id === id && !opened}
            <span class="dpeek" aria-hidden="true">
              <img src={peek.pic} alt="" onanimationend={() => (peek = null)} />
            </span>
          {/if}
          {#if win}
            <span class="dleaf" style:background-image="url({doorPic(id)})"></span>
            <span class="dleaf right" style:background-image="url({doorPic(id)})"></span>
            <b class="plaque">{SUB[id]!.t}</b>
          {:else}
            <span class="dleaf">
              <img class="dart" src={doorPic(id)} alt="" /><b class={['plaque', PLAQUES[FLOOR_DOORS.indexOf(id)]]}>
                {SUB[id]!.t}
              </b>
            </span>
          {/if}
        </span>
      </a>
    {/each}
    {#each p.pals as d (d.src)}<Pal {d} />{/each}
    {#if outside().hot}<AirConditioner degrees={outside().hot!} />{:else}<Stove />{/if}
  </nav>
{/if}

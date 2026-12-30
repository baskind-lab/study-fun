<!-- The journey: what is built in the landscape of the season, how far along it is, and the choice of a subject for the next task. -->
<script lang="ts">
  import { celebrate } from '../cabin/celebrate.ts';
  import { burst } from '../cabin/effects.ts';
  import { DOORS, doorPic } from '../cabin/home-doors.ts';
  import { hearNature, heardAt } from '../cabin/nature-sounds.ts';
  import { outside, sky } from '../cabin/weather.svelte.ts';
  import { me, still } from '../core.ts';
  import { sNo, tone } from '../sounds.ts';
  import { SUB } from '../content/subjects.ts';
  import { speak } from '../device/voice.ts';
  import { topicsFor } from '../grades.ts';
  import {
    ARRIVED,
    BUILDING,
    BUILDS,
    CHOOSE,
    FAILED,
    HOME_ICON,
    HOME_REWARD,
    TASKS,
    buildsIn,
    ended,
    goOn,
    isLast,
    journeyOf,
    says,
    seasonOf,
    setOut,
    shown,
  } from '../journey.ts';
  import BuildScene from './BuildScene.svelte';
  import Homecoming from './Homecoming.svelte';
  import TopBar from './TopBar.svelte';

  const p = me()!,
    subjects = DOORS.filter((id) => topicsFor(SUB[id]!).length),
    news = ended;
  let now = journeyOf(p);
  // all was built here on an earlier visit: the way goes on by itself
  if (now.n === TASKS && !news && !isLast(now)) now = goOn(p);
  let trip = $state.raw({ ...now }),
    /** how many parts stand; the one just earned comes a moment later */
    stand = $state(now.n - +(news === 'passed')),
    broke = $state(false),
    /** the hero came here from the place before */
    comes = $state(false),
    home = $state(now.n === TASKS && !news);
  shown();
  const done = $derived(stand === TASKS),
    route = $derived([
      ...new Set([...buildsIn(trip.season).slice(0, 2), isLast(trip) ? trip.build : buildsIn(trip.season)[2]!]),
    ]),
    place = $derived(home ? route.length : route.indexOf(trip.build)),
    text = $derived(home ? ARRIVED : broke ? FAILED : says({ ...trip, n: stand }, sky.light === 'night')),
    read = () => void speak(done ? text : `${text} ${CHOOSE}`);

  const season = $derived(seasonOf(trip));
  $effect(() => {
    const { looks, rain } = outside();
    return hearNature(heardAt(trip.build, season, { night: sky.light === 'night', rain: rain && looks === season }));
  });

  /** From here to the next place, or home. */
  function onward() {
    if (isLast(trip)) {
      home = true;
      celebrate(ARRIVED, `+${HOME_REWARD} 🪙`);
    } else {
      trip = { ...goOn(p) };
      stand = 0;
      comes = true;
    }
    read();
  }
  function arrive(scene: HTMLElement) {
    const later = (work: () => void, ms: number) => setTimeout(() => scene.isConnected && work(), still() ? 0 : ms);
    later(() => {
      if (news === 'passed') {
        stand = trip.n;
        tone([
          [196, 0.08],
          [523, 0.1],
          [784, 0.2],
        ]);
        later(() => {
          const { left, top, width, height } = scene.getBoundingClientRect();
          void burst(left + width / 2, top + height * 0.6);
        }, BUILDING);
        // the hero goes over it, and what is said is heard to its end
        if (done) later(onward, BUILDING + 6500);
      } else if (news === 'failed') {
        broke = true;
        sNo();
      }
      read();
    }, 700);
  }
  function again() {
    trip = { ...goOn(p) };
    stand = 0;
    home = comes = false;
    read();
  }
</script>

<TopBar back="outside" title={home ? 'הגענו!' : done ? 'ממשיכים!' : `משימה ${stand + 1} מתוך ${TASKS}`} />
<div class="journey">
  <div class="site" {@attach arrive}>
    {#if home}<Homecoming />{:else}{#key trip.build}<BuildScene {trip} n={stand} {broke} {comes} next />{/key}{/if}
  </div>
  <div class="panel guide">
    <div class="route" aria-hidden="true">
      {#each route as build, i (build)}
        <span class={{ ahead: i > place }}>{BUILDS[build]!.icon}</span>
        {#if i === place}
          <ol class="steps">
            {#each { length: TASKS }, step (step)}<li class={{ on: step < stand, now: step === stand }}></li>{/each}
          </ol>
        {/if}
      {/each}
      <span class={{ ahead: !home }}>{HOME_ICON}</span>
    </div>
    <p class="nk" aria-live="polite">
      {text}
      <button class="say" onclick={read}>🔊 שמעו</button>
    </p>
    {#if home}
      <button class="btn2" id="newtrip" onclick={again}>לְמַסָּע חָדָשׁ</button>
      <a class="btn2 alt" href={'#'}>לַבִּקְתָּה</a>
    {:else if !done}
      <h2 class="nk">{CHOOSE}</h2>
      <div class="subjects">
        {#each subjects as id (id)}
          <button data-subject={id} onclick={() => setOut(id)}>
            <img src={doorPic(id)} alt="" /><b>{SUB[id]!.t}</b>
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>

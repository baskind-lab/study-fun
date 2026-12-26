<!-- The journey: what is built in the landscape of the season, how far along it is, and the choice of a subject for the next task. -->
<script lang="ts">
  import { celebrate } from '../cabin/celebrate.ts';
  import { burst } from '../cabin/effects.ts';
  import { DOORS, doorPic } from '../cabin/home-doors.ts';
  import { hearNature, heardAt } from '../cabin/nature-sounds.ts';
  import { outside, sky } from '../cabin/weather.svelte.ts';
  import { me, sNo, still, tone } from '../core.ts';
  import { SUB } from '../content/subjects.ts';
  import { speak } from '../device/voice.ts';
  import { topicsFor } from '../grades.ts';
  import { CHOOSE, FAILED, REWARD, TASKS, ended, journeyOf, says, seasonOf, setOut, shown } from '../journey.ts';
  import BuildScene from './BuildScene.svelte';
  import TopBar from './TopBar.svelte';

  const p = me()!,
    subjects = DOORS.filter((id) => topicsFor(SUB[id]!).length),
    news = ended;
  const now = journeyOf(p);
  let trip = $state.raw({ ...now }),
    /** how many parts stand; the one just earned comes a moment later */
    stand = $state(now.n - +(news === 'passed')),
    broke = $state(false);
  shown();
  const done = $derived(stand === TASKS),
    text = $derived(broke ? FAILED : says({ ...trip, n: stand }, sky.light === 'night'));

  const season = $derived(seasonOf(trip));
  $effect(() => {
    const { looks, rain } = outside();
    return hearNature(heardAt(trip.build, season, { night: sky.light === 'night', rain: rain && looks === season }));
  });

  function arrive(scene: HTMLElement) {
    const id = setTimeout(
      () => {
        if (news === 'passed') {
          stand = trip.n;
          tone([
            [196, 0.08],
            [523, 0.1],
            [784, 0.2],
          ]);
          const { left, top, width, height } = scene.getBoundingClientRect();
          void burst(left + width / 2, top + height * 0.6);
          // the hero goes there first
          if (done) setTimeout(() => scene.isConnected && celebrate(text, `+${REWARD} 🪙`), still() ? 0 : 4000);
        } else if (news === 'failed') {
          broke = true;
          sNo();
        }
        speak(done ? text : `${text} ${CHOOSE}`);
      },
      still() ? 0 : 700,
    );
    return () => clearTimeout(id);
  }
  function again() {
    trip = { ...journeyOf(p, true) };
    stand = 0;
    speak(`${text} ${CHOOSE}`);
  }
</script>

<TopBar back="outside" title={done ? 'סוף המסע' : `משימה ${stand + 1} מתוך ${TASKS}`} />
<div class="journey">
  <div class="site" {@attach arrive}><BuildScene {trip} n={stand} {broke} next /></div>
  <div class="panel guide">
    <ol class="steps" aria-hidden="true">
      {#each { length: TASKS }, i (i)}<li class={{ on: i < stand, now: i === stand }}></li>{/each}
    </ol>
    <p class="nk" aria-live="polite">
      {text}
      <button class="say" onclick={() => speak(done ? text : `${text} ${CHOOSE}`)}>🔊 שמעו</button>
    </p>
    {#if done}
      <button class="btn2" id="newtrip" onclick={again}>לְמַסָּע חָדָשׁ</button>
      <a class="btn2 alt" href={'#'}>לַבִּקְתָּה</a>
    {:else}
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

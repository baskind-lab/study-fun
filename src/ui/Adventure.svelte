<!-- The child's own stories: a shelf of books, and the open book – a scene with the child's hero in it, a question that helps on the way, and what to do next. -->
<script lang="ts">
  import { ADVENTURES, choices, endings, finish, found, riddle, told } from '../content/adventures.ts';
  import { bookArt } from '../cabin/drawings.ts';
  import { bringToLife } from '../cabin/films.ts';
  import { heroPic } from '../cabin/heroes.ts';
  import { pictureOf } from '../cabin/outdoors.ts';
  import { hydrateSolids } from '../content/solids.ts';
  import { confetti, grOf, me } from '../core.ts';
  import { sNo, sOk } from '../sounds.ts';
  import { speak } from '../device/voice.ts';
  import { statAdd } from '../progress.ts';
  import { addCoins } from '../shop.ts';
  import type { Question, Season } from '../types.ts';
  import Options from './Options.svelte';
  import TopBar from './TopBar.svelte';

  /** the open book; without one, the shelf */
  let { id }: { id?: string } = $props();
  const p = me()!,
    book = ADVENTURES.find((a) => a.id === id),
    REWARD = 10;
  let at = $state('start'),
    /** the page's question, until it is answered */
    q = $state.raw<Question>(),
    marks = $state<Record<number, 'ok' | 'no'>>({});
  const page = $derived(book?.pages[at]),
    text = $derived(page ? told(page.text) : ''),
    view = $derived(pictureOf(page?.place as Season, 'window'));

  function turn(to: string) {
    at = to;
    const { ask, next, text } = book!.pages[to]!;
    q = ask ? riddle(ask) : undefined;
    marks = {};
    speak(told(text));
    window.scrollTo(0, 0);
    if (next || !finish(p, book!, to)) return;
    confetti(40);
    addCoins(REWARD, `✨ סוף חדש! +${REWARD} 🪙`);
  }
  function answer(i: number) {
    if (Object.values(marks).includes('ok')) return;
    const right = q!.opts![i]!.v === q!.ans;
    if (!Object.keys(marks).length) statAdd(p, q!.g, right, q!.tag);
    marks[i] = right ? 'ok' : 'no';
    if (!right) return sNo();
    sOk();
    setTimeout(() => {
      q = undefined;
      speak(choices(page!));
    }, 900);
  }
  if (book) turn('start');
  /** A question that is only heard, or a child who does not read yet: it is read out once the story has been. */
  const hear = () => speak(q!.say ?? q!.q.replace(/<[^>]*>/g, ''), q!.lang);
</script>

{#if !book}
  <TopBar back="" title="הסיפור שלי" />
  <div class="panel">
    <div class="tip">{@html bookArt} כאן <b>{p.name}</b> בתוך הסיפור! בכל דף עונים על שאלה, ובוחרים מה יקרה.</div>
    <div class="bklist">
      {#each ADVENTURES as a (a.id)}
        <a class="bookc" href="#story-{a.id}">
          <b>{a.ic} {a.t}</b><small>סופים שמצאתם: {found(p, a).length} מתוך {endings(a).length}</small>
        </a>
      {/each}
    </div>
  </div>
{:else if page}
  <TopBar back="story" title={book.t} />
  {#key at}
    <div class="tale">
      <div class={['scene', page.place]} style:background-image={view && `url(${view})`} aria-hidden="true">
        {#each page.pics as pic, i (i)}<span class="prop">{pic}</span>{/each}
        <span class="hero" {@attach (el) => bringToLife(el)}>{@html heroPic(p.avatar.replace('h:', ''))}</span>
      </div>
      <div class="panel">
        <p class="says nk">{text} <button class="say" onclick={() => speak(text)}>🔊 שמעו</button></p>
        {#if q}
          <div class="q">
            {@html q.q}
            {#if q.say || grOf() < 3}<button class="say" data-hear onclick={hear}>🔊 שמעו</button>{/if}
          </div>
          <div class="qpic" {@attach hydrateSolids}>{@html q.html ?? ''}</div>
          <Options opts={q.opts!} {marks} pick={answer} />
        {:else if page.next}
          <h2>מָה עוֹשִׂים? <button class="say" onclick={() => speak(choices(page))}>🔊 שמעו</button></h2>
          <div class="ways">
            {#each page.next as [pic, what, to] (to)}
              <button class="opt word" onclick={() => turn(to)}><b>{pic}</b>{what}</button>
            {/each}
          </div>
        {:else}
          <h2>🌟 סוֹף 🌟</h2>
          <p class="center">סופים שמצאתם: {found(p, book).length} מתוך {endings(book).length}</p>
          <div class="ways">
            <button class="btn2" id="again" onclick={() => turn('start')}>🔁 מהתחלה</button>
            <a class="btn2 alt" href="#story">{@html bookArt} סיפור אחר</a>
          </div>
        {/if}
      </div>
    </div>
  {/key}
{/if}

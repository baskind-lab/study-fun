<!-- A practice round: the progress bar, the squishy that grows with every right answer, and the question with its kind of answer. -->
<script lang="ts">
  import { tick, type Component, type Snippet } from 'svelte';
  import { speak } from '../device/voice.ts';
  import { buddySeat } from '../cabin/effects.ts';
  import { G, end, nextQuestion } from '../round.ts';
  import { SQ_STEPS, newSquishy, squish, squishySVG, wobble } from '../cabin/squishy.ts';
  import type { Question } from '../types.ts';
  import CodePath from './CodePath.svelte';
  import AskedQuestion from './AskedQuestion.svelte';
  import Choices from './Choices.svelte';
  import DrawLetter from './DrawLetter.svelte';
  import HowToSolve from './HowToSolve.svelte';
  import PutInOrder from './PutInOrder.svelte';
  import PayWithCoins from './PayWithCoins.svelte';
  import SayWord from './SayWord.svelte';
  import TaskBoard from './TaskBoard.svelte';
  import TopBar from './TopBar.svelte';
  import Tower from './Tower.svelte';
  import Weigh from './Weigh.svelte';
  import WriteWord from './WriteWord.svelte';

  /** How each kind of question is answered; a question with no kind has options to choose from. */
  const ANSWERS: Record<NonNullable<Question['type']>, Component<{ q: Question; children: Snippet }>> = {
    code: CodePath,
    draw: DrawLetter,
    order: PutInOrder,
    pay: PayWithCoins,
    say: SayWord,
    tower: Tower,
    weigh: Weigh,
    write: WriteWord,
  };
  const r = G!;
  let q = $state.raw(nextQuestion()),
    good = $state<boolean[]>([]), // the questions so far: right at the first try or not
    asked = $state(r.i), // the star on top moves when a question opens
    parts = $state(r.i), // the squishy grows when it is answered
    missed = $state(false), // a wrong try at this question: help is offered
    screen = $state<HTMLElement>(),
    board = $state<HTMLElement>();
  const Answer = $derived(q.type ? ANSWERS[q.type] : Choices);

  $effect(() => {
    if (!q.say || q.noAuto) return;
    const { say, lang } = q,
      id = setTimeout(() => speak(say, lang || 'he'), 300);
    return () => clearTimeout(id);
  });
  r.onRight = async () => {
    parts = r.i;
    good.push(!r.wrong);
    setTimeout(next, 800);
    await tick();
    if (board) wobble(board);
  };
  /** The one that burst does not come back: the next right answer brings another. */
  const another = () => void (r.sq = newSquishy());
  r.onMiss = () => (missed = true);
  function next() {
    if (location.hash !== '#game' || G !== r || r.done || !screen?.isConnected) return;
    if (r.i >= r.n) return end();
    q = nextQuestion();
    missed = false;
    asked = r.i;
  }
</script>

<h1 class="sr">{r.s.t} – {r.t.t}</h1>
<TopBar back={r.back} title={r.s.t} behind={asked / r.n} />
<div class="game" bind:this={screen}>
  <div class="picwrap">
    {#if r.task}<TaskBoard {good} n={r.n} />{:else}
      <div class="board sqb" {@attach buddySeat}>
        <button
          class="sqwrap"
          aria-label="למעוך את הסקווישי"
          bind:this={board}
          onclick={(e) => squish(e, r.sq, another)}
        >
          {@html squishySVG(r.sq, parts)}
        </button>
        <div class="sqlab">{parts ? `נוסף: ${SQ_STEPS[parts - 1]} ✨` : 'כל תשובה נכונה = חלק חדש 🧸'}</div>
      </div>
    {/if}
  </div>
  <div class="panel" id="qp">
    {#key q}
      <AskedQuestion {q} />
      <Answer {q}>
        {#if missed}<HowToSolve {q} />{/if}
      </Answer>
    {/key}
  </div>
</div>

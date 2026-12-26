<!-- The one menu, in the top bar: a button, and under it a shelf with what belongs to the player, if someone plays, and then to the site. In a game it also has the flag, for a question that is wrong. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { accessArt, bellArt, bookArt, flagArt, infoArt, menuArt, pencilArt, searchArt } from '../cabin/drawings.ts';
  import { S, save } from '../core.ts';
  import { reportMistake } from '../feedback.ts';
  import Genie from './Genie.svelte';
  import Lamp from './Lamp.svelte';
  import logo from '../images/logo.webp';

  interface Props {
    /** what is on the button, and what it says to who cannot see it */
    face?: Snippet;
    label?: string;
    /** the week's chest waits inside */
    ready?: boolean;
    /** what belongs to the player */
    children?: Snippet;
  }
  let { face, label = 'תפריט', ready = false, children }: Props = $props();

  let mute = $state(S.mute),
    shelf = $state<HTMLElement>();
  const inGame = /^#(game|balloons|speed)$/.test(location.hash);

  function sounds() {
    S.mute = mute = !mute;
    save();
  }
  /** With a mouse, resting on the i is enough. Only after a real move: a page that slid under the pointer does not count. */
  let rest = 0;
  function hover({ pointerType }: PointerEvent) {
    if (pointerType !== 'mouse') return;
    rest ||= window.setTimeout(() => document.getElementById('howto')?.showPopover(), 350);
  }
  function away() {
    clearTimeout(rest);
    rest = 0;
  }
</script>

<button class={['menub', { ready }]} popovertarget="menu" aria-label={label}>
  {#if face}{@render face()}{:else}{@html menuArt}{/if}
</button>
<nav bind:this={shelf} id="menu" class="ledge" popover="auto" aria-label="תפריט">
  {@render children?.()}
  <a href="#outside" onclick={() => shelf?.hidePopover()}>
    <img class="craft" src={logo} alt="" width="64" height="64" /><span>מסך ראשי</span>
  </a>
  <a href="#search">{@html searchArt}<span>חיפוש</span></a>
  <Lamp />
  <button data-mute onclick={sounds} aria-pressed={!mute}>{@html bellArt(!!mute)}<span>צלילים</span></button>
  <button popovertarget="howto" popovertargetaction="show" onpointermove={hover} onpointerleave={away} onclick={away}>
    {@html infoArt}<span>עזרה</span>
  </button>
  <a href="#a11y">{@html accessArt}<span>נגישות</span></a>
  {#if inGame}<button data-flag onclick={reportMistake}>{@html flagArt}<span>מצאתי טעות</span></button>{/if}
  <Genie id="howto">
    <h2>איך זה עובד?</h2>
    <ul>
      <li>🚪 בוחרים דלת או חלון, ואז נושא.</li>
      <li><b>{@html bookArt} לומדים</b>: הסבר ומעבדה לשחק בה.</li>
      <li><b>{@html pencilArt} מתרגלים</b>: 10 שאלות. אחרי המסלול היומי נפתחים גם משחקים.</li>
      <li>🎚️ הרמה (1–10) מתאימה את עצמה לתשובות בכל נושא.</li>
      <li>🔁 טעויות חוזרות בתרגולים הבאים, עד שהן נלמדות.</li>
      <li>🪙 תשובה נכונה = מטבע. קונים בחנות.</li>
      <li>
        🐻 לחיצה על הדמות למעלה פותחת את התפריט: המסלול היומי, חנות, הסיפור שלי, ציור שקם לחיים, דוח, תיבת האוצר, כיתה
        ועוד.
      </li>
      <li>💡 לחיצה על המנורה בתפריט מכבה ומדליקה את האור.</li>
      <li>🔒 השמות וההתקדמות נשמרים רק במכשיר הזה.</li>
    </ul>
  </Genie>
</nav>

<!-- The menu of the site itself, the same on every screen, with the flag for whatever is wrong there. -->
<script lang="ts">
  import {
    accessArt,
    bellArt,
    bookArt,
    flagArt,
    infoArt,
    lockArt,
    menuArt,
    pencilArt,
    searchArt,
  } from '../cabin/drawings.ts';
  import { S, me, save } from '../core.ts';
  import { reportMistake } from '../feedback.ts';
  import Genie from './Genie.svelte';
  import Menu from './Menu.svelte';

  let mute = $state(S.mute);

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

{#snippet face()}{@html menuArt}{/snippet}
<Menu id="menu" row={3} {face} label="תפריט האתר">
  {#if me()}
    <a href="#search">{@html searchArt}<span>חיפוש</span></a>
  {/if}
  <button data-mute onclick={sounds} aria-pressed={!mute}>{@html bellArt(!!mute)}<span>צלילים</span></button>
  <button popovertarget="howto" popovertargetaction="show" onpointermove={hover} onpointerleave={away} onclick={away}>
    {@html infoArt}<span>עזרה</span>
  </button>
  <button data-flag onclick={reportMistake}>{@html flagArt}<span>מצאתי טעות</span></button>
  <a href="#a11y">{@html accessArt}<span>נגישות</span></a>
  <a href="#privacy">{@html lockArt}<span>פרטיות ותנאי שימוש</span></a>
  <Genie id="howto">
    <h2>איך זה עובד?</h2>
    <ul>
      <li>🚪 בוחרים דלת או חלון, ואז נושא.</li>
      <li><b>{@html bookArt} לומדים</b>: הסבר ומעבדה לשחק בה.</li>
      <li><b>{@html pencilArt} מתרגלים</b>: 10 שאלות. אחרי המסלול היומי נפתחים גם משחקים.</li>
      <li>🔁 טעויות חוזרות בתרגולים הבאים, עד שהן נלמדות.</li>
      <li>🪙 תשובה נכונה = מטבע. קונים בחנות.</li>
      <li>🏠 לחיצה על השלט למעלה: חזרה למסך הבית.</li>
      <li>🐻 לחיצה על הדמות למעלה: מה ששייך לכם. שלושת הקווים: האתר עצמו.</li>
      <li>🔑 שכחתם את הקוד הסודי? הורה בוחר קוד חדש במסך "מי משחק".</li>
      <li>🔒 השמות וההתקדמות נשמרים רק במכשיר הזה.</li>
    </ul>
  </Genie>
</Menu>

<!-- Writing a word on the screen's keyboard (or a real one); nikud is dragged onto a letter, or tapped after choosing one. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { shake } from '../util.ts';
  import { sPop } from '../sounds.ts';
  import { NIKUD, joinW, normN, parseW, stripN } from '../content/nikud.ts';
  import { G, correct, miss } from '../round.ts';
  import type { Question } from '../types.ts';

  let { q, children }: { q: Question; children: Snippet } = $props();
  let typed = $state(''),
    sel = $state<number | null>(null), // the letter chosen for nikud
    popped = $state(-1), // the letter that just got a mark
    over = $state(-1), // the letter under a dragged mark
    drag = $state<{ k: string; x: number; y: number } | null>(null),
    ok = $state(false),
    hint = $state(false),
    fb = $state(''),
    el = $state<HTMLElement>();
  const letters = $derived(parseW(typed));

  /** Nikud mark group: dagesh (d), shin/sin dot (s) or vowel (v); one of each per letter. */
  const markCat = (m: string) => (m === '\u05BC' ? 'd' : /[\u05C1\u05C2]/.test(m) ? 's' : 'v');
  function addMark(i: number, k: string) {
    const C = parseW(typed),
      c = C[i];
    if (!c || G!.busy) return;
    c.m = [...c.m.filter((m) => markCat(m) !== markCat(k)), k];
    typed = joinW(C);
    popped = i;
    sPop();
  }
  function type(k: string) {
    if (G!.busy) return;
    if (/[\u0591-\u05C7]/.test(k)) return addMark(sel != null && sel < letters.length ? sel : letters.length - 1, k);
    if (letters.length >= 14) return;
    typed += k;
    sel = null;
    popped = -1;
    sPop();
  }
  function erase() {
    if (G!.busy) return;
    typed = [...typed].slice(0, -1).join('');
    sel = null;
  }
  function eraseMarks() {
    const C = parseW(typed),
      c = C[sel ?? C.length - 1];
    if (!c || G!.busy) return;
    c.m = [];
    typed = joinW(C);
  }
  function showHint() {
    if (G!.busy) return;
    miss(false);
    hint = true;
    setTimeout(() => (hint = false), 2000);
  }
  function check() {
    if (G!.busy || !typed) return;
    const target = q.target!,
      plain = stripN(typed) === stripN(target);
    if (q.nik ? normN(typed) === normN(target) : plain) {
      ok = true;
      return correct();
    }
    miss();
    shake(el!);
    fb = plain ? 'האותיות נכונות! 👍 בדקו את הניקוד' : G!.wrong >= 2 ? 'נסו שוב – אפשר ללחוץ על 💡 רמז' : 'נסו שוב 🙂';
  }
  /** Enter checks the word, except for who walks over the keys with Tab: there it presses the key they stand on. */
  let walking = false;
  function key(e: KeyboardEvent) {
    if (e.key === 'Tab') walking = true;
    if (e.key === 'Backspace') {
      erase();
      e.preventDefault();
    } else if (e.key === 'Enter') {
      if (walking && (e.target as Element).closest('button, a')) return;
      check();
      e.preventDefault();
    } else if (e.key === "'") type('׳');
    else if (/^\p{Script=Hebrew}$/u.test(e.key)) type(e.key);
  }
  /** A mark is picked up: let go on a letter it lands there; a plain tap adds it to the chosen (or last) letter. */
  function pickUp(e: PointerEvent, k: string) {
    e.preventDefault();
    const { clientX: sx, clientY: sy } = e;
    let moved = false;
    const move = (ev: PointerEvent) => {
      if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 8) moved = true;
      drag = { k, x: ev.clientX, y: ev.clientY };
      const t = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('.tc');
      over = t ? Number(t.dataset.ci) : -1;
    };
    const drop = (ev: PointerEvent) => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', drop);
      removeEventListener('pointercancel', drop);
      const i = over;
      drag = null;
      over = -1;
      if (ev.type === 'pointercancel') return;
      if (!moved) type(k);
      else if (i >= 0) addMark(i, k);
    };
    move(e);
    addEventListener('pointermove', move);
    addEventListener('pointerup', drop);
    addEventListener('pointercancel', drop);
  }
</script>

<svelte:window onkeydown={key} onpointerdown={() => (walking = false)} />
<!-- the help is above the word: the word and the marks to drag stay together -->
{@render children()}
<div class={['typed', 'nk', { okt: ok }]} id="typed" bind:this={el}>
  {#each letters as c, i (i + c.b + c.m.join(''))}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions: with a keyboard, a mark goes to the last letter -->
    <span
      class={['tc', { sel: sel === i, popin: popped === i, hov: over === i }]}
      data-ci={i}
      onclick={() => (sel = sel === i ? null : i)}
    >
      {c.b + c.m.join('')}
    </span>
  {:else}
    <span class="ph">…</span>
  {/each}
</div>
<div id="fb" class={['fb', { hint }]} aria-live="polite">
  {#if hint}<span class="nk">{q.target}</span>{:else}{fb}{/if}
</div>
{#if q.nik}
  <div class="niktip">👆 גררו ניקוד אל האות – או לחצו על אות ואז על הניקוד</div>
  <div class="kb nik">
    {#each NIKUD as [k, name] (k)}
      <button
        class="nkk"
        data-k={k}
        title={name}
        onpointerdown={(e) => pickUp(e, k!)}
        onclick={(e) => e.detail || type(k!)}
      >
        <span>◌{k}</span><small>{name}</small>
      </button>
    {/each}
  </div>
{/if}
<div class="kb">
  {#each q.keys! as k, i (i)}<button data-k={k} onclick={() => type(k)}>{k}</button>{/each}
</div>
<div class="kbc">
  <button class="bs" data-bs onclick={erase}>⌫ מחיקה</button>
  {#if q.nik}<button class="hintb" onclick={eraseMarks}>🧽 מחק ניקוד</button>{/if}
  <button class="hintb" data-hint onclick={showHint}>💡 רמז</button>
  <button class="okb" data-ok onclick={check}>✔ בדיקה</button>
</div>
{#if drag}<div class="nkdrag" style:left="{drag.x}px" style:top="{drag.y}px">◌{drag.k}</div>{/if}

<!-- For parents: the level of each topic of a subject, with a step down and a step up (behind the parents' lock). -->
<script lang="ts">
  import { me } from '../core.ts';
  import { MAX_LV, lvGet, lvStep } from '../levels.ts';
  import { topicsFor } from '../grades.ts';
  import type { Subject } from '../types.ts';

  let { s, allow }: { s: Subject; allow: () => Promise<boolean> } = $props();
  const p = me()!,
    topics = $derived(topicsFor(s)),
    levels = () => Object.fromEntries(topics.map((t) => [t.id, Math.floor(lvGet(`${s.id}-${t.id}`))]));
  let lv = $derived(levels());

  async function step(id: string, by: 1 | -1) {
    if (!(await allow())) return;
    lvStep(p, `${s.id}-${id}`, by);
    lv = levels();
  }
</script>

{#if topics.length}
  <h3>🎚️ רמה</h3>
  <ul class="levels">
    {#each topics as t (t.id)}
      <li>
        <span>{t.ic} {t.t}</span>
        <button
          class="btn2 alt"
          aria-label="להוריד רמה: {t.t}"
          disabled={lv[t.id]! <= 1}
          onclick={() => step(t.id, -1)}
        >
          −
        </button>
        <b aria-live="polite" data-lv="{s.id}-{t.id}">{lv[t.id]}</b>
        <button
          class="btn2 alt"
          aria-label="להעלות רמה: {t.t}"
          disabled={lv[t.id]! >= MAX_LV}
          onclick={() => step(t.id, 1)}
        >
          +
        </button>
      </li>
    {/each}
  </ul>
{/if}

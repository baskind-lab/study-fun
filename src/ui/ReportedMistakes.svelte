<!-- For parents: the screens the children flagged as wrong, to send to the site's team. -->
<script lang="ts">
  import { clearReports, loadReports, sendReports } from '../feedback.ts';

  let rs = $state(loadReports().toReversed());
  const link = (at: string) => /^#[\w-]+-[\w-]+$/.test(at);

  function clear() {
    if (!confirm('למחוק את כל הדיווחים?')) return;
    clearReports();
    rs = [];
  }
</script>

{#if rs.length}
  <div class="panel">
    <h2>🚩 דיווחים על טעויות ({rs.length})</h2>
    <p class="hint">הילדים סימנו כאן מסכים שנראו להם שגויים.</p>
    <ul class="flags">
      {#each rs as r (r.t)}
        <li>
          <b>{r.kind}</b>
          <small>
            {new Date(r.t).toLocaleDateString('he-IL')} · {#if link(r.at)}<a href={r.at}>
                {r.where}
              </a>{:else}{r.where}{/if}
          </small>
          {#if r.note}<div>{r.note}</div>{/if}
          {#if r.seen}<div class="seen">{r.seen.slice(0, 140)}…</div>{/if}
        </li>
      {/each}
    </ul>
    <div class="center">
      <button class="btn2" onclick={() => sendReports(loadReports())}>📤 שליחה לצוות האתר</button>
      <button class="btn2 alt" onclick={clear}>🗑️ ניקוי</button>
    </div>
  </div>
{/if}

<!-- The parent report: skills mastered, the week, each subject in detail, and the parents' controls. -->
<script lang="ts">
  import { gx, me, toast } from '../core.ts';
  import { avHTML } from '../cabin/heroes.ts';
  import { adultGate } from '../parent-lock.ts';
  import { LEVEL, lvName, pct, reportOf } from '../report.ts';
  import type { Stat } from '../types.ts';
  import TopBar from './TopBar.svelte';
  import Dictation from './Dictation.svelte';
  import Levels from './Levels.svelte';
  import WeekTopic from './WeekTopic.svelte';
  import ReportedMistakes from './ReportedMistakes.svelte';
  import { COUNTER } from '../visit-counter.ts';
  import Backup from './Backup.svelte';
  import VisitCount from './VisitCount.svelte';

  const p = me()!,
    r = reportOf(p),
    top = Math.max(1, ...r.week.map(([, n]) => n));

  const col = (v: number) => (v >= 80 ? '#16a34a' : v >= 60 ? '#d97706' : '#dc2626');
  /** The subjects that were opened: only then is their detail made. */
  let opened = $state<Record<string, boolean>>({});
  let unlocked = false;
  /** The parents' lock, asked once in a visit to the report. */
  const allow = async () => (unlocked ||= await adultGate());
  function copy() {
    navigator.clipboard.writeText(r.text).then(
      () => toast('📋 הועתק!'),
      () => toast('לא הצלחתי להעתיק'),
    );
  }
</script>

{#snippet bar(name: string, a: Stat)}
  <div class="rrow">
    <span class="rn">{name}</span>
    <span class="rb"><i style:width="{pct(a)}%" style:background={col(pct(a))}></i></span>
    <b>{pct(a)}%</b><small>{a.n} שאלות</small>
  </div>
{/snippet}
{#snippet tile(ic: string, v: string | number, l: string)}
  <div class="rt"><span aria-hidden="true">{ic}</span><b>{v}</b><small>{l}</small></div>
{/snippet}

<TopBar back="" title="דוח התקדמות" />
<div class="panel rhero">
  <div class="rwho">
    {@html avHTML(p.avatar, 72)}
    <h2>{p.name}</h2>
  </div>
  <div class="ring" style:--v={r.share} style:--s="120px" role="img" aria-label="{r.share}% מהמיומנויות נשלטות">
    <b>{r.share}%</b>
  </div>
  <p class="rcap"><b>{r.mastered}</b> מתוך <b>{r.total}</b> מיומנויות נשלטות</p>
  <div class="rtiles">
    {@render tile('🎯', r.gr ?? '—', 'ציון ממוצע')}{@render tile('📚', p.hist.length, 'תרגולים')}
    {@render tile('🔥', p.streak?.n ?? 0, 'ימים ברצף')}{@render tile('🪙', p.coins, 'מטבעות')}
  </div>
  {#if r.together || r.strong.length}
    <ul class="glance">
      {#if r.together}
        <li class="g-w">
          🤝 <b>השבוע כדאי לתרגל יחד:</b> <a href="#{r.together.key}-play">{r.together.name}</a>
          <small>({r.together.share}% נכון בתשובות האחרונות)</small>
        </li>
      {/if}
      {#if r.strong.length}<li class="g-s">💪 <b>{gx('חזק', 'חזקה', p)} ב:</b> {r.strong.join(', ')}</li>{/if}
    </ul>
  {/if}
</div>
<Dictation {allow} />
{#if r.week.some(([, n]) => n)}
  <div class="panel">
    <h2>📅 השבוע</h2>
    <div class="week" role="img" aria-label="תרגולים ב־7 הימים האחרונים: {r.week.map(([, n]) => n).join(', ')}">
      {#each r.week as [d, n], i (i)}
        <div><small>{d}</small><i style:height="{(n / top) * 100}%"></i><b>{n || ''}</b></div>
      {/each}
    </div>
  </div>
{/if}
<div class="panel">
  <h2>🗺️ לפי מקצוע</h2>
  <p class="hint">לחיצה על מקצוע פותחת את הפירוט ואת בחירת הרמה (1–10).</p>
  {#each r.subs as x (x.s.id)}
    <details class="rsub" style:--c={x.s.c} ontoggle={() => (opened[x.s.id] = true)}>
      <summary>
        <span class="ric" aria-hidden="true">{x.s.ic}</span>
        <span class="rst">
          <b>{x.s.t}</b><span class="skbar"><i style:width="{x.share}%"></i></span>
          <small>{x.done}/{x.skills.length} מיומנויות{x.gr != null ? ` • ציון ${x.gr}` : ''}</small>
        </span>
      </summary>
      {#if opened[x.s.id]}
        <Levels s={x.s} {allow} />
        <h3>מיומנויות</h3>
        <div class="skills">
          {#each x.skills as [n, lv] (n)}<span class={['sk', lv]} title={lvName(lv, p)}>{LEVEL[lv][0]} {n}</span>{/each}
        </div>
        {#each x.rows as [n, a] (n)}{@render bar(n, a)}{/each}
        {#if x.details.length}
          <h3>פירוט</h3>
          {#each x.details as [n, a] (n)}{@render bar(n, a)}{/each}
        {/if}
      {/if}
    </details>
  {/each}
  <p class="hint">
    ✅ {gx('שולט', 'שולטת', p)} = לפחות 8 תשובות ו־80% נכונות • 🔁 לרענן = לא {gx('תרגל', 'תרגלה', p)} שבועיים • 🌱 בדרך •
    ⚪ עוד לא התחיל/ה. האחוזים = תשובות נכונות בניסיון הראשון.
  </p>
</div>
<WeekTopic />
<ReportedMistakes />
<Backup />
{#if COUNTER}<VisitCount />{/if}
<div class="panel center">
  <a class="btn2 alt" href="#cert">📜 תעודה של השבוע</a>
  <button class="btn2 alt" onclick={copy}>📋 העתקת הדוח (למורה / ליום ההורים)</button>
  <a class="btn2 wa" href="https://wa.me/?text={encodeURIComponent(r.text)}" target="_blank" rel="noopener">
    💬 שליחה בוואטסאפ
  </a>
</div>

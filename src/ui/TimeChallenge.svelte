<!-- ⏱️ The time challenge: as many right answers as possible in a minute; a wrong one costs 3 seconds. -->
<script lang="ts">
  import { one } from '../util.ts';
  import { askedLately, me, noteAsked, slowX, toast } from '../core.ts';
  import { sNo, tone } from '../sounds.ts';
  import { lvAdj, lvGet, lvPick } from '../levels.ts';
  import { speak } from '../device/voice.ts';
  import { ask, keyOf } from '../content/games.ts';
  import { mistAdd, statAdd } from '../progress.ts';
  import { render } from '../app.ts';
  import { SP } from '../arcade.ts';
  import type { Question } from '../types.ts';
  import AskedQuestion from './AskedQuestion.svelte';
  import Options from './Options.svelte';
  import TopBar from './TopBar.svelte';

  const r = SP!,
    full = 60 * slowX();
  let count = $state(3), // the countdown before the first question
    q = $state<Question>(),
    marks = $state<Record<number, 'ok' | 'no'>>({}),
    good = $state(0),
    streak = $state(0),
    left = $state(r.left);
  const live = () => location.hash === '#speed' && SP === r && !r.fin;
  const secs = $derived(Math.max(0, Math.ceil(left / 1000)));

  $effect(() => {
    tone([[600, 0.1]]);
    const iv = setInterval(() => {
      if (!live()) return clearInterval(iv);
      if (--count > 0) return tone([[600, 0.1]]);
      clearInterval(iv);
      tone([[900, 0.25]]);
      r.last = performance.now();
      ask1();
      r.raf = requestAnimationFrame(loop);
    }, 800);
    return () => {
      clearInterval(iv);
      cancelAnimationFrame(r.raf);
    };
  });
  function loop(now: number) {
    if (!live()) return;
    r.left -= now - r.last;
    r.last = now;
    left = r.left;
    if (r.left <= 0) {
      r.fin = true;
      r.fresh = true;
      tone([[300, 0.3, 'triangle']]);
      return render();
    }
    r.raf = requestAnimationFrame(loop);
  }
  function ask1() {
    if (!live()) return;
    r.l = lvPick(lvGet(r.key));
    let x: Question,
      k: string,
      n = 0;
    do {
      x = ask(one(r.gens), r.l);
      k = keyOf(x);
    } while ((r.seen.has(k) || (n < 10 && askedLately(k))) && n++ < 25);
    r.seen.add(k);
    noteAsked(k);
    r.q = q = x;
    r.busy = false;
    marks = {};
    if (x.say && !x.noAuto) speak(x.say, x.lang || 'he');
  }
  function pick(i: number) {
    const x = q!,
      ok = x.opts![i]!.v === x.ans;
    if (r.busy || r.fin) return;
    r.busy = true;
    statAdd(me(), x.g, ok, x.tag);
    lvAdj(r.key, ok);
    if (ok) {
      marks = { [i]: 'ok' };
      r.good++;
      r.streak++;
      tone([
        [880, 0.06],
        [1320, 0.1],
      ]);
      if (r.streak % 5 === 0) toast(`🔥 ${r.streak} ברצף!`, 'fire');
      setTimeout(ask1, 250);
    } else {
      mistAdd(me(), x);
      marks = { [i]: 'no', [x.opts!.findIndex((o) => o.v === x.ans)]: 'ok' };
      r.bad++;
      r.streak = 0;
      r.left -= 3000;
      sNo();
      toast('−3 שניות ⏱️');
      setTimeout(ask1, 700);
    }
    good = r.good;
    streak = r.streak;
  }
</script>

<TopBar back={r.back} title="אתגר הדקה" />
<div class="counts">
  <span class="chip">✅ <b>{good}</b></span>
  <span class="chip">🔥 <b>{streak}</b></span>
  <span class={['chip', 'timer', { hurry: q && secs <= 10 }]}>⏱️ <b>{q ? secs : full}</b></span>
</div>
<div class="tbar"><i style:width="{q ? Math.max(0, left / (600 * slowX())) : 100}%"></i></div>
<div class="panel" id="sp">
  {#if !q}
    <div class="count">{count}</div>
  {:else}
    {#key q}
      <AskedQuestion {q} />
      <Options opts={q.opts!} {marks} {pick} />
    {/key}
  {/if}
</div>

<!-- 🎈 The balloon race: 15 questions; balloons carry the answers up; pop the right one before it flies away. Three hearts. -->
<script lang="ts">
  import { one, rnd, shuffle } from '../util.ts';
  import { askedLately, confetti, me, noteAsked, praise, slowX, toast } from '../core.ts';
  import { sNo, sOk, tone } from '../sounds.ts';
  import { lvAdj, lvGet, lvPick } from '../levels.ts';
  import { ask, keyOf } from '../content/games.ts';
  import { statAdd } from '../progress.ts';
  import { B, BAL_COL, balOver, type Balloon } from '../arcade.ts';
  import TopBar from './TopBar.svelte';

  const r = B!;
  // what the bar shows; the round itself is plain data
  let hearts = $state(r.hearts),
    qn = $state(r.qn),
    good = $state(r.good),
    qhtml = $state('');
  const sync = () => {
    hearts = r.hearts;
    qn = r.qn;
    good = r.good;
  };
  const live = () => location.hash === '#balloons' && B === r && !r.fin && r.arena?.isConnected;

  function next() {
    if (!live()) return;
    if (r.qn >= r.total || r.hearts <= 0) return balOver();
    r.l = lvPick(lvGet(r.key));
    const g = one(r.gens);
    let q = ask(g, r.l),
      n = 0;
    while (askedLately(keyOf(q)) && n++ < 10) q = ask(g, r.l);
    noteAsked(keyOf(q));
    r.q = q;
    r.qn++;
    r.resolved = false;
    qhtml = q.html ?? '';
    sync();
    const arena = r.arena!;
    arena.querySelectorAll('.bal').forEach((e) => e.remove());
    const W = arena.clientWidth,
      H = arena.clientHeight,
      dur = (10000 - (r.l - 1) * 550) * slowX() * Math.max(0.6, 1 - 0.025 * r.qn),
      lanes = shuffle([0, 1, 2, 3]);
    r.bals = q.opts!.map((o, i) => {
      const el = document.createElement('button'),
        c = one(BAL_COL);
      el.className = 'bal';
      el.innerHTML = `<svg viewBox="0 0 80 124"><path d="M40 92 Q34 106 42 122" stroke="#666" stroke-width="2" fill="none"/><ellipse cx="40" cy="46" rx="35" ry="43" fill="${c}"/><ellipse cx="27" cy="28" rx="8" ry="13" fill="#fff" opacity=".45"/><path d="M34 87 L46 87 L40 95Z" fill="${c}"/></svg><span class="eq">${o.l}</span>`;
      arena.appendChild(el);
      const b: Balloon = {
        el,
        o,
        x: ((lanes[i]! + 0.5) * W) / 4,
        y: H + 20 + rnd(0, 160),
        v: (H + 200) / (dur * (0.85 + Math.random() * 0.3)),
        ph: Math.random() * 6,
        popped: false,
      };
      el.onpointerdown = (e) => {
        e.preventDefault();
        pop(b);
      };
      return b;
    });
  }
  function loop(now: number) {
    if (!live()) return;
    const dt = Math.min(50, now - r.last);
    r.last = now;
    for (const b of r.bals) {
      if (b.popped) continue;
      b.y -= b.v * dt;
      b.ph += dt / 600;
      b.el.style.transform = `translate(${b.x - 38 + Math.sin(b.ph) * 12}px,${b.y}px)`;
      if (b.y < -130) {
        b.popped = true;
        b.el.remove();
        if (b.o.v === r.q!.ans && !r.resolved) {
          // the right answer flew away
          r.resolved = true;
          r.hearts--;
          lvAdj(r.key, false);
          sync();
          sNo();
          toast(`🎈 ברח! התשובה: ${r.q!.ans}`);
          setTimeout(next, 1300);
        }
      }
    }
    r.raf = requestAnimationFrame(loop);
  }
  function pop(b: Balloon) {
    const q = r.q!;
    if (b.popped || r.resolved) return;
    b.popped = true;
    b.el.classList.add('pop');
    tone([
      [180, 0.06, 'square'],
      [90, 0.08, 'square'],
    ]);
    setTimeout(() => b.el.remove(), 400);
    if (b.o.v === q.ans) {
      r.resolved = true;
      r.good++;
      statAdd(me(), q.g, !q.bad, q.tag);
      if (!q.bad) lvAdj(r.key, true);
      sOk();
      toast(praise() + ' 🎈');
      confetti(12);
      setTimeout(next, 800);
    } else {
      if (!q.bad) lvAdj(r.key, false);
      q.bad = 1;
      r.hearts--;
      sNo();
      b.el.classList.add('wrongb');
      if (r.hearts <= 0) {
        r.resolved = true;
        toast('😮 נגמרו הלבבות');
        setTimeout(next, 900);
      }
    }
    sync();
  }
  /** The arena is on screen: the race starts. */
  function begin(el: HTMLElement) {
    r.arena = el;
    next();
    r.last = performance.now();
    r.raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(r.raf);
  }
</script>

<TopBar back={r.back} title="מרוץ בלונים" />
<div class="counts">
  <span class="chip">{'❤️'.repeat(Math.max(0, hearts)) + '🤍'.repeat(3 - Math.max(0, hearts))}</span>
  <span class="chip">🎈 <b>{qn}/{r.total}</b></span>
  <span class="chip">✅ <b>{good}</b></span>
</div>
<div class="arena" {@attach begin}>
  <div class="bqq">{@html qhtml}</div>
  <span class="cloud" style="top:30%;animation-duration:38s">☁️</span>
  <span class="cloud" style="top:60%;animation-duration:52s;animation-delay:-20s">☁️</span>
</div>

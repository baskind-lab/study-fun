<!-- The shop: squishies to buy, and the child's collection (squishies to squish, stickers, badges). -->
<script lang="ts">
  import { coinArt } from '../cabin/drawings.ts';
  import { idle, numOpts, shake } from '../util.ts';
  import { grOf, me, save, toast } from '../core.ts';
  import { sNo, tone } from '../sounds.ts';
  import { SQ_SHOP, addCoins, coinsOf, type ShopSquishy } from '../shop.ts';
  import { squish, squishySVG } from '../cabin/squishy.ts';
  import { stickersHTML } from '../stickers.ts';
  import { burst } from '../cabin/effects.ts';
  import TopBar from './TopBar.svelte';

  const p = me()!;
  let tab = $state<'sq' | 'mine'>('sq'),
    onShelf = $state(8), // what the screen shows first; the rest a moment later
    v = $state(0), // bumped when the collection changes: the player is plain data, so the screen redraws on this
    quiz = $state<{ before: number; price: number } | null>(null),
    dlg = $state<HTMLDialogElement>();

  idle(() => (onShelf = SQ_SHOP.length));

  function buy(it: ShopSquishy, b: HTMLElement) {
    if (coinsOf(p) < it.p) {
      shake(b);
      sNo();
      return toast(`חסרים עוד ${it.p - coinsOf(p)} 🪙`);
    }
    p.coins -= it.p;
    const { p: price, rare: _, ...sq } = it;
    p.squishies.push({ ...sq, id: `s${Date.now()}`, shopId: it.id });
    save();
    const r = b.getBoundingClientRect();
    void burst(r.left + r.width / 2, r.top, { particleCount: 36 });
    tone([
      [523, 0.1],
      [784, 0.1],
      [1046, 0.25],
    ]);
    toast(`🎉 ${it.name} שלך!`);
    setTimeout(() => {
      v++;
      // from grade 2: a bonus question on the change
      if (grOf(p) >= 2) quiz = { before: coinsOf(p) + price, price };
    }, 700);
  }
  $effect(() => {
    if (quiz) dlg?.showModal();
  });
  /** The quiz's answer: a right one gives 3 more coins. */
  function answered() {
    const q = quiz!,
      left = q.before - q.price;
    quiz = null;
    if (dlg!.returnValue === '') return;
    if (Number(dlg!.returnValue) === left) addCoins(3, '🧮 נכון! +3 מטבעות בונוס');
    else toast(`נשארו ${left} 🪙 – בפעם הבאה! 💪`);
    v++;
  }
</script>

{#key v}
  <TopBar back="" title="החנות" />
  <div class="tabs">
    <button class={{ on: tab === 'sq' }} onclick={() => (tab = 'sq')}>🧸 סקווישים</button>
    <button class={{ on: tab === 'mine' }} onclick={() => (tab = 'mine')}>💝 האוסף שלי</button>
  </div>
  {#if tab === 'mine'}
    <div class={['panel', { center: !p.squishies.length }]}>
      {#if p.squishies.length}
        <p class="sub">לחצו כדי למעוך! 🤏 יותר מדי לחיצות – והוא מתפוצץ ונעלם 💥</p>
        <div class="mineg">
          {#each p.squishies as s (s.id)}
            <button onclick={(e) => squish(e, s, () => setTimeout(() => v++, 300))}>
              {@html squishySVG(s, 9)}<small>{s.name}</small>
            </button>
          {/each}
        </div>
      {:else}
        <div class="big">🛒</div>
        <p>עוד אין לך כלום באוסף. אוספים מטבעות במשימות וקונים כאן!</p>
      {/if}
      {@html stickersHTML(p)}
    </div>
  {:else}
    <p class="savings">{@html coinArt} <b class="coins">{coinsOf(p)}</b></p>
    <!-- the squishies are drawn plain (no sparkles) so the shelves stay calm -->
    <div class="shopg">
      {#each SQ_SHOP.slice(0, onShelf) as it (it.id)}
        {const has = $derived(p.squishies.some((x) => x.shopId === it.id))}
        <div class={['shopi', { rare: it.rare, has }]}>
          <div class="sh-img">{@html squishySVG(it, 9)}</div>
          <b>{it.name}</b>
          {#if it.rare}<span class="rtag">✨ נדיר</span>{/if}
          {#if has}<span class="owned">✔ שלי!</span>
          {:else}
            <button class={['buy', { cant: coinsOf(p) < it.p }]} onclick={(e) => buy(it, e.currentTarget)}>
              {@html coinArt}
              {it.p}
            </button>
          {/if}
        </div>
      {/each}
    </div>
  {/if}
{/key}
{#if quiz}
  <dialog class="flagd" aria-label="שאלת בונוס" bind:this={dlg} onclose={answered}>
    <form method="dialog">
      <h2>🧮 שאלת בונוס</h2>
      <p class="sub">
        היו לך {quiz.before}
        {@html coinArt} וקנית ב־{quiz.price}
        {@html coinArt}.<br />כמה מטבעות נשארו?
      </p>
      <div class="row">
        {#each numOpts(quiz.before - quiz.price) as o (o.v)}<button class="btn2" value={String(o.v)}>
            {o.v}
          </button>{/each}
      </div>
      <button class="btn2 alt" value="">אחר כך</button>
    </form>
  </dialog>
{/if}

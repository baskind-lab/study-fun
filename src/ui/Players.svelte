<!-- Who plays: pick a player (with their secret code), or sign up a new one: hero, boy or girl, grade, name, code. A guest only picks a grade. -->
<script module lang="ts">
  import type { Player } from '../types.ts';

  /** A sign-up in the middle: it waits here while its parent reads the page on privacy, or taps the sign on top. */
  let draft: { hid?: string; nm?: string; gen?: Player['g']; gr?: number } = {};
</script>

<script lang="ts">
  import { tick } from 'svelte';
  import { one } from '../util.ts';
  import { S, confetti, enter, gx, me, save, toast } from '../core.ts';
  import { tone } from '../sounds.ts';
  import { HEROES, avHTML, heroBadge, heroOf, heroPic } from '../cabin/heroes.ts';
  import { bringToLife } from '../cabin/films.ts';
  import { coinArt } from '../cabin/drawings.ts';
  import { adultGate } from '../parent-lock.ts';
  import { codeHash, newCode } from '../secret-code.ts';
  import Eave from './Eave.svelte';
  import Keypad from './Keypad.svelte';
  import GradePick from './GradePick.svelte';

  /** done(): the player is in; open the screen they came for. */
  let { done }: { done: () => void } = $props();

  let mode = $state<'who' | 'new' | 'g' | 'guest'>(S.players.length ? 'who' : 'new'),
    players = $state([...S.players]), // a copy to draw from: the saved list is plain data
    hid = $state(draft.hid ?? one(HEROES).id),
    picked = $state(false),
    code = $state(''),
    nm = $state(draft.nm ?? ''),
    sel = $state(-1),
    err = $state(''),
    del = $state(-1),
    gen = $state<Player['g']>(draft.gen),
    gr = $state<number | undefined>(draft.gr),
    tried = $state(false); // "off we go" was pressed: from now on, what is missing is marked
  $effect(() => {
    draft = { hid, nm, gen, gr };
  });

  const SEX = [
    ['m', '👦', 'בֵּן'],
    ['f', '👧', 'בַּת'],
  ] as const;

  function toList() {
    if (mode === 'g') enter();
    sel = -1;
    code = err = '';
    mode = players.length ? 'who' : 'new';
  }
  /** To the list of players; from the list, to the one who still plays. */
  const back = $derived(mode === 'guest' || (mode !== 'who' && players.length) ? toList : me() && 'outside');
  function after() {
    if (!me()!.g) mode = 'g';
    else done();
  }
  /** What every new player starts with. */
  const fresh = () => ({ avatar: 'h:' + hid, coins: 0, hist: [], squishies: [] });
  function visit(gr: number) {
    enter({ ...fresh(), name: 'אורח', g: 'm', gr, code: '' });
    done();
  }
  function choose(i: number) {
    if (!S.players[i]!.code) {
      enter(S.players[i]);
      return after();
    }
    sel = i;
    code = '';
    err = '';
    del = -1;
  }
  async function remove(i: number) {
    if (del !== i) return (del = i);
    if (!(await adultGate())) return toast('רק הורים יכולים למחוק 🔒');
    const playing = me(),
      [gone] = S.players.splice(i, 1);
    enter(playing === gone ? undefined : playing); // whoever plays goes on
    sel = -1;
    save();
    players = [...S.players];
    if (!players.length) mode = 'new';
  }
  /** A parent picks another code, and then the player is in. */
  async function forgot() {
    const p = S.players[sel]!;
    if (!(await newCode(p))) return;
    enter(p);
    after();
  }
  /** Five wrong codes in a row, and guessing has to wait half a minute. */
  let wrong = 0,
    waitTill = 0;
  function signIn(): void {
    const p = S.players[sel]!,
      tried = code;
    code = '';
    if (Date.now() < waitTill) return void (err = 'הרבה ניסיונות! מחכים חצי דקה ומנסים שוב ⏳');
    if (codeHash(tried) !== p.code) {
      if (++wrong % 5 === 0) waitTill = Date.now() + 30_000;
      return void (err = 'הקוד לא נכון, נסו שוב 🙂');
    }
    wrong = 0;
    enter(p);
    toast(`${gx('ברוך שובך', 'ברוכה השבה', p)} ${p.name}! 🐻`);
    after();
  }
  async function newPlayer() {
    if (!(await adultGate())) return toast('הורים מוסיפים שחקן חדש 🔒');
    mode = 'new';
    code = nm = err = '';
    gen = gr = undefined;
    tried = false;
  }
  function pickHero(id: string) {
    hid = id;
    picked = true;
    tone([
      [600, 0.06],
      [800, 0.08],
    ]);
  }
  /** The first thing still missing from the sign-up, if anything: where it is, and what to say there. */
  function missing(): [at: 'sex' | 'grade' | 'name' | 'code', say: string] | undefined {
    const name = nm.trim();
    if (!gen) return ['sex', 'בּוֹחֲרִים בֵּן אוֹ בַּת 🙂'];
    if (gr === undefined) return ['grade', 'בּוֹחֲרִים כִּתָּה 🙂'];
    if (code.length < 4) return ['code', 'צריך קוד של 4 ספרות'];
    if (!name) return ['name', 'כתבו את השם שלכם'];
    if (S.players.some((p) => p.name === name)) return ['name', 'השם הזה כבר קיים, הוסיפו אות או סימן 🙂'];
    return undefined;
  }
  const lacks = $derived(tried ? missing() : undefined);
  async function signUp() {
    tried = true;
    if (missing()) {
      await tick();
      return document.querySelector('.reg .fb')?.scrollIntoView({ block: 'center' });
    }
    tried = false;
    const name = nm.trim();
    const p: Player = { ...fresh(), name, g: gen, gr, code: codeHash(code) };
    S.players.push(p);
    save();
    enter(p);
    nm = '';
    gen = gr = undefined;
    confetti(30);
    toast(`${gx('בָּרוּךְ הַבָּא', 'בְּרוּכָה הַבָּאָה')} ${name}! 🎉`);
    after();
  }
  /** "Go" on the keyboard of the phone: it closes, and off we go. */
  function nameKey(e: KeyboardEvent & { currentTarget: HTMLInputElement }) {
    if (e.key !== 'Enter' || e.isComposing) return;
    e.currentTarget.blur();
    void signUp();
  }
</script>

{#snippet sexPick(set: (g: Player['g']) => void)}
  <div class="sex">
    {#each SEX as [v, e, t] (v)}
      <button class={{ on: gen === v }} data-g={v} aria-pressed={gen === v} onclick={() => set(v)}>
        <span>{e}</span>{t}
      </button>
    {/each}
  </div>
{/snippet}

{#snippet note(at: string)}
  {#if lacks?.[0] === at}<div class="fb" role="alert">{lacks[1]}</div>{/if}
{/snippet}

{#snippet guestButton()}
  <div class="center">
    <button class="btn2 alt" id="guest" onclick={() => (mode = 'guest')}>👀 סיור כאורחים, בלי הרשמה</button>
  </div>
{/snippet}

<Eave {back} />
{#if mode === 'g'}
  <div class="reg">
    <h1>{me()!.name}, בֵּן אוֹ בַּת?</h1>
    <div class="panel center">
      {@render sexPick((g) => {
        me()!.g = g;
        save();
        after();
      })}
    </div>
  </div>
{:else if mode === 'guest'}
  <div class="reg">
    <h1>סִיּוּר בָּאֲתָר 👀</h1>
    <div class="panel center">
      <div class="q">בְּאֵיזוֹ כִּתָּה?</div>
      <GradePick cur={undefined} pick={visit} />
      <p class="sub">בסיור ההתקדמות והמטבעות לא נשמרים</p>
    </div>
  </div>
{:else if mode === 'who'}
  <h1>מי משחק? 🐻</h1>
  <div class="panel">
    <div class="heroes who">
      {#each players as p, i (p.name)}
        <div class={['pcard', { sel: i === sel }]}>
          <button class="hc" onclick={() => choose(i)}>
            {@html avHTML(p.avatar, 76)}<b>{p.name}</b><small>{@html coinArt} {p.coins || 0}</small>
          </button>
          {#if i === sel && p.code}
            <button class="x" onclick={() => remove(i)}>{del === i ? 'למחוק? כן' : '✕'}</button>
          {/if}
        </div>
      {/each}
    </div>
    {#if sel >= 0 && players[sel]?.code}
      <div class="center">
        <div class="q">הקוד הסודי של {players[sel]!.name}</div>
        <Keypad bind:code full={signIn} />
        <div class="fb">{err}</div>
        <button class="btn2 alt" id="forgot" onclick={forgot}>🔑 שכחתי את הקוד</button>
      </div>
    {/if}
  </div>
  <div class="center"><button class="btn2 join" onclick={newPlayer}>✨ שחקן חדש – נרשמים!</button></div>
  {@render guestButton()}
{:else}
  <div class="reg">
    <h1>{players.length ? 'שחקן חדש' : 'ברוכים הבאים'}! בּוֹחֲרִים דְּמוּת 🐻</h1>
    {@render guestButton()}
    <div class="stage">
      {#key hid}<div class={['big-hero', { pop: picked }]} {@attach (el) => bringToLife(el)}>
          {@html heroPic(hid)}
        </div>{/key}
      <div class="hname">{heroOf(hid).n}</div>
    </div>
    <div class="heroes">
      {#each HEROES as x (x.id)}
        <button class={['hc', { on: x.id === hid }]} aria-label={x.n} onclick={() => pickHero(x.id)}>
          {@html heroBadge(x.id)}
        </button>
      {/each}
    </div>
    <div class="panel center">
      <div class="q">בֵּן אוֹ בַּת?</div>
      {@render sexPick((g) => (gen = g))}
      {@render note('sex')}
      <div class="q">בְּאֵיזוֹ כִּתָּה?</div>
      <GradePick cur={gr} pick={(g) => (gr = g)} />
      {@render note('grade')}
      <div class="q">קוד סודי של 4 ספרות 🔒</div>
      <Keypad bind:code />
      {@render note('code')}
      <!-- the name is last: when the keyboard of the phone closes the page jumps, and a finger on the code would miss -->
      <div class="q" style="margin-top:14px">איך קוראים לך?</div>
      <input
        type="text"
        id="pname"
        maxlength="14"
        placeholder="השם שלך"
        autocomplete="off"
        enterkeyhint="go"
        bind:value={nm}
        onkeydown={nameKey}
      />
      {@render note('name')}
      <button class="btn2" id="go" onclick={signUp}>יוצאים להרפתקה! 🚀</button>
    </div>
  </div>
{/if}

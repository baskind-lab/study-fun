<!-- Drawing a friend with a finger: colours, a rubber, and eyes to put on; then it wakes up and moves into the cabin. -->
<script lang="ts">
  import { SIZE, pose } from '../cabin/living-drawing.ts';
  import { go } from '../app.ts';
  import { confetti, me, save, still, toast } from '../core.ts';
  import { sWin, tone } from '../sounds.ts';
  import TopBar from './TopBar.svelte';

  const PAINTS = ['#2b1a10', '#e23b3b', '#ff8a1f', '#ffd02b', '#38a84a', '#2f86e0', '#8a4fd0', '#ff7fb5'],
    NAMES = ['שחור', 'אדום', 'כתום', 'צהוב', 'ירוק', 'כחול', 'סגול', 'ורוד'],
    MOST = 3; // friends in the cabin: a new one takes the place of the oldest
  const p = me()!;
  let tool = $state(PAINTS[5]!), // a colour, 'rubber' or 'eyes'
    eyes = $state<[number, number][]>([]),
    drawn = $state(false),
    awake = $state(false),
    canvas: HTMLCanvasElement;
  /** the sheet before each stroke */
  const before: { sheet: ImageData; eyes: [number, number][] }[] = [];
  const ink = document.createElement('canvas'); // the strokes alone: the eyes are kept apart, so they can blink
  ink.width = ink.height = SIZE;
  const pen = ink.getContext('2d', { willReadFrequently: true })!;
  pen.lineCap = pen.lineJoin = 'round';

  const show = (step = 0, now = 1000) => pose(canvas.getContext('2d')!, ink, { src: '', eyes }, step, now);
  const at = (e: PointerEvent): [number, number] => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  let last: [number, number] | null = null;
  function line(e: PointerEvent) {
    if (!last) return;
    const [x, y] = at(e);
    pen.beginPath();
    pen.moveTo(last[0] * SIZE, last[1] * SIZE);
    pen.lineTo(x * SIZE, y * SIZE);
    pen.stroke();
    last = [x, y];
    show();
  }
  function down(e: PointerEvent) {
    if (awake) return;
    before.push({ sheet: pen.getImageData(0, 0, SIZE, SIZE), eyes });
    if (before.length > 20) before.shift();
    if (tool === 'eyes') {
      eyes = [...eyes, at(e)].slice(-4);
      tone([[880, 0.06]]);
      return show();
    }
    canvas.setPointerCapture(e.pointerId);
    pen.globalCompositeOperation = tool === 'rubber' ? 'destination-out' : 'source-over';
    pen.strokeStyle = tool;
    pen.lineWidth = tool === 'rubber' ? 22 : 9;
    last = at(e);
    drawn = true;
    line(e);
  }
  function undo() {
    const was = before.pop();
    if (!was) return;
    pen.putImageData(was.sheet, 0, 0);
    eyes = was.eyes;
    drawn = before.length > 0;
    show();
  }
  function wake() {
    if (!drawn) return toast('קודם מציירים 🖍️');
    if (!eyes.length)
      eyes = [
        [0.42, 0.25],
        [0.58, 0.25],
      ];
    awake = true;
    p.pals = [...(p.pals ?? []), { src: ink.toDataURL('image/webp', 0.8), eyes }].slice(-MOST);
    save();
    sWin();
    confetti(40);
    const start = performance.now();
    const dance = (now: number) => {
      if (!canvas.isConnected) return;
      const t = now - start;
      show(still() || t > 2600 ? 0 : t / 110, now);
      if (t < 3000) requestAnimationFrame(dance);
      else go('');
    };
    requestAnimationFrame(dance);
  }
</script>

<TopBar back="" title="ציור שקם לחיים" />
<div class="panel center">
  <p class="says">
    {awake ? '🎉 הַצִּיּוּר הִתְעוֹרֵר! הוּא הוֹלֵךְ לַבִּקְתָּה...' : 'צַיְּרוּ חַיָּה אוֹ יְצוּר עִם שְׁתֵּי רַגְלַיִם, וְהוֹסִיפוּ עֵינַיִם 👀'}
  </p>
  <canvas
    class="sheet"
    width={SIZE}
    height={SIZE}
    aria-label="דף ציור"
    bind:this={canvas!}
    onpointerdown={down}
    onpointermove={line}
    onpointerup={() => (last = null)}
    onpointercancel={() => (last = null)}
  ></canvas>
  {#if !awake}
    <div class="paints">
      {#each PAINTS as c, i (c)}
        <button style:--c={c} aria-label={NAMES[i]} aria-pressed={tool === c} onclick={() => (tool = c)}></button>
      {/each}
      <button aria-label="עיניים" aria-pressed={tool === 'eyes'} onclick={() => (tool = 'eyes')}>👀</button>
      <button aria-label="מחק" aria-pressed={tool === 'rubber'} onclick={() => (tool = 'rubber')}>🧽</button>
      <button aria-label="צעד אחורה" data-undo onclick={undo}>↩️</button>
    </div>
    <button class="btn2" id="wake" onclick={wake}>✨ מְעִירִים אֶת הַצִּיּוּר</button>
  {/if}
</div>

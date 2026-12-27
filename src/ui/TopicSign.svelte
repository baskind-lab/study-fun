<!-- A topic's sign: its picture and name, and the ways in: "learn" and "practise". It swings on its nails before the page opens. -->
<script lang="ts">
  import { bookArt, pencilArt, topicIcon } from '../cabin/drawings.ts';
  import { still } from '../core.ts';

  let {
    ic,
    name,
    learn,
    play,
    next = false,
    small,
  }: {
    ic: string;
    name: string;
    learn: string;
    play?: string;
    /** the topic to try next */
    next?: boolean;
    /** a line under the name */
    small?: string;
  } = $props();
  let swing = $state(false);

  function open(e: MouseEvent) {
    if (still()) return;
    e.preventDefault();
    swing = true;
    const to = (e.currentTarget as HTMLAnchorElement).hash,
      h = location.hash;
    setTimeout(() => location.hash === h && (location.hash = to), 300);
  }
</script>

<div class={['topic', { swing }]}>
  {#if next}<span class="tlv">👣 הבא</span>{/if}
  {@html topicIcon(ic)}<b>{name}</b>
  {#if small}<small>{small}</small>{/if}
  <div class="two">
    {#if play}
      <a class="learn" href="#{learn}" onclick={open}>{@html bookArt}לוֹמְדִים</a>
      <a class="play" href="#{play}-play" onclick={open}>{@html pencilArt}מְתַרְגְּלִים</a>
    {:else}
      <a class="learn" href="#{learn}" onclick={open}>{@html bookArt}נִכְנָסִים</a>
    {/if}
  </div>
</div>

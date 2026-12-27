<!-- A topic's "learn" page: its header, the topic's own explanation and lab (drawn by the topic), and the way to practise. -->
<script lang="ts">
  import { TONES, pencilArt, topicIcon } from '../cabin/drawings.ts';
  import { hydrateSolids } from '../content/solids.ts';
  import type { Subject, Topic } from '../types.ts';
  import TopBar from './TopBar.svelte';

  let { s, t }: { s: Subject; t: Topic } = $props();
  const tn = $derived(TONES[s.id]!);

  /** The topic fills its panel itself. */
  function fill(el: HTMLElement) {
    t.learn?.(el);
    hydrateSolids(el);
  }
</script>

<TopBar back={s.id} title={s.t} />
<div class="lhead" style:--a={tn}>
  {@html topicIcon(t.ic)}
  <div>
    <h1>{t.t}</h1>
    {#if t.d}<p><bdi>{t.d}</bdi></p>{/if}
  </div>
</div>
<div class="panel learnp" id="lp" {@attach fill}></div>
<a class="lgo" href="#{s.id}-{t.id}-play">{@html pencilArt} עַכְשָׁיו מְתַרְגְּלִים!</a>

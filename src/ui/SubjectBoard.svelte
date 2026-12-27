<!-- A subject's board: a sign for each topic with "learn" and "practise"; boards inside it (finance, thinking) and its schoolbooks too. -->
<script lang="ts">
  import { me } from '../core.ts';
  import { TONES } from '../cabin/drawings.ts';
  import { booksFor } from '../content/books.ts';
  import { topicsFor } from '../grades.ts';
  import { roomPic } from '../cabin/rooms.ts';
  import { SUB } from '../content/subjects.ts';
  import { PART_OF } from '../cabin/rooms.ts';
  import type { Subject } from '../types.ts';
  import TopicSign from './TopicSign.svelte';
  import TopBar from './TopBar.svelte';

  let { s }: { s: Subject } = $props();
  const lv = me()?.lv ?? {},
    topics = $derived(topicsFor(s)),
    tn = $derived(TONES[s.id]!),
    next = $derived(topics.findIndex((t) => !lv[`${s.id}-${t.id}`])),
    books = $derived(booksFor(s.id)),
    // a board inside the subject: learn its topics one by one, or practise them all mixed
    inner = $derived(
      Object.entries(PART_OF)
        .filter(([id, parent]) => parent === s.id && topicsFor(SUB[id]!).length)
        .map(([id]) => SUB[id]!),
    );
</script>

<TopBar back={PART_OF[s.id] ?? ''} title={s.t} />
<div class="room" aria-hidden="true"><div style:background-image="url({roomPic(s.id)})"></div></div>
<div class="topics" style:--a={tn}>
  {#if books}
    <TopicSign ic="📘" name="לפי הספר {books.name}" learn="books-{s.id}" />
  {/if}
  {#each inner as p (p.id)}
    <TopicSign ic={p.ic} name={p.t} learn={p.id} play="{p.id}-mix" />
  {/each}
  {#each topics as t, i (t.id)}
    <TopicSign ic={t.ic} name={t.t} learn="{s.id}-{t.id}-learn" play="{s.id}-{t.id}" next={i === next} />
  {/each}
</div>

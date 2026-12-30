<!-- A 4-digit secret code: a hole for each digit, which its brass peg fills, and the keys. full() runs once the 4th digit is in. -->
<script lang="ts">
  import { tone } from '../sounds.ts';

  let { code = $bindable(''), full = () => {} }: { code?: string; full?: () => void } = $props();

  function press(k: string | number) {
    tone([[500 + Math.random() * 200, 0.05]]);
    if (k === '⌫') code = code.slice(0, -1);
    else if (code.length < 4) {
      code += k;
      if (code.length === 4) setTimeout(full, 150);
    }
  }
</script>

<div class="codedots">
  {#each [0, 1, 2, 3] as i (i)}<i class={{ on: i < code.length }}></i>{/each}
</div>
<div class="kp">
  {#each [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, '⌫'] as k (k)}<button data-k={k} onclick={() => press(k)}>{k}</button>{/each}
</div>

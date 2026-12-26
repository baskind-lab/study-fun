<!-- The child's hero from head to foot, standing in a picture of the world outside; when `at` changes they walk there. -->
<script lang="ts">
  import { play } from '../cabin/films.ts';
  import { heroOf, standingPic } from '../cabin/heroes.ts';
  import type { Spot } from '../cabin/outdoors.ts';
  import { me } from '../core.ts';

  let { at, walks = false, cheer = false }: { at: Spot; walks?: boolean; cheer?: boolean } = $props();
  const id = heroOf((me()!.avatar ?? '').replace('h:', '')).id;
  const moves = (picture: HTMLImageElement) =>
    void play(picture, `${id}-standing`, walks ? 'walk' : cheer ? 'cheer' : 'rest');
</script>

<div class="walker" style="left:{at[0]}%;top:{at[1]}%;height:{at[2]}%" aria-hidden="true">
  <img src={standingPic(id)} alt="" {@attach moves} />
</div>

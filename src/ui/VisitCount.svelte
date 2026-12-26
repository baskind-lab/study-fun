<!-- For parents: what is counted, and a way to leave this device out of it. -->
<script lang="ts">
  import { S, save } from '../core.ts';

  let counted = $state(!S.uncounted);
  function toggle() {
    counted = !counted;
    S.uncounted = !counted;
    save();
  }
</script>

<div class="panel">
  <h2>👣 ספירת כניסות</h2>
  <p class="hint">
    האתר סופר כמה פעמים נפתח כל מסך, בעזרת השירות GoatCounter. לא נשלחים שמות, תשובות או ציונים, ואין עוגיות.
  </p>
  <div class="center">
    <button class="btn2 alt" id="counted" aria-pressed={counted} onclick={toggle}>
      {counted ? '✅ המכשיר הזה נספר' : '🚫 המכשיר הזה לא נספר'}
    </button>
  </div>
</div>

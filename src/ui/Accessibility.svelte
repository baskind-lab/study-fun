<!-- Accessibility settings and the accessibility statement (IS 5568 / WCAG 2.2 AA). -->
<script lang="ts">
  import { S, applyZoom, save } from '../core.ts';
  import { applyA11y, OPTS, ZOOMS } from '../a11y.ts';
  import { ISSUES } from '../feedback.ts';
  import TopBar from './TopBar.svelte';

  let on = $state({ ...S.a11y }),
    zoom = $state(S.zoom ?? 1);
  function toggle(k: keyof typeof on) {
    on[k] = !on[k];
    S.a11y = { ...on };
    save();
    applyA11y();
  }
  function setZoom(z: number) {
    applyZoom(z);
    zoom = z;
    save();
  }
  function reset() {
    S.a11y = on = {};
    setZoom(1);
    applyA11y();
  }
</script>

<TopBar back="" title="נגישות" />
<div class="panel center">
  <h2>הגדרות נגישות</h2>
  <div class="a11y">
    {#each OPTS as [k, ic, name, what] (k)}
      <button class="aopt" aria-pressed={!!on[k]} onclick={() => toggle(k)}>
        <span aria-hidden="true">{ic}</span><b>{name}</b><small>{what}</small>
      </button>
    {/each}
  </div>
  <h2>🔠 גודל הטקסט</h2>
  <div class="zooms" role="group" aria-label="גודל הטקסט">
    {#each ZOOMS as [z, l] (z)}
      <button
        class={['mode', { on: zoom === z }]}
        aria-pressed={zoom === z}
        style:font-size="{z}rem"
        onclick={() => setZoom(z)}
      >
        {l}
      </button>
    {/each}
  </div>
  <button class="btn2 alt" onclick={reset}>↺ איפוס הגדרות</button>
</div>
<details class="panel statement">
  <summary><h2>הצהרת נגישות</h2></summary>
  <p>
    האתר נבנה כך שיתאים לתקן הישראלי 5568 ולהנחיות WCAG 2.2 ברמה AA, לפי תקנות שוויון זכויות לאנשים עם מוגבלות (התאמות
    נגישות לשירות), תשע"ג־2013.
  </p>
  <h3>מה עשינו</h3>
  <ul>
    <li>
      אפשר לעבור על כל האתר במקלדת: Tab כדי לעבור, Enter או רווח כדי ללחוץ, ומקשי 1–4 כדי לבחור תשובה. המקום הנוכחי
      מסומן במסגרת בולטת.
    </li>
    <li>האתר מתאים לקוראי מסך: לכל דף יש כותרת, לכל כפתור יש שם, והודעות (נכון, לא נכון, מטבעות) מוקראות.</li>
    <li>כל טקסט אפשר גם לשמוע בלחיצה על 🔊, והשאלות מוקראות מעצמן.</li>
    <li>לכל פעולה של גרירה יש גם דרך בלחיצות, ולכל כתיבה בעיפרון יש גם תרגול בהקלדה.</li>
    <li>
      אפשר להגדיל טקסט, להגביר ניגודיות, לעצור אנימציות ולקבל יותר זמן במשחקים. האתר מכבד גם את הגדרת "הפחתת תנועה" של
      המכשיר.
    </li>
    <li>האתר עובד בטלפון, בטאבלט ובמחשב, לאורך ולרוחב, וגם בלי חיבור לאינטרנט.</li>
  </ul>
  <h3>מה עדיין לא נגיש</h3>
  <ul>
    <li>
      חלק מהשאלות בנויות על תמונה: ספירה, צורות, זוויות, קוביות, מגדל, צביעה וכתב יד. לתמונות האלה אין עדיין תיאור מלא
      לקורא מסך.
    </li>
    <li>את האתר בדקנו בכלים אוטומטיים ובמקלדת, ועוד לא עם אנשים שמשתמשים בקורא מסך.</li>
  </ul>
  <h3>נתקלתם בבעיה?</h3>
  <p>
    בתפריט שבראש כל מסך (שלושת הקווים) לוחצים על 🚩 "מצאתי טעות" וכותבים מה לא עובד. ההודעה נשמרת במכשיר, והורה שולח
    אותה אלינו מדוח ההתקדמות. אפשר גם לכתוב לנו ישירות <a href={ISSUES} target="_blank" rel="noopener">ב־GitHub</a>.
    הפנייה שם גלויה לכולם, אז אל תכתבו בה פרטים על ילדים.
  </p>
  <p class="hint">עודכן: דצמבר 2026</p>
</details>

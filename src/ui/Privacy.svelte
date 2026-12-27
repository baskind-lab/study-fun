<!-- Privacy: what the site keeps, where, and when something leaves the device. A change in one of these belongs here, too. -->
<script lang="ts">
  import { ISSUES } from '../feedback.ts';
  import { COUNTER } from '../visit-counter.ts';
  import TopBar from './TopBar.svelte';
</script>

<TopBar back="" title="פרטיות" />
<article class="panel statement">
  <h2>🔒 בקצרה</h2>
  <p>
    השמות, התשובות וההתקדמות נשמרים <b>רק במכשיר שלכם</b> ולא מגיעים אלינו. אין פרסומות, אין עוגיות, ולא צריך כתובת מייל או
    טלפון.
  </p>
  <h2>מה נשמר במכשיר</h2>
  <ul>
    <li>מה שבחרתם בהרשמה: שם (אפשר גם כינוי), בן או בת, כיתה, דמות וקוד סודי.</li>
    <li>מה שנעשה באתר: תשובות והתקדמות, מטבעות, ציורים, מילים להכתבה ודיווחים על טעויות.</li>
  </ul>
  <p>
    הכול נשמר בדפדפן. מי שמשתמש באותו מכשיר ובאותו דפדפן יכול להגיע לזה: הקוד הסודי מפריד בין הילדים, ואינו הגנה על מידע
    רגיש.
  </p>
  <h2>מתי משהו יוצא מהמכשיר</h2>
  <ul>
    <li>
      <b>כשנכנסים לאתר.</b> האתר מאוחסן ב־GitHub, וכמו בכל אתר, מי שמאחסן אותו מקבל את כתובת הרשת (IP) של המכשיר.
      <a
        href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement"
        target="_blank"
        rel="noopener"
      >
        מדיניות הפרטיות של GitHub
      </a>
    </li>
    <li>
      <b>כשעונים בקול.</b> הדפדפן הוא שהופך את הדיבור לטקסט, ויש דפדפנים ששולחים לשם כך את הקול לחברה שיצרה אותם. אלינו הקול
      לא מגיע, ותמיד אפשר לענות גם בלחיצה.
    </li>
    <li>
      <b>כשמקריאים.</b> חלק מהמשפטים נקראים בקול של המכשיר, ויש מכשירים שעושים זאת דרך האינטרנט.
    </li>
    <li>
      <b>כשאתם שולחים.</b> דוח בוואטסאפ, תזכורת ביומן של גוגל או דיווח על טעות יוצאים רק אם לחצתם ושלחתם. במחשב הדיווח נפתח
      כפנייה ב־GitHub, וכל אחד יכול לקרוא אותה.
    </li>
    {#if COUNTER}
      <li>
        <b>ספירת כניסות.</b> שירות GoatCounter סופר כמה פעמים נפתח כל מסך. הוא מקבל את שם המסך ואת רוחב התצוגה, וכמו כל אתר
        גם את כתובת הרשת. שם הילד והתשובות לא נשלחים.
      </li>
    {/if}
  </ul>
  <h2>איך מוחקים</h2>
  <p>
    שחקן אחד: ✕ לצד השם במסך "מי משחק?". הכול: מוחקים את נתוני האתר בהגדרות הדפדפן. קובץ גיבוי ששמרתם נשאר אצלכם עד
    שתמחקו אותו.
  </p>
  <h2>שאלות?</h2>
  <p>
    אפשר לכתוב לנו <a href={ISSUES} target="_blank" rel="noopener">ב־GitHub</a>. הפנייה גלויה לכולם, אז אל תכתבו בה
    פרטים על ילדים.
  </p>
  <p class="hint">עודכן: דצמבר 2026</p>
  <h2>תודות ורישיונות</h2>
  <ul>
    <li>מזג האוויר בחלון: <bdi>Open-Meteo.com (CC BY 4.0)</bdi></li>
    <li>הקול המוקלט: <bdi>BlueTTS (MIT), LibriTTS-R (CC BY 4.0)</bdi></li>
    <li>ציורי האימוג׳י: <bdi>Microsoft Fluent Emoji (MIT)</bdi></li>
    <li>הגופנים: <bdi>Rubik, Fredoka, Noto Sans Hebrew, Gveret Levin (OFL)</bdi></li>
    <li>צילומים וחומרים: <bdi>Poly Haven (CC0)</bdi></li>
    <li>צלילים: <bdi>Freesound, Kenney (CC0)</bdi></li>
    <li><a href="licenses.txt" target="_blank" rel="noopener">הקוד הפתוח שהאתר בנוי ממנו</a></li>
  </ul>
</article>

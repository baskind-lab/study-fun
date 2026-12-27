/**
 * ♿ Accessibility, to IS 5568 / WCAG 2.2 AA: the settings page with the accessibility statement,
 * page titles and screen-reader announcements on every screen.
 */
import { $, app } from './util.ts';
import { S } from './core.ts';
import type { A11y } from './core.ts';

export const OPTS: [A11y, icon: string, name: string, what: string][] = [
  ['contrast', '🌓', 'ניגודיות גבוהה', 'צבעים חזקים ורקע לבן'],
  ['still', '⏸️', 'עצירת אנימציות', 'בלי תנועה, הבהובים וקונפטי'],
  ['links', '🔗', 'הדגשת קישורים וכפתורים', 'מסגרת ברורה לכל מה שאפשר ללחוץ עליו'],
  ['font', '🔤', 'גופן קריא', 'גופן פשוט עם רווחים גדולים יותר'],
  ['slow', '🐢', 'יותר זמן', 'זמן כפול באתגר הזמן ובמרוץ הבלונים'],
];
export const ZOOMS: [number, string][] = [
  [1, 'רגיל'],
  [1.15, 'גדול'],
  [1.3, 'גדול מאוד'],
];

export function applyA11y() {
  for (const [k] of OPTS) document.documentElement.classList.toggle(`a-${k}`, !!S.a11y?.[k]);
}

/* ---------------- on every screen ---------------- */
const live = () => document.getElementById('live');
/** Say a short message to screen readers. */
const announce = (text: string) => {
  const l = live();
  if (!l) return;
  l.textContent = '';
  requestAnimationFrame(() => (l.textContent = text));
};

let lastHash: string | null = null;
function afterRender() {
  if (location.hash === lastHash) return;
  lastHash = location.hash;
  const h = app.querySelector<HTMLElement>('h1, .ttl:not(:empty)');
  const title = h?.textContent?.trim();
  document.title = title ? `${title} – לומדים עם חברים` : 'לומדים עם חברים';
  if (title) announce(title);
  // A new screen replaced the old one: start reading (and tabbing) from its heading.
  if (h && (document.activeElement === document.body || !document.activeElement?.isConnected)) {
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
  }
}
// in the next frame, with the screen laid out: to focus any earlier lays it out once more
new MutationObserver(() => requestAnimationFrame(afterRender)).observe(app, { childList: true, subtree: true });
$('#skip')?.addEventListener('click', () => {
  const t = app.querySelector<HTMLElement>('.game, .panel, .topics, h1') ?? app;
  t.tabIndex = -1;
  t.focus();
});
applyA11y();

/**
 * "Found a mistake?": a 🚩 on every learning screen. The report (which screen, what was on it, what is wrong)
 * is kept on this device; the progress report lists the reports and can send them to the site's maintainers.
 */
import { load, store, toast } from './core.ts';

interface Report {
  /** when (ms) */
  t: number;
  /** the screen (hash) */
  at: string;
  /** the screen's title */
  where: string;
  kind: string;
  note: string;
  /** the text that was on the screen */
  seen: string;
}
const KEY = 'reports';
/** Where whoever has a question or found a mistake writes to us. */
export const ISSUES = 'https://github.com/gulliver-studio/study-fun/issues/new';
const KINDS = ['❌ התשובה לא נכונה', '✏️ שגיאת כתיב או ניקוד', '🤔 משהו אחר'];

export const loadReports = (): Report[] => load(KEY, []);

/** A child or a parent says that something on this screen is wrong. */
export function reportMistake() {
  // Only the question of a game: other screens may show the child's name and progress, and a report can end up public.
  const inGame = /^#(game|balloons|speed)$/.test(location.hash),
    box = inGame ? (document.querySelector('#qp') ?? document.querySelector('#app')!) : document.createElement('div');
  const parts: string[] = [];
  const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  while (walk.nextNode())
    if (!walk.currentNode.parentElement?.closest('.top')) parts.push(walk.currentNode.textContent!);
  const seen = parts.join(' ').replace(/\s+/g, ' ').trim().slice(0, 400);
  // the heading of the home screen greets the child by name
  const where = document.querySelector(inGame ? 'h1' : 'h1.ttl')?.textContent.trim() ?? 'מסך ראשי';
  const d = document.createElement('dialog');
  d.className = 'flagd';
  d.innerHTML = `<form method="dialog"><h2>🚩 מְצָאתֶם טָעוּת?</h2><p class="sub">תּוֹדָה! זֶה עוֹזֵר לְתַקֵּן.</p>
  <div class="kinds">${KINDS.map((k, i) => `<label><input type="radio" name="k" value="${i}" ${i ? '' : 'checked'}><span>${k}</span></label>`).join('')}</div>
  <textarea name="note" maxlength="300" rows="2" placeholder="מה לא נכון? (לא חובה)"></textarea>
  <div class="row"><button class="btn2" value="send">📨 שליחה</button><button class="btn2 alt" value="">ביטול</button></div></form>`;
  document.body.append(d);
  // Saved on submit (right away), not on the dialog's later "close" event.
  const form = d.querySelector('form')!;
  form.addEventListener('submit', (e) => {
    if ((e.submitter as HTMLButtonElement | null)?.value !== 'send') return;
    const f = new FormData(form);
    const note = String(f.get('note') ?? '').trim();
    store(
      KEY,
      [
        ...loadReports(),
        { t: Date.now(), at: location.hash, where, kind: KINDS[Number(f.get('k'))]!, note, seen },
      ].slice(-50),
    );
    toast('תּוֹדָה! 🙏 הַהוֹרִים יִרְאוּ אֶת זֶה');
  });
  d.addEventListener('close', () => d.remove());
  d.showModal();
}
const asText = (r: Report) =>
  `${r.kind}\nמסך: ${r.where} (${r.at})\n${r.note ? `הערה: ${r.note}\n` : ''}${r.seen ? `על המסך: ${r.seen}\n` : ''}(${new Date(r.t).toLocaleString('he-IL')})`;

export const clearReports = () => localStorage.removeItem(KEY);
/** Send the reports on: the share sheet on phones (WhatsApp, mail…), elsewhere a ready-made GitHub issue. */
export async function sendReports(rs: Report[]) {
  const text = rs.map(asText).join('\n\n---\n\n');
  if (navigator.share) {
    try {
      await navigator.share({ title: 'טעויות באתר לומדים עם חברים', text });
    } catch {}
    return;
  }
  const url = `${ISSUES}?${new URLSearchParams({ title: `דיווח על ${rs.length} טעויות בתוכן`, body: text, labels: 'content' })}`;
  open(url.slice(0, 7800), '_blank', 'noopener');
}

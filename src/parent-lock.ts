/** Parents' lock: a sum a young child cannot do yet, asked before adding or deleting a player or changing the grade. */
import { rnd } from './util.ts';

export function adultGate(): Promise<boolean> {
  let right = 0;
  const d = document.createElement('dialog');
  d.className = 'flagd gate';
  d.innerHTML = `<form method="dialog"><h2>🔒 רק להורים</h2><p class="sub">כמה זה <b dir="ltr"></b>?</p>
  <input name="n" inputmode="numeric" autocomplete="off" maxlength="4" aria-label="התשובה" required>
  <div class="fb" role="alert"></div>
  <div class="row"><button class="btn2" value="ok">אישור</button><button class="btn2 alt" value="" formnovalidate>ביטול</button></div></form>`;
  const sum = d.querySelector('.sub b')!,
    answer = d.querySelector('input')!,
    note = d.querySelector('.fb')!;
  function ask() {
    const a = rnd(12, 39),
      b = rnd(6, 9);
    right = a * b;
    sum.textContent = `${a} × ${b}`;
    answer.value = '';
  }
  ask();
  document.body.append(d);
  return new Promise((done) => {
    let ok = false;
    d.querySelector('form')!.addEventListener('submit', (e) => {
      if ((e.submitter as HTMLButtonElement | null)?.value !== 'ok') return;
      ok = Number(answer.value) === right;
      if (ok) return;
      e.preventDefault(); // it stays open, says so, and asks another sum: guessing does not help
      ask();
      note.textContent = 'התשובה לא נכונה. הנה תרגיל אחר 🙂';
      answer.focus();
    });
    d.addEventListener('close', () => {
      d.remove();
      done(ok);
    });
    d.showModal();
  });
}

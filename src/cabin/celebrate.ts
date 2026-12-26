/** 🎉 End-of-game moment: the child's hero dances over the screen with the result. */
import { esc } from '../util.ts';
import { me } from '../core.ts';
import { avHTML } from './heroes.ts';
import { fireworks } from './effects.ts';
import { bringToLife } from './films.ts';

const RAIN = ['⭐', '🌟', '✨', '🎉', '💖', '🌈', '🎈', '⭐'];

export function celebrate(title: string, line: string) {
  const p = me();
  if (!p) return;
  const o = document.createElement('div');
  o.className = 'celebr';
  o.innerHTML = `<div class="cbox"><div class="crain">${RAIN.map((e, i) => `<i style="--i:${i}">${e}</i>`).join(
    '',
  )}</div><div class="chero">${avHTML(p.avatar, 150)}</div><h2>${esc(title)}</h2><p>${esc(line)}</p></div>`;
  document.body.append(o);
  bringToLife(o, 'cheer');
  fireworks(2);
  const close = () => o.remove();
  o.onclick = close;
  setTimeout(close, 2800);
  addEventListener('hashchange', close, { once: true });
}

/** The cuckoo clock's drawing and call (the clock is ui/CuckooClock.svelte), and the break it calls for after 20 minutes. */
import clock from '../images/wood/cuckoo-clock.webp';
import { outside } from './weather.svelte.ts';
import { tone } from '../sounds.ts';

/** The hour (1–12) and minute now. */
export const now = () => {
  const d = new Date();
  return [d.getHours() % 12 || 12, d.getMinutes()] as const;
};
const ticks = Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI) / 6,
    r1 = i % 3 ? 22.5 : 20.5;
  return `<line x1="${(60 + r1 * Math.sin(a)).toFixed(1)}" y1="${(113.5 - r1 * Math.cos(a)).toFixed(1)}" x2="${(60 + 24 * Math.sin(a)).toFixed(1)}" y2="${(113.5 - 24 * Math.cos(a)).toFixed(1)}" stroke="#3a2414" stroke-width="${i % 3 ? 1 : 2}"/>`;
}).join('');
/** The clock dresses for the season: snow and icicles in winter, flowers in spring, falling leaves in autumn. */
const flower = (x: number, y: number, c: string) =>
  `${[0, 72, 144, 216, 288].map((a) => `<circle cx="${(x + 3 * Math.cos((a * Math.PI) / 180)).toFixed(1)}" cy="${(y + 3 * Math.sin((a * Math.PI) / 180)).toFixed(1)}" r="2.4" fill="${c}"/>`).join('')}<circle cx="${x}" cy="${y}" r="1.8" fill="#f2c14e"/>`;
const leaf = (x: number, y: number, r: number, c: string) =>
  `<path d="M0 0 q5-6 10 0 q-5 6-10 0Z" transform="translate(${x} ${y}) rotate(${r})" fill="${c}"/>`;
const DRESS = {
  winter: `<path d="M-2 57 L60 5 L122 57 L117 61 q-3 4-6 0 L60 14 L9 61 q-3 4-6 0Z" fill="#fbfdff" stroke="#c8d6e8" stroke-width=".8"/>${[14, 24, 96, 106].map((x, i) => `<path d="M${x - 2} 62 L${x} ${69 + (i % 2) * 4} L${x + 2} 62Z" fill="#e6f2ff" stroke="#a9c4e0" stroke-width=".5"/>`).join('')}<path d="M14 147 q8-5 16 0 M90 147 q8-5 16 0" stroke="#fbfdff" stroke-width="4" stroke-linecap="round"/>`,
  spring: `${flower(24, 143, '#f08fb4')}${flower(36, 145, '#fff')}${flower(96, 143, '#b98be0')}${flower(84, 145, '#f08fb4')}`,
  summer: '',
  autumn: `${leaf(26, 46, 30, '#c8641e')}${leaf(88, 40, -20, '#d9a21e')}${leaf(100, 150, 60, '#a8442f')}${leaf(14, 152, -40, '#d9a21e')}`,
}[outside().looks];

/** One wing of the bird's little door. */
const wing = (side: string, d: string) =>
  `<path class="cq-door ${side}" d="${d}" fill="url(#cqw)" stroke="#2a1508" stroke-width=".8"/>`;

/** What moves or changes, over the carved clock (tools/woodwork.py). The pendulum is an element of its own behind it: it swings without the browser redrawing the whole clock. */
export const CUCKOO_SVG = `<span class="cq-pend"><svg viewBox="0 0 120 212" aria-hidden="true">
<defs><radialGradient id="brass" cx=".35" cy=".3"><stop stop-color="#fff3c0"/><stop offset=".3" stop-color="#e0b04a"/><stop offset=".75" stop-color="#8f6420"/><stop offset="1" stop-color="#55380e"/></radialGradient></defs>
<path d="M60 150v40" stroke="#8a6420" stroke-width="2"/><circle cx="60" cy="195" r="11" fill="url(#brass)"/><circle cx="60" cy="195" r="8" fill="none" stroke="#6b4814" stroke-width=".7"/></svg></span>
<svg viewBox="0 0 120 212" aria-hidden="true">
<defs><linearGradient id="cqw" x2="1"><stop stop-color="#8a5228"/><stop offset=".5" stop-color="#b87a44"/><stop offset="1" stop-color="#7a4522"/></linearGradient></defs>
<image href="${clock}" x="-4" y="-8" width="128" height="204"/>
<g filter="url(#lit3d)">${DRESS}</g>${ticks}
<g font-family="Rubik Variable,sans-serif" font-weight="800" font-size="8.5" fill="#3a2414" text-anchor="middle"><text x="60" y="99.5">12</text><text x="77" y="116.5">3</text><text x="60" y="133.5">6</text><text x="43" y="116.5">9</text></g>
<g class="cq-bird"><circle cx="60" cy="72" r="8" fill="#f2c14e"/><circle cx="57" cy="69" r="1.6" fill="#1a0d03"/><circle cx="63" cy="69" r="1.6" fill="#1a0d03"/><path d="M57 73 L60 79 L63 73Z" fill="#e07a2b"/><circle cx="54.5" cy="73" r="1.6" fill="#f0a090"/><circle cx="65.5" cy="73" r="1.6" fill="#f0a090"/><path d="M53 64 q7-6 14 0" fill="none" stroke="#c99a3a" stroke-width="2"/></g>
${wing('l', 'M60 58V82H48V70A12 12 0 0 1 60 58Z')}${wing('r', 'M60 58V82H72V70A12 12 0 0 0 60 58Z')}
<path class="cq-h" d="M58.3 116 L60 98 L61.7 116Z" fill="#2e1a0b"/>
<path class="cq-m" d="M59 117 L60 91 L61 117Z" fill="#a8442f"/>
<circle cx="60" cy="113.5" r="2.6" fill="url(#brass)"/>
</svg>`;

/** Cuck-oo, cuck-oo. */
export const cuckooCall = () =>
  tone([
    [784, 0.32],
    [622, 0.5],
    [784, 0.32],
    [622, 0.5],
  ]);

/* ---------- rest: after 20 minutes of practice the cuckoo calls for a short break ---------- */
const REST_MS = 20 * 60_000;
let since = Date.now();
/** Called when a round ends: true once the child has played 20 minutes since the last break. */
export function restDue(): boolean {
  if (Date.now() - since < REST_MS) return false;
  since = Date.now();
  cuckooCall();
  return true;
}

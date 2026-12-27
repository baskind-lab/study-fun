/** A word too long for its place (large text, a narrow phone) is written smaller, instead of spilling out or being cut. */
import { app, onNewWidth } from './util.ts';

const PLACES = '.opt, .wcard, .ttl, .again, .chip, .plaque, .btn2, .two a, .topic b, .tabs button';

/** Pixels. Text with nikud on an enlarged page is up to 3 wider than the place Safari gives it, however small it is written. */
const SLACK = 4;
/** Is what is written wider than the room between the paddings? (Shares of the box, so page zoom does not matter.) */
const text = document.createRange();
function tooLong(e: HTMLElement) {
  text.selectNodeContents(e);
  const ink = e.querySelector(':scope > .inkwrap'); // the ripple of a tap (haptics.ts) comes last, and is not text
  if (ink) text.setEndBefore(ink);
  const { paddingLeft, paddingRight } = getComputedStyle(e),
    room = (e.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)) / e.offsetWidth;
  return text.getBoundingClientRect().width > e.getBoundingClientRect().width * room + SLACK;
}
function fit() {
  let long = [...document.querySelectorAll<HTMLElement>(PLACES)];
  for (const e of long) e.style.fontSize = '';
  // a little smaller each turn; a turn measures everything and only then writes, so the page is laid out once a turn
  for (let turn = 0; turn < 7; turn++) {
    const sizes = long.filter(tooLong).map((e) => [e, parseFloat(getComputedStyle(e).fontSize)] as const);
    if (!sizes.length) return;
    for (const [e, size] of sizes) e.style.fontSize = `${size * 0.9}px`;
    long = sizes.map(([e]) => e);
  }
}
let asked = 0;
/** Once for all the changes of this frame. */
const soon = () => {
  cancelAnimationFrame(asked);
  asked = requestAnimationFrame(fit);
};
new MutationObserver(soon).observe(app, { childList: true, characterData: true, subtree: true });
// the size of the text and the readable font are set on the page itself
new MutationObserver(soon).observe(document.documentElement, { attributeFilter: ['class', 'style'] });
onNewWidth(soon);
document.fonts.addEventListener('loadingdone', soon);

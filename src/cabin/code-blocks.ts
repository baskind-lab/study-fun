/** 🧩 The blocks a program is made of, by Blockly (Apache 2.0). It is fetched only when a coding question opens. A new block takes its place by itself; it can be dragged to another. */
import * as Blockly from 'blockly/core';
import * as hebrew from 'blockly/msg/he';
import { NAMES, type CodeBlocks, type Move, type Step } from '../program.ts';

Blockly.setLocale(hebrew as unknown as Record<string, string>);

Blockly.Scrollbar.scrollbarThickness = 8;

const START = 'start',
  INSIDE = 'steps';
/** An arrow, turned; a bent one for a turn on the spot. */
const arrow = (turned: number) => `<path transform="rotate(${turned} 12 12)" d="M12 21V5M5 11l7-7 7 7"/>`,
  bent = '<path d="M5 20v-6a6 6 0 0 1 6-6h8M14 3l5 5-5 5"/>';
const ICONS: Record<Step['do'] | typeof START, string> = {
  up: arrow(0),
  right: arrow(90),
  down: arrow(180),
  left: arrow(270),
  ahead: arrow(0),
  turnRight: bent,
  turnLeft: `<g transform="matrix(-1 0 0 1 24 0)">${bent}</g>`,
  repeat: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 3v6h-6M20 12a8 8 0 0 1-14 5l-2-2M4 21v-6h6"/>',
  start: '<path fill="#fff" d="M7 4l13 8-13 8z"/>',
};
export const iconOf = (of: keyof typeof ICONS) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${ICONS[of]}</svg>`,
  )}`;
const icon = (of: keyof typeof ICONS) => ({ type: 'field_image', src: iconOf(of), width: 28, height: 28 });
const joins = { previousStatement: null, nextStatement: null };
Blockly.defineBlocksWithJsonArray([
  { type: START, message0: '%1 מַתְחִילִים', args0: [icon(START)], nextStatement: null, colour: '#b3541e' },
  ...(Object.keys(NAMES) as Move[]).map((move) => ({
    type: move,
    message0: `%1 ${NAMES[move]}`,
    args0: [icon(move)],
    ...joins,
    colour: move.startsWith('turn') ? '#2f6fb0' : '#3b8a3f',
  })),
  {
    type: 'repeat',
    message0: '%1 חוֹזְרִים %2 פְּעָמִים',
    args0: [
      icon('repeat'),
      { type: 'field_dropdown', name: 'times', options: [2, 3, 4, 5].map((n) => [`${n}`, `${n}`]) },
    ],
    message1: '%1',
    args1: [{ type: 'input_statement', name: INSIDE }],
    ...joins,
    colour: '#a8501a',
  },
]);
const look = Blockly.Theme.defineTheme('cabin', {
  name: 'cabin',
  base: Blockly.Themes.Zelos,
  fontStyle: { family: 'Rubik Variable, sans-serif', weight: '700', size: 13 },
  componentStyles: { workspaceBackgroundColour: 'transparent', scrollbarColour: '#8a5a2b' },
});

/** Opens an empty program in `box`; `changed` is told how many blocks it has, after every change. */
export function openBlocks(box: HTMLElement, changed: (n: number) => void): CodeBlocks {
  const space = Blockly.inject(box, {
    rtl: true,
    renderer: 'zelos',
    theme: look,
    sounds: false,
    media: './',
    trashcan: false,
    zoom: { startScale: 0.8 },
    move: { scrollbars: { vertical: true, horizontal: false }, drag: true, wheel: false },
  });
  space.configureContextMenu = (items) => void (items.length = 0);
  const start = space.newBlock(START);
  start.setDeletable(false);
  start.setMovable(false);
  start.initSvg();
  start.render();
  const { left, width } = space.getMetricsManager().getViewMetrics(true);
  start.moveTo(new Blockly.utils.Coordinate(left + width - 12, 12));
  /** The next block comes after this one. */
  let last: Blockly.BlockSvg = start;
  /** The last one, unless it was dragged away from the program: then the end. */
  const latest = () => (last.getRootBlock() === start ? last : start.lastConnectionInStack(true)!.getSourceBlock());

  space.addChangeListener((e) => {
    const { BLOCK_CREATE, BLOCK_DELETE, BLOCK_MOVE, CLICK } = Blockly.Events,
      id = (e as Blockly.Events.Click).blockId,
      tapped = e.type === CLICK && id && space.getBlockById(id);
    if (tapped) last = tapped;
    if (e.type !== BLOCK_CREATE && e.type !== BLOCK_DELETE && e.type !== BLOCK_MOVE) return;
    changed(start.getDescendants(false).length - 1);
    // the bench is as long as the program, so that every block of it is seen and can be tapped
    box.style.height = `${start.getHeightWidth().height * space.scale + 24}px`;
    Blockly.svgResize(space);
  });

  const read = (first: Blockly.Block | null): Step[] => {
    const steps: Step[] = [];
    for (let b = first; b; b = b.getNextBlock())
      steps.push(
        b.type === 'repeat'
          ? {
              id: b.id,
              do: 'repeat',
              times: Number(b.getFieldValue('times')),
              steps: read(b.getInputTargetBlock(INSIDE)),
            }
          : { id: b.id, do: b.type as Move },
      );
    return steps;
  };
  return {
    program: () => read(start.getNextBlock()),
    light: (id) => space.highlightBlock(id ?? null),
    add(kind) {
      const after = latest(),
        inside = after.getInput(INSIDE)?.connection;
      last = space.newBlock(kind);
      last.initSvg();
      last.render();
      (inside && !inside.isConnected() ? inside : after.nextConnection!).connect(last.previousConnection!);
      last.select();
      requestAnimationFrame(() => space.scrollBoundsIntoView(last.getBoundingRectangle(), 12));
    },
    remove() {
      const old = latest();
      if (old === start) return;
      last = old.getPreviousBlock() ?? old.getParent() ?? start;
      old.dispose(true);
      last.select();
    },
    close: () => space.dispose(),
  };
}

/**
 * Each subject's colours, a frame for each topic's picture, and the site's own drawings. Plain SVG, drawn here.
 */

/** Subject colours. */
export const TONES: Record<string, string> = {
  math: '#38bdf8',
  heb: '#f472b6',
  eng: '#34d399',
  tanakh: '#fbbf24',
  sci: '#2dd4bf',
  mol: '#fb7185',
  logic: '#a78bfa',
  time: '#38bdf8',
  fin: '#facc15',
};

/** A topic's picture, standing on a slice of a log. */
export const topicIcon = (pic: string) => `<span class="ticon"><span class="temo">${pic}</span></span>`;

/** An angle of `deg` degrees, turned by `rot`: two wooden sticks on a brass pin at (x, y), the opening between them shaded. */
export function sticks(x: number, y: number, len: number, deg: number, rot = 0): string {
  const at = (d: number, r: number) => {
    const a = (d * Math.PI) / 180;
    return `${(x + r * Math.cos(a)).toFixed(1)} ${(y - r * Math.sin(a)).toFixed(1)}`;
  };
  const both = `M${at(rot, len)}L${x} ${y}L${at(rot + deg, len)}`,
    line = (color: string, w: number) => `<path d="${both}" stroke="${color}" stroke-width="${w}"/>`,
    r = len * 0.42;
  return `<path d="M${x} ${y}L${at(rot, r)}A${r} ${r} 0 0 0 ${at(rot + deg, r)}Z" fill="#fff6d8" fill-opacity=".75" stroke="#6b3f1c" stroke-width=".8"/>
<g class="lit" fill="none" stroke-linecap="round" stroke-linejoin="round">${line('#6b3f1c', 9)}${line('#d39a56', 7)}${line('#e9bd80', 2)}</g>
<circle class="lit" cx="${x}" cy="${y}" r="5" fill="#e3b040" stroke="#7a5210" stroke-width="1"/>`;
}

/* ---------- things made by hand: drawn instead of emoji, lit from the top left like the rest of the cabin; their paints (wood, gold…) are in index.html, once for all ---------- */
const craft = (box: string, body: string, cls = '') =>
  `<svg class="craft ${cls}" viewBox="${box}" aria-hidden="true">${body}</svg>`;
const rivets = (xs: number[], y: number) =>
  xs.map((x) => `<circle cx="${x}" cy="${y}" r="1.3" fill="#a5a5ad"/>`).join('');
const BOX = `<path d="M7 33h58v23q0 3-3 3H10q-3 0-3-3z" fill="url(#paint-wood)" stroke="#2e1a0b" stroke-width="1.5"/><path d="M8 41h56M8 50h56" stroke="#3b210d" stroke-width="1" opacity=".7"/><path d="M13 45q9-2 18 0t20 0M12 54q12-1 22 0t24-1" fill="none" stroke="#3b210d" stroke-width=".6" opacity=".5"/>
<path d="M14 33h6v26h-6zM52 33h6v26h-6z" fill="url(#paint-iron)" stroke="#17171a" stroke-width=".6"/>${rivets([17, 55], 38)}${rivets([17, 55], 54)}`;
/** The chest at the end of the daily path: oak and iron, shut or open on its gold. */
export const chestArt = (open: boolean) =>
  craft(
    '0 0 72 64',
    open
      ? `<path d="M9 24q0-19 27-19t27 19l-3 6H12z" fill="#3b210d" stroke="#2e1a0b" stroke-width="1.5"/><path d="M13 24q1-15 23-15t23 15z" fill="#6b3c18"/>
<g stroke="#8f5f12" stroke-width=".8" fill="url(#paint-gold)"><circle cx="20" cy="30" r="6"/><circle cx="52" cy="30" r="6"/><circle cx="30" cy="27" r="6.5"/><circle cx="43" cy="27" r="6.5"/><circle cx="36" cy="31" r="7"/></g><path d="M47 18l2 4 4 1-4 2-2 4-2-4-4-2 4-1z" fill="#fff6cf"/>${BOX}`
      : `${BOX}<path d="M5 33v-7Q5 8 36 8t31 18v7z" fill="url(#paint-wood)" stroke="#2e1a0b" stroke-width="1.5"/><path d="M6 25q30-9 60 0M10 17q26-9 52 0" fill="none" stroke="#3b210d" stroke-width="1" opacity=".7"/><path d="M14 33V13l6-2.6V33zM52 33V10.4l6 2.6V33z" fill="url(#paint-iron)" stroke="#17171a" stroke-width=".6"/>${rivets([17, 55], 18)}${rivets([17, 55], 28)}<path d="M5 31h62v3.5H5z" fill="url(#paint-iron)"/><rect x="30" y="28" width="12" height="14" rx="2" fill="url(#paint-gold)" stroke="#5f3f0c"/><circle cx="36" cy="33.5" r="2" fill="#2e1a0b"/><path d="M35 34h2l.7 4.500h-3.400z" fill="#2e1a0b"/>`,
  );
/** The daily path: a parchment scroll on wooden rods, tied with a wax seal. */
export const scrollArt = craft(
  '0 0 72 64',
  `<path d="M14 10h44v44H14z" fill="#f3dfae" stroke="#a97c3a"/><path d="M14 10h5v44h-5zM53 10h5v44h-5z" fill="#c99f5a" opacity=".35"/><path d="M22 20h28M22 26h24M22 32h27M22 38h16" stroke="#8a6a3a" stroke-width="1.6" stroke-linecap="round" opacity=".75"/>
<path d="M44 45q6-4 3-10" fill="none" stroke="#a8442f" stroke-width="1.5" stroke-dasharray="2 2"/>
<g stroke="#2e1a0b"><rect x="8" y="5" width="56" height="9" rx="4.5" fill="#e9cf95"/><rect x="8" y="50" width="56" height="9" rx="4.5" fill="#e9cf95"/></g><path d="M11 9h50M11 54h50" stroke="#a97c3a" stroke-width="1" opacity=".7"/>
<g fill="url(#paint-wood)" stroke="#2e1a0b"><rect x="3" y="6.5" width="6" height="6" rx="2"/><rect x="63" y="6.5" width="6" height="6" rx="2"/><rect x="3" y="51.5" width="6" height="6" rx="2"/><rect x="63" y="51.5" width="6" height="6" rx="2"/></g>
<path d="M29 42l-3 12 5-3 3 4 1-12z" fill="#8a3424"/><circle cx="33" cy="42" r="6.5" fill="#b8432c" stroke="#6e2a1c"/><path d="M33 38l1.2 2.6 2.8.3-2.1 1.9.6 2.8-2.5-1.4-2.5 1.4.6-2.8-2.1-1.9 2.8-.3z" fill="#e58a6e"/>`,
);
/** A child's grade: a leather school satchel with brass buckles. */
export const satchelArt = craft(
  '0 0 72 64',
  `<path d="M26 14q0-10 10-10t10 10" fill="none" stroke="#4a240c" stroke-width="4"/><rect x="10" y="14" width="52" height="45" rx="7" fill="url(#paint-leather)" stroke="#3a1b08" stroke-width="1.5"/><path d="M10 21q0-7 7-7h38q7 0 7 7v13q-13 7-26 7t-26-7z" fill="#a9602a" stroke="#3a1b08" stroke-width="1.5"/><path d="M13 21q0-4 4-4h38q4 0 4 4v11q-12 6-23 6t-23-6z" fill="none" stroke="#f0c48a" stroke-width="1" stroke-dasharray="3 2.5" opacity=".8"/>
<g><path d="M20 30h7v18h-7zM45 30h7v18h-7z" fill="#5f2d0e" stroke="#3a1b08"/><g fill="none" stroke="#e3b040" stroke-width="2"><rect x="18.5" y="38" width="10" height="7" rx="1.5"/><rect x="43.5" y="38" width="10" height="7" rx="1.5"/></g></g>`,
);
export const keyArt = craft(
  '0 0 72 64',
  `<g transform="rotate(-38 36 32)"><path d="M33 28h33v7h-5v8h-6v-8h-5v6h-6v-6H33z" fill="url(#paint-lamp-brass)" stroke="#4a2a06" stroke-width="1.4"/><path d="M20 17a14.500 14.500 0 1 0 .1 0zM20 25a6.500 6.500 0 1 1-.1 0z" fill="url(#paint-lamp-brass)" fill-rule="evenodd" stroke="#4a2a06" stroke-width="1.4"/><path d="M36 30h28M9 27q3-7 11-7" fill="none" stroke="#fff3bd" stroke-width="1.4" stroke-linecap="round" opacity=".8"/></g>`,
);
/** The genie's old oil lamp: an iron cage around a glass with soot on it. */
export const lampArt = craft(
  '0 0 60 92',
  `<path d="M13 30Q8 5 30 4t17 26" fill="none" stroke="#2a2a30" stroke-width="2.4"/><path d="M13 30Q8 5 30 4" fill="none" stroke="#8d8d96" stroke-width=".7"/>
<path d="M24 13h12l2 6H22z" fill="url(#paint-lamp-iron)"/><path d="M19 19h22l5 9H14z" fill="url(#paint-lamp-brass)"/><path d="M14 28h32v3H14z" fill="url(#paint-lamp-iron)"/>
<path d="M19 31q-9 16-1 34h24q8-18-1-34z" fill="#9db4b0" fill-opacity=".45" stroke="#d9e6e2" stroke-opacity=".5"/><path class="glow" d="M19 31q-9 16-1 34h24q8-18-1-34z" fill="url(#paint-lamp-glow)"/>
<path d="M28 57h4v8h-4z" fill="url(#paint-lamp-brass)"/><g class="glow flame"><path d="M30 36q9 12 0 22-9-10 0-22z" fill="#fff7cf"/><path d="M30 46q5 7 0 12-5-5 0-12z" fill="#ff9a33"/></g>
<path d="M21 36q-5 13 0 25" fill="none" stroke="#fff" stroke-width="2.2" stroke-opacity=".65" stroke-linecap="round"/>
<path d="M13 30q-6 18 1 37M47 30q6 18-1 37M10 44h40M10 54h40" fill="none" stroke="#26262b" stroke-width="1.7"/>
<path d="M14 65h32l3 6H11z" fill="url(#paint-lamp-iron)"/><path d="M11 71h38q3 9-2 15H13q-5-6-2-15z" fill="url(#paint-lamp-brass)"/><path d="M12 78h36" stroke="#4a2a06" stroke-width=".8" opacity=".7"/><path d="M12 86h36v3H12z" fill="url(#paint-lamp-iron)"/>
<path d="M49 74h5" stroke="#2a2a30" stroke-width="2"/><circle cx="55.5" cy="74" r="3.2" fill="url(#paint-lamp-brass)" stroke="#4a2a06" stroke-width=".6"/>`,
);
/** Three brass bars: the menu. */
/** Cut into the wood of a button on top: in the shade, with light on the lower edge. */
const carved = (d: string) =>
  craft(
    '0 0 40 40',
    `<g fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" transform="translate(0 1.6)" stroke="#ffeec8" stroke-opacity=".8"/><path d="${d}" stroke="#4a2410"/></g>`,
  );
export const menuArt = carved('M6 9h28M6 20h28M6 31h28');
export const homeArt = carved('M4 21L20 7l16 14M9 19v15h22V19M20 34v-8');
export const backArt = carved('M6 20h27M22 8l12 12-12 12');
/** What stands on the menus' shelves, all of one height. */
export const bellArt = (muted: boolean) =>
  craft(
    '0 0 48 60',
    `<path d="M20 12q4-9 8 0v7h-8z" fill="url(#paint-wood)"/><path d="M24 17q14 2 14 20 1 8 6 13H4q5-5 6-13 0-18 14-20z" fill="url(#paint-gold)" stroke="#6b4a10"/><path d="M15 27q-2 6-3 18" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M4 50h40v3H4z" fill="#8f5f12"/><circle cx="24" cy="55" r="3.5" fill="#6b4a10"/>${muted ? '<path d="M7 18l34 34" stroke="#a8442f" stroke-width="5" stroke-linecap="round"/>' : ''}`,
  );
export const reportArt = craft(
  '0 0 48 60',
  `<path d="M6 10h36v47H6z" fill="url(#paint-wood)" stroke="#2e1a0b"/><path d="M10 15h28v38H10z" fill="#fdf6e0"/><path d="M17 6h14v8H17z" fill="url(#paint-gold)" stroke="#6b4a10"/><path d="M15 47V37M21 47V31M27 47v-7M33 47V25" stroke="#4f7d3a" stroke-width="4"/><path d="M13 48.500h22" stroke="#8a6a44" stroke-width="1.5"/>`,
);
export const infoArt = craft(
  '0 0 48 60',
  `<circle cx="24" cy="36" r="21" fill="url(#paint-gold)" stroke="#6b4a10"/><circle cx="24" cy="36" r="17.5" fill="none" stroke="#6b4a10" stroke-opacity=".5"/><circle cx="24" cy="26" r="3" fill="#3a2414"/><path d="M20 33h5v13M19 47h11" fill="none" stroke="#3a2414" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
);
/** A little flag on a wooden stand: a mistake was found. */
export const flagArt = craft(
  '0 0 48 60',
  `<path d="M12 54V6" stroke="#2e1a0b" stroke-width="5.5" stroke-linecap="round"/><path d="M12 54V6" stroke="#b97a3c" stroke-width="3" stroke-linecap="round"/><path d="M14 8q8-4 15 0t15 0v22q-8 4-15 0t-15 0z" fill="#b8432c" stroke="#6e2a1c" stroke-width="1.5"/><path d="M15 12q7-3 14 0t14 0" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><path d="M4 52h22l3 6H1z" fill="url(#paint-wood)" stroke="#2e1a0b"/>`,
);
/** A brass plate with a figure, arms open: accessibility. */
export const accessArt = craft(
  '0 0 48 60',
  `<circle cx="24" cy="36" r="21" fill="url(#paint-gold)" stroke="#6b4a10"/><circle cx="24" cy="36" r="17.5" fill="none" stroke="#6b4a10" stroke-opacity=".5"/><circle cx="24" cy="25" r="3.2" fill="#3a2414"/><path d="M14 31l7 2h6l7-2M21 33v7l-3 9M27 33v7l3 9M21 40h6" fill="none" stroke="#3a2414" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`,
);
/** A brass padlock, for privacy and the terms of use. */
export const lockArt = craft(
  '0 0 48 60',
  `<path d="M14 31V20a10 10 0 0 1 20 0v11" fill="none" stroke="#3a3a42" stroke-width="7"/><path d="M13 30V20a11 11 0 0 1 11-11" fill="none" stroke="#b9b9c2" stroke-width="2"/><rect x="6" y="29" width="36" height="28" rx="5" fill="url(#paint-gold)" stroke="#6b4a10"/><path d="M11 34h26" stroke="#fff" stroke-opacity=".6" stroke-width="2.5" stroke-linecap="round"/><circle cx="24" cy="41" r="4" fill="#3a2414"/><path d="M22.5 42h3l1.5 9h-6z" fill="#3a2414"/>`,
);
/** An open door with an arrow out of it: signing out. */
export const exitArt = craft(
  '0 0 24 24',
  '<path d="M4 3h10v4M14 17v4H4zM4 3l6 3v18l-6-3z" fill="none" stroke="#fbefd5" stroke-width="2" stroke-linejoin="round"/><path d="M13 12h8M18 8.500l3.500 3.500-3.500 3.500" fill="none" stroke="#ffc94d" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
);
/** An open book, for "learn". */
export const bookArt = craft(
  '0 0 64 48',
  `<path d="M3 9q14-5 29 1 15-6 29-1v33q-14-4-29 2-15-6-29-2z" fill="#8d3b2c" stroke="#4a1d14" stroke-width="1.5"/><path d="M6 7q13-5 26 2v32q-13-6-26-3z" fill="#fdf6e0" stroke="#c9b48a"/><path d="M58 7q-13-5-26 2v32q13-6 26-3z" fill="#f6e9c8" stroke="#c9b48a"/><path d="M11 14q8-2 16 1M11 20q8-2 16 1M11 26q8-2 16 1M11 32q8-2 16 1M53 14q-8-2-16 1M53 20q-8-2-16 1" fill="none" stroke="#8a6a44" stroke-width="1.8" stroke-linecap="round"/><path d="M38 34l5-7 4 4 3-3 4 5z" fill="#7ba35a"/><path d="M44 6v13l3-3 3 3V5z" fill="#a8442f"/>`,
);
/** A sharpened pencil, for "practise". */
export const pencilArt = craft(
  '0 0 64 48',
  `<g transform="rotate(-32 32 24)"><path d="M10 17h36v14H10z" fill="#e3b040"/><path d="M10 17h36v4.500H10z" fill="#f7dc88"/><path d="M10 27h36v4H10z" fill="#b97f1e"/><path d="M46 17l14 7-14 7z" fill="#f0d7a6"/><path d="M55 21.500l5 2.5-5 2.500z" fill="#2b2d33"/><path d="M5 17h5v14H5z" fill="#a5a5ad"/><path d="M-3 17h8v14h-8q-2-7 0-14z" fill="#d98a8a"/></g>`,
);
/** A school notebook and a pencil, for the dictation. */
export const notebookArt = craft(
  '0 0 64 56',
  `<path d="M8 7h38a3 3 0 0 1 3 3v39a3 3 0 0 1-3 3H8z" fill="#8d3b2c"/><path d="M8 7h34a3 3 0 0 1 3 3v36a3 3 0 0 1-3 3H8z" fill="#fdfaf0" stroke="#c9b48a"/><path d="M12 17h29M12 24h29M12 31h29M12 38h29" stroke="#a9c4dd" stroke-width="1.5"/><path d="M38 8v40" stroke="#d9776a" stroke-width="1.2"/><path d="M34 21q-4-5-8 0t-8 0M34 28q-3-4-7 0t-6 0" fill="none" stroke="#22304f" stroke-width="2" stroke-linecap="round"/><path d="M5 12h6M5 20h6M5 28h6M5 36h6M5 44h6" stroke="#6d737c" stroke-width="2.4" stroke-linecap="round"/><g transform="rotate(38 44 34)"><path d="M41 10h7v30h-7z" fill="#e3b040"/><path d="M41 10h2.5v30H41z" fill="#f5d77e"/><path d="M41 6h7v5h-7z" fill="#d98a8a"/><path d="M41 40h7l-3.5 8z" fill="#f0d7a6"/><path d="M43.3 45h2.400l-1.2 3z" fill="#2b2d33"/></g>`,
);
/** A brass magnifying glass, for the search. */
export const searchArt = craft(
  '0 0 32 32',
  `<path d="M19 20l9 9" stroke="#4a240c" stroke-width="6" stroke-linecap="round"/><path d="M20 21l7.5 7.5" stroke="#a9602a" stroke-width="3" stroke-linecap="round"/><circle cx="12.5" cy="12.5" r="9" fill="#dff0f5" fill-opacity=".7" stroke="#6b4a10" stroke-width="4"/><circle cx="12.5" cy="12.5" r="9" fill="none" stroke="#e3b040" stroke-width="2.2"/><path d="M7.5 11q1.5-4 5.5-4" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`,
);
/** A gold coin with a star, for prices and the purse. */
export const coinArt = craft(
  '0 0 24 24',
  `<circle cx="12" cy="12" r="11" fill="#8a5a10"/><circle cx="12" cy="11.5" r="10.5" fill="url(#paint-coin)" stroke="#9a6a18" stroke-width=".7" stroke-dasharray="1 1"/><circle cx="12" cy="11.5" r="7.8" fill="none" stroke="#a8741c" stroke-width=".8"/><path d="M12 6l1.6 3.5 3.8.4-2.8 2.6.8 3.700L12 14.300l-3.4 1.9.8-3.7-2.8-2.6 3.8-.4z" fill="#a8741c"/>`,
  'gold',
);

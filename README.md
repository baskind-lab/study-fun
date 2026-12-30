# לומדים עם חברים 🎈

A playful Hebrew (RTL) learning site for pre-K to grade 4 – maths, Hebrew, English, Torah, science and homeland – for phone,
tablet and computer. It installs as an app (PWA), works offline after the first visit, and keeps everything on the device.

Live: https://gulliver-studio.github.io/study-fun/

```bash
npm ci
npm run dev        # http://localhost:8765
npm run check      # types, lint, unused code, unit tests, build and the browser tests – what CI runs before each deploy
npm run weekly     # the long browser tests of once a week (npx playwright install, for all the browsers)
npm run looks      # the design changed on purpose: takes the pictures the screens are compared with again
npm run cover      # which lines of the site the unit tests ran (report: .preview/unit-coverage)
npm run mutants    # puts bugs in the code on purpose, and tells which of them no unit test noticed
npm run content    # proofreading report: nikud errors, words pointed two ways
```

Built with **Svelte 5**, **TypeScript**, **Vite** and **Vitest**; browser tests use Playwright (set `CHROME_PATH` to use an
installed Chromium). Every push to `main` is checked, deployed to GitHub Pages only if every check passed,
and compared with what the site then serves. Longer checks run once a week, on GitHub too, and tell by mail when something
is wrong. Prefer a ready-made package to code of our own: the tests stand on Playwright Test, the memory model on ts-fsrs.
Only a well-known one, though: signed by its own repository (provenance on npm), without install scripts or known weaknesses, few packages behind it, and at least
two weeks old (`.npmrc`). One exception: matter-js (the scales' physics) came before such signatures; it needs no other package,
and its files were compared with those in its repository.

## How it fits together

| Where             | What                                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `src/subjects.ts` | The table of contents: every subject, and its topics in the order a child sees them                                      |
| `src/*.ts`        | What runs the site: levels, coins, the round (`round.ts`), the daily path, the report                                    |
| `src/content/`    | What is learned: question generators, topics, word banks, explanations                                                   |
| `src/cabin/`      | How it looks alive: the home, the 3D friends, the squishies, effects                                                     |
| `src/device/`     | What the phone gives: voice, microphone, handwriting, vibration                                                          |
| `src/images/`     | The pictures, a folder for each kind; the scripts that make them are in `tools/`                                         |
| `src/sounds/`     | What is heard outside the cabin, the steps of the friends and the door                                                   |
| `src/ui/*.svelte` | The screens, and the parts they share (`TopBar`, `Options`, `Finish`, `Keypad`…)                                         |
| `src/app.ts`      | The router: "who plays?" opens first and alone, then `screens.ts`: the address (`#math`, `#shop`) → a screen             |
| `src/css/*.css`   | One file per screen; `base` and `theme` hold what screens share. `index.css` sets the order they win in                  |
| `tests/unit/`     | Rules every topic and question keeps, scoring, the report, spaced review, the parts of the screens (`components`)        |
| `tests/browser/`  | A real browser, at every push: every topic, every kind of answer, every link, screen sizes, looks, sounds, memory, speed |
| `tests/weekly/`   | Once a week: every question on every level, a child who presses everything; and the above on an iPhone and Firefox       |

One rule keeps it simple: **modules in `src/` never import a screen**; only `app.ts`, `screens.ts` (and other screens) do.

## Adding things

**A topic.** In the module of its kind in `src/content/` (`shapes-numbers-math.ts`, `reading.ts`, …) write a generator and a topic, then put the topic's id
in its place in `subjects.ts` (the helpers come from `util.ts`):

```ts
G_.double = (l) => {
  const n = rnd(1, 5 * l); // l is the level, 1–10
  return { q: 'כמה זה פעמיים?', html: eq(n), opts: numOpts(2 * n), ans: 2 * n };
};
Object.assign(GL, { double: 'הכפלה' }); // its name in the parent report

export const TOPICS: TopicsBy = {
  math: [
    { id: 'double', t: 'פי שניים', ic: '✌️', gr: [2, 3], g: ['double'], learn: tips('פי שניים = המספר ועוד עצמו.') },
  ],
};
```

A question written as a sum explains itself after a mistake (`content/solution-steps.ts`). For any other, add `how: ['a step', 'the answer']`; `why` on
an option says what that wrong answer is.

`gr` is the school stages it is for (0 pre-K, 1 kindergarten, 2–5 grades 1–4). The board, practice, levels, the daily path, the
report and the bonus games follow by themselves; `npm test` says what is missing.

**A science or homeland topic.** Its name in `content/science.ts` / `content/homeland.ts`, its cards and questions in the `-cards.ts` beside it. The questions go from the easy
to the hard, `asks` and then `deep`: each level asks from its own part of them (`forLevel` in `util.ts`).

**A kind of answer** (besides choosing, typing, paying…). A component that takes `{ q }` and calls `correct()` or `miss()` from
`round.ts`; add it to `ANSWERS` in `ui/Round.svelte` and to `type` in `types.ts`.

**A screen.** `ui/Name.svelte` (start it with `<TopBar back="" title="…" />`), a line in `screens.ts`, and `css/name.css` listed in
`css/index.css`.

**A bonus game.** Add it to `ARC` in `arcade.ts` with a `start`, as `memory.ts` does; end it with `ui/Finish.svelte`.

**The week's words.** `public/words.json` is the list for everyone; a parent pastes the teacher's message in the report, for one child, until the dictation (`dictation.ts`).

**Something to build on a journey.** A line in `BUILDS` (`journey.ts`: what is missing, its ten parts, and what is said at the end) and a model in
`tools/outdoors.py`, which takes the pictures of the world outside the cabin with [Blender](https://www.blender.org/): `pip install bpy pillow openexr`, then
`python tools/outdoors.py <folder> <season> <scene>` for each season (minutes each). The place is a real photograph taken all around, and what is built stands in
its light; the depth of each view, saved with it, lets it move with the phone and the wind (`cabin/living-view.ts`). The photographs, trees and materials are from
[Poly Haven](https://polyhaven.com/), CC0. `ui/Landscape.svelte`
shows them wherever the outside is seen, with the season, the hour and the weather of now.

**A friend from the woods.** A name in `cabin/heroes.ts` and a model in `tools/friends.ts` (soft lumps of clay, `tools/clay.ts`). Then `node tools/films.ts <folder>/films`
and `python tools/friends.py <folder> <id>` give it fur and film it in Blender: at rest, cheering, sad and walking (`cabin/films.ts` plays them). The
visitors of the home screen are in `cabin/visitors.ts` and `tools/visitors.ts`.

**The icon of the app** is drawn by `node tools/icon.mjs`: friends from the woods behind an open book.

**A squishy.** A line in `cabin/squishy-kinds.ts` and a model in `tools/squishy-models.ts`, then `node tools/squishies.mjs <kind>-<colour>` takes its
picture. It appears in the shop and as a prize by itself.

**Something on the window sill.** A model in `tools/window-sill.mjs`, which takes its picture, and for a holiday a line in `cabin/window-sill.ts`.

**The weather in the window** is the real one in Chamonix (`cabin/weather.svelte.ts`), from [Open-Meteo](https://open-meteo.com/) (CC BY 4.0). GitHub asks for it
every three hours (`tools/weather.mjs`, `.github/workflows/weather.yml`); the phone asks only this site. In the heat an air conditioner takes the stove's place.

**Something read aloud.** What the site reads again and again is recorded (`public/voice`): `node tools/spoken-texts.mjs > texts.json`
collects the sentences and `tools/voice.py` records the new ones, said by their nikud (`tools/nikud_sounds.py`). The device's own voice reads the rest. The voice is Noa of
[BlueTTS](https://github.com/maxmelichov/BlueTTS) (MIT; trained on LibriTTS-R, CC BY 4.0).

**The tower of blocks.** `cabin/tower.ts` is what falls and what stands ([Rapier](https://rapier.rs)), `cabin/tower-view.ts` its picture
([three.js](https://threejs.org), a meadow of Poly Haven), and `content/tower.ts` the questions. All of it is fetched only when the game opens.

**A sound of nature.** Real recordings (CC0), in `src/sounds`: `tools/nature_sounds.py` cuts them into loops, and `cabin/nature-sounds.ts` says where, when
and from which side each is heard.

**A new emoji** – write it as usual, then run `python3 tools/emoji_fonts.py`: it makes the 3D picture (Microsoft Fluent Emoji, MIT
licence) that the site shows in its place, as a tiny font. A unit test tells when one is missing.

**Coding.** `content/coding.ts` makes the trails, `program.ts` is what the blocks do, `cabin/code-blocks.ts` the blocks themselves
([Blockly](https://www.blockly.com), Apache 2.0, fetched only when a coding question opens) and `ui/CodePath.svelte` the woods they are
walked in. The pictures in `images/trail` are of [Poly Haven](https://polyhaven.com) (CC0), by `tools/window-sill.mjs`; the ground is its
`forrest_ground_01` and `dirt_floor`.

**Lighthouse.** Every push measures the first screen (`tests/browser/lighthouse.test.mjs`): speed, accessibility and good practice.

## Content checks

`npm test` asks every generator hundreds of questions on every level, and fails if a question has no right answer or two, not
exactly four options, a wrong sum, a nikud mistake, an English word that is not a word, a picture a phone cannot draw, or a picture that gives the answer away.
Sums, shapes, money, sudoku and the like are also read and solved a second time, by code of their own (`second-opinion.test.ts`).

Children and parents can tap 🚩 in the menu of any screen to report a mistake; the reports wait in the parent report, ready to send.

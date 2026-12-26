/** Every screen of a child who is in: location.hash → a Svelte component of ui/. It comes after the first screen, "who plays?" (app.ts). */
import { show } from './ui/screen.ts';
import Board from './ui/SubjectBoard.svelte';
import A11yPage from './ui/Accessibility.svelte';
import BooksPage from './ui/Books.svelte';
import DailyPage from './ui/Daily.svelte';
import ShopPage from './ui/Shop.svelte';
import CertPage from './ui/Certificate.svelte';
import ReportPage from './ui/Report.svelte';
import { weekWords } from './dictation.ts';
import HomePage from './ui/Home.svelte';
import OutsidePage from './ui/Outside.svelte';
import LearnPage from './ui/Learn.svelte';
import MemoryPage from './ui/Memory.svelte';
import FinishPage from './ui/Finish.svelte';
import BalloonsPage from './ui/Balloons.svelte';
import SpeedPage from './ui/TimeChallenge.svelte';
import RoundPage from './ui/Round.svelte';
import { B, SP, balFinish, spFinish } from './arcade.ts';
import { booksFor } from './content/books.ts';
import './content/word-banks.ts';
import { contentReady, loadContent } from './content/knowledge.ts';
import { MEM } from './memory.ts';
import { bringCabin } from './cabin/outdoors.ts';
import { enterRoom } from './cabin/rooms.ts';
import { G, roundFinish, start } from './round.ts';
import { SUB } from './content/subjects.ts';
import { render } from './app.ts';

/** Screens that most visits do without: their code comes when they are asked for. */
const LATER: Record<string, () => Promise<(id?: string) => void>> = {
  story: async () => {
    const { default: Adventure } = await import('./ui/Adventure.svelte');
    return (id) => show(Adventure, { id });
  },
  draw: async () => {
    const { default: DrawFriend } = await import('./ui/DrawFriend.svelte');
    return () => show(DrawFriend, {});
  },
  journey: async () => {
    const { default: Journey } = await import('./ui/Journey.svelte');
    return () => show(Journey, {});
  },
};
const home = () => show(HomePage, {});
/** Opens the screen of `h`; `from` is the one before it: a round started from a link returns there (the board, a book list, the daily path). */
export function open(h: string, from: string) {
  weekWords();
  const subject = SUB[h.replace('books-', '').split('-')[0]!];
  // a round, a game and their end stay in the room they were opened from; outside, the landscape takes the place of what was there
  if (subject || !/^(game|balloons|speed|memory|outside|journey)$/.test(h)) enterRoom(subject?.id);
  if (h === 'shop') return show(ShopPage, {});
  if (h === 'cert') return show(CertPage, {});
  if (h === 'a11y') return show(A11yPage, {});
  const [screen, id] = h.split('-'),
    later = LATER[screen!];
  if (later)
    return void Promise.all([later(), loadContent()]).then(([open]) => location.hash.slice(1) === h && open(id));
  if (h === 'daily') return show(DailyPage, {});
  const books = h.startsWith('books-') && booksFor(h.slice(6));
  if (books) return show(BooksPage, books);
  if (h.startsWith('books-')) return void (location.hash = h.slice(6));
  if (h === 'memory') return MEM ? show(MemoryPage, MEM) : home();
  if (!h) return home();
  if (h === 'search') return show(HomePage, { seek: true });
  if (h === 'outside') return show(OutsidePage, {});
  if (h === 'report') return show(ReportPage, {});
  if (h === 'game' && G?.done && G.task) return void location.replace('#journey');
  if (h === 'game') return !G ? home() : G.done ? show(FinishPage, roundFinish()) : show(RoundPage, {});
  if (h === 'balloons') return !B ? home() : B.fin ? show(FinishPage, balFinish()) : show(BalloonsPage, {});
  if (h === 'speed') return !SP ? home() : SP.fin ? show(FinishPage, spFinish()) : show(SpeedPage, {});
  const [s = '', t, m = ''] = h.split('-'),
    sub = SUB[s];
  if (!sub) return home();
  if (!t) return show(Board, { s: sub });
  if (!contentReady()) return void loadContent().then(render); // cards and questions arrive after the home screen
  const tp = sub.topics.find((x) => x.id === t);
  if (!tp) return show(Board, { s: sub });
  if (m === 'learn') return tp.mix ? show(Board, { s: sub }) : show(LearnPage, { s: sub, t: tp });
  // "practise" goes straight into a round; its way back is the screen the link was on
  return start(sub, tp, /^(game|balloons|speed|memory)$|-play$/.test(from) ? s : from);
}
/** What the next screens need, brought while the child signs in. */
export function getReady() {
  bringCabin();
  void loadContent();
}

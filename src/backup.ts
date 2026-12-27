/**
 * 💾 Backup and moving to another device: the parent saves a file with every player's progress,
 * and opens it on the new phone or tablet (behind the parents' lock). Nothing of the child leaves the device otherwise.
 */
import { S } from './core.ts';
import type { Player } from './types.ts';

const APP = 'lomdim';
const MAX_BYTES = 2_000_000;

/** The backup file's text. */
export const backupText = (data: unknown = S) => JSON.stringify({ app: APP, v: 1, at: new Date().toISOString(), data });

const isPlayer = (p: unknown): p is Player => {
  const x = p as Player;
  return (
    !!x &&
    typeof x === 'object' &&
    typeof x.name === 'string' &&
    x.name.length > 0 &&
    x.name.length <= 40 &&
    Array.isArray(x.hist) &&
    Array.isArray(x.squishies) &&
    (x.mist === undefined || (Array.isArray(x.mist) && x.mist.every((m) => m && typeof m === 'object'))) &&
    typeof x.coins === 'number'
  );
};
/** Reads a backup file: the saved data, or why it cannot be used. */
export function parseBackup(text: string): { data: typeof S } | { error: string } {
  if (text.length > MAX_BYTES) return { error: 'הקובץ גדול מדי' };
  let f: { app?: string; v?: number; data?: typeof S };
  try {
    // names and drawings from the file end up on the page: no text in it may carry markup (`k` is only compared)
    f = JSON.parse(text, (k, v) => (typeof v === 'string' && k !== 'k' ? v.replace(/[<>]/g, '') : v));
  } catch {
    return { error: 'זה לא קובץ גיבוי' };
  }
  if (f?.app !== APP || f.v !== 1 || !f.data) return { error: 'זה לא קובץ גיבוי של האתר' };
  const { players } = f.data;
  if (!Array.isArray(players) || !players.length || players.length > 20 || !players.every(isPlayer))
    return { error: 'בקובץ אין שחקנים תקינים' };
  // a mistake kept as a drawing (not as a recipe to draw it again) has lost its markup
  for (const p of players) p.mist = p.mist?.filter((m) => !m.q);
  return { data: f.data };
}

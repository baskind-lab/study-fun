/** 🔑 A player's secret code. It is not kept, only its hash; so nobody can tell a forgotten one, and a parent picks a new one. */
import { mount, unmount } from 'svelte';
import { save, toast } from './core.ts';
import { adultGate } from './parent-lock.ts';
import type { Player } from './types.ts';
import NewCode from './ui/NewCode.svelte';

export const codeHash = (c: string) => {
  let h = 5381;
  for (const ch of 'hmf:' + c) h = ((h << 5) + h + ch.charCodeAt(0)) | 0;
  return h.toString(36);
};
/** Behind the parents' lock: a new code for a player. True once it is changed. */
export async function newCode(p: Player) {
  if (!(await adultGate())) return false;
  const code = await new Promise<string>((done) => {
    const asked = mount(NewCode, {
      target: document.body,
      props: {
        name: p.name,
        done(chosen: string) {
          void unmount(asked);
          done(chosen);
        },
      },
    });
  });
  if (!code) return false;
  p.code = codeHash(code);
  save();
  toast('הקוד הוחלף 🔑');
  return true;
}

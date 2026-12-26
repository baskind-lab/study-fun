/**
 * 🧱 A tower of wooden blocks in a meadow: a block hangs from a rope and sways, and once let go it falls, lands and stays or topples
 * (Rapier). Here is all but the picture (tower-view.ts). Lengths are in metres; y is up, and the tower stands on y = 0.
 */
import type { RigidBody } from '@dimforge/rapier3d';

export type Physics = typeof import('@dimforge/rapier3d');
/** How high the tower should be, whatever its number, and how wide a block is. */
export const TALL = 4.2,
  WIDE = 1.15;
/** The round of wood that the tower stands on; the grass is below it. */
export const STAGE = { radius: 0.95, high: 0.32 };
const STEP = 1 / 60,
  /** a block hangs this far above the tower */
  ABOVE = 1.1;

export interface Block {
  /** its number: how high it is */
  v: number;
  body: RigidBody;
}

/** @param goal the height to reach, @param sway how far the rope swings to each side */
export function newTower({ World, RigidBodyDesc, ColliderDesc }: Physics, goal: number, sway: number) {
  const world = new World({ x: 0, y: -9.81, z: 0 }),
    unit = TALL / goal,
    blocks = new Map<number, Block>();
  world.timestep = STEP;
  world.createCollider(
    ColliderDesc.cylinder(STAGE.high / 2, STAGE.radius)
      .setTranslation(0, -STAGE.high / 2, 0)
      .setFriction(1),
  );
  world.createCollider(
    ColliderDesc.cuboid(30, 0.5, 30)
      .setTranslation(0, -STAGE.high - 0.5, 0)
      .setFriction(1),
  );
  let hanging: { id: number; v: number } | undefined,
    time = 0,
    calm = 0;
  const top = () => Math.max(0, ...[...blocks.values()].map(({ v, body }) => body.translation().y + (v * unit) / 2)),
    /** Where the hanging block is now. */
    rope = () => ({ x: Math.sin(time * 2) * sway, y: top() + ABOVE + (hanging!.v * unit) / 2 });

  /** The blocks that are not part of the tower: they do not lie straight, each on the one before it. */
  function fallen(): number[] {
    const rest = new Map(blocks);
    let high = 0;
    for (;;) {
      const next = [...rest].find(([, { v, body }]) => {
        const { x, z } = body.rotation(),
          level = 1 - 2 * (x * x + z * z); // how much of "up" is still up
        return level > 0.97 && Math.abs(body.translation().y - (high + v / 2) * unit) < 0.12;
      });
      if (!next) return [...rest.keys()];
      rest.delete(next[0]);
      high += next[1].v;
    }
  }
  return {
    unit,
    blocks,
    top,
    hanging: () => hanging && { ...hanging, ...rope() },
    /** Hangs block `id` on the rope; none: the rope goes away. */
    hang(id?: number, v = 0) {
      hanging = id === undefined ? undefined : { id, v };
    },
    drop() {
      if (!hanging) return;
      const { id, v } = hanging,
        { x, y } = rope(),
        body = world.createRigidBody(
          RigidBodyDesc.dynamic()
            .setTranslation(x, y, 0)
            .setLinvel(Math.cos(time * 2) * sway * 0.3, 0, 0),
        );
      world.createCollider(
        ColliderDesc.roundCuboid(WIDE / 2 - 0.03, (v * unit) / 2 - 0.03, WIDE / 2 - 0.03, 0.03)
          .setFriction(0.9)
          .setRestitution(0.05),
        body,
      );
      blocks.set(id, { v, body });
      hanging = undefined;
      calm = 0;
    },
    /** Takes a block away; what was on it falls. */
    take(id: number) {
      const block = blocks.get(id);
      if (!block) return;
      world.removeRigidBody(block.body);
      blocks.delete(id);
      for (const { body } of blocks.values()) body.wakeUp();
      calm = 0;
    },
    /** One moment of 1/60 second. The blocks that fell, once all has been at rest for a while. */
    step(): number[] | undefined {
      time += STEP;
      world.step();
      const rests = [...blocks.values()].every(({ body }) => {
        const [v, w] = [body.linvel(), body.angvel()];
        return Math.hypot(v.x, v.y, v.z) + Math.hypot(w.x, w.y, w.z) < 0.06;
      });
      calm = rests ? calm + 1 : 0;
      return calm > 20 ? fallen() : undefined;
    },
    free: () => world.free(),
  };
}

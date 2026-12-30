/**
 * 🧊 Solids in 3D on a plain canvas: lit like wood in the cabin, with their edges and corners marked, turning slowly;
 * the child turns them with a finger to count. Every solid here is convex, so its front faces never hide one another.
 */
import { still } from '../core.ts';
import { clamp } from '../util.ts';

export type Solid = 'cube' | 'box' | 'pyramid' | 'cylinder' | 'sphere' | 'cone';
type Vec = [x: number, y: number, z: number];
/** A flat face: its corners in order, and which of its sides are edges of the solid (all of them unless listed). */
interface Face {
  p: Vec[];
  lines?: number[];
}

/** The place of a solid in a question or a learn page. */
export const solidSlot = (kind: Solid) => `<div class="solid3d" data-solid="${kind}" title="מסובבים עם האצבע"></div>`;

const ROUND = 48; // sides that make a circle
const ring = (r: number, y: number): Vec[] =>
  Array.from({ length: ROUND }, (_, i) => {
    const a = (i / ROUND) * 2 * Math.PI;
    return [r * Math.cos(a), y, r * Math.sin(a)];
  });
function box(w: number, h: number, d: number): Face[] {
  const v = Array.from({ length: 8 }, (_, i): Vec => [
    (i & 1 ? w : -w) / 2,
    (i & 2 ? h : -h) / 2,
    (i & 4 ? d : -d) / 2,
  ]);
  return ['0132', '4576', '0154', '2376', '0264', '1375'].map((f) => ({ p: [...f].map((i) => v[+i]!) }));
}
/** The faces of each solid, and its corners; a ball has none and is drawn as a circle. */
function body(kind: Solid): { faces: Face[]; corners: Vec[] } {
  if (kind === 'cube' || kind === 'box') {
    const faces = kind === 'cube' ? box(1.2, 1.2, 1.2) : box(1.8, 0.9, 1);
    return { faces, corners: [...faces[0]!.p, ...faces[1]!.p] };
  }
  if (kind === 'sphere') return { faces: [], corners: [] };
  if (kind === 'pyramid') {
    const top: Vec = [0, 0.7, 0],
      base = (
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ] as const
      ).map(([x, z]): Vec => [x * 0.67, -0.7, z * 0.67]);
    return {
      faces: [{ p: base }, ...base.map((b, i) => ({ p: [b, base[(i + 1) % 4]!, top] }))],
      corners: [top, ...base],
    };
  }
  const cone = kind === 'cone',
    low = ring(cone ? 0.8 : 0.7, cone ? -0.75 : -0.7),
    top: Vec = [0, 0.75, 0],
    high = cone ? low.map(() => top) : ring(0.7, 0.7);
  return {
    faces: [
      { p: low },
      ...(cone ? [] : [{ p: high }]),
      ...low.map((b, i) => {
        const j = (i + 1) % ROUND;
        return { p: cone ? [b, low[j]!, top] : [b, low[j]!, high[j]!, high[i]!], lines: cone ? [0] : [0, 2] };
      }),
    ],
    corners: cone ? [top] : [],
  };
}

const CAMERA = 4.7;
/** Lamp light on a surface facing `n`: a warm wood colour, darker as it turns away. */
const wood = ([x, y, z]: Vec) => {
  const l = 0.5 + 0.55 * Math.max(0, x * -0.37 + y * 0.56 + z * 0.74);
  return `rgb(${[244, 205, 142].map((c) => Math.min(255, Math.round(c * l))).join()})`;
};

/** Draws `kind` into `el` and keeps it turning until the element leaves the page. */
function mountSolid(el: HTMLElement, kind: Solid, stopped: boolean) {
  const c = document.createElement('canvas'),
    g = c.getContext('2d'),
    size = el.clientWidth || 200,
    { faces, corners } = body(kind);
  if (!g) return;
  c.width = c.height = size * Math.min(devicePixelRatio || 1, 2);
  c.style.width = c.style.height = `${size}px`;
  el.replaceChildren(c);
  let ax = 0.55,
    ay = -0.6,
    drag: [x: number, y: number] | null = null;

  const turn = ([x, y, z]: Vec): Vec => {
    const x1 = x * Math.cos(ay) + z * Math.sin(ay),
      z1 = z * Math.cos(ay) - x * Math.sin(ay);
    return [x1, y * Math.cos(ax) - z1 * Math.sin(ax), y * Math.sin(ax) + z1 * Math.cos(ax)];
  };
  const at = ([x, y, z]: Vec): [number, number] => {
    const k = (c.width * 1.56) / (CAMERA - z);
    return [c.width / 2 + x * k, c.width / 2 - y * k];
  };
  function ball(x: number, y: number, r: number, color: (n: Vec) => string) {
    // rings of light, smaller and nearer the lamp
    for (let i = 0; i < 40; i++) {
      const t = i / 40,
        s = Math.sqrt(1 - t * t);
      g!.fillStyle = color([-0.37 * t - 0.5 * s * (1 - t), 0.56 * t - 0.5 * s * (1 - t), 0.74 * t + 0.2 * s]);
      g!.beginPath();
      g!.arc(x - r * 0.33 * t, y - r * 0.4 * t, r * (1 - t) ** 0.8, 0, 7);
      g!.fill();
    }
  }
  function draw() {
    g!.clearRect(0, 0, c.width, c.width);
    if (kind === 'sphere') return ball(c.width / 2, c.width / 2, c.width * 0.29, wood);
    const seen = new Set<Vec>(),
      edges = new Path2D();
    for (const { p, lines } of faces) {
      const q = p.map(turn),
        [a, b, d] = q as [Vec, Vec, Vec],
        u = b.map((v, i) => v - a[i]!) as Vec,
        w = d.map((v, i) => v - a[i]!) as Vec;
      let n: Vec = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const mid = [0, 1, 2].map((i) => q.reduce((s, v) => s + v[i]!, 0) / q.length) as Vec,
        out = n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2],
        len = Math.hypot(...n) * Math.sign(out);
      n = n.map((v) => v / len) as Vec;
      if (n[2] * CAMERA <= n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2]) continue; // faces away from the child
      const xy = q.map(at);
      g!.fillStyle = g!.strokeStyle = wood(n);
      g!.lineWidth = 1;
      g!.beginPath();
      for (const v of xy) g!.lineTo(...v);
      g!.closePath();
      g!.fill();
      g!.stroke(); // no seams between the narrow sides of a round solid
      for (const i of lines ?? xy.keys()) {
        edges.moveTo(...xy[i]!);
        edges.lineTo(...xy[(i + 1) % xy.length]!);
      }
      for (const v of p) seen.add(v);
    }
    g!.lineWidth = c.width / 110;
    g!.lineCap = 'round';
    g!.strokeStyle = '#3a2414';
    g!.stroke(edges);
    for (const v of corners)
      if (seen.has(v)) ball(...at(turn(v)), c.width / 42, ([, , z]) => (z > 0.6 ? '#ff8a80' : '#d9343a'));
  }

  // turning by finger; between drags it keeps turning slowly (not when motion is off)
  c.onpointerdown = (e) => {
    drag = [e.clientX, e.clientY];
    c.setPointerCapture(e.pointerId);
  };
  c.onpointermove = (e) => {
    if (!drag) return;
    ay += (e.clientX - drag[0]) * 0.012;
    ax = clamp(-1.3, ax + (e.clientY - drag[1]) * 0.012, 1.3);
    drag = [e.clientX, e.clientY];
    if (stopped) draw();
  };
  c.onpointerup = c.onpointercancel = () => (drag = null);
  const frame = () => {
    if (!el.isConnected) return;
    if (!drag) ay += 0.006;
    draw();
    requestAnimationFrame(frame);
  };
  if (stopped) draw();
  else frame();
}
/** Turns every slot inside `root` into a 3D solid. */
export function hydrateSolids(root: HTMLElement) {
  for (const el of root.querySelectorAll<HTMLElement>('.solid3d:empty'))
    mountSolid(el, el.dataset.solid as Solid, still());
}

/** 🧱 Modelling in clay: lumps that melt into each other, and the mesh of their surface. */
export type Vec = [x: number, y: number, z: number];
/** A lump: a ball stretched by `s`, a rounded stick from `a` to `b` (radius `r`, and `r2` at its end), or a flat outline. */
export interface Lump {
  /** its colour, #rrggbb */
  c: string;
  a: Vec;
  b?: Vec;
  r?: number;
  r2?: number;
  s?: Vec;
  /** a flat shape in the x-y plane, `r` thick, placed at `a` */
  outline?: [x: number, y: number][];
  /** how softly it melts into the lumps before it */
  k?: number;
  /** also on the other side of the body */
  twin?: boolean;
}
/** A piece that moves on its own, around `pivot`; it moves together with its `on` piece. */
export interface Piece {
  lumps: Lump[];
  /** only colour: whatever is inside these lumps is painted */
  paint?: Lump[];
  pivot?: Vec;
  on?: string;
  /** the mesh's step: smaller is finer */
  step: number;
  /** 0 is felt, 1 is glass (squishies) */
  gloss?: number;
  /** what it is made of (tools/friends.py) */
  made?: 'fur' | 'spines' | 'checks' | 'wool' | 'linen' | 'skin' | 'leather' | 'scales' | 'wood';
}
/* ---------- the shape: how far a point is from the surface, and its colour there ---------- */
type RGB = [number, number, number];
interface Solid extends Lump {
  rgb: RGB;
  lo: Vec;
  hi: Vec;
}
const rgb = (hex: string) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as RGB;
const flip = ([x, y, z]: Vec): Vec => [-x, y, z];

function solid(l: Lump): Solid {
  const r = Math.max(l.r ?? 0, l.r2 ?? 0),
    pts: Vec[] = l.outline?.map(([x, y]): Vec => [l.a[0] + x, l.a[1] + y, l.a[2]]) ?? [l.a, l.b ?? l.a],
    edge = (sign: number) =>
      [0, 1, 2].map((i) => {
        const v = pts.map((p) => p[i]! * sign);
        return (Math.max(...v) + (l.s?.[i] ?? r)) * sign;
      }) as Vec;
  return { ...l, rgb: rgb(l.c), lo: edge(-1), hi: edge(1) };
}
export const solids = (all: Lump[]) =>
  all.flatMap((l) => [solid(l), ...(l.twin ? [solid({ ...l, a: flip(l.a), ...(l.b && { b: flip(l.b) }) })] : [])]);

function distance(l: Solid, x: number, y: number, z: number): number {
  const px = x - l.a[0],
    py = y - l.a[1],
    pz = z - l.a[2];
  if (l.s) {
    const [a, b, c] = l.s,
      far = Math.hypot(px / a, py / b, pz / c);
    return (far * (far - 1)) / (Math.hypot(px / (a * a), py / (b * b), pz / (c * c)) || 1);
  }
  if (l.outline) {
    let d = Infinity,
      inside = false;
    for (let i = 0, j = l.outline.length - 1; i < l.outline.length; j = i++) {
      const [ax, ay] = l.outline[i]!,
        [bx, by] = l.outline[j]!,
        ex = bx - ax,
        ey = by - ay,
        t = Math.min(1, Math.max(0, ((px - ax) * ex + (py - ay) * ey) / (ex * ex + ey * ey || 1)));
      d = Math.min(d, Math.hypot(px - ax - ex * t, py - ay - ey * t));
      if (ay > py !== by > py && px < (ex * (py - ay)) / ey + ax) inside = !inside;
    }
    return Math.hypot(inside ? 0 : d, pz) - l.r!;
  }
  const r = l.r!;
  if (!l.b) return Math.hypot(px, py, pz) - r;
  const bx = l.b[0] - l.a[0],
    by = l.b[1] - l.a[1],
    bz = l.b[2] - l.a[2],
    t = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - r + (r - (l.r2 ?? r)) * t;
}
/** The distance from all the lumps melted together; `out` gets the colour. */
function field(all: Solid[], x: number, y: number, z: number, out?: RGB): number {
  let d = Infinity;
  for (const l of all) {
    const k = l.k ?? 0.001,
      far = Math.max(l.lo[0] - x, x - l.hi[0], l.lo[1] - y, y - l.hi[1], l.lo[2] - z, z - l.hi[2]);
    if (far > d + k) continue; // too far to matter
    const e = distance(l, x, y, z),
      h = Math.max(0, 1 - Math.abs(d - e) / k);
    if (out) {
      const m = e < d ? 1 - (h * h) / 2 : (h * h) / 2;
      for (let i = 0; i < 3; i++) out[i] = out[i]! * (1 - m) + l.rgb[i]! * m;
    }
    d = Math.min(d, e) - (h * h * k) / 4;
  }
  return d;
}
/** The point on the surface of `lumps` straight ahead of (x, y): where an eye or a mouth sits. */
export function onFace(lumps: Lump[], x: number, y: number): Vec {
  const all = solids(lumps);
  let z = 2;
  for (let i = 0; i < 60; i++) z -= field(all, x, y, z) * 0.8;
  return [x, y, z];
}

/* ---------- the mesh ---------- */
export type Mesh = { corners: Float32Array<ArrayBuffer>; faces: number[] };
/** Numbers of one corner: place, normal, colour, and how much light reaches it. */
export const SIZE = 10;
/** Surface nets: one corner in every cell the surface passes through, pulled onto the surface. */
export function mesh({ lumps, paint = [], step }: Piece, everything: Solid[]): Mesh {
  const all = solids(lumps),
    colours = solids(paint),
    lo = [0, 1, 2].map((i) => Math.min(...all.map((l) => l.lo[i]!)) - step * 2) as Vec,
    n = [0, 1, 2].map((i) => Math.ceil((Math.max(...all.map((l) => l.hi[i]!)) - lo[i]!) / step) + 3) as Vec,
    stride = [1, n[0], n[0] * n[1]] as const,
    v = new Float32Array(n[0] * n[1] * n[2]);
  for (let z = 0, i = 0; z < n[2]; z++)
    for (let y = 0; y < n[1]; y++)
      for (let x = 0; x < n[0];) {
        const d = field(all, lo[0] + x * step, lo[1] + y * step, lo[2] + z * step);
        // far from the surface: nothing to look for in the next cells
        for (let free = Math.max(1, Math.floor(Math.abs(d) / step / 2)); free && x < n[0]; free--, x++) v[i++] = d;
      }

  const corners: number[] = [],
    faces: number[] = [],
    at = new Int32Array(v.length),
    slope = (p: Vec): Vec => {
      const e = step * 0.4,
        g = [0, 1, 2].map((i) => {
          const a: Vec = [...p],
            b: Vec = [...p];
          a[i]! += e;
          b[i]! -= e;
          return field(all, ...a) - field(all, ...b);
        }) as Vec,
        len = Math.hypot(...g) || 1;
      return g.map((q) => q / len) as Vec;
    };
  for (let z = 0; z < n[2] - 1; z++)
    for (let y = 0; y < n[1] - 1; y++)
      for (let x = 0; x < n[0] - 1; x++) {
        const cell = x + y * stride[1] + z * stride[2],
          mid: Vec = [0, 0, 0];
        let cuts = 0;
        for (let axis = 0; axis < 3; axis++)
          for (let side = 0; side < 4; side++) {
            const o: Vec = [0, 0, 0];
            o[(axis + 1) % 3] = side & 1;
            o[(axis + 2) % 3] = side >> 1;
            const a = v[cell + o[0] + o[1] * stride[1] + o[2] * stride[2]]!,
              b = v[cell + o[0] + o[1] * stride[1] + o[2] * stride[2] + stride[axis]!]!;
            if (a < 0 === b < 0) continue;
            o[axis] = a / (a - b);
            for (let i = 0; i < 3; i++) mid[i]! += o[i]!;
            cuts++;
          }
        if (!cuts) continue;
        let p = [x, y, z].map((q, i) => lo[i]! + (q + mid[i]! / cuts) * step) as Vec,
          up = slope(p);
        const off = field(all, ...p);
        p = p.map((q, i) => q - up[i]! * off) as Vec;
        up = slope(p);
        const colour: RGB = [0, 0, 0];
        field(all, ...p, colour);
        for (const l of colours) {
          const m = Math.min(1, Math.max(0, 0.5 - distance(l, ...p) / (l.k ?? 0.02)));
          for (let i = 0; i < 3; i++) colour[i] = colour[i]! * (1 - m) + l.rgb[i]! * m;
        }
        // light is lost where other parts are near
        let shade = 0;
        for (let i = 1; i < 5; i++) {
          const d = 0.06 * i;
          shade += Math.max(0, d - field(everything, ...(p.map((q, j) => q + up[j]! * d) as Vec))) / (d * 2 ** i);
        }
        at[cell] = corners.length / SIZE;
        corners.push(...p, ...up, ...colour, Math.max(0.15, 1 - shade));
        // a face for every edge of the grid that crosses the surface here
        for (let axis = 0; axis < 3; axis++) {
          const s = stride[(axis + 1) % 3]!,
            t = stride[(axis + 2) % 3]!,
            back = [x, y, z];
          if (!back[(axis + 1) % 3] || !back[(axis + 2) % 3] || v[cell]! < 0 === v[cell + stride[axis]!]! < 0) continue;
          const [a, b, c, d] = [at[cell]!, at[cell - s]!, at[cell - s - t]!, at[cell - t]!];
          faces.push(a, b, c, a, c, d);
        }
      }
  return { corners: new Float32Array(corners), faces };
}

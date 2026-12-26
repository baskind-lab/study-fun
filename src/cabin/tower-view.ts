/** The picture of the tower (tower.ts), in three dimensions: photographed meadow all around (Poly Haven, CC0), sun and shadows. A finger turns the view. */
import * as physics from '@dimforge/rapier3d';
import {
  CanvasTexture,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  EquirectangularReflectionMapping,
  Group,
  type Material,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  TextureLoader,
  WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GroundedSkybox } from 'three/addons/objects/GroundedSkybox.js';
import meadow from '../images/tower/meadow.webp';
import rings from '../images/textures/log-slice.webp';
import pine from '../images/textures/pine-horizontal.webp';
import { still } from '../core.ts';
import { newTower, STAGE, WIDE } from './tower.ts';

/** Old barn paints: every number has its own, so equal blocks look the same. */
const PAINTS = [
  '#c0392b',
  '#2f6f9f',
  '#d79a25',
  '#3f7d45',
  '#8e4a86',
  '#c8652a',
  '#2b8a80',
  '#a98058',
  '#5a63a8',
  '#7d8c3a',
];
const GRASS = -STAGE.high,
  /** the photographer's eyes were this high above the grass */
  EYES = 1.9;

/** A face of a block: painted wood with its number. */
function face(wood: HTMLImageElement, v: number, share: number) {
  const canvas = Object.assign(document.createElement('canvas'), {
      width: 256,
      height: Math.max(64, Math.round(256 * share)),
    }),
    c = canvas.getContext('2d')!,
    { width: w, height: h } = canvas;
  c.drawImage(wood, 0, 0, wood.width, Math.min(wood.height, wood.width * share), 0, 0, w, h);
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = PAINTS[(v - 1) % PAINTS.length]!;
  c.globalAlpha = 0.82;
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 0.95;
  c.fillStyle = '#fff6e0';
  c.font = `800 ${Math.min(h * 0.8, 130)}px "Rubik Variable", sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(String(v), w / 2, h * 0.54);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
/** The measuring post beside the tower: a line for every number, and the flag at the goal. */
function ruler(goal: number, unit: number) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 128, height: 1024 }),
    c = canvas.getContext('2d')!,
    line = canvas.height / goal,
    each = Math.ceil(26 / line); // numbers have room
  c.fillStyle = '#e9cf9c';
  c.fillRect(0, 0, 128, 1024);
  c.fillStyle = '#3d2303';
  c.font = '700 40px "Rubik Variable", sans-serif';
  c.textBaseline = 'middle';
  for (let n = 1; n <= goal; n++) {
    const y = canvas.height - n * line,
      told = n % each === 0;
    c.fillRect(0, y, told ? 52 : 30, 5);
    if (told && n < goal) c.fillText(String(n), 60, Math.max(22, y));
  }
  const map = new CanvasTexture(canvas),
    wood = new MeshStandardMaterial({ color: '#a8743c', roughness: 0.8 }),
    post = new Group(),
    high = goal * unit;
  map.colorSpace = SRGBColorSpace;
  const board = new Mesh(new RoundedBoxGeometry(0.3, high - GRASS, 0.08, 2, 0.02), wood),
    marks = new Mesh(new PlaneGeometry(0.28, high), new MeshStandardMaterial({ map, roughness: 0.8 })),
    flag = new Mesh(new ConeGeometry(0.17, 0.5, 4), new MeshStandardMaterial({ color: '#d0312d', roughness: 0.6 }));
  board.position.y = (high + GRASS) / 2;
  marks.position.set(0, high / 2, 0.045);
  flag.rotation.z = -Math.PI / 2;
  flag.scale.z = 0.3;
  flag.position.set(0.4, high, 0);
  post.add(board, marks, flag);
  return post;
}

export interface TowerView {
  /** Hangs block `id`, `v` high, on the rope. */
  hang(id: number, v: number): void;
  drop(): void;
  take(id: number): void;
}
/** Sets a tower up on `canvas`. `rested` is told which blocks fell, each time it comes to rest after a change. */
export async function openTower(
  canvas: HTMLCanvasElement,
  goal: number,
  sway: number,
  rested: (fallen: number[]) => void,
  gone: AbortSignal,
): Promise<TowerView> {
  const load = new TextureLoader(),
    [around, wood, slice] = await Promise.all([meadow, pine, rings].map((file) => load.loadAsync(file)));
  await document.fonts.load('800 40px "Rubik Variable"');
  gone.throwIfAborted(); // left before all of it came
  for (const map of [around!, wood!, slice!]) map.colorSpace = SRGBColorSpace;
  around!.mapping = EquirectangularReflectionMapping;

  const tower = newTower(physics, goal, still() ? 0 : sway),
    scene = new Scene(),
    renderer = new WebGLRenderer({ canvas, antialias: true }),
    camera = new PerspectiveCamera(34, 1, 0.1, 200),
    sun = new DirectionalLight('#fff0d0', 2.6),
    sky = new GroundedSkybox(around!, EYES, 60);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  sky.position.y = EYES + GRASS;
  scene.environment = around!;
  scene.environmentIntensity = 0.9;
  sun.position.set(5, 7, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 7, bottom: -4, far: 25 });
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.001;

  const shade = new Mesh(new PlaneGeometry(24, 24), new ShadowMaterial({ opacity: 0.5 })),
    bark = new MeshStandardMaterial({ color: '#6b4a2f', roughness: 1 }),
    stage = new Mesh(new CylinderGeometry(STAGE.radius, STAGE.radius * 1.05, STAGE.high, 48), [
      bark,
      new MeshStandardMaterial({ map: slice!, roughness: 0.9 }),
      bark,
    ]),
    post = ruler(goal, tower.unit),
    rope = new Mesh(
      new CylinderGeometry(0.025, 0.025, 8, 8),
      new MeshStandardMaterial({ color: '#b08a55', roughness: 1 }),
    );
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = GRASS + 0.01;
  shade.receiveShadow = true;
  stage.position.y = -STAGE.high / 2;
  post.position.set(-1.35, 0, 0.2);
  for (const it of [stage, rope, ...post.children]) it.castShadow = it.receiveShadow = true;
  scene.add(sky, sun, shade, stage, post, rope);

  const looks = new Map<number, Mesh>();
  function look(id: number, v: number) {
    let block = looks.get(id);
    if (!block) {
      const high = v * tower.unit,
        side = new MeshStandardMaterial({
          map: face(wood!.image as HTMLImageElement, v, high / WIDE),
          roughness: 0.62,
        }),
        flat = new MeshStandardMaterial({ map: wood!, color: PAINTS[(v - 1) % PAINTS.length]!, roughness: 0.7 }),
        shape = new RoundedBoxGeometry(WIDE, high, WIDE, 3, Math.min(0.05, high / 4));
      block = new Mesh(shape, [side, side, flat, flat, side, side]);
      block.castShadow = block.receiveShadow = true;
      looks.set(id, block);
      scene.add(block);
    }
    return block;
  }
  /** Lets go of what the graphics chip keeps for `it`. */
  const release = (it: Mesh) => {
    it.geometry.dispose();
    for (const material of [it.material].flat() as Material[]) {
      if (material instanceof MeshStandardMaterial && material.map !== wood && material.map !== slice)
        material.map?.dispose();
      material.dispose();
    }
  };

  /** From where the child looks: around the tower, in radians. */
  let turn = 0.35,
    last = 0,
    running = false,
    waits = false; // for the tower to come to rest
  function place() {
    const far = 11.5;
    camera.position.set(Math.sin(turn) * far, 2.9, Math.cos(turn) * far);
    camera.lookAt(0, 2.55, 0);
  }
  function draw() {
    const { clientWidth: w, clientHeight: h } = canvas,
      sharp = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * sharp) || canvas.height !== Math.round(h * sharp)) {
      renderer.setPixelRatio(sharp);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    for (const [id, { v, body }] of tower.blocks) {
      const block = look(id, v);
      block.position.copy(body.translation());
      block.quaternion.copy(body.rotation());
    }
    const held = tower.hanging();
    rope.visible = !!held;
    if (held) {
      const block = look(held.id, held.v);
      block.position.set(held.x, held.y, 0);
      block.quaternion.identity();
      rope.position.set(held.x, held.y + (held.v * tower.unit) / 2 + 4, 0);
    }
    for (const [id, block] of looks)
      if (id !== held?.id && !tower.blocks.has(id)) {
        scene.remove(block);
        release(block);
        looks.delete(id);
      }
    place();
    renderer.render(scene, camera);
  }
  /** One moment; true when nothing moves any more. */
  function step() {
    const fallen = tower.step();
    if (!fallen) return false;
    if (waits) {
      waits = false;
      rested(fallen);
    }
    return !tower.hanging() || still();
  }
  function frame(now: number) {
    if (gone.aborted) return;
    let rests = false;
    // as many moments as passed: the same speed on every screen
    for (last = Math.max(last, now - 100); last + 1000 / 60 <= now; last += 1000 / 60) rests = step();
    draw();
    running = !rests;
    if (running) requestAnimationFrame(frame);
  }
  function wake() {
    if (still()) for (let i = 0; i < 900 && !step(); i++);
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }

  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (!e.buttons) return;
      turn -= e.movementX * 0.01;
      wake();
    },
    { signal: gone },
  );
  const size = new ResizeObserver(wake);
  size.observe(canvas);
  gone.addEventListener('abort', () => {
    size.disconnect();
    scene.traverse((it) => it instanceof Mesh && release(it));
    for (const map of [around!, wood!, slice!]) map.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    tower.free();
  });
  return {
    hang(id, v) {
      tower.hang(id, v);
      wake();
    },
    drop() {
      tower.drop();
      waits = true;
      wake();
    },
    take(id) {
      tower.take(id);
      waits = true;
      wake();
    },
  };
}

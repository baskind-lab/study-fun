/**
 * Takes the pictures of what stands on the window sill, src/images/sill, and of the lantern of the journey: node tools/window-sill.mjs <folder> [name…]
 * The folder holds three (npm i three) and the photographed models of Poly Haven (CC0, glTF 1k), each in a folder of its name.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileOf, studio } from './studio.mjs';

const only = process.argv.slice(3),
  out = new URL('../src/images/sill/', import.meta.url),
  { browser, page } = await studio(process.argv[2]);
const names = await page.evaluate(async () => {
  const T = await import('three'),
    { RoomEnvironment } = await import('three/environments/RoomEnvironment.js');
  const W = 320,
    canvas = document.createElement('canvas'),
    r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true }),
    around = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
  r.setSize(W * 3, W * 3);
  r.toneMapping = T.ACESFilmicToneMapping;
  r.toneMappingExposure = 0.8;
  r.shadowMap.enabled = true;

  const solid = (shape, look, at = [0, 0, 0], tilt = [0, 0, 0]) => {
    const m = new T.Mesh(shape, new T.MeshPhysicalMaterial(look));
    m.position.set(...at);
    m.rotation.set(...tilt);
    return m;
  };
  /** Turned on a lathe, from [radius, height] points. */
  const turned = (points, look, at) =>
    solid(new T.LatheGeometry(new T.SplineCurve(points.map((p) => new T.Vector2(...p))).getPoints(60), 48), look, at);
  const soil = solid(new T.CylinderGeometry(0.27, 0.27, 0.02, 32), { color: '#2c1a10', roughness: 1 }, [0, 0.55, 0]);
  const BRASS = { color: '#d9a441', metalness: 1, roughness: 0.24 };

  const RED = '#c4452f';

  /** Everything that can stand there. */
  const THINGS = {
    lantern: () => [photo('Lantern_01', 1)], // not on the sill: the hero carries it at night
    // along the trail of the coding game
    'trail/fir': () => [photo('fir_sapling_medium', 2, undefined, 0, [0])],
    'trail/fern': () => [photo('fern_02', 2, undefined, 0, [0])],
    'trail/rock': () => [photo('boulder_01', 2)],
    'trail/stump': () => [photo('tree_stump_01', 2)],
    'trail/treasure': () => [photo('treasure_chest', 2, undefined, -0.4)],
    winter: () => [
      photo('tea_set_01', 1.5, [-0.35, 0, -0.2], Math.PI / 2, [5, 9], RED),
      photo('tea_set_01', 0.85, [0.75, 0, 0.35], 0, [7], RED),
      photo('tea_set_01', 0.72, [0.75, 0.05, 0.35], 2.2, [6], RED),
    ],
    spring: () => [
      photo('planter_pot_clay', 0.8),
      soil,
      ...[0, 1, 2].map((i) => photo('flower_gazania', 1.05, [(i - 1) * 0.14, 0.32, (i % 2) * 0.2], i * 2, [i + 4])),
    ],
    summer: () => [
      photo('wooden_bowl_01', 1.7),
      ...[
        [-0.4, 0.2, 0.1],
        [0.35, 0.22, 0.2],
        [0, 0.22, -0.3],
        [0, 0.52, 0],
      ].map((at, i) => photo('lemon', 0.72, at, i * 1.3)),
    ],
    autumn: () => [
      photo('food_pomegranate_01', 1.1, [-0.45, 0, 0], 0.4),
      photo('food_pomegranate_01', 0.95, [0.5, 0, 0.25], 2),
    ],
    hanukkah: () => {
      const arms = [1, 2, 3, 4].map((i) => {
        const x = i * 0.23;
        return solid(
          new T.TubeGeometry(
            new T.EllipseCurve(0, 1.05, x, x * 0.92, Math.PI, 2 * Math.PI)
              .getSpacedPoints(60)
              .reduce((c, p) => (c.points.push(new T.Vector3(p.x, p.y, 0)), c), new T.CatmullRomCurve3([])),
            80,
            0.032,
            14,
          ),
          BRASS,
        );
      });
      const cup = [
        [0.03, 0],
        [0.05, 0.03],
        [0.035, 0.06],
        [0.085, 0.13],
        [0.08, 0.15],
      ];
      const lights = Array.from({ length: 9 }, (_, i) => {
        const x = (i - 4) * 0.23,
          y = i === 4 ? 1.24 : 1.04;
        return [
          turned(cup, { ...BRASS, side: T.DoubleSide }, [x, y, 0]),
          solid(
            new T.CylinderGeometry(0.036, 0.036, 0.36, 20),
            { color: ['#f7f1e3', '#3f7fc4'][i % 2], roughness: 0.45 },
            [x, y + 0.3, 0],
          ),
          solid(new T.CylinderGeometry(0.006, 0.006, 0.05), { color: '#222' }, [x, y + 0.5, 0]),
        ];
      });
      return [
        ...arms,
        turned(
          [
            [0.52, 0],
            [0.5, 0.06],
            [0.24, 0.12],
            [0.07, 0.24],
            [0.05, 0.4],
            [0.1, 0.48],
            [0.045, 0.56],
            [0.045, 0.95],
            [0.08, 1.02],
            [0.035, 1.1],
            [0.035, 1.26],
          ],
          BRASS,
        ),
        ...lights.flat(),
      ];
    },
    shevat: () => [photo('planter_pot_clay', 0.75), soil, photo('pine_sapling_small', 1.4, [0, 0.55, 0], 0, [0])],
    purim: () => {
      const corner = (i) => (i * 2 * Math.PI) / 3 + Math.PI / 2;
      const cookie = (at, turn) => {
        const g = new T.Group();
        const s = new T.Shape(),
          R = 0.5;
        for (let i = 0; i < 3; i++) {
          const a = corner(i),
            b = a + Math.PI / 3;
          if (!i) s.moveTo(R * Math.cos(a), R * Math.sin(a));
          s.quadraticCurveTo(
            0.33 * Math.cos(b),
            0.33 * Math.sin(b),
            R * Math.cos(a + (2 * Math.PI) / 3),
            R * Math.sin(a + (2 * Math.PI) / 3),
          );
        }
        const dough = { color: '#b86f2c', roughness: 0.8, sheen: 0.4 };
        const base = solid(
          new T.ExtrudeGeometry(s, {
            depth: 0.05,
            bevelSize: 0.05,
            bevelThickness: 0.05,
            bevelSegments: 6,
            curveSegments: 20,
          }),
          dough,
          [0, 0, 0],
          [-Math.PI / 2, 0, 0],
        );
        g.add(base, solid(new T.SphereGeometry(0.25, 32, 20), { color: '#24120c', roughness: 0.35 }, [0, 0.1, 0]));
        g.children[1].scale.y = 0.5;
        for (let i = 0; i < 3; i++) {
          const a = corner(i),
            p = (k, t, y) => new T.Vector3(k * Math.cos(t), y, -k * Math.sin(t));
          const fold = new T.QuadraticBezierCurve3(
            p(0.47, a, 0.14),
            p(0.2, a + Math.PI / 3, 0.36),
            p(0.47, a + (2 * Math.PI) / 3, 0.14),
          );
          g.add(
            solid(new T.TubeGeometry(fold, 40, 0.085, 14), dough),
            solid(new T.SphereGeometry(0.087, 20, 14), dough, p(0.47, a, 0.14).toArray()),
          );
        }
        g.position.set(...at);
        g.rotation.set(0.12, turn, 0);
        return g;
      };
      return [
        photo('carved_wooden_plate', 2.4),
        cookie([-0.42, 0.3, 0.1], 0.2),
        cookie([0.44, 0.3, 0.15], 1.1),
        cookie([0, 0.58, -0.1], 0.6),
      ];
    },
    newyear: () => [
      photo('food_apple_01', 0.95, [-0.6, 0, 0.1], 0.5),
      turned(
        [
          [0, 0.03],
          [0.36, 0.03],
          [0.44, 0.12],
          [0.45, 0.4],
          [0.42, 0.62],
          [0, 0.64],
        ],
        { color: '#e08a08', roughness: 0.12, clearcoat: 1, emissive: '#8a4500', emissiveIntensity: 0.35 },
        [0.45, 0, 0],
      ),
      turned(
        [
          [0, 0],
          [0.4, 0],
          [0.49, 0.1],
          [0.5, 0.45],
          [0.47, 0.72],
          [0.38, 0.82],
          [0.4, 0.9],
        ],
        { color: '#fff', roughness: 0.04, transparent: true, opacity: 0.24, clearcoat: 1, side: T.DoubleSide },
        [0.45, 0, 0],
      ),
      solid(
        new T.CylinderGeometry(0.035, 0.035, 1.1, 16),
        { color: '#a8703a', roughness: 0.7 },
        [0.62, 0.95, 0],
        [0, 0, -0.35],
      ),
    ],
  };
  globalThis.shoot = async (name) => {
    const scene = new T.Scene(),
      all = new T.Group().add(...(await Promise.all(THINGS[name]()))),
      sun = new T.DirectionalLight('#fff1da', 2.6);
    all.traverse((m) => (m.castShadow = m.receiveShadow = true));
    scene.environment = around;
    scene.add(all, sun);
    // the camera looks a little down; the thing fills the picture and stands on its lower edge
    const box = new T.Box3().setFromObject(all),
      { x: w, y: h, z: d } = box.getSize(new T.Vector3()),
      mid = box.getCenter(new T.Vector3()),
      tilt = 0.2,
      tall = h * Math.cos(tilt) + d * Math.sin(tilt),
      half = Math.max(w, tall) / 2,
      cam = new T.OrthographicCamera(-half, half, 2 * half - tall / 2, -tall / 2, 0.1, 100);
    cam.position.copy(mid).add(new T.Vector3(0, Math.sin(tilt) * 20, Math.cos(tilt) * 20));
    cam.lookAt(mid);
    sun.position.copy(mid).add(new T.Vector3(-4, 6, 5));
    sun.target = all;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 });
    sun.shadow.normalBias = 0.02;
    r.render(scene, cam);
    return picture(canvas, W, 0.72);
  };
  return Object.keys(THINGS);
});
mkdirSync(out, { recursive: true });
for (const name of names.filter((n) => !only.length || only.includes(n))) {
  const url = await page.evaluate((n) => shoot(n), name).catch((e) => console.error(name, String(e)));
  const file = name === 'lantern' ? '../outdoors/lantern' : name.includes('/') ? `../${name}` : name;
  if (url) writeFileSync(new URL(`${file}.webp`, out), fileOf(url));
}
await browser.close();

"""Takes the pictures of the world outside the cabin (src/images/outdoors) with Blender: python outdoors.py <folder> <season> <scene> [quick | places]

Needs `pip install bpy pillow openexr`. <folder> holds, from Poly Haven (CC0), models/<name>/<name>.gltf (1k), tex/<name>_{Diffuse,Displacement,Rough}.jpg (2k)
and photos/<name>.jpg, the photographs all around ("tonemapped" HDRIs). The place is such a photograph; what is built is modelled, and stands in its light.
One unit is a metre; x goes right, y away from the child, z up.
<season>-<scene>.avif is the whole view with nothing built yet; -<n> is what the n-th part changes in it, and clear elsewhere; -front is what stands in
front of the hero at the end, -sails the sails of the mill. -night and, when all is built, -lit is the light to be added to it in the dark: stars, the moon, and
whatever shines. -depth says of every place how near it is (red), how much the wind moves it (green) and whether it is
running water (blue): with it the picture moves (src/cabin/living-view.ts). src/cabin/outdoors.json says where each belongs, in percents of the view;
`places` takes no picture, and only says again where the hero stands.
"""

import base64
import io
import json
import math
import random
import sys
from pathlib import Path

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector, noise
from mathutils.geometry import interpolate_bezier
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

FOLDER, SEASON, SCENE = Path(sys.argv[1]).resolve(), *sys.argv[2:4]
QUICK, NO_PICTURES = ("quick" in sys.argv, "places" in sys.argv)
HERE = Path(__file__).resolve().parent.parent
OUT = Path(sys.argv[5]) if len(sys.argv) > 5 else HERE / "src/images/outdoors"
PLACES = HERE / "src/cabin/outdoors.json"
WINTER = SEASON == "winter"
WATER = -0.3
luck = random.Random(5).uniform

# the photograph, all around, of the place (Poly Haven, CC0), and which way it is looked at: a share of the whole turn, from its left edge
PHOTO, AHEAD = {
    "winter": {"mill": ("stierberg_sunrise", 0.0), "sled": ("stierberg_sunrise", 0.76)}.get(SCENE, ("stierberg_sunrise", 0.34)),
    "spring": {"mill": ("evening_meadow", 0.9), "boat": ("radkow_lake", 0.75)}.get(SCENE, ("evening_meadow", 0.35)),
    "summer": {"mill": ("dreifaltigkeitsberg", 0.05), "boat": ("radkow_lake", 0.75)}.get(SCENE, ("dreifaltigkeitsberg", 0.3)),
    "autumn": {"mill": ("autumn_hill_view", 0.95), "boat": ("lakes", 0.9)}.get(SCENE, ("autumn_meadow", 0.08)),
}[SEASON]
# its sun: how high, how strong and soft, and its colour; every photograph has it at the same turn
SUN_AT = 0.6
HIGH, SUN, SOFT, WARM = {
    "stierberg_sunrise": (17, 3.6, 0.02, (1, 0.8, 0.6)),
    "evening_meadow": (26, 2.0, 0.05, (1, 0.93, 0.8)),
    "dreifaltigkeitsberg": (43, 3.0, 0.012, (1, 0.95, 0.86)),
    "radkow_lake": (38, 2.6, 0.012, (1, 0.94, 0.84)),
    "autumn_meadow": (24, 2.6, 0.012, (1, 0.88, 0.7)),
    "autumn_hill_view": (24, 1.8, 0.06, (1, 0.9, 0.75)),
    "lakes": (16, 2.4, 0.02, (1, 0.8, 0.58)),
}[PHOTO]
_turn = (SUN_AT - AHEAD) * math.tau
RAYS = (-math.sin(_turn) * math.cos(math.radians(HIGH)), -math.cos(_turn) * math.cos(math.radians(HIGH)), -math.sin(math.radians(HIGH)))
# each view: size, where the camera stands and looks, how much it sees from top to bottom, flat places (x, y, height, how wide), the water
VIEW = {
    "cabin-tall": dict(size=(1080, 1728), eye=(0, -17.5, 4.3), to=(0, 0, 2.05), sees=43, flat=[(0.2, 1.4, 0.5, 5.6)]),
    "cabin-wide": dict(size=(1920, 960), eye=(0, -17.5, 3.6), to=(0, 0, 3.4), sees=33, flat=[(2.2, 1.4, 0.5, 5.6)]),
    "window": dict(size=(1000, 1000), eye=(0, -17.5, 3.4), to=(0, 0, 3.7), sees=38, flat=[]),
    "bridge": dict(size=(864, 1152), eye=(0.6, -20.5, 4.6), to=(0.6, -5, 1.9), sees=43, flat=[], stream=0),
    "mill": dict(size=(864, 1152), eye=(0, -19, 3.2), to=(0, 0, 3.9), sees=37, flat=[(-0.4, 0, 1.0, 4.8)]),
    "boat": dict(size=(864, 1152), eye=(0, -18.5, 4.0), to=(0, 0, 2.2), sees=36, flat=[], lake=True),
    "sled": dict(size=(864, 1152), eye=(0, -16, 3.6), to=(-0.25, -2, 1.9), sees=39, flat=[(0, -4, 0.5, 4.6)]),
}[SCENE]
W, H = VIEW["size"]
TALL = SCENE == "cabin-tall"
HOME, TURN = ((0.25, 0, 0.45), -0.42) if TALL else ((2.3, 0, 0.45), -0.38)  # the cabin

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
collection = scene.collection


def smooth(a, b, x):
    x = min(1, max(0, (x - a) / (b - a)))
    return x * x * (3 - 2 * x)


# ---------------- materials ----------------
Image.MAX_IMAGE_PIXELS = None
BY_DAY = []  # how strong the lights are that the night puts out


class Nodes:
    """Building a material, a node at a time: n('Math', op, a, b) returns the node's first output."""

    def __init__(self, tree):
        self.tree = tree

    def __call__(self, kind, *inputs, out=0, **props):
        node = self.tree.nodes.new(kind)
        for k, v in props.items():
            setattr(node, k, v)
        for i, v in enumerate(inputs):
            self.set(node.inputs[i], v)
        return node.outputs[out]

    def set(self, socket, v):
        if isinstance(v, bpy.types.NodeSocket):
            self.tree.links.new(v, socket)
        elif v is not None:
            socket.default_value = (*v, 1) if socket.type == "RGBA" and len(v) == 3 else v

    def named(self, kind, out=0, props=(), **inputs):
        node = self.tree.nodes.new(kind)
        for k, v in dict(props).items():
            setattr(node, k, v)
        for k, v in inputs.items():
            self.set(node.inputs[k.replace("_", " ")], v)
        return node.outputs[out]

    def math(self, op, a, b=0.0, **k):
        return self("ShaderNodeMath", a, b, operation=op, **k)

    def mix(self, share, a, b, how="MIX"):
        return self.named("ShaderNodeMixRGB", props={"blend_type": how}, Fac=share, Color1=a, Color2=b)

    def ramp(self, x, a, b):
        return self("ShaderNodeMapRange", x, a, b, 0.0, 1.0, interpolation_type="SMOOTHSTEP")

    def noise(self, at, size, detail=5.0):
        return self.named("ShaderNodeTexNoise", Vector=at, Scale=size, Detail=detail)

    def done(self, shader):
        self.set(self.tree.nodes.new("ShaderNodeOutputMaterial").inputs[0], shader)


def material(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.node_tree.nodes.clear()
    return m, Nodes(m.node_tree)


def photo(n, name, kind, at, blend=0.25):
    im = bpy.data.images.load(str(FOLDER / f"tex/{name}_{kind}.jpg"), check_existing=True)
    if kind != "Diffuse":
        im.colorspace_settings.name = "Non-Color"
    return n("ShaderNodeTexImage", at, image=im, projection="BOX", projection_blend=blend)


def lying(n, much):
    """Where something lies: on whatever faces the sky, in patches."""
    up = n("ShaderNodeSeparateXYZ", n("ShaderNodeNewGeometry", out=1), out=2)
    where = n("ShaderNodeNewGeometry")
    return n.ramp(n.math("ADD", up, n.math("MULTIPLY", n.math("SUBTRACT", n.noise(where, 3.0), 0.5), 0.5)), 1 - much, 1.18 - much)


def snow_on(n, color, rough, much):
    lies = lying(n, much)
    return n.mix(lies, color, (0.86, 0.91, 0.98)), n.mix(lies, rough, (0.65, 0.65, 0.65))


def stuff(name, tex, size, tint=(1, 1, 1), own=1.0, light=1.0, bump=0.02, vary=0.25, snow=0.35, shine=0.0, moss=0.0, thin=0.0, seams=0.0):
    """A photographed material: `size` metres of it in one picture, `own` is how much of its own colour is left, and no two pieces look the same.
    `thin`: how much of the sun comes through; `seams`: how far apart a sail is sewn."""
    m, n = material(name)
    each = n("ShaderNodeObjectInfo", out=5)
    grain = n("ShaderNodeVectorMath", n("ShaderNodeTexCoord", out=3), n("ShaderNodeAttribute", out=1, attribute_name="grain"))
    at = n("ShaderNodeMapping", grain, n("ShaderNodeCombineXYZ", *(n.math("MULTIPLY", each, k) for k in (17.3, 41.7, 29.1))), None, (1 / size,) * 3)
    color = n.named("ShaderNodeHueSaturation", Saturation=own, Value=n("ShaderNodeMapRange", each, 0.0, 1.0, light * (1 - vary), light * (1 + vary)), Color=photo(n, tex, "Diffuse", at))
    color = n.mix(1.0, color, tint, "MULTIPLY")
    # rain and hands have been here: some of it is darker
    color = n.mix(1.0, color, n("ShaderNodeMapRange", n.noise(n("ShaderNodeNewGeometry"), 1.7), 0.35, 0.65, 0.72, 1.08), "MULTIPLY")
    rough = photo(n, tex, "Rough", at)
    if moss and not WINTER:
        color = n.mix(lying(n, moss), color, (0.07, 0.11, 0.025))
    if WINTER and snow:
        color, rough = snow_on(n, color, rough, snow)
    normal = n.named("ShaderNodeBump", Strength=0.8, Distance=bump, Height=photo(n, tex, "Displacement", at))
    if seams:
        along = n.math("FRACT", n.math("DIVIDE", n("ShaderNodeSeparateXYZ", grain, out=2), seams))
        seam = n.math("LESS_THAN", along, 0.05)
        color = n.mix(seam, color, n.mix(1.0, color, (0.6, 0.6, 0.6), "MULTIPLY"))
        folds = n.noise(n("ShaderNodeMapping", grain, None, (0, 0.5, 0), (3.2, 3.2, 0.5)), 1.0, 2.0)
        normal = n.named("ShaderNodeBump", Strength=0.7, Distance=0.09, Height=n.math("ADD", folds, n.math("MULTIPLY", seam, 0.05)), Normal=normal)
    shader = n.named("ShaderNodeBsdfPrincipled", Base_Color=color, Roughness=rough, Normal=normal, Coat_Weight=shine, Coat_Roughness=0.25)
    n.done(n("ShaderNodeMixShader", thin, shader, n("ShaderNodeBsdfTranslucent", color, normal)) if thin else shader)
    return m


def plain(name, color, rough=0.5, metal=0.0, glow=0.0, bump=0.0, soft=0.0, snow=0.0):
    m, n = material(name)
    at = n("ShaderNodeTexCoord", out=3)
    normal = n.named("ShaderNodeBump", Strength=0.5, Distance=bump, Height=n.noise(at, 5.0)) if bump else None
    if WINTER and snow:
        color, rough = snow_on(n, color, (rough,) * 3, snow)
    n.done(
        n.named("ShaderNodeBsdfPrincipled", Base_Color=color, Roughness=rough, Metallic=metal, Emission_Color=color, Emission_Strength=glow, Normal=normal, Subsurface_Weight=soft, Subsurface_Radius=(0.08, 0.1, 0.14))
    )
    return m


LOG = stuff("log", "rough_wood", 1.3, (1.0, 0.62, 0.34), 0.7, 1.75, 0.03)
DARK = stuff("dark", "rough_wood", 1.1, (0.9, 0.5, 0.28), 0.7, 1.05, 0.02)
PLANK = stuff("plank", "rough_wood", 0.9, (1.0, 0.68, 0.4), 0.6, 2.1, 0.012, 0.3)
BOARD = stuff("board", "rough_wood", 1.4, (1.0, 0.76, 0.48), 0.4, 3.1, 0.006, 0.0, 0)
SHINGLE = stuff("shingle", "rough_wood", 0.8, (0.85, 0.42, 0.27), 0.6, 1.25, 0.012, 0.45, 0.75)
RED = stuff("red", "rough_wood", 1.0, (0.95, 0.1, 0.05), 0.15, 2.0, 0.008, 0.08, 0.3, 0.3)
GREEN = stuff("green", "rough_wood", 1.0, (0.12, 0.42, 0.22), 0.15, 1.7, 0.008, 0.08, 0.3, 0.3)
STONE = stuff("stone", "rock_face_03", 1.1, (1.0, 0.94, 0.86), 0.5, 1.45, 0.035, 0.4, 0.4, moss=0.12)
SLAB = stuff("slab", "rock_face_03", 1.1, (1.0, 0.94, 0.86), 0.5, 1.45, 0.035, 0.4, 0.4)  # flat and walked upon: little grows there
MORTAR = plain("mortar", (0.2, 0.17, 0.14), 0.95, bump=0.03)
SNOW = plain("snow", (0.86, 0.91, 0.98), 0.65, bump=0.05, soft=0.4)
ICE = plain("ice", (0.75, 0.88, 0.97), 0.08, soft=0.5)
GOLD = plain("gold", (0.9, 0.58, 0.18), 0.25, 1.0)
IRON = plain("iron", (0.06, 0.06, 0.07), 0.45, 0.8)
CLOTH = stuff("cloth", "rough_linen", 0.5, (0.95, 0.84, 0.66), 0.0, 1.35, 0.004, 0.05, 0, thin=0.35, seams=0.62)
SCARLET = stuff("scarlet", "rough_linen", 0.5, (0.62, 0.05, 0.035), 0.0, 1.2, 0.004, 0.05, 0, thin=0.35, seams=0.62)
YELLOW = stuff("yellow", "rough_linen", 0.4, (0.9, 0.5, 0.06), 0.0, 1.3, 0.004, 0, 0, thin=0.35)
WOOL = stuff("wool", "wool_boucle", 0.42, (0.85, 0.06, 0.04), 0.0, 1.3, 0.008, 0, 0)
LEATHER = stuff("leather", "rough_linen", 0.2, (0.16, 0.06, 0.025), 0.0, 1.0, 0.003, 0, 0, 0.3)
ROPE = stuff("rope", "rough_linen", 0.12, (0.62, 0.44, 0.24), 0.0, 1.1, 0.004, 0, 0)
PUMPKIN = plain("pumpkin", (0.85, 0.25, 0.02), 0.45, bump=0.01, soft=0.1)


def _glass():
    m, n = material("glass")
    at = n("ShaderNodeTexCoord", out=3)
    warm = n.mix(n.noise(at, 1.6, 1.0), (0.8, 0.26, 0.03), (1.0, 0.45, 0.09))
    n.done(n.named("ShaderNodeBsdfPrincipled", Base_Color=(0.03, 0.025, 0.02), Roughness=0.03, Emission_Color=warm, Emission_Strength=0.35))
    return m


GLASS = _glass()

# ---------------- pieces ----------------
_home = [None]


class at_place:
    """Everything put inside `with` stands together at a place, turned."""

    def __init__(self, at, turn=0.0):
        self.it = bpy.data.objects.new("place", None)
        self.it.matrix_world = (_home[0].matrix_world if _home[0] else Matrix()) @ Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Z")
        collection.objects.link(self.it)

    def __enter__(self):
        self.before, _home[0] = _home[0], self.it
        return self.it

    def __exit__(self, *_):
        _home[0] = self.before


def put(data, m, where=Matrix(), round_=0.0, smooth_=True):
    x = bpy.data.objects.new(data.name, data)
    collection.objects.link(x)
    if m:
        data.materials.clear()
        data.materials.append(m)
    x.parent = _home[0]
    x.matrix_basis = where
    if smooth_ and isinstance(data, bpy.types.Mesh):
        data.shade_smooth()
    if round_:
        b = x.modifiers.new("round", "BEVEL")
        b.width, b.segments, b.harden_normals = round_, 3, True
    return x


def mesh(points, faces):
    g = bpy.data.meshes.new("piece")
    g.from_pydata([tuple(p) for p in points], [], faces)
    g.update()
    return g


def turned(turn):
    x, y, z = turn
    return Matrix.Rotation(z, 4, "Z") @ Matrix.Rotation(y, 4, "Y") @ Matrix.Rotation(x, 4, "X")


# the grain of the wood goes along the local z: a box lies down so that its longest side is that one
LIE = [Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))), Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1))), Matrix()]


def box(size, at, m, turn=(0, 0, 0), round_=0.02):
    long = max(range(3), key=lambda i: (size[i], i))
    a, b, c = [size[i] / 2 for i in ((1, 2, 0), (0, 2, 1), (0, 1, 2))[long]]
    g = mesh([(x * a, y * b, z * c) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
    return put(g, m, Matrix.Translation(at) @ turned(turn) @ LIE[long], min(round_, a * 0.9, b * 0.9, c * 0.9))


def rod(a, b, thick, m, rough=0.06, to=None, sides=20):
    """A log from a to b (`to`: how thick it is there), not quite round."""
    a, b = Vector(a), Vector(b)
    long = (b - a).length
    rings = max(2, round(long / 0.12)) if rough else 1
    to, seed = to or thick, luck(0, 99)
    points = []
    for i in range(rings + 1):
        for k in range(sides):
            t, z = k / sides * math.tau, i / rings * long
            r = thick + (to - thick) * i / rings
            r *= 1 + rough * noise.noise((math.cos(t) * 0.9 + seed, math.sin(t) * 0.9, z * 1.3)) * 2
            points.append((r * math.cos(t), r * math.sin(t), z))
    faces = [(i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k) for i in range(rings) for k in range(sides)]
    faces += [tuple(reversed(range(sides))), tuple(rings * sides + k for k in range(sides))]
    x = put(mesh(points, faces), m, Matrix.Translation(a) @ (b - a).to_track_quat("Z", "Y").to_matrix().to_4x4(), min(0.015, thick * 0.3) if rough else 0)
    if x.modifiers:
        x.modifiers[0].limit_method = "ANGLE"
        x.modifiers[0].angle_limit = 1.0
    return x


def bent(points, thick, m, sides=16):
    """A rope or a bent beam through points; its grain bends with it, and a rope is twisted."""
    ps = [Vector(p) for p in points]
    ways = [(b - a).normalized() for a, b in zip(ps[:1] + ps, ps[1:] + ps[-1:])]
    line = [ps[0]]
    for i in range(len(ps) - 1):
        a, b = ps[i], ps[i + 1]
        third = (b - a).length / 3
        line += interpolate_bezier(a, a + ways[i] * third, b - ways[i + 1] * third, b, max(3, round(third * 3 / (thick * 0.4))))[1:]
    rounds, grain, long, seed = [], [], 0.0, luck(0, 99)
    out = (line[1] - line[0]).orthogonal().normalized()
    for i, p in enumerate(line):
        way = (line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]).normalized()
        out = (out - way * out.dot(way)).normalized()
        side = way.cross(out)
        long += (p - line[i - 1]).length if i else 0
        for k in range(sides):
            t = k / sides * math.tau
            r = thick * (0.86 + 0.2 * abs(math.cos(1.5 * t + long / thick * 0.55)) if m is ROPE else 1 + 0.12 * noise.noise((math.cos(t) + seed, math.sin(t), long * 1.5)))
            q = p + (out * math.cos(t) + side * math.sin(t)) * r
            rounds.append(q)
            grain.append(Vector((r * math.cos(t), r * math.sin(t), long)) - q)
    n = len(line)
    faces = [(i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k) for i in range(n - 1) for k in range(sides)]
    g = mesh(rounds, [*faces, tuple(reversed(range(sides))), tuple((n - 1) * sides + k for k in range(sides))])
    g.attributes.new("grain", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", [v for w in grain for v in w])
    return put(g, m)


def ball(at, size, m, stretch=(1, 1, 1), rough=0.0):
    points, faces, n, k = [], [], 24, 14
    for i in range(k + 1):
        for j in range(n):
            a, b = i / k * math.pi, j / n * math.tau
            v = Vector((math.sin(a) * math.cos(b), math.sin(a) * math.sin(b), math.cos(a)))
            v *= size * (1 + rough * abs(math.sin(b * 4)))
            points.append([v[q] * stretch[q] for q in range(3)])
    faces = [(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(k) for j in range(n)]
    return put(mesh(points, faces), m, Matrix.Translation(at))


def heap_of_snow(w, d, at, turn=(0, 0, 0), h=0.2):
    """A soft heap of snow on a flat top, hanging a little over its edges."""
    if not WINTER:
        return []
    nx, ny, seed = max(6, round(w / 0.09)), max(6, round(d / 0.09)), luck(0, 99)
    points, faces = [], []
    for side in (1, 0):
        for i in range(nx + 1):
            for j in range(ny + 1):
                x, y = (i / nx - 0.5) * w, (j / ny - 0.5) * d
                edge = min(i, nx - i) / nx * w, min(j, ny - j) / ny * d
                soft = (1 - (1 - min(1, min(edge) / (h * 0.9))) ** 2) ** 0.5
                wavy = noise.noise((x * 1.4 + seed, y * 1.4, 0)) * 0.35 + noise.noise((x * 5 + seed, y * 5, 3)) * 0.08
                out = 1 + 0.05 * noise.noise((x * 2, y * 2, seed)) * (min(edge) < 0.01)
                points.append((x * out, y * out, h * (0.18 + (0.82 + wavy) * soft) if side else -h * 0.12 * (1 - soft)))
    r = ny + 1
    q = (nx + 1) * r
    for i in range(nx):
        for j in range(ny):
            a = i * r + j
            faces += [(a, a + r, a + r + 1, a + 1), (q + a, q + a + 1, q + a + r + 1, q + a + r)]
    rim = [i * r for i in range(nx)] + [nx * r + j for j in range(ny)] + [i * r + ny for i in range(nx, 0, -1)] + list(range(ny, 0, -1))
    faces += [(rim[k], q + rim[k], q + rim[(k + 1) % len(rim)], rim[(k + 1) % len(rim)]) for k in range(len(rim))]
    return put(mesh(points, faces), SNOW, Matrix.Translation(at) @ turned(turn))


def masonry(corners, low, high, m=STONE, thick=0.32, course=0.3, shrink=0.0):
    """A wall of single stones along a closed line of corners; `shrink`: how much closer to the middle each metre up."""
    out = []
    z, row = low, 0
    while z < high - 0.05:
        tall = min(course * luck(0.85, 1.2), high - z)
        if high - z - tall < 0.12:
            tall = high - z
        k = 1 - shrink * (z - low)
        line = [Vector((x * k, y * k, 0)) for x, y in corners]
        for a, b in zip(line, line[1:] + line[:1]):
            long, along = (b - a).length, (b - a).normalized()
            s = -0.1 if row % 2 else 0.0
            while s < long - 0.02:
                wide = min(luck(0.28, 0.62), long - s)
                if long - s - wide < 0.16:
                    wide = long - s
                mid = a + along * (s + wide / 2)
                x = box((wide - 0.025, thick * luck(0.92, 1.1), tall - 0.025), (mid.x, mid.y, z + tall / 2), m, (luck(-0.02, 0.02), 0, math.atan2(along.y, along.x)), 0.035)
                lumpy(x)
                out.append(x)
                s += wide
        z += tall
        row += 1
    inside = [Vector((x, y)) * 0.985 for x, y in corners]
    k = 1 - shrink * (high - low)
    n = len(corners)
    points = [(*p, low) for p in inside] + [(*(p * k), high - 0.02) for p in inside]
    out.append(put(mesh(points, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n, 2 * n))]), MORTAR, smooth_=False))
    return out


HEWN = bpy.data.textures.new("hewn", "CLOUDS")
HEWN.noise_scale, HEWN.noise_depth = 0.16, 3


def lumpy(x):
    """A stone is never a perfect box: its corners are off, and its faces are hewn."""
    for v in x.data.vertices:
        v.co += Vector([luck(-1, 1) for _ in range(3)]) * 0.026
    fine = x.modifiers.new("fine", "SUBSURF")
    fine.subdivision_type, fine.levels, fine.render_levels = "SIMPLE", 2, 2
    hewn = x.modifiers.new("hewn", "DISPLACE")
    hewn.texture, hewn.texture_coords, hewn.strength, hewn.mid_level = HEWN, "GLOBAL", 0.075, 0.5


def paving(w, d, z):
    """Flat stones over the top of a wall, in rows that do not meet."""
    out, rows = [], 5
    for row in range(rows):
        cuts = [-w / 2, w * luck(-0.12, 0.12) + (0.12 if row % 2 else -0.12) * w, w / 2]
        for a, b in zip(cuts, cuts[1:]):
            out.append(box((b - a - 0.02, d / rows - 0.02, 0.12), ((a + b) / 2, (row + 0.5) * d / rows - d / 2, z), SLAB, (0, 0, luck(-0.02, 0.02)), 0.03))
            lumpy(out[-1])
    return out


def square(w, d):
    return [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)]


# ---------------- photographed models ----------------
_models = {}


def model(name, dye=None):
    """The models of a file, each as (mesh, how to make it stand at 0 and be 1 big): what grows has several to choose from."""
    if (name, dye) in _models:
        return _models[name, dye]
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(FOLDER / f"models/{name}/{name}.gltf"))
    new = [o for o in bpy.data.objects if o not in before]
    out = []
    for o in [o for o in new if o.type == "MESH"]:
        g = o.data
        turn = o.matrix_world.to_3x3().to_4x4()
        ps = [turn @ Vector(c) for c in o.bound_box]
        low, high = [Vector([f(p[i] for p in ps) for i in range(3)]) for f in (min, max)]
        middle = Vector(((low.x + high.x) / 2, (low.y + high.y) / 2, low.z))
        out.append((g, Matrix.Scale(1 / max(high - low), 4) @ Matrix.Translation(-middle) @ turn))
        for m in g.materials:
            weather(m, dye)
    for o in new:
        bpy.data.objects.remove(o)
    _models[name, dye] = out
    return out


def weather(m, dye):
    """A photographed material, outdoors: snow in winter, and the colour of the place in what grows."""
    if m.get("done"):
        return
    m["done"] = True
    n, tree = Nodes(m.node_tree), m.node_tree
    skin = next(x for x in tree.nodes if x.type == "BSDF_PRINCIPLED")
    color = skin.inputs["Base Color"]
    if color.links and dye:
        own = color.links[0].from_socket
        parts = n("ShaderNodeSeparateColor", own)
        parts = parts.node.outputs
        leaf = n.ramp(n.math("SUBTRACT", parts[1], n.math("MULTIPLY", parts[0], 0.98)), 0.0, 0.03)
        gray = n("ShaderNodeRGBToBW", own)
        each = n("ShaderNodeObjectInfo", out=5)
        dyed = n("ShaderNodeValToRGB", each)
        ramp = dyed.node.color_ramp
        ramp.interpolation = "CONSTANT"
        while len(ramp.elements) < len(dye):
            ramp.elements.new(0.5)
        for i, c in enumerate(dye):
            ramp.elements[i].position, ramp.elements[i].color = i / len(dye), (*c, 1)
        leaves = n.mix(1.0, dyed, n("ShaderNodeMapRange", gray, 0.0, 0.3, 0.25, 1.9), "MULTIPLY")
        if m.name.startswith("grass"):  # its ripe heads are straw, not soot
            own = n.mix(1.0, (0.5, 0.4, 0.2), n("ShaderNodeMapRange", gray, 0.0, 0.2, 0.5, 1.4), "MULTIPLY")
        n.set(color, n.mix(leaf, own, leaves))
    if WINTER:
        base = color.links[0].from_socket if color.links else tuple(color.default_value)
        white, rough = snow_on(n, base, (0.8, 0.8, 0.8), 0.62)
        n.set(color, white)
        n.set(skin.inputs["Roughness"], rough)
    holes = skin.inputs["Alpha"]
    if holes.links and color.links:
        # a leaf, not a card: the sun shines through it
        hole = holes.links[0].from_socket
        lit = n("ShaderNodeBsdfTranslucent", color.links[0].from_socket)
        out = next(x for x in tree.nodes if x.type == "OUTPUT_MATERIAL").inputs[0]
        n.set(out, n("ShaderNodeMixShader", n.math("MULTIPLY", hole, 0.4), skin.outputs[0], lit))
    for x in [x for x in tree.nodes if x.type == "OUTPUT_MATERIAL"]:
        shader = x.inputs[0].links[0].from_socket
        tree.nodes.remove(x)
        n.done(shader)


def thing(name, size, at, turn=0.0):
    """One photographed thing, whole."""
    return [put(g, None, Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Z") @ fit, smooth_=False) for g, fit in whole(name, size)]


def whole(name, size):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(FOLDER / f"models/{name}/{name}.gltf"))
    new = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    solid = [o for o in new if o.type == "MESH"]
    ps = [o.matrix_world @ Vector(c) for o in solid for c in o.bound_box]
    low, high = [Vector([f(p[i] for p in ps) for i in range(3)]) for f in (min, max)]
    to = Matrix.Scale(size / max(high - low), 4) @ Matrix.Translation(-Vector(((low.x + high.x) / 2, (low.y + high.y) / 2, low.z)))
    out = [(o.data, to @ o.matrix_world) for o in solid]
    for o in solid:
        for m in o.data.materials:
            weather(m, None)
    for o in new:
        bpy.data.objects.remove(o)
    return out


# ---------------- the land ----------------
LAKE, STREAM = VIEW.get("lake"), VIEW.get("stream") is not None


def stream(y):
    """Where the middle of the stream is, going away from the child."""
    return VIEW["stream"] + 1.3 * math.sin(y * 0.24 - 1.0) - 0.022 * max(0, y - 2) ** 2 + 0.9 * smooth(-9.2, -16, y)


def shore(x, y):
    """How far a place is from the edge of the water: below 0 it is in it."""
    ragged = 0.35 * noise.noise((x * 0.6, y * 0.6, 4)) + 0.12 * noise.noise((x * 2.1, y * 2.1, 9))
    if LAKE:
        return -4.6 - y + 0.012 * x * x + ragged  # its far side is in the photograph
    return abs(x - stream(y)) * 0.93 - 1.95 + ragged if STREAM else 99


def ground(x, y):
    d = shore(x, y)
    z = 0.55 + 0.16 * noise.fractal((x * 0.09, y * 0.09, 1), 1.0, 2.0, 3)
    for px, py, h, wide in VIEW["flat"]:
        z += (h + 0.03 * noise.noise((x, y, 5)) - z) * smooth(wide, wide - 1.8, math.hypot(x - px, y - py))
    return -1.0 + (z + 1.0) * smooth(-1.7, 2.1, d) ** 0.8


_door = [HOME[i] + v for i, v in enumerate((1.3 * math.sin(TURN), -1.3 * math.cos(TURN)))]
PATHS = (
    [[_door, (HOME[0] - 0.9, -4), (HOME[0] - 0.5, -9.5), (0.2, -19)], [(HOME[0] - 0.9, -4), (-4.2, -2.4), (-6.4, 2), (-5.6, 11), (-9, 24), (-6, 42)]]
    if SCENE.startswith("cabin")
    else []
)


def _walks():
    out = []
    for line in PATHS:
        ps = [Vector((*p, 0)) for p in line]
        for i in range(len(ps) - 1):
            a, b = ps[i], ps[i + 1]
            t0 = (b - ps[i - 1]) / 6 if i else (b - a) / 3
            t1 = (ps[i + 2] - a) / 6 if i + 2 < len(ps) else (b - a) / 3
            out += interpolate_bezier(a, a + t0, b - t1, b, 30)
    return [(p.x, p.y) for p in out]


WALKS = _walks()


def path(x, y):
    """How much a place is trodden, 0 to 1: a path, and where something is built."""
    if not LAKE and KEEP(x + 0.5 * noise.noise((x * 1.1, y * 1.1, 6)), y + 0.5 * noise.noise((x * 1.1, y * 1.1, 8))):
        return 0.8
    if not WALKS or abs(x) > 14 or y > 45:
        return 0.0
    d = min((x - a) ** 2 + (y - b) ** 2 for a, b in WALKS) ** 0.5
    return smooth(0.95, 0.4, d + 0.35 * noise.noise((x * 1.3, y * 1.3, 0)))


def grid(xs, ys, height, marks=()):
    g = mesh([(x, y, height(x, y)) for y in ys for x in xs], [(j * len(xs) + i, j * len(xs) + i + 1, (j + 1) * len(xs) + i + 1, (j + 1) * len(xs) + i) for j in range(len(ys) - 1) for i in range(len(xs) - 1)])
    for name, how in marks:
        g.attributes.new(name, "FLOAT", "POINT").data.foreach_set("value", [how(x, y) for y in ys for x in xs])
    return g


def photograph(n, way):
    """What the photograph shows that way."""
    im = bpy.data.images.load(str(FOLDER / f"photos/{PHOTO}.jpg"), check_existing=True)
    return n("ShaderNodeTexEnvironment", n("ShaderNodeMapping", way, None, (0, 0, (0.25 - AHEAD) * math.tau)), image=im)


def _measured():
    """The light on flat ground in the photograph, as a white sheet there would show it, and the ground's own colour; red, green and blue."""
    im = Image.open(FOLDER / f"photos/{PHOTO}.jpg")
    im.draft("RGB", (1024, 512))
    a = (np.asarray(im.convert("RGB").resize((512, 256)), float) / 255) ** 2.2
    up = np.sin(np.pi / 2 - (np.arange(256) + 0.5) / 256 * np.pi)[:, None, None]
    sky = (a * up * (1 - up**2) ** 0.5)[:128].sum((0, 1)) * (np.pi / 256) * (math.tau / 512) / np.pi
    light = sky + np.array(WARM) * SUN * math.sin(math.radians(HIGH)) / np.pi
    return light, np.roll(a, 256 - round(AHEAD * 512), 1)[150:190, 220:292].mean((0, 1)) / light


DAYLIGHT, GROUND = _measured()


def _brightness(way):
    """Of the photograph that way, roughly."""
    im = Image.open(FOLDER / f"photos/{PHOTO}.jpg")
    im.draft("L", (1024, 512))
    turn = (AHEAD + math.atan2(way.x, way.y) / math.tau) % 1
    return round(im.convert("L").resize((90, 45), Image.BOX).getpixel((int(turn * 90), int((0.5 - math.asin(way.z) / math.pi) * 45))) / 24)


if LAKE:  # there the photograph has only water
    GROUND = np.array({"spring": (0.12, 0.2, 0.04), "summer": (0.15, 0.2, 0.05), "autumn": (0.3, 0.22, 0.09)}[SEASON])


def _land():
    """The ground of the photograph itself, laid on the land: every place has the colour that is seen there, less its light."""
    m, n = material("land")
    where = n("ShaderNodeNewGeometry")
    up = n("ShaderNodeSeparateXYZ", where, out=2)

    def cover(name, size, tint=None, light=1.0):
        """A photographed ground, in the colour of this one unless it has its `tint`."""
        at = n("ShaderNodeMapping", where, None, None, (1 / size,) * 3)
        own = photo(n, name, "Diffuse", at)
        if not tint:
            mean = (np.asarray(Image.open(FOLDER / f"tex/{name}_Diffuse.jpg").convert("L").resize((64, 64)), float) / 255) ** 2.2
            own, tint = n("ShaderNodeRGBToBW", own), tuple(GROUND / mean.mean())
        return n.mix(1.0, own, [c * light for c in tint], "MULTIPLY"), photo(n, name, "Displacement", at)

    mark = lambda name: n("ShaderNodeAttribute", out=2, attribute_name=name)
    seen_there = n("ShaderNodeVectorMath", where, VIEW["eye"], operation="SUBTRACT")
    color = n.mix(1.0, photograph(n, seen_there), tuple(1 / DAYLIGHT), "MULTIPLY")
    near, high = cover("snow_02" if WINTER else "leafy_grass", 2.6, light=1.0 if WINTER else 1.3)
    color = n.mix(mark("bank"), color, near)
    walked, dents = cover("snow_02" if WINTER else "forest_ground_04", 2.0, None if WINTER else (1.0, 0.86, 0.68), 0.8)
    color, high = n.mix(mark("path"), color, walked), n.mix(mark("path"), high, dents)
    beach, stones = cover("ganges_river_pebbles", 1.8, (0.75, 0.7, 0.64))
    color, high = n.mix(mark("beach"), color, beach), n.mix(mark("beach"), high, stones)
    color = n.mix(n.ramp(up, WATER + 0.12, WATER), color, n.mix(1.0, color, (0.45, 0.43, 0.4), "MULTIPLY"))  # wet
    normal = n.named("ShaderNodeBump", Strength=n.math("MAXIMUM", mark("bank"), mark("path")), Distance=0.06, Height=high)
    n.done(n.named("ShaderNodeBsdfPrincipled", Base_Color=color, Roughness=0.85, Specular_IOR_Level=0.0, Normal=normal))
    many = 240 if QUICK else 420
    wide = [math.copysign(abs(t) ** 2.1 * 150, t) for t in (i / many * 2 - 1 for i in range(many + 1))]
    away = [-20 + 14 * t + 136 * t**3 for t in (i / many for i in range(many + 1))]
    trod = lambda x, y: ground(x, y) - 0.07 * path(x, y) * (1 + noise.noise((x * 3, y * 3, 1)))
    marks = [("path", path), ("bank", lambda x, y: 1.0 if LAKE else smooth(2.6, 1.2, shore(x, y))), ("beach", lambda x, y: smooth(*((5.6, 4.6) if LAKE else (0.5, 0.1)), shore(x, y)))]
    put(grid(wide, away, trod, marks), m)


def _water():
    """Clear water: the bed is seen through it, and the more it is looked along the more it is a mirror."""
    m, n = material("water")
    where = n("ShaderNodeNewGeometry")
    stretched = n("ShaderNodeMapping", where, None, None, (1.0, 0.45, 1.0) if not LAKE else (0.5, 1.6, 1.0))
    wavy = n.math("ADD", n.noise(stretched, 2.2, 3.0), n.math("MULTIPLY", n.noise(stretched, 9.0, 2.0), 0.18))
    normal = n.named("ShaderNodeBump", Strength=0.35, Distance=0.06, Height=wavy)
    mirror = n.named("ShaderNodeFresnel", IOR=1.33, Normal=normal)
    n.done(n("ShaderNodeMixShader", mirror, n("ShaderNodeBsdfTransparent", (0.62, 0.76, 0.76)), n.named("ShaderNodeBsdfAnisotropic", Color=(1, 1, 1), Roughness=0.03, Normal=normal)))
    FAR = 200 if LAKE else 60  # it ends under the land
    put(mesh([(x, y, WATER) for x, y in ((-150, -30), (150, -30), (150, FAR), (-150, FAR))], [(0, 1, 2, 3)]), m, smooth_=False).pass_index = 2


camera = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
collection.objects.link(camera)
scene.camera = camera
camera.location = VIEW["eye"]
camera.rotation_euler = (Vector(VIEW["to"]) - camera.location).to_track_quat("-Z", "Y").to_euler()
camera.data.sensor_fit, camera.data.angle, camera.data.clip_end = "VERTICAL", math.radians(VIEW["sees"]), 600
scene.render.resolution_x, scene.render.resolution_y = W, H
bpy.context.view_layer.update()


def seen(p):
    """Where a point of the world is in the picture, from the left and from the top, in percents."""
    v = world_to_camera_view(scene, camera, Vector(p))
    return v.x * 100, (1 - v.y) * 100


def in_view(x, y, more=8):
    left, _ = seen((x, y, ground(x, y)))
    return y > camera.location.y + 1.2 and -more < left < 100 + more


KEEP = {  # nothing grows where things stand
    "bridge": lambda x, y: abs(x) < 4.3 and abs(y + 9.2) < 1.5,
    "window": lambda x, y: False,
    "mill": lambda x, y: math.hypot(x + 0.4, y) < 2.1 or math.hypot(x - 2.4, y + 0.8) < 1.3,
    "boat": lambda x, y: abs(x) < 3.6 and -9.4 < y < -5.2,
    "sled": lambda x, y: math.hypot(x, y + 4.2) < 2.6,
}.get(SCENE, lambda x, y: math.hypot(x - HOME[0] - 0.6, y - 1.6) < 3.4)


def grow(kinds, spots, tall, down=0.03, stiff=False):
    """`kinds`: (mesh, fit) to choose from."""
    for x, y in spots:
        g, fit = kinds[int(luck(0, len(kinds) - 0.001))]
        put(g, None, Matrix.Translation((x, y, ground(x, y) - down)) @ Matrix.Rotation(luck(0, math.tau), 4, "Z") @ Matrix.Rotation(luck(-0.05, 0.05), 4, "X") @ Matrix.Scale(luck(*tall), 4) @ fit, smooth_=False).pass_index = 0 if stiff else 1


def spots(n, xs, ys, ok):
    out = []
    for _ in range(n):
        x, y = luck(*xs), luck(*ys)
        if in_view(x, y) and ok(x, y):
            out.append((x, y))
    return out


def _growing():
    """Stones and grass by the water; the rest grows in the photograph."""
    clear = lambda x, y: shore(x, y) > 0.25 and not KEEP(x, y) and path(x, y) < 0.25
    boulders = model("namaqualand_boulder_05") + model("namaqualand_boulder_02") + model("namaqualand_boulder_03")
    grow(boulders, spots(110, (-15, 15), (-14, 20), lambda x, y: abs(shore(x, y) - 0.1) < 0.4 and not KEEP(x, y)), (0.2, 0.9), 0.1, True)
    blades = tuple(tuple(float(c) for c in GROUND * k) for k in (1.4, 2.0, 2.6))
    tufts = model("grass_medium_01", blades) + model("grass_medium_02", blades)
    if WINTER:
        return grow(tufts, spots(160, (-12, 12), (-15, 14), lambda x, y: clear(x, y) and shore(x, y) < 1.2), (0.3, 0.6), 0.1)
    grow(tufts, spots(6000 if QUICK else 14000, (-12, 12), (-17, 12), lambda x, y: clear(x, y) and (shore(x, y) > 4.8 if LAKE else shore(x, y) < 2.4 + noise.noise((x, y, 3)))), (0.25, 0.55))


# ---------------- what is built: a list of ten parts, and what waits beside it until it is done ----------------
def lantern(at, size=0.5):
    x, y, z = at
    w = size * 0.24
    return [
        *[box((w * 2.4, w * 2.4, size * 0.07), (x, y, z + size * h), DARK) for h in (0.035, 0.7)],
        *[rod((x + a * w, y + b * w, z + size * 0.05), (x + a * w, y + b * w, z + size * 0.7), size * 0.035, DARK, 0) for a in (-1, 1) for b in (-1, 1)],
        box((w * 1.75, w * 1.75, size * 0.58), (x, y, z + size * 0.37), GLASS, round_=0.004),
        put(mesh([(a * w * 1.35, b * w * 1.35, 0) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(0, 0, size * 0.24)], [(3, 2, 1, 0), *[(i, (i + 1) % 4, 4) for i in range(4)]]), SHINGLE, Matrix.Translation((x, y, z + size * 0.73)), smooth_=False),
        bent([(x + w * 0.4 * math.cos(t), y, z + size * (0.98 + 0.1 * math.sin(t))) for t in (i / 8 * math.tau for i in range(9))], size * 0.018, IRON, 8),
    ]


def logs(at, n=6, turn=0.4, long=1.9):
    out = []
    for i in range(n):
        row = 0 if i < 3 else 1 if i < 5 else 2
        x = [-0.34, 0, 0.34, -0.17, 0.17, 0][i]
        a, b = [Vector((x, s * long / 2 * luck(0.94, 1.05), 0.16 + row * 0.28)) for s in (-1, 1)]
        spin = Matrix.Rotation(turn, 3, "Z")
        out.append(rod(spin @ a + Vector(at), spin @ b + Vector(at), 0.16, LOG))
    return out


def bridge():
    top = lambda x: 0.85 + 0.75 * math.cos(x / 2.9 * math.pi / 2)
    xs = [-2.75 + i * 0.25 for i in range(23)]

    def foot(x):
        with at_place((x, 0, 0)):
            return [*masonry(square(1.0, 2.2), -1.0, 0.9), *paving(1.1, 2.3, 0.9), heap_of_snow(1.2, 0.36, (0, -1.0, 0.9)), heap_of_snow(1.2, 0.36, (0, 1.0, 0.9))]

    arch = lambda y, up, thick, m: bent([(x, y, top(x) + up) for x in xs[::2]], thick, m)
    planks = lambda some: [box((0.225, 2.15, 0.09), (x, luck(-0.05, 0.05), top(x) - 0.03), PLANK, (0, 0.41 * math.sin(x / 2.9 * math.pi / 2), luck(-0.02, 0.02))) for x in some]

    def rail(y):
        out = [rod((x, y, top(x) - 0.15), (x, y, top(x) + 0.98), 0.085, DARK) for x in (-2.45, -1.25, 0, 1.25, 2.45)]
        out += [arch(y, 0.86, 0.075, LOG), arch(y, 0.45, 0.05, LOG)]
        return out + ([arch(y, 0.94, 0.06, SNOW)] if WINTER else [])

    front = rail(-0.85)
    return dict(
        parts=[
            foot(2.75),
            foot(-2.75),
            arch(0.85, -0.24, 0.14, LOG),
            arch(-0.85, -0.24, 0.14, LOG),
            [rod((x, -0.95, top(x) - 0.27), (x, 0.95, top(x) - 0.27), 0.09, DARK) for x in (-1.5, 0, 1.5)],
            [rod((s * 2.25, y, 0.0), (s * 1.0, y, top(1) - 0.34), 0.09, DARK) for s in (-1, 1) for y in (-0.85, 0.85)],
            planks(xs[11:]),
            planks(xs[:11]),
            [rail(0.85), front],
            [lantern((-2.45, -0.85, top(2.45) + 0.96), 0.55), lantern((2.45, -0.85, top(2.45) + 0.96), 0.55)],
        ],
        front=front,
        wait=[(-3.4, -1.9, lambda: logs((0, 0, 0), 6, 1.2)), (3.7, 1.4, lambda: thing("wooden_crate_02", 1.3, (0, 0, 0), 0.5))],
        stops={0: (2.9, -1.7), 1: (3.0, -0.5, 0.95), 7: (1.5, 0, top(1.5)), 8: (0.2, 0, top(0.2))},
        fenced=9,
        end=(-1.7, 0, top(-1.7)),
    )


def roof(w, d, rise, eave, over=0.45):
    """Two slopes of single shingles over a gable, `w` wide and `d` deep, from the height `eave`."""
    slope, out = math.atan2(rise, w / 2), []
    long = math.hypot(rise, w / 2) + over
    for s in (-1, 1):
        ridge, down = Vector((0, 0, eave + rise + 0.12)), Vector((s * math.cos(slope), 0, -math.sin(slope)))
        out.append(box((long, d + 0.7, 0.08), ridge + down * (long / 2) - Vector((0, 0, 0.09)), DARK, (0, s * slope, 0)))
        rows = round(long / 0.3)
        for i in range(rows):
            y = -(d + 0.75) / 2
            while y < (d + 0.75) / 2:
                wide = luck(0.18, 0.34)
                p = ridge + down * (long * (i + 0.5) / rows + 0.02)
                out.append(box((0.43 * luck(0.96, 1.06), wide - 0.012, 0.035), (p.x, y + wide / 2, p.z + luck(0, 0.012)), SHINGLE, (luck(-0.02, 0.02), s * (slope - 0.09), luck(-0.02, 0.02)), 0.008))
                y += wide
        for y in (-(d + 0.78) / 2, (d + 0.78) / 2):
            out.append(rod((0, y, ridge.z - 0.02), ridge + down * (long + 0.05) + Vector((0, y, -0.02)), 0.09, LOG))
        snowy = ridge + down * (long * 0.47) + Vector((-math.sin(-s * slope) * 0.05, 0, 0.07))
        out.append(heap_of_snow(long * 0.98, d + 0.72, snowy, (0, s * slope, 0), 0.3))
        if WINTER:
            tip = ridge + down * long
            for _ in range(16):
                y, h = luck(-d / 2 - 0.3, d / 2 + 0.3), luck(0.12, 0.42)
                out.append(rod((tip.x, y, tip.z), (tip.x, y, tip.z - h), 0.028, ICE, 0, 0.003, 8))
    out.append(rod((0, -(d + 0.8) / 2, eave + rise + 0.16), (0, (d + 0.8) / 2, eave + rise + 0.16), 0.08, LOG))
    return out


def window(x, y, z, w, h):
    out = [box((w, 0.05, h), (x, y - 0.04, z), GLASS, round_=0.005)]
    for s in (-1, 1):
        out += [box((0.1, 0.16, h + 0.2), (x + s * (w / 2 + 0.04), y - 0.07, z), PLANK), box((w + 0.3, 0.18, 0.1), (x, y - 0.08, z + s * (h / 2 + 0.05)), PLANK)]
        shut = x + s * (w / 2 + 0.29)
        out += [box((0.115, 0.05, h + 0.1), (shut + k * 0.12, y - 0.1, z), GREEN, round_=0.01) for k in (-1, 0, 1)]
        out += [box((0.34, 0.03, 0.08), (shut, y - 0.135, z + k * h * 0.32), GREEN, round_=0.008) for k in (-1, 1)]
    out += [box((0.045, 0.09, h), (x, y - 0.06, z), PLANK, round_=0.008), box((w, 0.09, 0.045), (x, y - 0.06, z), PLANK, round_=0.008)]
    low = z - h / 2 - 0.12
    if WINTER:
        out.append(heap_of_snow(w + 0.34, 0.24, (x, y - 0.14, low + 0.08), h=0.12))
    else:
        out.append(box((w + 0.35, 0.26, 0.24), (x, y - 0.24, low - 0.1), DARK))
        kinds = [*model({"autumn": "flower_gazania"}.get(SEASON, "flower_empodium")), *model("periwinkle_plant")]
        for i in range(9):
            g, fit = kinds[i % len(kinds)]
            out.append(put(g, None, Matrix.Translation((x + (i / 8 - 0.5) * (w + 0.15), y - 0.24 + luck(-0.05, 0.05), low - 0.02)) @ Matrix.Rotation(luck(0, 6), 4, "Z") @ Matrix.Scale(luck(0.3, 0.42), 4) @ fit, smooth_=False))
    return out


def cabin():
    """The log cabin the child lives in; its front is at y = 0."""
    w, d, h, thick = 5.2, 3.4, 2.5, 0.165
    with at_place((0, d / 2, 0)):
        masonry(square(w + 0.35, d + 0.35), -0.5, 0.42, course=0.24)
    rows = round(h / 0.29)
    for i in range(rows):
        z = 0.55 + i * 0.29
        for y in (0, d):
            rod((-w / 2 - luck(0.25, 0.42), y, z), (w / 2 + luck(0.25, 0.42), y, z), thick, LOG)
        for x in (-w / 2, w / 2):
            rod((x, -luck(0.25, 0.42), z + 0.145), (x, d + luck(0.25, 0.42), z + 0.145), thick, LOG)
    top = 0.55 + rows * 0.29
    box((w, d, h + 0.2), (0, d / 2 + 0.02, 0.4 + h / 2), MORTAR)
    rise = 2.1
    for i in range(7):
        half = w / 2 * (1 - (i + 0.35) / 7.4)
        rod((-half, 0, top + i * 0.29), (half, 0, top + i * 0.29), thick, LOG)
    put(mesh([(-w / 2, 0.06, top - 0.2), (w / 2, 0.06, top - 0.2), (0, 0.06, top + rise)], [(0, 1, 2)]), MORTAR, smooth_=False)
    with at_place((0, d / 2, 0)):
        roof(w + 0.3, d, rise, top - 0.05)
    # the door, two steps, and a light by it
    for s in (-1, 1):
        box((0.15, 0.26, 2.05), (s * 0.66, -0.1, 1.42), PLANK)
    box((1.55, 0.28, 0.17), (0, -0.11, 2.5), PLANK)
    for i in range(6):
        box((0.2, 0.09, 1.98), ((i - 2.5) * 0.202, -0.13, 1.4), RED, round_=0.012)
    for z in (0.75, 2.05):
        box((1.12, 0.03, 0.09), (0, -0.19, z), IRON, round_=0.01)
    ball((0.45, -0.24, 1.38), 0.055, GOLD)
    box((0.36, 0.05, 0.36), (0, -0.18, 1.78), PLANK, (0, math.pi / 4, 0))
    box((0.25, 0.06, 0.25), (0, -0.19, 1.78), GLASS, (0, math.pi / 4, 0), 0.005)
    masonry([(-0.95, -0.95), (0.95, -0.95), (0.95, -0.2), (-0.95, -0.2)], -0.2, 0.2, course=0.2)
    masonry([(-0.8, -0.58), (0.8, -0.58), (0.8, -0.2), (-0.8, -0.2)], 0.2, 0.4, course=0.2)
    for x, y, z, a, b in ((0, -0.62, 0.21, 2.2, 1.0), (0, -0.4, 0.41, 1.85, 0.6)):
        box((a, b, 0.09), (x, y, z), STONE, round_=0.03)
    for x in (-1.72, 1.72):
        window(x, -0.14, 1.62, 0.84, 0.95)
    lantern((-1.0, -0.75, 0.0), 0.55)
    with at_place((1.45, d / 2 + 0.5, 0)):
        masonry(square(0.62, 0.62), top + 0.4, top + rise + 1.0, course=0.22, thick=0.22)
        heap_of_snow(0.85, 0.85, (0, 0, top + rise + 1.0), h=0.22)
    logs((2.35, -0.72, 0), 6, math.pi / 2 - 0.05, 1.3)
    if SEASON == "autumn":
        for x, y, r in ((-1.45, -1.25, 0.26), (-1.95, -1.5, 0.19), (1.3, -1.1, 0.22)):
            ball((x, y, r * 0.62), r, PUMPKIN, (1, 1, 0.78), -0.13)
            rod((x, y, r * 1.3), (x + 0.04, y, r * 1.75), 0.03, DARK, 0)


def burnt(words, at, w, h):
    """Words burnt into a board: a thin sheet just in front of it, seen only where the letters are."""
    big = 300
    im = Image.new("L", (round(w * big), round(h * big)))
    font = ImageFont.truetype(str(HERE / "node_modules/@fontsource-variable/rubik/files/rubik-hebrew-wght-normal.woff2"), 200)
    font.set_variation_by_axes([750])
    left, top, right, low = font.getbbox(words, direction="rtl")
    k = min(w * 0.9 / (right - left), h * 0.8 / (low - top)) * big
    font = font.font_variant(size=round(200 * k))
    font.set_variation_by_axes([750])
    left, top, right, low = font.getbbox(words, direction="rtl")
    ImageDraw.Draw(im).text(((im.width - right - left) / 2, (im.height - low - top) / 2), words, 255, font, direction="rtl")
    file = OUT / f"words-{SEASON}-{SCENE}.png"
    im.save(file)
    m, n = material("burnt")
    picture = bpy.data.images.load(str(file))
    picture.colorspace_settings.name = "Non-Color"
    picture.pack()
    file.unlink()
    ink = n("ShaderNodeTexImage", n("ShaderNodeTexCoord", out=2), image=picture)
    normal = n.named("ShaderNodeBump", Strength=1.0, Distance=0.03, Height=ink, props={"invert": True})
    wood = n.named("ShaderNodeBsdfPrincipled", Base_Color=(0.035, 0.014, 0.006), Roughness=0.8, Normal=normal)
    n.done(n("ShaderNodeMixShader", ink, n("ShaderNodeBsdfTransparent"), wood))
    g = mesh([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [(0, 1, 2, 3)])
    g.uv_layers.new().data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1])
    return put(g, m, Matrix.Translation(at), smooth_=False)


def signs(home):
    """The two boards: over the door, and by the path away. Returns what a tap can fall on: the cabin, and the sign."""
    y, z, w, h = -0.55, 3.5, 3.3, 0.74
    _home[0] = home
    box((w, 0.09, h), (0, y, z), BOARD, round_=0.03)
    burnt("נִכְנָסִים לַבִּקְתָּה", (0, y - 0.048, z), w, h)
    for s in (-1, 1):
        box((w + 0.12, 0.13, 0.09), (0, y - 0.01, z + s * h / 2), LOG)
        rod((s * 1.3, y, z + h / 2), (s * 0.85, y + 0.3, z + 1.25), 0.022, IRON, 0)
    heap_of_snow(w + 0.1, 0.2, (0, y, z + h / 2 + 0.04), h=0.13)
    _home[0] = None
    x, y, w, h, z = (-0.98, -8.6, 1.75, 0.56, 1.75) if TALL else (-4.3, -6.2, 2.7, 0.76, 2.2)
    base = ground(x, y) - 0.3
    with at_place((x, y, base), 0.1):
        rod((0.1, 0.12, -0.2), (0.1, 0.12, z + h / 2 + 0.28), 0.085, LOG)
        # an arrow; its grain goes along it
        point = [(-w / 2 - h * 0.55, 0), (-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
        g = mesh([(b, d, a) for d in (0.04, -0.04) for a, b in point], [(4, 3, 2, 1, 0), (5, 6, 7, 8, 9)] + [(i, (i + 1) % 5, 5 + (i + 1) % 5, 5 + i) for i in range(5)])
        put(g, BOARD, Matrix.Translation((0, 0, z)) @ Matrix(((0, 0, 1, 0), (0, 1, 0, 0), (1, 0, 0, 0), (0, 0, 0, 1))), 0.02)
        burnt("יוֹצְאִים לַמַּסָּע", (0, -0.046, z), w, h)
        heap_of_snow(w, 0.15, (0, 0, z + h / 2 + 0.01), h=0.1)
        heap_of_snow(0.24, 0.24, (0.1, 0.12, z + h / 2 + 0.27), h=0.12)
    return {
        "enter": share_of([home.matrix_world @ Vector(p) for p in ((-3, 0, 0), (3, 0, 0), (2.6, 3.4, 1), (0, 0, 5.2))]),
        "leave": share_of([(x + a, y, base + b) for a in (-w / 2 - h * 0.55, w / 2) for b in (0.3, z + h / 2 + 0.3)]),
    }


def ngon(r, n=8):
    return [(r * math.cos((i + 0.5) / n * math.tau), r * math.sin((i + 0.5) / n * math.tau)) for i in range(n)]


def mill():
    wide = lambda z: 1.62 - z * 0.13

    def boards(low, high):
        """Eight sides of upright boards, narrower the higher they are."""
        out, n = [], 6
        for i in range(8):
            (a0, b0), (a1, b1) = [(Vector((*ngon(wide(z))[i], z)), Vector((*ngon(wide(z))[(i + 1) % 8], z))) for z in (low, high)]
            for k in range(n):
                q = [a0.lerp(b0, (k + 0.02) / n), a0.lerp(b0, (k + 0.98) / n), a1.lerp(b1, (k + 0.98) / n), a1.lerp(b1, (k + 0.02) / n)]
                x = put(mesh(q, [(0, 1, 2, 3)]), PLANK, smooth_=False)
                x.modifiers.new("thick", "SOLIDIFY").thickness = -luck(0.05, 0.08)
                out.append(x)
            out.append(rod(a0, a1, 0.07, DARK))
        return out

    ring = lambda z, m, thick=0.08: [rod((*a, z), (*b, z), thick, m) for a, b in zip(ngon(wide(z) + 0.05), ngon(wide(z) + 0.05)[1:] + ngon(wide(z) + 0.05)[:1])]
    face = lambda z: -wide(z) * math.cos(math.pi / 8)

    def pane(z):
        with at_place((0, face(z) - 0.04, z)) as it:
            it.matrix_world = it.matrix_world @ turned((-0.12, 0, 0))  # it leans with the wall
            return [
                box((0.5, 0.06, 0.6), (0, 0, 0), GLASS, round_=0.005),
                *[box((0.09, 0.14, 0.78), (s * 0.28, -0.02, 0), DARK) for s in (-1, 1)],
                *[box((0.72, 0.16, 0.09), (0, -0.03, s * 0.34), DARK) for s in (-1, 1)],
                box((0.04, 0.09, 0.6), (0, -0.03, 0), DARK, round_=0.006),
                box((0.5, 0.09, 0.04), (0, -0.03, 0), DARK, round_=0.006),
                heap_of_snow(0.74, 0.2, (0, -0.06, -0.31), h=0.1),
            ]

    def cap():
        out = [put(mesh([(*p, 4.4) for p in ngon(1.32, 32)] + [(0, 0, 6.0)], [(i, (i + 1) % 32, 32) for i in range(32)]), DARK)]
        rows = 9
        for i in range(rows):
            t = (i + 0.3) / rows
            r, z = 1.42 * (1 - t), 4.38 + 1.62 * t
            n = max(5, round(r * math.tau / 0.2))
            for k in range(n):
                a = (k + (i % 2) / 2 + luck(-0.1, 0.1)) / n * math.tau
                out.append(box((0.4, r * math.tau / n * 0.94, 0.03), (r * math.cos(a), r * math.sin(a), z), SHINGLE, (0, 0.86 - 0.06, a), 0.006))
        out.append(ball((0, 0, 6.08), 0.1, GOLD))
        if WINTER:
            points = [(0, 0, 6.12)]
            for i in range(1, 17):
                for k in range(48):
                    t, a = i / 16, k / 48 * math.tau
                    r = 1.42 * t * (1 + 0.05 * noise.noise((math.cos(a) * 2, math.sin(a) * 2, t * 2)))
                    points.append((r * math.cos(a), r * math.sin(a), 6.12 - 1.6 * t + 0.09 * math.sin(t * math.pi) + 0.05 * noise.noise((r * math.cos(a) * 3, r * math.sin(a) * 3, 1)) - 0.12 * smooth(0.9, 1, t)))
            x = put(mesh(points, [(0, 1 + k, 1 + (k + 1) % 48) for k in range(48)] + [(1 + i * 48 + k, 1 + (i + 1) * 48 + k, 1 + (i + 1) * 48 + (k + 1) % 48, 1 + i * 48 + (k + 1) % 48) for i in range(15) for k in range(48)]), SNOW)
            x.modifiers.new("thick", "SOLIDIFY").thickness = -0.12
            out.append(x)
        return out

    hub = (0, -1.75, 4.45)
    two = sails(hub, (0, 2), 0.35)
    y = face(0.8) - 0.24
    door = [box((0.19, 0.1, 1.42), ((i - 1.5) * 0.195, y, 0.78), RED, (-0.1, 0, 0), 0.012) for i in range(4)]
    door += [box((0.12, 0.2, 1.55), (s * 0.46, y, 0.8), DARK, (-0.1, 0, 0)) for s in (-1, 1)] + [box((1.05, 0.22, 0.13), (0, y + 0.06, 1.6), DARK), ball((0.26, y - 0.09, 0.8), 0.045, GOLD)]
    return dict(
        parts=[
            [*masonry(ngon(wide(-0.4)), -0.5, 1.2, shrink=0.075), *ring(1.24, DARK, 0.1)],
            door,
            [*boards(1.2, 2.8), *ring(2.8, DARK)],
            [*boards(2.8, 4.35), *ring(4.35, DARK)],
            pane(2.05),
            pane(3.35),
            cap(),
            [rod((0, -0.4, 4.45), (0, -1.75, 4.45), 0.12, DARK), box((0.5, 0.3, 0.5), (0, -1.18, 4.45), DARK)],
            two,
            [],
        ],
        until={8: 10},  # with all four they turn, in a picture of their own
        wait=[(2.4, -0.8, lambda: logs((0, 0, 0), 6)), (-2.5, -0.9, lambda: thing("wooden_crate_02", 1.3, (0, 0, 0), 0.4))],
        stops={0: (1.6, -3.6), 5: (-1.9, -3.4)},
        end=(0.2, -2.3),
        hub=hub,
    )


def sails(hub, some, turn=0.0):
    """The mill's sails, all or some of the four."""
    out = []
    with at_place(hub):
        out.append(rod((0, 0.1, 0), (0, -0.2, 0), 0.2, DARK, 0.02))
        out.append(ball((0, -0.2, 0), 0.09, GOLD))
        for i in some:
            spin = Matrix.Rotation(-(i * math.pi / 2 + turn), 4, "Y")
            frame = [rod((0, 0, 0.1), (0, 0, 2.95), 0.06, DARK), rod((0.68, -0.02, 0.72), (0.68, -0.02, 2.88), 0.03, DARK)]
            frame += [rod((-0.06, -0.02, 0.75 + k * 0.355), (0.72, -0.02, 0.75 + k * 0.355), 0.025, DARK) for k in range(7)]
            n = 14
            sheet = [(0.03 + 0.62 * a / n, 0.03 + 0.07 * math.sin(a / n * math.pi) * math.sin(b / n * math.pi), 0.78 + 2.05 * b / n) for b in range(n + 1) for a in range(n + 1)]
            frame.append(put(mesh(sheet, [(j * (n + 1) + k, j * (n + 1) + k + 1, (j + 1) * (n + 1) + k + 1, (j + 1) * (n + 1) + k) for j in range(n) for k in range(n)]), CLOTH))
            for x in frame:
                x.matrix_basis = spin @ x.matrix_basis
            out += frame
    return out


def boat():
    L = 2.6
    half = lambda t: 1.0 * max(0, 1 - abs(t) ** 2.6) ** 0.8
    rim = lambda t: 1.05 + 0.42 * t * t

    def hull(t, a, side):
        """A place on the hull: `t` along it (−1 to 1), `a` up from the keel (0) to the rim (1), on one side."""
        return Vector((t * L * (0.84 + 0.16 * a), side * (0.05 + half(t) * math.sin(a * math.pi / 2) ** 0.75), 0.1 + a * (rim(t) - 0.1)))

    def strake(a, b, side, m):
        n = 48
        line = [i / n * 2 - 1 for i in range(n + 1)]
        points = [hull(t, a, side) + Vector((0, side * 0.025, 0)) for t in line] + [hull(t, b + 0.02, side) for t in line]
        # the grain goes along the boat
        lie = Matrix(((0, 0, 1), (1, 0, 0), (0, 1, 0)))
        faces = [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)]
        x = put(mesh([lie.inverted() @ p for p in points], faces if side < 0 else [f[::-1] for f in faces]), m, lie.to_4x4())
        x.modifiers.new("thick", "SOLIDIFY").thickness = 0.035
        return x

    edge = lambda side: bent([hull(i / 10 - 1, 1, side) + Vector((0, 0, 0.02)) for i in range(21)], 0.06, DARK)
    wall = lambda side: [strake(0.4, 0.6, side, PLANK), strake(0.6, 0.8, side, PLANK), strake(0.8, 1, side, RED), edge(side)]
    front = wall(-1)
    mast = -0.35

    def sheet(m, corners, belly=0.22, n=16):
        """A sail between three corners, full of wind."""
        a, b, c = map(Vector, corners)
        points, faces, rows = [], [], []
        for i in range(n + 1):
            rows.append(len(points))
            for k in range(n - i + 1):
                u, v = k / n, i / n
                p = a + (b - a) * u + (c - a) * v
                points.append(p + Vector((0, -belly * 9 * u * v * (1 - u - v) * 1.6 - belly * 0.5 * u * (1 - u - v), 0)))
        for i in range(n):
            for k in range(n - i):
                p, q = rows[i] + k, rows[i + 1] + k
                faces.append((p, p + 1, q))
                if k < n - i - 1:
                    faces.append((p + 1, q + 1, q))
        return put(mesh(points, faces), m)

    cradle = [
        x
        for at in (-1.3, 1.3)
        for x in (box((0.2, 2.3, 0.18), (at, 0, 0.0), DARK), *[rod((at, s * 1.05, -0.6), (at, s * 0.98, 0.62), 0.09, LOG) for s in (-1, 1)])
    ]
    return dict(
        turn=0.12,
        launch=((0.5, 1.4, WATER - 0.38), -0.2),
        parts=[
            cradle,
            bent([hull(-1, 1.08, 0), hull(-0.97, 0.5, 0), (-L * 0.74, 0, 0.09), (0, 0, 0.05), (L * 0.74, 0, 0.09), hull(0.97, 0.5, 0), hull(1, 1.08, 0)], 0.085, DARK),
            [bent([hull(t, a, s) + Vector((-0.06 * t, -0.085 * s, 0.05)) for a in (0, 0.1, 0.25, 0.5, 0.75, 1)], 0.045, LOG) for t in (-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75) for s in (-1, 1)],
            [x for s in (-1, 1) for x in (strake(0, 0.2, s, PLANK), strake(0.2, 0.4, s, PLANK))],
            wall(1),
            front,
            [box((0.42, half(t) * 1.8, 0.07), (t * L, 0, 0.8), PLANK) for t in (-0.5, 0.42)],
            [rod((mast, 0, 0.1), (mast, 0, 4.6), 0.085, LOG, 0.03, 0.05), rod((mast, 0, 1.45), (mast - 2.1, 0, 1.6), 0.05, LOG, 0.03)],
            [sheet(CLOTH, ((mast - 0.09, 0, 1.55), (mast - 2.05, 0, 1.68), (mast - 0.07, 0, 4.45))), sheet(SCARLET, ((mast + 0.12, 0, 1.6), (2.35, 0, 1.5), (mast + 0.08, 0, 4.3)))],
            [
                sheet(YELLOW, ((mast, 0, 4.12), (mast + 0.85, 0, 4.4), (mast, 0, 4.6)), 0.05),
                bent([(mast, 0, 4.4), (-1.6, 0, 2.95), hull(-1, 1, 0)], 0.014, ROPE),
                bent([(mast, 0, 4.4), (1.15, 0, 2.95), hull(1, 1, 0)], 0.014, ROPE),
                ball(hull(1, 1.08, 0), 0.08, GOLD),
            ],
        ],
        until={0: 10},
        front=front,
        wait=[(3.0, -0.4, lambda: logs((0, 0, 0), 6, 0.3)), (-3.1, -0.9, lambda: thing("wooden_crate_02", 1.3, (0, 0, 0), 0.5))],
        stops={0: (1.6, -2.6), 5: (-1.4, -2.7)},
        end=(0.95, 0, 0.35),
    )


def cushion(w, d, h, at, turn=(0, 0, 0)):
    """A tufted cushion: soft, pulled in by its buttons, with a piping around it."""
    n, buttons = 40, [(s * w / 4, t * d / 4) for s in (-1, 1) for t in (-1, 1)]
    edge = lambda u, r=1.0: (math.copysign(abs(math.cos(u)) ** 0.35, math.cos(u)) * w / 2 * r, math.copysign(abs(math.sin(u)) ** 0.35, math.sin(u)) * d / 2 * r)
    points = []
    for side in (1, -1):
        for i in range(n + 1):
            for k in range(2 * n):
                x, y = edge(k / n * math.pi, i / n)
                pulled = sum(math.exp(-((x - a) ** 2 + (y - b) ** 2) / 0.012) for a, b in buttons)
                soft = 0.07 * noise.noise((x * 3, y * 3, side * 5 + w))
                points.append((x, y, side * h / 2 * (1 - (i / n) ** 5) ** 0.5 * (1 + soft) * (1 - 0.45 * pulled)))
    q = 2 * n * (n + 1)
    faces = [f if s == 0 else f[::-1] for s in (0, 1) for i in range(n) for k in range(2 * n) for f in [tuple(s * q + v for v in (i * 2 * n + k, (i + 1) * 2 * n + k, (i + 1) * 2 * n + (k + 1) % (2 * n), i * 2 * n + (k + 1) % (2 * n)))]]
    with at_place(at) as it:
        it.matrix_world = it.matrix_world @ turned(turn)
        return [
            put(mesh(points, faces), WOOL),
            bent([(*edge(k / 24 * math.pi), 0) for k in range(49)], 0.022, LEATHER),
            *[ball((a, b, h * 0.3), 0.035, LEATHER, (1, 1, 0.5)) for a, b in buttons],
        ]


def bells(line):
    """Sleigh bells on a strap: each has a slit below."""
    out = [bent(line, 0.022, LEATHER)]
    for x, y, z in line[2::4]:
        out += [ball((x, y - 0.03, z - 0.07), 0.068, GOLD), box((0.09, 0.012, 0.014), (x, y - 0.094, z - 0.09), IRON), ball((x, y - 0.092, z - 0.09), 0.014, IRON)]
    return out


def sled():
    runner = lambda y: bent([(-1.7, y, 1.12), (-2.12, y, 1.08), (-2.28, y, 0.72), (-1.95, y, 0.24), (-1.2, y, 0.08), (0, y, 0.06), (1.95, y, 0.08)], 0.075, RED)
    post = lambda x, s: rod((x, s * 0.72, 0.1), (x, s * 0.6, 0.8), 0.06, DARK)
    xs = (-1.05, 0.2, 1.4)
    lean = (0, 0.28, 0)
    return dict(
        turn=0.3,
        parts=[
            runner(0.72),
            runner(-0.72),
            [post(x, s) for x in xs for s in (-1, 1)],
            [rod((x, -0.76, 0.78), (x, 0.76, 0.78), 0.075, DARK) for x in xs],
            [box((3.35, 0.27, 0.08), (0.1, y, 0.89), BOARD) for y in (-0.6, -0.3, 0, 0.3, 0.6)],
            [*[rod((1.6, y, 0.85), (1.95, y, 2.1), 0.065, DARK) for y in (-0.62, 0.62)], *[box((0.07, 1.4, 0.27), (1.6 + (z - 0.85) * 0.29, 0, z), PLANK, lean) for z in (1.2, 1.55, 1.9)]],
            [*cushion(1.5, 1.2, 0.26, (0.72, 0, 1.06)), *cushion(0.9, 1.2, 0.24, (1.52, 0, 1.55), (0, math.pi / 2 + 0.28, 0))],
            [bent([(-1.95, 0.72, 1.05), (-2.6, 0.35, 0.72), (-2.75, 0, 0.66), (-2.6, -0.35, 0.72), (-1.95, -0.72, 1.05)], 0.035, ROPE), rod((-1.95, -0.78, 1.1), (-1.95, 0.78, 1.1), 0.06, DARK)],
            bells([(x, -0.8, 0.8 - 0.13 * abs(math.sin((x + 1.5) / 3.2 * 3 * math.pi))) for x in (i * 0.1 - 1.5 for i in range(33))]),
            [rod((-1.45, 0.6, 0.9), (-1.45, 0.6, 2.05), 0.05, DARK), rod((-1.4, 0.6, 2.0), (-1.95, 0.6, 2.0), 0.04, DARK), *lantern((-1.85, 0.6, 1.45), 0.5)],
        ],
        wait=[(2.9, 1.2, lambda: logs((0, 0, 0), 6)), (-2.4, 1.6, lambda: thing("wooden_crate_02", 1.3, (0, 0, 0), 0.3))],
        stops={0: (1.4, -4.1), 5: (-1.25, -4.0)},
        end=(0.45, -0.1, 1.15),
    )


# ---------------- the light, and taking the pictures ----------------
def _sky():
    world = scene.world = bpy.data.worlds.new("sky")
    world.use_nodes = True
    world.node_tree.nodes.clear()
    n = Nodes(world.node_tree)
    out = world.node_tree.nodes.new("ShaderNodeOutputWorld")
    n.set(out.inputs[0], n("ShaderNodeBackground", photograph(n, n("ShaderNodeTexCoord")), 1.0))
    world.cycles.sampling_method, world.cycles.sample_map_resolution = "MANUAL", 2048
    # a photograph shows its sun no brighter than paper: a lamp in the same place shines for it
    BY_DAY.append(lamp := bpy.data.lights.new("sun", "SUN"))
    lamp.energy, lamp.color, lamp.angle = SUN, WARM, SOFT
    sun = bpy.data.objects.new("sun", lamp)
    collection.objects.link(sun)
    sun.rotation_euler = Vector(RAYS).to_track_quat("-Z", "Y").to_euler()


def fall_dark():
    """The sun is down: only stars, the moon and the lamps are left."""
    for x in BY_DAY:
        if isinstance(x, bpy.types.Light):
            x.energy = 0
        else:
            x.default_value = 0
    # what a lamp lights is brighter than the lamp itself, which would else be all white
    glass = Nodes(GLASS.node_tree)
    lamp = next(x for x in GLASS.node_tree.nodes if x.type == "BSDF_PRINCIPLED")
    glass.set(lamp.inputs["Emission Strength"], glass.math("SUBTRACT", 45.0, glass.math("MULTIPLY", glass("ShaderNodeLightPath"), 43.0)))
    tree = scene.world.node_tree
    n = Nodes(tree)
    way = n("ShaderNodeTexCoord")
    stars = n.named("ShaderNodeTexVoronoi", Vector=way, Scale=70)
    bright = n("ShaderNodeSeparateXYZ", stars.node.outputs[1])
    star = n.math("MULTIPLY", n.ramp(stars, 0.075, 0.02), n.math("POWER", bright, 3.0))
    open_sky = n.ramp(n("ShaderNodeRGBToBW", photograph(n, way)), 0.12, 0.25)
    corners = [camera.matrix_world.to_3x3() @ v for v in camera.data.view_frame(scene=scene)]  # from the top right, clockwise
    # the moon stands high, where the sky of the photograph is most open
    place = lambda x, y: corners[3].lerp(corners[0], x).lerp(corners[2].lerp(corners[1], x), y).normalized()
    at = max((place(x / 10, y / 20) for y in (3, 2, 1) for x in (8, 7, 6, 2, 3)), key=_brightness)
    near = n("ShaderNodeVectorMath", way, tuple(at), operation="DOT_PRODUCT", out=1)
    size = math.cos(math.radians(1.1))
    moon = n.math("ADD", n.math("MULTIPLY", n.ramp(near, size, size + 0.00002), n("ShaderNodeMapRange", n.noise(way, 45.0), 0.35, 0.65, 0.75, 1.1)), n.math("MULTIPLY", n.math("POWER", n.math("MAXIMUM", near, 0.0), 900.0), 0.12))
    sky = n("ShaderNodeEmission", (1, 0.95, 0.85), n.math("MULTIPLY", n.math("MULTIPLY", n.math("ADD", star, moon), open_sky), n("ShaderNodeLightPath")))
    n.set(next(x for x in tree.nodes if x.type == "OUTPUT_WORLD").inputs[0], sky)


r = scene.render
r.engine = "CYCLES"
c = scene.cycles
c.device, c.samples, c.adaptive_threshold, c.use_denoising, c.denoiser = "CPU", 16 if QUICK else 32, 0.04, True, "OPENIMAGEDENOISE"
c.max_bounces, c.transparent_max_bounces, c.caustics_reflective, c.caustics_refractive, c.sample_clamp_indirect = 4, 16, False, False, 6
r.use_persistent_data = True
r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA"
scene.view_settings.view_transform = "Standard"  # as the photograph is
if QUICK:
    r.resolution_percentage = 33


def depth():
    """How near, how windy and how wet every place in the view is."""
    import OpenEXR

    layer = bpy.context.view_layer
    layer.use_pass_position = layer.use_pass_object_index = True
    camera.data.dof.use_dof = c.use_denoising = False
    r.use_border, r.resolution_percentage, c.samples = False, 50, 1
    r.image_settings.media_type = "MULTI_LAYER_IMAGE"
    r.filepath = str(OUT / f"{SEASON}-{SCENE}.exr")
    bpy.ops.render.render(write_still=True)
    with OpenEXR.File(r.filepath, separate_channels=True) as f:
        read = lambda name: next(x.pixels for part in f.parts for k, x in part.channels.items() if k.endswith(name))
        place, kind = np.stack([read(f"Position.{a}") for a in "XYZ"], -1), np.rint(read("Object Index.X"))
    Path(r.filepath).unlink()
    far = np.linalg.norm(place - np.array(camera.location), axis=-1)
    sky = np.abs(place).sum(-1) == 0
    # one half where the hero stands. What is built lies over the picture and does not slide with it, so there nothing slides
    near = np.where(sky, 0, np.clip(0.5 * (8.2 / np.maximum(far, 0.1)) ** 0.8, 0, 1)) if SCENE in ("window", "cabin-tall", "cabin-wide") else np.full(sky.shape, 0.5)
    # a tree moves at its top, not where it stands
    above = np.array([z - ground(x, y) if k == 1 else 0 for (x, y, z), k in zip(place.reshape(-1, 3).tolist(), kind.ravel())]).reshape(kind.shape)
    wind = np.clip(above / 7, 0, 1) ** 0.7
    # the photographed trees: whatever is dark against the sky
    light = np.asarray(Image.open(OUT / f"{SEASON}-{SCENE}.avif").convert("L").resize(sky.shape[::-1]), float)
    horizon = seen(camera.location + Vector((0, 1000, 0)))[1] / 100 * sky.shape[0]
    high = np.clip((horizon - np.arange(sky.shape[0]))[:, None] / sky.shape[0] * 4, 0, 1)
    wind = np.maximum(wind, 0.25 * high * sky * (light < 0.75 * np.percentile(light[sky], 90)))
    wet = kind == 2
    im = Image.fromarray((np.dstack([near, wind, wet]) * 255).astype("uint8"))
    # what is near is a little wider than it is, so that its edge moves with it
    red, green, blue = im.split()
    im = Image.merge("RGB", (red.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1.5)), green.filter(ImageFilter.GaussianBlur(4)), blue.filter(ImageFilter.GaussianBlur(2))))
    im.resize((W // 4, H // 4), Image.LANCZOS).save(OUT / f"{SEASON}-{SCENE}-depth.webp", quality=80, method=6)


def graded(im):
    """Livelier than the photograph: darker shades and brighter lights, and more of the colour where there is little of it. Place by place, so a piece still fits its picture."""
    a = np.asarray(im.convert("RGBA"), float) / 255
    return Image.fromarray((np.dstack([lively(richer(a[..., :3], 0.18, 1.14, 0.12)), a[..., 3]]) * 255 + 0.5).astype("uint8"))


def richer(c, contrast, colour, less):
    c = c + contrast * (c * c * (3 - 2 * c) - c)
    gray, strong = c @ (0.3, 0.59, 0.11), np.ptp(c, axis=-1)
    return np.clip(gray[..., None] + (c - gray[..., None]) * (colour - less * strong)[..., None], 0, 1)


def lively(c):
    """The sky's light in the shades, warm sun in the lights, and deep colours."""
    gray = (c @ (0.3, 0.59, 0.11))[..., None]
    c = c * (1 + 0.45 * gray * np.clip(1 - gray / 0.5, 0, 1) ** 2 + 0.16 * np.clip(1 - gray / 0.5, 0, 1))
    c = c * (1 + np.clip((gray - 0.45) / 0.55, 0, 1) * (0.025, 0.008, -0.02))
    return richer(c, 0.22, 1.36, 0.36)


def shot(name, wide=W, quality=58, share=None, clear=False, before=None):
    """Renders the view, or a share of it ([left, top, width, height] in percents), into a file `wide` pixels wide; only what is not as in the picture `before`, if given. Returns the picture."""
    r.use_border = r.use_crop_to_border = bool(share)
    if share:
        left, top, w, h = [v / 100 for v in share]
        # Blender cuts off to whole pixels: from the middle of one it is never the one before
        r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = left + 0.5 / W, left + w + 0.5 / W, 1 - top - h + 0.5 / H, 1 - top + 0.5 / H
    r.film_transparent = clear
    r.filepath = str(OUT / f"{SEASON}-{SCENE}{name}.png")
    bpy.ops.render.render(write_still=True)
    im = Image.open(r.filepath)
    im = im.copy() if name in ("-night", "-lit") else graded(im)
    Path(r.filepath).unlink()
    if before:
        k = r.resolution_percentage / 100
        im = changes(before, im, (round(share[0] / 100 * W * k), round(share[1] / 100 * H * k)))
    small = im.resize((wide, round(im.height * wide / im.width)), Image.LANCZOS) if im.width > wide else im
    (small if clear or before else small.convert("RGB")).save(OUT / f"{SEASON}-{SCENE}{name}.avif", quality=quality, speed=3)
    return im


def changes(whole, piece, at):
    """The piece, clear wherever it is as it was in the whole; and the whole goes on with the piece in it."""
    piece = piece.convert("RGB")
    was = whole.crop((*at, at[0] + piece.width, at[1] + piece.height)).convert("RGB")
    soft = ImageFilter.GaussianBlur(4)

    def much(a, b):
        red, green, blue = ImageChops.difference(a, b).split()
        return ImageChops.lighter(ImageChops.lighter(red, green), blue)

    fine = much(was, piece).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1))
    # leaves and grass are never twice quite the same: only where a soft look also sees a change is there one
    real = much(was.filter(soft), piece.filter(soft)).point(lambda v: 255 * (v > 5)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(2))
    clear = ImageChops.multiply(fine.point(lambda v: 255 * smooth(5, 16, v)), real)
    out = piece.convert("RGBA")
    out.putalpha(clear)
    whole.paste(piece, at, clear)
    return out


def flat(x):
    """All the pieces of nested lists."""
    return [z for y in x if y is not None for z in flat(y)] if isinstance(x, (list, tuple)) else [x]


def person(p, tall=2.0):
    """Where someone stands there: from the left, the feet from the top, and how tall."""
    left, feet = seen(p)
    return [round(v, 2) for v in (left, feet, feet - seen(Vector(p) + Vector((0, 0, tall)))[1])]


def on_ground(x, y):
    return (x, y, ground(x, y))


def shadow(p, tall=2.0, longest=1.7):
    """Where the sun throws the shadow of whoever stands there: how far to the right and down, for every step from the feet up to the head."""
    way = Vector(RAYS) / -RAYS[2] * tall
    way = Vector((way.x, way.y, 0))
    way *= min(1, longest * tall / way.length)
    (x, y), (dx, dy), high = seen(p), seen(Vector(p) + way), person(p, tall)[2] / 100 * H
    return [round((dx - x) / 100 * W / high, 3), round((dy - y) / 100 * H / high, 3)]


def share_of(points):
    ps = [seen(p) for p in points]
    left, top, right, low = (f(p[i] for p in ps) for f, i in ((min, 0), (min, 1), (max, 0), (max, 1)))
    left, top, right, low = max(0, left), max(0, top), min(100, right), min(100, low)
    return [round(v, 2) for v in (left, top, right - left, low - top)]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    _sky()
    _land()
    if LAKE or STREAM:
        _water()
        _growing()
    if SCENE.startswith("cabin"):
        with at_place(HOME, TURN) as home:
            cabin()
        places = signs(home) | {"hero": person(on_ground(*((0.95, -9.3) if TALL else (-1.6, -7.4))))}
        places["door"] = person(home.matrix_world @ Vector((0, -1.2, 0)))
        places["away"] = person(on_ground(-7.0, 4))
        places["shadow"] = shadow(on_ground(*((0.95, -9.3) if TALL else (-1.6, -7.4))))
        places["smoke"] = [round(v, 2) for v in seen(home.matrix_world @ Vector((1.45, 2.2, 6.35)))]
        if NO_PICTURES:
            return places
        shot("")
        fall_dark()
        shot("-night", quality=50)
        depth()
        return places
    if SCENE == "window":
        shot("")
        fall_dark()
        shot("-night", quality=50)
        depth()
        return {}

    it = {"bridge": bridge, "mill": mill, "boat": boat, "sled": sled}[SCENE]
    home = {"bridge": (-0.15, -9.2, 0), "mill": (-0.4, 0, 1.0), "boat": (-0.2, -6.9, 0.35), "sled": (-0.1, -4.2, 0.5)}[SCENE]
    with at_place(home) as spot:
        it = it()
        spot.matrix_world = Matrix.Translation(home) @ Matrix.Rotation(it.get("turn", 0), 4, "Z")
    parts = [flat(p) for p in it["parts"]]
    waiting = []
    for x, y, things in it["wait"]:
        with at_place(on_ground(home[0] + x, home[1] + y)):
            waiting += things()
    bpy.context.view_layer.update()
    end = it["end"]
    # two numbers are a place on the ground; three, on what is built
    stands_at = lambda p: spot.matrix_world @ Vector(p) if len(p) == 3 else on_ground(home[0] + p[0], home[1] + p[1])
    stops = {n: stands_at(p) for n, p in it["stops"].items()}  # where to go once so many parts stand
    until = it.get("until", {})
    ashore = spot.matrix_world.copy()

    def build(n):
        for i, p in enumerate(parts):
            for o in p:
                o.hide_render = not (i < n < until.get(i, 99))
        for o in waiting:
            o.hide_render = n >= len(parts)
        if "launch" in it:
            at, turn = it["launch"]
            spot.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Z") if n >= len(parts) else ashore
        bpy.context.view_layer.update()

    def people():
        build(len(parts))
        return {
            "stops": [[n, person(p)] for n, p in stops.items()],
            "end": person(stands_at(end)),
            "shadow": shadow(stops[0]),
        } | {k: it[k] for k in ("fenced",) if k in it}

    if NO_PICTURES:
        return people()

    def changed(things):
        """The piece of the picture that these change: themselves, their shadows, and what is seen of them in the water."""
        edge = []
        for o in things:
            for corner in o.bound_box:
                v = o.matrix_world @ Vector(corner)
                edge += [v, v + Vector(RAYS) * max(0, v.z - max(WATER, ground(v.x, v.y))) / -RAYS[2]]
                if shore(v.x, v.y) < 0.5:
                    edge.append(Vector((v.x, v.y, 2 * WATER - v.z)))
        left, top, w, h = share_of(edge)
        left, top, right, low = max(0, left - 1), max(0, top - 1), min(100, left + w + 1), min(100, top + h + 1)
        return [round(v, 2) for v in (left, top, right - left, low - top)]

    build(0)
    stands = shot("")
    shares, before = [], {o: o.matrix_world.copy() for o in flat(parts) + waiting if not o.hide_render}
    for n in range(1, len(parts) + 1):
        edges = [changed(before)] if n == len(parts) else []
        build(n)
        now = {o: o.matrix_world.copy() for o in flat(parts) + waiting if not o.hide_render}
        edges.append(changed([o for o in now if now[o] != before.get(o)] or list(now)))
        left, top = (min(e[i] for e in edges) for i in (0, 1))
        right, low = (max(e[i] + e[i + 2] for e in edges) for i in (0, 1))
        # whole pixels, so that a piece fits exactly
        left, right, top, low = math.floor(left / 100 * W), math.ceil(right / 100 * W), math.floor(top / 100 * H), math.ceil(low / 100 * H)
        shares.append([round(v, 3) for v in (left / W * 100, top / H * 100, (right - left) / W * 100, (low - top) / H * 100)])
        before = now
        if not QUICK or n == len(parts):
            shot(f"-{n}", share=shares[-1], before=stands)
    places = {"parts": shares} | people()
    if it.get("front"):
        front = set(it["front"])
        for o in bpy.data.objects:
            if o.type in ("MESH", "CURVE") and o not in front:
                o.visible_camera = False
        places["front"] = share_of([o.matrix_world @ Vector(corner) for o in front for corner in o.bound_box])
        shot("-front", round(W * places["front"][2] / 100), 86, places["front"], clear=True)
        for o in bpy.data.objects:
            o.visible_camera = True
    if "hub" in it:
        # the sails, all four, straight from the front; their place is where the axle ends
        hub = spot.matrix_world @ Vector(it["hub"])
        x, y = seen(hub)
        half = seen(hub + Vector((3.05, 0, 0)))[0] - x
        places["sails"] = [round(v, 2) for v in (x - half, y, half * 2)]
        there = [o for o in bpy.data.objects if o.type in ("MESH", "CURVE") and not o.hide_render]
        for o in there:
            o.hide_render = True
        four = sails(hub, (0, 1, 2, 3))
        front = bpy.data.objects.new("front", bpy.data.cameras.new("front"))
        collection.objects.link(front)
        front.data.type, front.data.ortho_scale = "ORTHO", 6.1
        front.location, front.rotation_euler = hub + Vector((0, -8, 0)), (math.pi / 2, 0, 0)
        scene.camera, r.resolution_x, r.resolution_y = front, 1000, 1000
        shot("-sails", 760, 86, clear=True)
        scene.camera, r.resolution_x, r.resolution_y = camera, W, H
        for o in four:
            bpy.data.objects.remove(o)
        for o in there:
            o.hide_render = False
    fall_dark()
    for n, name in ((0, "-night"), (len(parts), "-lit")):
        build(n)
        shot(name, quality=50)
    build(0)
    depth()
    return places


def blurred():
    """The view in a hundred or two of bytes, to be seen until the picture comes."""
    im, out = Image.open(OUT / f"{SEASON}-{SCENE}.avif").convert("RGB"), io.BytesIO()
    im.resize((16, round(16 * im.height / im.width)), Image.LANCZOS).save(out, "WEBP", quality=50, method=6)
    return "data:image/webp;base64," + base64.b64encode(out.getvalue()).decode()


places = main()
if not QUICK:
    places["blur"] = blurred()
    known, name = json.loads(PLACES.read_text()), f"{SEASON}-{SCENE}"
    PLACES.write_text(json.dumps(known | {name: (known[name] if NO_PICTURES else {}) | places}))
else:
    (OUT / f"{SCENE}.json").write_text(json.dumps(places))

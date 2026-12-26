"""Films the friends of the cabin and its visitors (src/images/friends, src/images/visitors) with Blender: python friends.py <folder> <name>... [only=<film>,...] [quick]

Needs `pip install bpy pillow numpy`. <folder> holds what tools/films.ts wrote (films/<name>.json) and, from Poly Haven (CC0), tex/<name>_{Diffuse,Displacement}.jpg
and photos/evening_meadow.jpg, whose light they stand in. Every hair is modelled. A friend is seen from the chest up and whole (-standing); a film is
a moving picture (AVIF), and the still ones (WebP) are the first moment of the friend at rest. `only` takes some of the films; `quick` only the first moment
of each, to <folder>/try.
"""

import json
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from PIL import Image

# Blender brings these
import bmesh  # isort: skip
from mathutils import Matrix, Vector  # isort: skip

FOLDER = Path(sys.argv[1]).resolve()
QUICK = "quick" in sys.argv
ONLY = next((a[5:].split(",") for a in sys.argv if a.startswith("only=")), None)
NAMES = [a for a in sys.argv[2:] if a != "quick" and not a.startswith("only=")]
IMAGES = Path(__file__).resolve().parent.parent / "src/images" if not QUICK else FOLDER / "try"
WIDE, HIGH = 400, 500

# clay has y up and z towards the child; Blender has z up and y away
TURN = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)
UP = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
turned = lambda points: np.asarray(points, float) @ TURN.T
luck = np.random.default_rng(3)


# ---------------- materials ----------------
class Nodes:
    """Building a material, a node at a time; returns the node's first output."""

    def __init__(self, name):
        self.material = bpy.data.materials.new(name)
        self.material.use_nodes = True
        self.tree = self.material.node_tree
        self.tree.nodes.clear()

    def __call__(self, kind, *inputs, out=0, props=(), **named):
        node = self.tree.nodes.new(f"ShaderNode{kind}")
        for k, v in dict(props).items():
            setattr(node, k, v)
        for socket, v in [*zip(node.inputs, inputs), *((node.inputs[k.replace("_", " ")], v) for k, v in named.items())]:
            if isinstance(v, bpy.types.NodeSocket):
                self.tree.links.new(v, socket)
            elif v is not None:
                socket.default_value = (*v, 1) if socket.type == "RGBA" and len(v) == 3 else v
        return node.outputs[out]

    def math(self, op, *inputs):
        return self("Math", *inputs, props={"operation": op})

    def mix(self, share, a, b, how="MIX"):
        return self("MixRGB", share, a, b, props={"blend_type": how})

    @property
    def own(self):
        """The colour the clay was given."""
        return self("Attribute", props={"attribute_name": "colour"})

    @property
    def place(self):
        return self("TexCoord", out=3)

    def photo(self, name, kind, size):
        im = bpy.data.images.load(str(FOLDER / f"tex/{name}_{kind}.jpg"), check_existing=True)
        if kind != "Diffuse":
            im.colorspace_settings.name = "Non-Color"
        return self("TexImage", self("Mapping", self.place, None, None, (1 / size,) * 3), props={"image": im, "projection": "BOX", "projection_blend": 0.3})

    def done(self, shader):
        self.tree.links.new(shader, self.tree.nodes.new("ShaderNodeOutputMaterial").inputs[0])
        return self.material


def under_fur():
    n = Nodes("under fur")
    return n.done(n("BsdfPrincipled", Base_Color=n.mix(1.0, n.own, (0.45, 0.4, 0.36), "MULTIPLY"), Roughness=0.8))


def hair():
    n = Nodes("hair")
    return n.done(n("BsdfHairPrincipled", props={"model": "CHIANG", "parametrization": "COLOR"}, Color=n.own, Roughness=0.38, Radial_Roughness=0.45, Random_Roughness=0.2))


def skin():
    n = Nodes("skin")
    pores = n("Bump", Strength=0.15, Distance=0.002, Height=n("TexNoise", Vector=n.place, Scale=90.0))
    return n.done(n("BsdfPrincipled", Base_Color=n.own, Roughness=0.5, Specular_IOR_Level=0.3, Normal=pores, Subsurface_Weight=0.25, Subsurface_Radius=(0.05, 0.02, 0.012), Subsurface_Scale=1.0))


def woven(name, photo, size, checked=False):
    """Cloth: the photographed weave, and folds."""
    n = Nodes(name)
    colour = n.own
    if checked:
        x, y, z = n("SeparateXYZ", n.place).node.outputs
        # around the body, nine checks in all, so that they meet at the back
        x = n.math("MULTIPLY", n.math("ARCTAN2", x, n.math("MULTIPLY", y, -1.0)), 9 / math.tau / 4.4)
        stripe = lambda v, a, b: n.math("MULTIPLY", n.math("GREATER_THAN", n.math("FRACT", n.math("MULTIPLY_ADD", v, 4.4, 0.27)), a), n.math("LESS_THAN", n.math("FRACT", n.math("MULTIPLY_ADD", v, 4.4, 0.27)), b))
        for v in (x, z):
            colour = n.mix(stripe(v, -1.0, 0.46), colour, (0.3, 0.26, 0.26), "MULTIPLY")
        for v in (x, z):
            colour = n.mix(n.math("MULTIPLY", stripe(v, 0.7, 0.76), 0.5), colour, (1, 0.85, 0.6))
    thread = n("MapRange", n("RGBToBW", n.photo(photo, "Diffuse", size)), 0.05, 0.6, 0.55, 1.5)
    folds = n("Bump", Strength=0.35, Distance=0.03, Height=n("TexNoise", Vector=n.place, Scale=5.0))
    weave = n("Bump", Strength=0.5, Distance=0.004, Height=n.photo(photo, "Displacement", size), Normal=folds)
    return n.done(n("BsdfPrincipled", Base_Color=n.mix(1.0, colour, thread, "MULTIPLY"), Roughness=0.95, Normal=weave, Sheen_Weight=0.35, Sheen_Roughness=0.4))


def hide(name, cell, rough):
    """Leather, or a dragon's scales."""
    n = Nodes(name)
    cells = n("TexVoronoi", Vector=n.place, Scale=cell)
    return n.done(n("BsdfPrincipled", Base_Color=n.mix(1.0, n.own, n("MapRange", cells, 0.0, 0.8, 1.15, 0.6), "MULTIPLY"), Roughness=rough, Normal=n("Bump", Strength=0.6, Distance=0.35 / cell, Height=n.math("SUBTRACT", 1.0, cells))))


def wood():
    n = Nodes("wood")
    grain = n("MapRange", n("RGBToBW", n.photo("rough_wood", "Diffuse", 0.7)), 0.05, 0.4, 0.5, 1.5)
    return n.done(n("BsdfPrincipled", Base_Color=n.mix(1.0, n.own, grain, "MULTIPLY"), Roughness=0.7, Normal=n("Bump", Strength=0.6, Distance=0.01, Height=n.photo("rough_wood", "Displacement", 0.7))))


def eye(colour):
    """A dark pupil in an iris with rays, under a clear, wet dome."""
    n = Nodes("eye")
    x, _, z = n("SeparateXYZ", n.place).node.outputs
    ramp = n("ValToRGB", n("VectorMath", n("CombineXYZ", x, z), props={"operation": "LENGTH"}, out=1))
    stops = ramp.node.color_ramp.elements
    for _ in range(4):
        stops.new(0.5)
    for stop, (at, light) in zip(stops, ((0.0, 0), (0.56, 0), (0.6, 0.6), (0.78, 1.5), (0.9, 0.25), (0.96, 0))):
        stop.position, stop.color = at, (*(min(1, max(0.005, c * light)) for c in colour), 1)
    rays = n("MapRange", n("TexNoise", Vector=n.place, Scale=14.0, Detail=4.0), 0.3, 0.7, 0.4, 1.6)
    return n.done(n("BsdfPrincipled", Base_Color=n.mix(0.7, ramp, rays, "MULTIPLY"), Roughness=0.35, Coat_Weight=1.0, Coat_Roughness=0.01))


# ---------------- pieces ----------------
def add(data, *materials):
    x = bpy.data.objects.new(data.name, data)
    bpy.context.scene.collection.objects.link(x)
    for m in materials:
        data.materials.append(m)
    return x


def coloured(data, colours, domain):
    data.attributes.new("colour", "FLOAT_COLOR", domain).data.foreach_set("color", np.c_[colours, np.ones(len(colours))].astype("f").ravel())


def solid(name, points, faces, colours, material, smooth=0):
    g = bpy.data.meshes.new(name)
    g.from_pydata(points.tolist(), [], faces.tolist())
    b = bmesh.new()
    b.from_mesh(g)
    bmesh.ops.recalc_face_normals(b, faces=b.faces[:])
    b.to_mesh(g)
    b.free()
    g.shade_smooth()
    coloured(g, colours, "POINT")
    x = add(g, material)
    if smooth:
        soft = x.modifiers.new("soft", "SMOOTH")
        soft.factor, soft.iterations = 0.5, smooth
    return x


def furry(on, points, normals, colours, faces, many, long, way, lies=0.8, thick=0.0016, locks=0.35, stiff=0.18):
    """`many` hairs on a surface: `long` and `way` say, for places on it, how long they are and where they are combed to; `lies`: how flat.
    In locks: hairs that are near each other lean the same way."""
    a, b, c = (points[faces[:, i]] for i in range(3))
    size = np.linalg.norm(np.cross(b - a, c - a), axis=1)
    face = luck.choice(len(faces), many, p=size / size.sum())
    u = luck.random((many, 2))
    u[u.sum(1) > 1] = 1 - u[u.sum(1) > 1]
    share = np.c_[1 - u.sum(1), u][..., None]
    root, up, colour = ((q[faces[face]] * share).sum(1) for q in (points, normals, colours))
    unit = lambda v: v / (np.linalg.norm(v, axis=1, keepdims=True) + 1e-6)
    up = unit(up)
    combed = way(root)
    combed = unit(combed - up * (combed * up).sum(1, keepdims=True))
    lock = (np.floor(root / 0.045).astype(int) * [73856093, 19349663, 83492791]).sum(1) % 9973
    combed = unit(combed + np.random.default_rng(1).normal(size=(9973, 3))[lock] * locks + luck.normal(size=combed.shape) * stiff)
    along = np.linspace(0, 1, 5)[None, :, None]
    hairs = root[:, None] + (up[:, None] * along * (1 - lies * along) + combed[:, None] * lies * along**1.5) * (long(root) * luck.uniform(0.65, 1.15, many))[:, None, None]
    # no two hairs are of one colour, and what is coloured is deeper than clay; white stays white
    strong = np.clip(np.ptp(colour, axis=1, keepdims=True) / (colour.max(1, keepdims=True) + 0.01) * 2.5, 0, 1)
    colour = colour ** (1 + np.array([0.05, 0.3, 0.35]) * strong) * (luck.uniform(0.6, 1.15, (many, 1)) * strong + luck.uniform(0.92, 1, (many, 1)) * (1 - strong))
    g = bpy.data.hair_curves.new("fur")
    g.add_curves([5] * many)
    g.attributes["position"].data.foreach_set("vector", hairs.astype("f").ravel())
    g.attributes.new("radius", "FLOAT", "POINT").data.foreach_set("value", np.tile(np.array([1, 0.95, 0.8, 0.5, 0.12]) * thick, many).astype("f"))
    coloured(g, colour.clip(0, 1), "CURVE")
    add(g, HAIR).parent = on


def same(v):
    return lambda p: np.full(len(p), v)


def one_way(*v):
    return lambda p: np.tile(np.array(v, float), (len(p), 1))


def head_fur(eyes):
    """Short around the eyes and the nose, long on the cheeks, combed back from the nose."""
    nose = turned([0, 0.72, 0.75])

    def long(p):
        by_nose = 0.03 + 0.11 * np.clip((np.linalg.norm(p - nose, axis=1) - 0.25) / 0.55, 0, 1)
        return np.min([by_nose, *(0.012 + 0.25 * np.clip(np.linalg.norm(p - e, axis=1) - 0.07, 0, 1) for e in eyes)], axis=0)

    return {"many": 170000, "long": long, "way": lambda p: p - nose + [0, 0, -0.25], "lies": 0.75}


FUR = {
    "tail": {"many": 90000, "long": same(0.17), "way": one_way(0.6, 0.1, 0.6), "lies": 0.7, "locks": 0.3},
    "hair": {"many": 90000, "long": same(0.1), "way": one_way(0, 0, -1)},
    "spines": {"many": 3500, "long": same(0.27), "way": one_way(0, 1, 0.2), "lies": 0.3, "thick": 0.011, "locks": 0.0},
    "wool": {"many": 14000, "long": same(0.03), "way": lambda p: luck.normal(size=p.shape), "lies": 0.3, "thick": 0.0008, "locks": 0.0},
}
LIMB = {"many": 45000, "long": same(0.055), "way": one_way(0, -0.3, -1)}


def ball(name, material, cut=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=1)
    x = bpy.context.object
    x.name = name
    if cut is not None:
        b = bmesh.new()
        b.from_mesh(x.data)
        bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z < cut], context="VERTS")
        bmesh.ops.triangulate(b, faces=b.faces[:])
        b.to_mesh(x.data)
        b.free()
    x.data.shade_smooth()
    x.data.materials.append(material)
    return x


# how much of a friend a picture from the chest up shows, and its top
BUST, BUST_TOP = 1.86, 1.81
EYE = 0.108
OPEN, SHUT = -0.95, 0.75


def eyes_of(told, head):
    """Two eyes, their dark rims, and lids with the fur beside them; each with its place on the head, open and shut."""
    x, y, z = told["at"]
    colour = [(int(told["c"][i : i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)]
    iris = eye(colour)
    rim = Nodes("rim")
    rim = rim.done(rim("BsdfPrincipled", Base_Color=(0.02, 0.012, 0.01), Roughness=0.45))
    clay = np.array(head["corners"]).reshape(-1, 10)
    out = []
    for side in (-1, 1):
        at = np.array([side * x, y, z - EYE * 0.45])
        put = lambda p, turn, size: Matrix.Translation(turned(p)) @ turn @ Matrix.Diagonal((*size, 1))
        still = put(at, Matrix(), (EYE,) * 3)
        out.append((ball("eye", iris), still, still))
        bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=0.1, major_segments=48)
        ring = bpy.context.object
        ring.data.shade_smooth()
        ring.data.materials.append(rim)
        still = put(at + [side * EYE * 0.18, 0, EYE * 0.42], Matrix.Rotation(side * 0.35, 4, "Z") @ Matrix.Rotation(math.pi / 2, 4, "X"), (EYE * 0.93, EYE * 0.93, EYE * 0.86))
        out.append((ring, still, still))
        lid = ball("lid", UNDER if head["made"] == "fur" else MADE[head["made"]], cut=-0.02)
        beside = clay[np.argsort(np.linalg.norm(clay[:, :3] - (at + [side * 0.06, EYE * 1.7, 0]), axis=1))[:30], 6:9].mean(0)
        points = np.array([v.co for v in lid.data.vertices])
        colours = np.tile(beside, (len(points), 1))
        coloured(lid.data, colours, "POINT")
        if head["made"] == "fur":
            furry(lid, points, points, colours, np.array([f.vertices for f in lid.data.polygons]), 5000, same(0.28), one_way(0, 0.2, 1), lies=0.85, thick=0.018)
        slant = Matrix.Rotation(side * 0.12, 4, "Z") @ Matrix.Rotation(side * 0.22, 4, "Y")
        out.append((lid, *(put(at, slant @ Matrix.Rotation(a, 4, "X"), (EYE * 1.1,) * 3) for a in (OPEN, SHUT))))
    return out


def model(told):
    """Everything in the scene, as (object, the piece it goes with, its place there, and there with the eyes shut)."""
    out = []
    for p in told["pieces"]:
        name, made = p["name"], p["made"]
        a = np.array(p["corners"]).reshape(-1, 10)
        points, normals, colours, faces = turned(a[:, :3]), turned(a[:, 3:6]), a[:, 6:9], np.array(p["faces"]).reshape(-1, 3)
        coat = made in ("fur", "spines")
        x = solid(name, points, faces, colours, UNDER if coat else MADE[made], 0 if coat else 6)
        if name == "head":
            head, (ex, ey, ez) = p, told["eye"]["at"]
            if coat:
                furry(x, points, normals, colours, faces, **head_fur([turned([s * ex, ey, ez]) for s in (-1, 1)]))
        elif coat or made == "wool":
            furry(x, points, normals, colours, faces, **FUR.get("wool" if made == "wool" else name, LIMB))
        out.append((x, name, Matrix(), Matrix()))
    return out + [(x, "head", a, b) for x, a, b in eyes_of(told["eye"], head)]


# ---------------- the studio ----------------
def studio(mid, high):
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new("light")
    scene.world.use_nodes = True
    tree = scene.world.node_tree
    tree.nodes.clear()
    sky, light, out = (tree.nodes.new(f"ShaderNode{k}") for k in ("TexEnvironment", "Background", "OutputWorld"))
    sky.image = bpy.data.images.load(str(FOLDER / "photos/evening_meadow.jpg"))
    light.inputs[1].default_value = 0.9
    tree.links.new(sky.outputs[0], light.inputs[0])
    tree.links.new(light.outputs[0], out.inputs[0])
    for strong, colour, way, soft in ((3.2, (1, 0.9, 0.76), (0.6, 0.75, -0.65), 0.1), (1.6, (0.9, 0.94, 1), (-0.7, -0.8, -0.35), 0.2)):
        lamp = bpy.data.lights.new("lamp", "SUN")
        lamp.energy, lamp.color, lamp.angle = strong, colour, soft
        add_lamp = bpy.data.objects.new("lamp", lamp)
        scene.collection.objects.link(add_lamp)
        add_lamp.rotation_euler = Vector(way).to_track_quat("-Z", "Y").to_euler()
    camera = scene.camera = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
    scene.collection.objects.link(camera)
    far = high / 2 / math.tan(math.radians(12))
    camera.data.sensor_fit, camera.data.angle = "VERTICAL", math.radians(24)
    camera.location = (0, -far, mid + 0.15)
    camera.rotation_euler = (Vector((0, 0, mid)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    r, c = scene.render, scene.cycles
    r.engine, r.film_transparent, r.use_persistent_data, r.resolution_x, r.resolution_y = "CYCLES", True, True, WIDE, HIGH
    c.samples, c.use_adaptive_sampling, c.adaptive_threshold, c.use_denoising, c.max_bounces = 16, True, 0.05, True, 12
    scene.cycles_curves.shape = "RIBBONS"
    scene.view_settings.view_transform, scene.view_settings.look, scene.view_settings.exposure = "AgX", "AgX - Medium High Contrast", 0.55
    r.image_settings.file_format = "PNG"


def shoot(told, name, films):
    """Every picture that the films need, by its number."""
    things, out = model(told), {}
    for i in sorted({i for film in films.values() for i in film["shots"]}):
        shot = told["shots"][i]
        places = {k: UP @ Matrix([m[r::4] for r in range(4)]) @ UP.inverted() for k, m in shot["places"].items()}
        for x, on, seen, shut in things:
            x.matrix_world = places[on] @ (shut if shot["shut"] else seen)
        bpy.context.scene.render.filepath = str(FOLDER / f"films/{name}-{i}.png")
        bpy.ops.render.render(write_still=True)
        file = Path(bpy.context.scene.render.filepath)
        out[i] = Image.open(file).copy()
        file.unlink()
    return out


def save(name, pictures, ms=None):
    """A film of these pictures, or a still of the first."""
    file = IMAGES / f"{name}.{'avif' if ms else 'webp'}"
    file.parent.mkdir(parents=True, exist_ok=True)
    first, *more = pictures
    first.save(file, **({"quality": 50, "speed": 3, "save_all": True, "append_images": more, "duration": ms} if ms else {"quality": 78, "method": 6}))


def main(name):
    told = json.loads((FOLDER / f"films/{name}.json").read_text())
    view = told["view"]
    films = {film: f for film, f in told["films"].items() if not ONLY or film in ONLY}
    if QUICK:
        films = {film: {"shots": f["shots"][:1]} for film, f in films.items()}
    studio(**view)
    whole = shoot(told, name, films)
    # from the chest up: a square, from just above the belt to over the hat
    side = BUST / view["high"] * HIGH
    top = (view["mid"] + view["high"] / 2 - BUST_TOP) / view["high"] * HIGH
    bust = ((WIDE - side) / 2, top, (WIDE + side) / 2, top + side)
    for film, f in films.items():
        kind, _, act = film.rpartition("-")
        flies = act == "fly"
        how = {"size": (WIDE, HIGH)} if kind or flies else {"size": (288, 288), "box": bust}
        pictures = [whole[i].resize(resample=Image.LANCZOS, **how) for i in f["shots"]]
        file = f"visitors/{name}" if flies else "friends/" + "-".join(filter(None, (name, kind)))
        if QUICK:
            save(f"{file}-{act}", pictures)
            continue
        save(file if flies else f"{file}-{act}", pictures, f["ms"])
        if act == "rest":
            save(file, pictures)


for name in NAMES:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    UNDER, HAIR = under_fur(), hair()
    MADE = {
        "checks": woven("checks", "rough_linen", 0.35, checked=True),
        "wool": woven("wool", "wool_boucle", 0.42),
        "linen": woven("linen", "rough_linen", 0.5),
        "skin": skin(),
        "leather": hide("leather", 60.0, 0.3),
        "scales": hide("scales", 22.0, 0.35),
        "wood": wood(),
    }
    main(name)

"""Renders the door scene for the landing page. Needs Blender's Python module: pip install bpy
usage: python scripts/door/scene.py <wide|tall|poster> <out dir> <samples> <scale %> <frame> [<frame> ...]
frames: k0..k10 walk up to the door while it opens a crack; o0, o1, ... open it, go through, and look up at the ceiling.
The poster view has one frame, p0. DOOR_FONT is a .ttf of League Gothic for the letters on the beam (convert the woff2 with fontTools).
Pictures that already exist are skipped, so a stopped render can carry on. Convert to webp with scripts/door/pack.py."""
import json, math, os, sys
import bpy
from mathutils import Vector

VIEW, OUT, SAMPLES, SCALE, FRAMES = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5:]
P = json.load(open(os.path.join(os.path.dirname(__file__), "../../src/launch/shots.json")))
V = P[VIEW]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
r = sc.render
r.engine = "CYCLES"
r.resolution_x, r.resolution_y, r.resolution_percentage = V["width"], V["height"], SCALE
r.use_persistent_data = True
r.image_settings.file_format = "PNG"
r.image_settings.color_depth = "16"
sc.view_settings.view_transform = "AgX"
c = sc.cycles
c.device, c.samples, c.use_denoising, c.seed = "CPU", SAMPLES, True, 7
c.max_bounces, c.diffuse_bounces, c.glossy_bounces = 6, 4, 3
c.sample_clamp_indirect = 3
c.use_adaptive_sampling, c.adaptive_threshold = True, 0.05


def lin(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in v) + (1,)


def mat(col, rough, bump=0, scale=10, metal=0, stretch=(1, 1, 1)):
    m = bpy.data.materials.new("m"); m.use_nodes = True
    t = m.node_tree; b = next(n for n in t.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = lin(col); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if bump:
        tc, mp, no, bu = (t.nodes.new(n) for n in ("ShaderNodeTexCoord", "ShaderNodeMapping", "ShaderNodeTexNoise", "ShaderNodeBump"))
        mp.inputs["Scale"].default_value = stretch; no.inputs["Scale"].default_value = scale; no.inputs["Detail"].default_value = 8
        bu.inputs["Strength"].default_value = bump; bu.inputs["Distance"].default_value = 0.004
        t.links.new(tc.outputs["Object"], mp.inputs[0]); t.links.new(mp.outputs[0], no.inputs["Vector"])
        t.links.new(no.outputs[0], bu.inputs["Height"]); t.links.new(bu.outputs[0], b.inputs["Normal"])
    return m


def box(x0, x1, y0, y1, z0, z1, m, bevel=0, parent=None):
    me = bpy.data.meshes.new("b")
    me.from_pydata([(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
    o = bpy.data.objects.new("b", me); sc.collection.objects.link(o); me.materials.append(m); o.parent = parent
    if bevel:
        q = o.modifiers.new("v", "BEVEL"); q.width, q.segments = bevel, 3


def area(loc, to, energy, col, sx, sy):
    d = bpy.data.lights.new("l", "AREA"); d.shape = "RECTANGLE"; d.size, d.size_y, d.energy, d.color = sx, sy, energy, lin(col)[:3]
    o = bpy.data.objects.new("l", d); o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(o)
    return d


w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
next(n for n in w.node_tree.nodes if n.type == "BACKGROUND").inputs[1].default_value = 0


def nodes(m):
    t = m.node_tree
    return t, t.nodes.new, t.links.new, next(n for n in t.nodes if n.type == "BSDF_PRINCIPLED")


def wood(dark, light, plank, rough, along="y"):
    """Grain along one axis. With a plank width, boards of slightly different tones."""
    m = bpy.data.materials.new("wood"); m.use_nodes = True; t, N, link, b = nodes(m); b.inputs["Roughness"].default_value = rough
    tc, mp, no, ra, bu = N("ShaderNodeTexCoord"), N("ShaderNodeMapping"), N("ShaderNodeTexNoise"), N("ShaderNodeValToRGB"), N("ShaderNodeBump")
    mp.inputs["Scale"].default_value = (14, 0.8, 14) if along == "y" else (0.8, 14, 14)
    no.inputs["Scale"].default_value, no.inputs["Detail"].default_value, no.inputs["Distortion"].default_value = 2.2, 9, 0.6
    e = ra.color_ramp.elements; e[0].position, e[1].position, e[0].color, e[1].color = 0.32, 0.7, lin(dark), lin(light)
    link(tc.outputs["Object"], mp.inputs[0]); link(mp.outputs[0], no.inputs["Vector"]); link(no.outputs[0], ra.inputs[0]); out = ra.outputs[0]
    if plank:
        turn, br, mix = N("ShaderNodeMapping"), N("ShaderNodeTexBrick"), N("ShaderNodeMixRGB")
        turn.inputs["Rotation"].default_value = (0, 0, math.pi / 2); link(tc.outputs["Object"], turn.inputs[0]); link(turn.outputs[0], br.inputs["Vector"])
        for k, v in (("Scale", 1), ("Brick Width", 1.9), ("Row Height", plank), ("Mortar Size", 0.004), ("Color1", (1, 1, 1, 1)), ("Color2", (0.62, 0.62, 0.62, 1)), ("Mortar", (0.08, 0.07, 0.06, 1))):
            br.inputs[k].default_value = v
        mix.blend_type = "MULTIPLY"; mix.inputs[0].default_value = 1; link(out, mix.inputs[1]); link(br.outputs[0], mix.inputs[2]); out = mix.outputs[0]
    link(out, b.inputs["Base Color"]); bu.inputs["Strength"].default_value, bu.inputs["Distance"].default_value = 0.25, 0.003
    link(no.outputs[0], bu.inputs["Height"]); link(bu.outputs[0], b.inputs["Normal"])
    return m


def plaster(dark, light, rough):
    m = mat(light, rough, 0.35, 3.2); t, N, link, b = nodes(m)
    tc, no, ra = N("ShaderNodeTexCoord"), N("ShaderNodeTexNoise"), N("ShaderNodeValToRGB")
    no.inputs["Scale"].default_value, no.inputs["Detail"].default_value, no.inputs["Roughness"].default_value = 0.9, 10, 0.62
    e = ra.color_ramp.elements; e[0].position, e[1].position, e[0].color, e[1].color = 0.3, 0.62, lin(dark), lin(light)
    link(tc.outputs["Object"], no.inputs["Vector"]); link(no.outputs[0], ra.inputs[0]); link(ra.outputs[0], b.inputs["Base Color"])
    return m


def glow(col, strength):
    m = bpy.data.materials.new("glow"); m.use_nodes = True; n = m.node_tree; n.nodes.clear()
    a, b = n.nodes.new("ShaderNodeEmission"), n.nodes.new("ShaderNodeOutputMaterial")
    a.inputs[0].default_value, a.inputs[1].default_value = lin(col), strength; n.links.new(a.outputs[0], b.inputs[0])
    return m


# The small room. It gets no light from the tall one except through the door.
wall, paint = plaster("#312d29", "#3f3a35", 0.8), mat("#3b352f", 0.42, 0.25, 20, stretch=(1, 1, 0.1))
floor, brass = wood("#1d1814", "#322a23", 0.17, 0.32), mat("#d3a24c", 0.24, 0.05, 40, metal=1)
L, R, T = -0.5, 0.5, 2.1
for a in ((-20, L, 0, 0.2, 0, 20), (R, 20, 0, 0.2, 0, 20), (L, R, 0, 0.2, T, 20)):
    box(*a, wall)
box(-9, 9, -9, 0.1, -0.05, 0, floor)
# Its ceiling sits just above the door.
LOW = P["ceiling"]
box(-9, 9, -9, 0, LOW, LOW + 0.2, wood("#4a3a2b", "#6b543d", 0.2, 0.8))
lid = sc.objects[-1]; lid.visible_shadow = False

hinge = bpy.data.objects.new("hinge", None); sc.collection.objects.link(hinge); hinge.location = (0.494, 0.03, 0)
W = 0.984
panels = ((-W + 0.13, -0.13, 0.26, 0.86), (-W + 0.13, -0.13, 1.0, 1.94))
t = 0.05
box(-W, -W + 0.13, 0, t, 0.012, T - 0.008, paint, 0.008, hinge); box(-0.13, 0, 0, t, 0.012, T - 0.008, paint, 0.008, hinge)
for a, b in ((0.012, 0.26), (0.86, 1.0), (1.94, T - 0.008)):
    box(-W + 0.128, -0.128, 0, t, a, b, paint, 0.008, hinge)
for x0, x1, z0, z1 in panels:
    box(x0 - 0.01, x1 + 0.01, 0.028, t, z0 - 0.01, z1 + 0.01, paint, 0, hinge)
    box(x0 + 0.026, x1 - 0.026, 0.017, t - 0.005, z0 + 0.026, z1 - 0.026, paint, 0.010, hinge)
kx, kz = -W + 0.065, 0.96
for make in (lambda: bpy.ops.mesh.primitive_uv_sphere_add(radius=0.034, segments=64, ring_count=32, location=(kx, -0.07, kz)),
             lambda: bpy.ops.mesh.primitive_cylinder_add(radius=0.012, depth=0.08, location=(kx, -0.03, kz), rotation=(math.pi / 2, 0, 0), vertices=48),
             lambda: bpy.ops.mesh.primitive_cylinder_add(radius=0.044, depth=0.010, location=(kx, -0.004, kz), rotation=(math.pi / 2, 0, 0), vertices=64)):
    make(); o = bpy.context.object; o.data.materials.append(brass); bpy.ops.object.shade_smooth_by_angle(); o.parent = hinge


# The tall room: half width, depth, height.
X, D, H = 2.7, 9.2, 9.4
pale, trim, iron = plaster("#d6c7ad", "#efe7d8", 0.9), mat("#cfc0a4", 0.6, 0.15, 6), mat("#2a2622", 0.5)
timber, dark = wood("#4a3422", "#80603f", 0, 0.6, "x"), wood("#22170f", "#3d2a1b", 0, 0.55, "x")
box(-X, X, 0.1, D, -0.05, 0.001, wood("#57432f", "#a58a68", 0.17, 0.55))
box(X, X + 0.3, 0.2, D, 0, H, pale); box(-X - 0.2, X + 0.2, D, D + 0.3, 0, H, pale)
for a in ((-X, L, 0, H), (R, X, 0, H), (L, R, T, H)):
    box(a[0], a[1], 0.2, 0.24, a[2], a[3], pale)
# Three tall windows on the left.
z0, z1, y = 1.5, 7.9, 0.2
for a, b in ((1.5, 2.9), (4.0, 5.4), (6.5, 7.9), (D, D)):
    box(-X - 0.35, -X, y, a, 0, H, pale)
    if b > a:
        box(-X - 0.35, -X, a, b, 0, z0, pale); box(-X - 0.35, -X, a, b, z1, H, pale)
        box(-X - 0.4, -X + 0.08, a - 0.06, b + 0.06, z0 - 0.07, z0, trim, 0.01)
        for k in (1, 2):
            box(-X - 0.2, -X - 0.16, a + (b - a) * k / 3 - 0.018, a + (b - a) * k / 3 + 0.018, z0, z1, iron)
        for k in range(1, 7):
            box(-X - 0.2, -X - 0.16, a, b, z0 + (z1 - z0) * k / 7 - 0.018, z0 + (z1 - z0) * k / 7 + 0.018, iron)
    y = b
for a in ((X - 0.03, X, 0.24, D), (-X, -X + 0.03, 0.24, D), (-X, -0.62, D - 0.03, D), (0.62, X, D - 0.03, D)):
    box(*a, 0, 0.2, trim, 0.006)
# The higher ceiling. The name is on its biggest beam, and names hang from it.
B, BZ = V.get("beam", 5.4), P["beam"]
box(-X, X, 0.2, D, H, H + 0.1, wood("#7d6144", "#b89a72", 0.2, 0.65)); box(-0.1, 0.1, 0.2, D, H - 0.2, H, timber, 0.012)
for k in range(6):
    at = 0.9 + k * 1.5
    if abs(at - B) > 0.35:
        box(-X, X, at - 0.11, at + 0.11, H - 0.42, H, timber, 0.012)
box(-X, X, B - 0.16, B + 0.16, BZ, H, dark, 0.015)
for sx in (-1, 1):
    box(sx * X - 0.09, sx * X + 0.09, B - 0.2, B + 0.2, BZ - 0.5, BZ + 0.02, iron, 0.01)
if os.environ.get("DOOR_FONT"):
    cu = bpy.data.curves.new("name", "FONT"); cu.body, cu.font = "HIGHER CEILING", bpy.data.fonts.load(os.environ["DOOR_FONT"])
    cu.size, cu.extrude, cu.bevel_depth, cu.align_x, cu.space_character = 1.06, 0.028, 0.004, "CENTER", 1.05
    o = bpy.data.objects.new("name", cu); sc.collection.objects.link(o); o.location, o.rotation_euler = (0.14, B - 0.2, BZ + 0.24), (math.pi / 2, 0, 0)
    cu.materials.append(mat("#f2c266", 0.33, 0.05, 30, metal=1))
elif any(f[0] == "o" for f in FRAMES):
    sys.exit("Set DOOR_FONT, or the beam has no name on it.")
box(-2.2, -2.13, B - 0.2, B - 0.17, BZ + 0.16, BZ + 1.06, glow("#ffca75", 9))
area((0, B - 2.2, BZ - 1.2), (0, B, BZ + 0.5), 170, "#ffe0ac", 3.5, 0.3)
area((0, 4.6, H - 1.1), (0, 4.6, H), 160, "#ffe6bd", 3.5, 7)
# The next door, the same size as the first.
box(-0.62, -0.5, D - 0.05, D + 0.02, 0, 2.11, trim, 0.01); box(0.5, 0.62, D - 0.05, D + 0.02, 0, 2.11, trim, 0.01)
box(-0.64, 0.64, D - 0.06, D + 0.02, 2.1, 2.23, trim, 0.01)
next_paint = mat("#3a332d", 0.4, 0.2, 20, stretch=(1, 1, 0.1)); box(-0.49, 0.49, D - 0.02, D + 0.01, 0.012, 2.09, next_paint, 0.006)
for a, b in ((0.28, 0.84), (1.02, 1.92)):
    box(-0.34, 0.34, D - 0.03, D - 0.01, a, b, next_paint, 0.012)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.036, segments=32, ring_count=16, location=(-0.42, D - 0.08, 0.96)); bpy.context.object.data.materials.append(brass)
# Sky outside, and a low warm sun through the windows.
box(-X - 2.2, -X - 2.15, 0.25, 60, -4, H + 9, glow("#e9f1ff", 9)); sc.objects[-1].visible_shadow = False
area((-13.5, 1.5, 14.5), (X, 5.2, 2.6), 60000, "#ffdfb0", 0.7, 0.7)
# The beam of light that falls through the opening door onto the small room's floor. It fades as the visitor goes through.
shaft = area((0.5, 3.2, 2.6), (-0.5, -2.2, 0), 1, "#ffc268", 0.5, 0.5)

# Dim room.
area((-3, -5, 4), (0, 0, 1.2), 520, "#cfd3e0", 2.5, 2.5)
# A little warmth on the low ceiling, so it reads as one.
warm = area((0, -1.6, 1.0), (0, -1.0, LOW), P["lid"], "#ffd9b4", 5, 1.6)
for o in sc.objects:
    if o.data in (shaft, warm):
        o.visible_camera = o.visible_glossy = False
# Light leaking around the closed door. It gives way to the real thing as the door opens.
leaks = [(area((0, -0.05, 0.03), (0, -1.6, 0), 1, "#ffb95a", 0.96, 0.03), 30),
         (area((-0.503, -0.012, 1.05), (-1.4, -0.03, 1.05), 1, "#ffb95a", 0.02, 2.06), 9),
         (area((0.503, -0.012, 1.05), (1.4, -0.03, 1.05), 1, "#ffb95a", 0.02, 2.06), 9),
         (area((0, -0.012, 2.103), (0, -0.03, 3), 1, "#ffb95a", 0.98, 0.02), 5)]

cd = bpy.data.cameras.new("c"); cd.sensor_fit = "HORIZONTAL"; cd.sensor_width = 36; cd.clip_start = 0.02
cam = bpy.data.objects.new("c", cd); sc.collection.objects.link(cam); sc.camera = cam


def smooth(x):
    x = min(1, max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10)


def walk(k):
    # Distance changes by a constant ratio, so the walk has an even pace.
    a, b = V["from"], V["to"]
    return {"x": a["x"] + (b["x"] - a["x"]) * k, "d": a["d"] * (b["d"] / a["d"]) ** k, "shift": a["shift"] + (b["shift"] - a["shift"]) * k,
            "z": P["eye"], "pitch": 0, "focal": P["focal"], "angle": P["ajar"] * k}


def opening(k):
    # The door swings, the visitor goes through, and the view tilts up. Must match opening() in src/launch/camera.ts.
    door, go, up = (smooth((k - s) / n) for s, n in (P["moves"]["door"], P["moves"]["go"], P["moves"]["up"]))
    a, b = walk(1), V["end"]
    s = {i: a[i] + (b[i] - a[i]) * go for i in ("x", "d", "z", "focal")}
    s["pitch"], s["shift"], s["angle"] = b["pitch"] * up, a["shift"] * (1 - go), P["ajar"] + (P["openAngle"] - P["ajar"]) * door
    s["go"] = go
    return s


for f in FRAMES:
    path = os.path.join(OUT, f + ".png")
    if os.path.exists(path):
        continue
    i = int(f[1:])
    if f[0] == "p":
        s = {**walk(0), **V["from"], "angle": V["angle"]}
    else:
        s = walk(i / (P["keys"] - 1)) if f[0] == "k" else opening(i / (P["openFrames"] - 1))
    go = s.get("go", 0)
    cam.location = (s["x"], -s["d"], s["z"]); cam.rotation_euler = (math.pi / 2 + math.radians(s["pitch"]), 0, 0)
    cd.shift_y, cd.lens = s["shift"], s["focal"] * 36
    hinge.rotation_euler[2] = -math.radians(s["angle"])
    for d, full in leaks:
        d.energy = full * max(P["leak"] if f[0] == "k" else 0, 1 - s["angle"] / 30)
    shaft.energy = 9000 * (1 - 0.88 * smooth((s["angle"] - P["ajar"]) / 40)) * (1 - smooth(go * 2.2))
    sc.view_settings.exposure = -0.55 * smooth(go * 1.6)
    r.filepath = path
    bpy.ops.render.render(write_still=True)

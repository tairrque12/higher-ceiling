"""Renders the door scene for the landing page. Needs Blender's Python module: pip install bpy
usage: python scripts/door/scene.py <wide|tall|poster> <out dir> <samples> <scale %> <frame> [<frame> ...]
frames: k0..k10 walk toward the closed door, o0..o47 open it. The poster view has one frame, p0. Convert to webp with scripts/door/pack.mjs."""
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
c.max_bounces, c.diffuse_bounces, c.glossy_bounces = 4, 2, 3
c.sample_clamp_indirect = 3
c.use_adaptive_sampling, c.adaptive_threshold = True, 0.03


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
wall, paint = mat("#3b3733", 0.75, 0.25, 9), mat("#453f39", 0.38, 0.2, 20, stretch=(1, 1, 0.1))
floor, brass = mat("#2b2724", 0.17, 0.25, 5), mat("#d3a24c", 0.2, metal=1)
L, R, T = -0.5, 0.5, 2.1
for a in ((-9, L, 0, 0.2, 0, 7), (R, 9, 0, 0.2, 0, 7), (L, R, 0, 0.2, T, 7)):
    box(*a, wall)
box(-9, 9, -9, 7, -0.05, 0, floor)

# A low ceiling sits just above the door. Signing lifts it.
ceiling = bpy.data.objects.new("ceiling", None); sc.collection.objects.link(ceiling)
lid = mat("#2e2a27", 0.9, 0.2, 7)
box(-9, 9, -9, 0, 0, 0.2, lid, 0, ceiling)
for o in ceiling.children:
    o.visible_shadow = False
cove = area((0, -0.09, -0.03), (0, 0.02, -1.2), 1, "#ffc574", 12, 0.05)
next(o for o in sc.objects if o.data is cove).parent = ceiling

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

# Daylight on the other side.
e = bpy.data.materials.new("sky"); e.use_nodes = True; n = e.node_tree; n.nodes.clear()
em, ou = n.nodes.new("ShaderNodeEmission"), n.nodes.new("ShaderNodeOutputMaterial")
em.inputs[0].default_value, em.inputs[1].default_value = lin("#ffdca0"), 14
n.links.new(em.outputs[0], ou.inputs[0])
box(-6, 6, 3.5, 3.51, -0.4, 6, e)
area((0.5, 3.2, 2.6), (-0.5, -2.2, 0), 9000, "#ffc268", 0.5, 0.5)
# Dim room.
area((-3, -5, 4), (0, 0, 1.2), 520, "#cfd3e0", 2.5, 2.5)
# Light leaking around the closed door. It gives way to the real thing as the door opens.
leaks = [(area((0, -0.05, 0.03), (0, -1.6, 0), 1, "#ffb95a", 0.96, 0.03), 30),
         (area((-0.503, -0.012, 1.05), (-1.4, -0.03, 1.05), 1, "#ffb95a", 0.02, 2.06), 9),
         (area((0.503, -0.012, 1.05), (1.4, -0.03, 1.05), 1, "#ffb95a", 0.02, 2.06), 9),
         (area((0, -0.012, 2.103), (0, -0.03, 3), 1, "#ffb95a", 0.98, 0.02), 5)]

cd = bpy.data.cameras.new("c"); cd.sensor_fit = "HORIZONTAL"; cd.sensor_width = 36; cd.lens = P["focal"] * 36
cam = bpy.data.objects.new("c", cd); cam.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(cam); sc.camera = cam


def smooth(x):
    x = min(1, max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10)


def between(a, b, k):
    # Distance changes by a constant ratio, so the walk has an even pace.
    return {"x": a["x"] + (b["x"] - a["x"]) * k, "d": a["d"] * (b["d"] / a["d"]) ** k, "shift": a["shift"] + (b["shift"] - a["shift"]) * k}


for f in FRAMES:
    i = int(f[1:])
    if f[0] == "p":
        s, angle = V["from"], V["angle"]
    elif f[0] == "k":
        s, angle = between(V["from"], V["to"], i / (P["keys"] - 1)), 0
    else:
        k = i / (P["openFrames"] - 1)
        s, angle = between(V["to"], V["end"], smooth((k - 0.06) / 0.66)), P["openAngle"] * smooth(k / 0.8)
    lift = smooth((k - 0.36) / 0.64) if f[0] == "o" else 0
    ceiling.location[2] = P["ceiling"] + (V.get("lifted", 0) - P["ceiling"]) * lift
    cove.energy = 125 * smooth(lift * 2.5)
    cam.location = (s["x"], -s["d"], P["eye"]); cd.shift_y = s["shift"]
    hinge.rotation_euler[2] = -math.radians(angle)
    for d, full in leaks:
        d.energy = full * max(0, 1 - angle / 9)
    r.filepath = os.path.join(OUT, f + ".png")
    bpy.ops.render.render(write_still=True)

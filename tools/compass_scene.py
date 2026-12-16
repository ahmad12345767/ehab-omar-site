"""
Hero for the Ehab Omar site: a chrome drafting compass flies in from the side, stands up,
spins once around its needle and draws a circle, then lifts away toward the camera.

The camera looks straight down at the page (z = 0), so the circle the pencil traces is a
perfect circle on screen. The page itself is the website: the render has a transparent
background and only the compass and its soft shadow (shadow catcher) are kept. The drawn
line is an SVG on the page, driven by assets/compass/track.json written here.

Run (background):
  Blender -b -P tools/compass_scene.py -- --out _source/compass --frames 1-120 --samples 64
"""
import bpy, bmesh, math, os, sys, json
from mathutils import Vector, Matrix, Euler
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default):
    return argv[argv.index(name) + 1] if name in argv else default

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, arg("--out", "_source/compass"))
FRAMES = arg("--frames", "1-120")
PCT = int(arg("--pct", "100"))
SAMPLES = int(arg("--samples", "64"))
SAVE = arg("--save", "")
GLB = arg("--glb", "")
N = 120

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.frame_start, scene.frame_end = 1, N

# ------------------------------------------------------------------ render
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
try:
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = "GPU"
except Exception as e:
    print("GPU setup failed:", e)
scene.cycles.samples = SAMPLES
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.015
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 8
scene.cycles.glossy_bounces = 6
scene.cycles.sample_clamp_indirect = 6
scene.render.use_persistent_data = True
scene.render.film_transparent = True
scene.render.resolution_x = 1600
scene.render.resolution_y = 900
scene.render.resolution_percentage = PCT
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
for vt, look in (("AgX", "AgX - Medium High Contrast"), ("AgX", "Medium High Contrast")):
    try:
        scene.view_settings.view_transform = vt
        scene.view_settings.look = look
        break
    except Exception:
        continue

def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1.0,)

# ------------------------------------------------------------------ world (studio reflections)
world = bpy.data.worlds.new("World")
scene.world = world
world.use_nodes = True
wn, wl = world.node_tree.nodes, world.node_tree.links
bg = wn.get("Background")
env = wn.new("ShaderNodeTexEnvironment")
hdr = os.path.join(os.path.dirname(bpy.app.binary_path), "..", "Resources", f"{bpy.app.version[0]}.{bpy.app.version[1]}", "datafiles", "studiolights", "world", "studio.exr")
env.image = bpy.data.images.load(os.path.abspath(hdr))
mp = wn.new("ShaderNodeMapping")
tc = wn.new("ShaderNodeTexCoord")
mp.inputs["Rotation"].default_value = (0, 0, math.radians(120))
wl.new(tc.outputs["Generated"], mp.inputs["Vector"])
wl.new(mp.outputs["Vector"], env.inputs["Vector"])
wl.new(env.outputs["Color"], bg.inputs["Color"])
bg.inputs["Strength"].default_value = 1.3

# ------------------------------------------------------------------ materials
def principled(name, color, metallic=0.0, rough=0.4, aniso=0.0, coat=0.0, bump=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = srgb(color) if isinstance(color, str) else color
    p.inputs["Metallic"].default_value = metallic
    p.inputs["Roughness"].default_value = rough
    if aniso:
        p.inputs["Anisotropic"].default_value = aniso
    if coat:
        p.inputs["Coat Weight"].default_value = coat
    if bump:
        nt = m.node_tree
        tex = nt.nodes.new("ShaderNodeTexWave")
        tex.wave_type = "RINGS" if bump == "rings" else "BANDS"
        tex.bands_direction = "Z" if bump == "knurl" else "X"
        tex.inputs["Scale"].default_value = 60
        b = nt.nodes.new("ShaderNodeBump")
        b.inputs["Strength"].default_value = 0.35
        b.inputs["Distance"].default_value = 0.01
        nt.links.new(tex.outputs["Fac"], b.inputs["Height"])
        nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    return m

CHROME = principled("Chrome", "#e9ecf1", 1.0, 0.07)
SATIN = principled("Satin", "#c9ced6", 1.0, 0.22, aniso=0.6)
BLACK = principled("Black", "#141518", 0.2, 0.38, coat=0.6, bump="knurl")
EMBER = principled("Ember", "#f56300", 0.65, 0.28, coat=0.4, bump="knurl")
GRAPHITE = principled("Graphite", "#2a2b2e", 0.55, 0.42)
STEEL = principled("Steel", "#b8bec7", 1.0, 0.15)

# ------------------------------------------------------------------ geometry helpers
root = bpy.data.objects.new("compass", None)
bpy.context.collection.objects.link(root)

def add(ob, mat):
    ob.data.materials.append(mat)
    ob.parent = root
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob

def cyl(name, a, b, r1, r2=None, mat=CHROME, verts=48, bevel=0.0):
    """cylinder/cone from point a to point b"""
    a, b = Vector(a), Vector(b)
    r2 = r1 if r2 is None else r2
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r1, radius2=r2, depth=(b - a).length)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    d = (b - a).normalized()
    q = Vector((0, 0, 1)).rotation_difference(d)
    ob.matrix_world = Matrix.Translation((a + b) / 2) @ q.to_matrix().to_4x4()
    if bevel:
        bv = ob.modifiers.new("bevel", "BEVEL"); bv.width = bevel; bv.segments = 3; bv.limit_method = "ANGLE"
    ws = ob.modifiers.new("ws", "WEIGHTED_NORMAL") if bevel else None
    return add(ob, mat)

def bar(name, a, b, w0, t0, w1, t1, mat=SATIN):
    """tapered flat bar (leg) from a to b; width along Y, thickness along the bar's normal"""
    a, b = Vector(a), Vector(b)
    L = (b - a).length
    bm = bmesh.new()
    pts = []
    for z, w, t in ((0, w0, t0), (L, w1, t1)):
        for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            pts.append(bm.verts.new((sx * t / 2, sy * w / 2, z)))
    f = lambda *i: bm.faces.new([pts[k] for k in i])
    f(0, 1, 2, 3); f(7, 6, 5, 4)
    for k in range(4):
        f(k, (k + 1) % 4, (k + 1) % 4 + 4, k + 4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    d = (b - a).normalized()
    q = Vector((0, 0, 1)).rotation_difference(d)
    ob.matrix_world = Matrix.Translation(a) @ q.to_matrix().to_4x4()
    bv = ob.modifiers.new("bevel", "BEVEL"); bv.width = 0.02; bv.segments = 4
    ob.modifiers.new("ws", "WEIGHTED_NORMAL")
    return add(ob, mat)

# ------------------------------------------------------------------ the compass (needle at origin, pencil at +X)
R = 3.0                       # radius it draws
H = 3.55                      # hinge height above the page
P = Vector((R / 2, 0, H))     # hinge pivot

# hinge head: a disc with its axis along Y, chrome, with a screw cap each side
cyl("hinge", P + Vector((0, -0.27, 0.14)), P + Vector((0, 0.27, 0.14)), 0.5, mat=CHROME, bevel=0.04)
cyl("screw_a", P + Vector((0, -0.35, 0.14)), P + Vector((0, -0.27, 0.14)), 0.22, mat=STEEL, bevel=0.02)
cyl("screw_b", P + Vector((0, 0.27, 0.14)), P + Vector((0, 0.35, 0.14)), 0.22, mat=STEEL, bevel=0.02)
# neck + knurled handle + chrome cap
cyl("neck", P + Vector((0, 0, 0.55)), P + Vector((0, 0, 0.8)), 0.12, mat=CHROME)
cyl("handle", P + Vector((0, 0, 0.8)), P + Vector((0, 0, 1.95)), 0.2, 0.18, mat=BLACK, bevel=0.02)
cyl("cap", P + Vector((0, 0, 1.95)), P + Vector((0, 0, 2.06)), 0.18, 0.13, mat=CHROME, bevel=0.01)

# each leg is one straight line from the hinge to its tip: bar, holder and point are coaxial,
# so nothing pokes out of the holder and both points sit dead centre
Tn = P + Vector((-0.16, 0, -0.08)); tipN = Vector((0, 0, 0))
Tp = P + Vector((0.16, 0, -0.08)); tipP = Vector((R, 0, 0))
alongN = lambda t: Tn.lerp(tipN, t)
alongP = lambda t: Tp.lerp(tipP, t)
bar("leg_needle", Tn, alongN(0.86), 0.4, 0.2, 0.2, 0.13)
bar("leg_pencil", Tp, alongP(0.84), 0.4, 0.2, 0.2, 0.13)

# needle: chrome collet + fine steel point
cyl("collet", alongN(0.82), alongN(0.93), 0.135, 0.075, mat=CHROME, bevel=0.01)
cyl("needle", alongN(0.93), tipN, 0.03, 0.002, mat=STEEL, verts=24)

# pencil: chrome clamp with its screw + graphite lead with a sharpened point
cyl("clamp", alongP(0.79), alongP(0.92), 0.165, 0.12, mat=CHROME, bevel=0.015)
cs = alongP(0.855)
cyl("clamp_screw", cs + Vector((0, -0.12, 0)), cs + Vector((0, -0.3, 0)), 0.065, mat=STEEL)
cyl("lead", alongP(0.92), alongP(0.972), 0.055, mat=GRAPHITE, verts=24)
cyl("lead_tip", alongP(0.972), tipP, 0.055, 0.005, mat=GRAPHITE, verts=24)

# bow: threaded rod between the legs with the ember thumb-wheel in the middle (the one splash of brand colour)
zb = 1.55
xa = Tn.x + (tipN.x - Tn.x) * (1 - zb / Tn.z)
xb = Tp.x + (tipP.x - Tp.x) * (1 - zb / Tp.z)
cyl("rod", Vector((xa, 0, zb)), Vector((xb, 0, zb)), 0.055, mat=STEEL, verts=24)
cyl("wheel", Vector((P.x - 0.1, 0, zb)), Vector((P.x + 0.1, 0, zb)), 0.42, mat=EMBER, bevel=0.018)
cyl("wheel_hub", Vector((P.x - 0.14, 0, zb)), Vector((P.x + 0.14, 0, zb)), 0.14, mat=CHROME)
cyl("nut_a", Vector((xa + 0.04, 0, zb)), Vector((xa + 0.22, 0, zb)), 0.1, mat=CHROME, verts=6)
cyl("nut_b", Vector((xb - 0.22, 0, zb)), Vector((xb - 0.04, 0, zb)), 0.1, mat=CHROME, verts=6)

# ------------------------------------------------------------------ page = shadow catcher
bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, 0))
page = bpy.context.active_object
page.name = "page"
page.is_shadow_catcher = True

# ------------------------------------------------------------------ lights
def area(name, loc, rot, energy, size, color=(1, 1, 1)):
    ld = bpy.data.lights.new(name, "AREA"); ld.energy = energy; ld.size = size; ld.color = color
    ob = bpy.data.objects.new(name, ld); ob.location = loc; ob.rotation_euler = rot
    bpy.context.collection.objects.link(ob)
    return ob
key = area("key", (-7, 9, 16), (math.radians(-28), math.radians(-22), 0), 2600, 6)
rim = area("rim", (9, -8, 6), (math.radians(60), math.radians(40), 0), 900, 4, (0.85, 0.9, 1.0))
soft = area("softbox", (0, 0, 26), (0, 0, 0), 1800, 30)
soft.data.shape = "DISK"
soft.visible_shadow = False

# ------------------------------------------------------------------ camera: straight down at the page
cam_d = bpy.data.cameras.new("cam")
cam_d.lens = 36.5
cam_d.sensor_width = 36
cam_d.sensor_fit = "HORIZONTAL"
cam = bpy.data.objects.new("cam", cam_d)
cam.location = (0, 0, 18)
cam.rotation_euler = (0, 0, 0)
bpy.context.collection.objects.link(cam)
scene.camera = cam

# ------------------------------------------------------------------ animation
def ss(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
def eo(t):  # ease out cubic
    t = max(0.0, min(1.0, t)); return 1 - (1 - t) ** 3
def eio(t):
    t = max(0.0, min(1.0, t)); return 4 * t ** 3 if t < .5 else 1 - (-2 * t + 2) ** 3 / 2
def lerp(a, b, t):
    return a + (b - a) * t

# poses: (location of the needle tip, tilt about the needle-pencil axis, spin about the page normal, roll)
PRESENT = (Vector((-1.5, -2.65, 6.0)), -90.0)      # lying flat toward the camera: the full A-shape reads on screen
LEAN = -34.0                                        # drawing: leans into the direction of travel
track = []
for f in range(1, N + 1):
    # 1-34 fly in from the side, 34-44 float, 44-58 stand and land, 58-104 draw, 104-120 lift away
    t_in = eo((f - 1) / 33)
    t_land = eio((f - 44) / 14)
    t_draw = eio((f - 58) / 46)
    t_out = eio((f - 104) / 16)
    loc_in = Vector((3.4, -2.2, 7.6)).lerp(PRESENT[0], t_in)
    loc_in.z += 0.15 * math.sin(f / 6.0) * (1 - t_land)              # a gentle float while it waits
    loc = loc_in.lerp(Vector((0, 0, 0)), t_land)
    tilt = lerp(lerp(-62.0, PRESENT[1], t_in), LEAN, t_land)
    spin = lerp(lerp(38.0, 0.0, t_in), 0.0, t_land)                  # swings round as it arrives
    roll = lerp(lerp(-24.0, 0.0, t_in), 0.0, t_land)                 # banks a little in flight
    theta = 360.0 * t_draw
    # lift away: up toward the camera, flatten again, and off the other side
    if f > 104:
        loc = Vector((0, 0, 0)).lerp(Vector((-15.0, 2.5, 9.0)), t_out)
        tilt = lerp(LEAN, -80.0, t_out)
        roll = lerp(0.0, 20.0, t_out)
        theta = 360.0 + 40.0 * t_out
    root.location = loc
    root.rotation_mode = "XYZ"
    root.rotation_euler = Euler((math.radians(tilt), math.radians(roll), math.radians(spin + theta)), "XYZ")
    root.keyframe_insert("location", frame=f)
    root.keyframe_insert("rotation_euler", frame=f)
    track.append(round(theta if 58 <= f <= 104 else (0.0 if f < 58 else 360.0), 3))

# where the circle lands on screen (normalised to the frame; y measured from the top)
scene.frame_set(1)
def proj(p):
    v = world_to_camera_view(scene, cam, Vector(p))
    return (v.x, 1 - v.y)
c = proj((0, 0, 0)); e = proj((R, 0, 0)); n = proj((0, R, 0))
info = {
    "frames": N, "w": 1600, "h": 900,
    "cx": round(c[0], 5), "cy": round(c[1], 5),
    "rx": round(e[0] - c[0], 5), "ry": round(c[1] - n[1], 5),   # radius as a fraction of frame width / height
    "draw": [58, 104], "theta": track,
}
os.makedirs(os.path.join(ROOT, "assets", "compass"), exist_ok=True)
json.dump(info, open(os.path.join(ROOT, "assets", "compass", "track.json"), "w"))
print("TRACK", {k: v for k, v in info.items() if k != "theta"}, flush=True)

if SAVE:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, SAVE))

if GLB:
    # the model alone, at rest (needle tip at the origin, Z up), for the live WebGL hero
    root.animation_data_clear()
    root.location = (0, 0, 0)
    root.rotation_euler = (0, 0, 0)
    # flat caps stay flat, round sides stay smooth (real-time reflections show every bent normal)
    for ob in root.children:
        if ob.type == "MESH":
            for m in [m for m in ob.modifiers if m.type == "WEIGHTED_NORMAL"]:
                ob.modifiers.remove(m)
            ob.data.set_sharp_from_angle(angle=math.radians(35))
    bpy.ops.object.select_all(action="DESELECT")
    for ob in [root] + list(root.children):
        ob.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, GLB), export_format="GLB", use_selection=True,
                              export_yup=False, export_apply=True, export_animations=False, export_cameras=False,
                              export_lights=False)
    print("GLB", os.path.getsize(os.path.join(ROOT, GLB)), flush=True)

os.makedirs(OUT, exist_ok=True)
frames = []
for part in FRAMES.split(","):
    part = part.strip()
    if not part:
        continue
    if "-" in part:
        a, b = part.split("-"); frames += list(range(int(a), int(b) + 1))
    else:
        frames.append(int(part))
for f in frames:
    scene.frame_set(f)
    scene.render.filepath = os.path.join(OUT, f"c{f:03d}.png")
    bpy.ops.render.render(write_still=True)
    print("rendered", f, flush=True)

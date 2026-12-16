"""
Hero scene for the Ehab Omar site: a rising vortex of real exam pages around a
glowing core. Rendered as a frame sequence that the home page scrubs on scroll.

Run (background):
  Blender -b -P tools/hero_scene.py -- --out _source/render --frames 1-144 --pct 100 --samples 64
Textures are read from _source/tex/t*.jpg (pages from the exam archive).
"""
import bpy, bmesh, math, random, sys, os, glob
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default):
    return argv[argv.index(name) + 1] if name in argv else default

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, arg("--out", "_source/render"))
FRAMES = arg("--frames", "1-144")
PCT = int(arg("--pct", "100"))
SAMPLES = int(arg("--samples", "64"))
SAVE = arg("--save", "")
PORTRAIT = "--portrait" in argv
N_FRAMES = 144

random.seed(7)

# ---------------------------------------------------------------- reset
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.frame_start, scene.frame_end = 1, N_FRAMES

# ---------------------------------------------------------------- render setup
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
try:
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = "GPU"
except Exception as e:
    print("GPU setup failed, CPU fallback:", e)
scene.cycles.samples = SAMPLES
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.02
scene.cycles.use_denoising = True
try:
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
except Exception:
    pass
scene.cycles.max_bounces = 6
scene.cycles.transmission_bounces = 4
scene.cycles.diffuse_bounces = 3
scene.cycles.glossy_bounces = 2
scene.cycles.sample_clamp_indirect = 4
scene.render.use_persistent_data = True
scene.render.resolution_x = 720 if PORTRAIT else 1600
scene.render.resolution_y = 1280 if PORTRAIT else 900
scene.render.resolution_percentage = PCT
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.film_transparent = False
for vt, look in (("AgX", "AgX - Medium High Contrast"), ("AgX", "Medium High Contrast")):
    try:
        scene.view_settings.view_transform = vt
        scene.view_settings.look = look
        break
    except Exception:
        continue
scene.view_settings.exposure = 0.0

# ---------------------------------------------------------------- colours
def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1.0,)

FOG = srgb("#0b1030")
INK = srgb("#05070f")
EMBER = srgb("#ff7a2a")

# ---------------------------------------------------------------- world
world = bpy.data.worlds.new("World")
scene.world = world
world.use_nodes = True
wn = world.node_tree.nodes
wl = world.node_tree.links
bg = wn.get("Background") or wn.new("ShaderNodeBackground")
out_w = wn.get("World Output") or wn.new("ShaderNodeOutputWorld")
# vertical gradient: ink below, fog-navy around the horizon
tc = wn.new("ShaderNodeTexCoord")
sep = wn.new("ShaderNodeSeparateXYZ")
ramp = wn.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].position = 0.35
ramp.color_ramp.elements[0].color = INK
ramp.color_ramp.elements[1].position = 0.62
ramp.color_ramp.elements[1].color = FOG
mr = wn.new("ShaderNodeMapRange")
mr.inputs["From Min"].default_value = -1
mr.inputs["From Max"].default_value = 1
wl.new(tc.outputs["Generated"], sep.inputs[0])
wl.new(sep.outputs["Z"], mr.inputs["Value"])
wl.new(mr.outputs["Result"], ramp.inputs["Fac"])
wl.new(ramp.outputs["Color"], bg.inputs["Color"])
bg.inputs["Strength"].default_value = 1.0
wl.new(bg.outputs[0], out_w.inputs[0])

# ---------------------------------------------------------------- materials
def fog_mix(nt, shader_out, near=9.0, far=46.0, max_fog=0.93):
    n, l = nt.nodes, nt.links
    cam = n.new("ShaderNodeCameraData")
    m = n.new("ShaderNodeMapRange")
    m.inputs["From Min"].default_value = near
    m.inputs["From Max"].default_value = far
    m.inputs["To Max"].default_value = max_fog
    l.new(cam.outputs["View Distance"], m.inputs["Value"])
    em = n.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = FOG
    em.inputs["Strength"].default_value = 1.0
    mix = n.new("ShaderNodeMixShader")
    l.new(m.outputs["Result"], mix.inputs["Fac"])
    l.new(shader_out, mix.inputs[1])
    l.new(em.outputs[0], mix.inputs[2])
    return mix.outputs[0]

def paper_material(img_path, idx):
    mat = bpy.data.materials.new(f"Paper_{idx:02d}")
    mat.use_nodes = True
    nt = mat.node_tree
    n, l = nt.nodes, nt.links
    for x in list(n):
        n.remove(x)
    out = n.new("ShaderNodeOutputMaterial")
    tex = n.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(img_path, check_existing=True)
    tex.interpolation = "Smart"
    # paper tint: very slightly warm
    tint = n.new("ShaderNodeVectorMath")
    tint.operation = "MULTIPLY"
    tint.inputs[1].default_value = srgb("#f6f1e7")[:3]
    l.new(tex.outputs["Color"], tint.inputs[0])
    p = n.new("ShaderNodeBsdfPrincipled")
    p.inputs["Roughness"].default_value = 0.62
    l.new(tint.outputs["Vector"], p.inputs["Base Color"])
    tr = n.new("ShaderNodeBsdfTranslucent")
    l.new(tint.outputs["Vector"], tr.inputs["Color"])
    mixp = n.new("ShaderNodeMixShader")
    mixp.inputs["Fac"].default_value = 0.28
    l.new(p.outputs[0], mixp.inputs[1])
    l.new(tr.outputs[0], mixp.inputs[2])
    l.new(fog_mix(nt, mixp.outputs[0]), out.inputs["Surface"])
    return mat

def emissive_material(name, color, strength, fog=True):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    n, l = nt.nodes, nt.links
    for x in list(n):
        n.remove(x)
    out = n.new("ShaderNodeOutputMaterial")
    em = n.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = color
    em.inputs["Strength"].default_value = strength
    s = fog_mix(nt, em.outputs[0], near=14, far=60, max_fog=0.85) if fog else em.outputs[0]
    l.new(s, out.inputs["Surface"])
    return mat

tex_files = sorted(glob.glob(os.path.join(ROOT, "_source/tex/t*.jpg")))
print("TEXTURES", len(tex_files), flush=True)
paper_mats = [paper_material(p, i) for i, p in enumerate(tex_files)]

# ---------------------------------------------------------------- page mesh
PW, PH = 1.15, 1.626

def make_page(name, mat, bend):
    bm = bmesh.new()
    bm.loops.layers.uv.new("UVMap")
    bmesh.ops.create_grid(bm, x_segments=14, y_segments=3, size=0.5, calc_uvs=True)
    for v in bm.verts:
        v.co.x *= PW
        v.co.y *= PH
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for poly in me.polygons:
        poly.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat)
    sd = ob.modifiers.new("bend", "SIMPLE_DEFORM")
    sd.deform_method = "BEND"
    sd.deform_axis = "Y"
    sd.angle = bend
    so = ob.modifiers.new("thick", "SOLIDIFY")
    so.thickness = 0.004
    return ob

def orient(ob, pos, a, lean, roll=0.0, yaw=0.0):
    r = Vector((math.cos(a), math.sin(a), 0))
    t = Vector((-math.sin(a), math.cos(a), 0))
    z = Vector((0, 0, 1))
    n = (r * math.cos(lean) + z * math.sin(lean)).normalized()
    u = (z * math.cos(lean) - r * math.sin(lean)).normalized()
    m = Matrix((t, u, n)).transposed()  # columns: local x, y, z
    m = m @ Matrix.Rotation(roll, 3, "Z") @ Matrix.Rotation(yaw, 3, "Y")
    ob.matrix_world = Matrix.Translation(pos) @ m.to_4x4()

# ---------------------------------------------------------------- the vortex
N = 200
TURN = 13.0           # pages per turn
DZ = 0.13             # rise per page
GOLDEN = math.pi * (3 - math.sqrt(5))  # 137.5 deg: from above the pages form a sunflower (Vogel) spiral
for i in range(N):
    a = i * GOLDEN + random.uniform(-0.03, 0.03)
    zf = i * DZ
    R = 1.5 + 0.42 * math.sqrt(i + 1) + random.uniform(-0.12, 0.12)
    lean = math.radians(24 + 1.1 * zf + random.uniform(-8, 8))
    ob = make_page(f"page_{i:03d}", paper_mats[i % len(paper_mats)], math.radians(random.uniform(8, 26)))
    orient(ob, Vector((R * math.cos(a), R * math.sin(a), zf)), a, lean,
           roll=math.radians(random.uniform(-7, 7)), yaw=math.radians(random.uniform(-10, 10)))

# loose pages drifting around the vortex (foreground parallax)
for j in range(64):
    a = random.uniform(0, 2 * math.pi)
    zf = random.uniform(-1, 27)
    R = 1.5 + 0.42 * math.sqrt(max(zf, 0) / DZ + 1) + random.uniform(2.0, 7.0)
    ob = make_page(f"loose_{j:02d}", paper_mats[(j * 7) % len(paper_mats)], math.radians(random.uniform(10, 40)))
    orient(ob, Vector((R * math.cos(a), R * math.sin(a), zf)), a + random.uniform(-0.9, 0.9),
           math.radians(random.uniform(-30, 70)), roll=random.uniform(-1, 1), yaw=random.uniform(-0.6, 0.6))
    s = random.uniform(0.7, 1.0)
    ob.scale = (s, s, s)

TOP = N * DZ

# ---------------------------------------------------------------- core light
bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=0.7, location=(0, 0, -2.2))
orb = bpy.context.active_object
orb.name = "orb"
bpy.ops.object.shade_smooth()
orb.data.materials.append(emissive_material("Orb", EMBER, 38.0, fog=False))
orb.visible_shadow = False
bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=2.6, location=(0, 0, -2.2))
glow = bpy.context.active_object
glow.name = "glow"
bpy.ops.object.shade_smooth()
gm = bpy.data.materials.new("Glow")
gm.use_nodes = True
gn, gl = gm.node_tree.nodes, gm.node_tree.links
for x in list(gn):
    gn.remove(x)
go = gn.new("ShaderNodeOutputMaterial")
ge = gn.new("ShaderNodeEmission")
ge.inputs["Color"].default_value = EMBER
ge.inputs["Strength"].default_value = 0.9
gt = gn.new("ShaderNodeBsdfTransparent")
glw = gn.new("ShaderNodeLayerWeight")
glw.inputs["Blend"].default_value = 0.5
inv = gn.new("ShaderNodeMath")
inv.operation = "SUBTRACT"
inv.inputs[0].default_value = 1.0
gl.new(glw.outputs["Facing"], inv.inputs[1])
pw = gn.new("ShaderNodeMath")
pw.operation = "POWER"
pw.inputs[1].default_value = 5.0
gl.new(inv.outputs[0], pw.inputs[0])
gmix = gn.new("ShaderNodeMixShader")
gl.new(pw.outputs[0], gmix.inputs["Fac"])
gl.new(gt.outputs[0], gmix.inputs[1])
gl.new(ge.outputs[0], gmix.inputs[2])
gl.new(gmix.outputs[0], go.inputs["Surface"])
glow.data.materials.append(gm)
glow.visible_shadow = False
glow.visible_diffuse = False
glow.visible_glossy = False
glow.visible_transmission = False
od = bpy.data.lights.new("orb_light", "POINT")
od.energy = 2600
od.color = (1.0, 0.5, 0.2)
od.shadow_soft_size = 0.7
oo = bpy.data.objects.new("orb_light", od)
oo.location = (0, 0, -2.2)
bpy.context.collection.objects.link(oo)
for k in range(8):
    ld = bpy.data.lights.new(f"core_{k}", "POINT")
    ld.energy = 110 + 25 * k
    ld.color = (1.0, 0.55, 0.25)
    ld.shadow_soft_size = 0.4
    lo = bpy.data.objects.new(f"core_{k}", ld)
    lo.location = (0, 0, 0.5 + k * (TOP - 1) / 7)
    bpy.context.collection.objects.link(lo)

# cool key light from above-front, soft
kd = bpy.data.lights.new("key", "AREA")
kd.energy = 9000
kd.size = 14
kd.color = (0.86, 0.9, 1.0)
ko = bpy.data.objects.new("key", kd)
ko.location = (14, -16, TOP + 10)
ko.rotation_euler = (math.radians(42), 0, math.radians(40))
bpy.context.collection.objects.link(ko)
# faint cool rim from behind
rd = bpy.data.lights.new("rim", "AREA")
rd.energy = 2400
rd.size = 10
rd.color = (0.55, 0.65, 1.0)
ro = bpy.data.objects.new("rim", rd)
ro.location = (-16, 14, TOP * 0.5)
ro.rotation_euler = (math.radians(80), 0, math.radians(-135))
bpy.context.collection.objects.link(ro)

# ---------------------------------------------------------------- dust (bokeh)
dust_mat = emissive_material("Dust", srgb("#ffd2a8"), 6.0)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.018)
dust_proto = bpy.context.active_object
dust_proto.data.materials.append(dust_mat)
dust_proto.location = (0, 0, -100)
for d in range(420):
    a = random.uniform(0, 2 * math.pi)
    zf = random.uniform(-2, TOP + 8)
    R = random.uniform(0.6, 12)
    ob = bpy.data.objects.new(f"dust_{d}", dust_proto.data)
    ob.location = (R * math.cos(a), R * math.sin(a), zf)
    s = random.uniform(0.5, 1.8)
    ob.scale = (s, s, s)
    ob.visible_shadow = False
    bpy.context.collection.objects.link(ob)

# ---------------------------------------------------------------- camera path
cam_d = bpy.data.cameras.new("cam")
cam_d.lens = 32
cam_d.sensor_width = 36
cam_d.clip_end = 400
cam_d.dof.use_dof = True
cam_d.dof.aperture_fstop = 1.4
cam = bpy.data.objects.new("cam", cam_d)
bpy.context.collection.objects.link(cam)
scene.camera = cam
target = bpy.data.objects.new("target", None)
bpy.context.collection.objects.link(target)
focus = bpy.data.objects.new("focus", None)
bpy.context.collection.objects.link(focus)
cam_d.dof.focus_object = focus
tr = cam.constraints.new("TRACK_TO")
tr.target = target
tr.track_axis = "TRACK_NEGATIVE_Z"
tr.up_axis = "UP_Y"

# key poses: (t, camera position, look-at, focus point)
KEYS = [
    (0.00, Vector((20.0, -27.0, 0.5)), Vector((3.4, 1.9, 8.2)), Vector((0.0, 0.0, 8.0))),
    (0.28, Vector((6.8, -10.8, 6.0)),  Vector((0.6, 0.5, 11.0)), Vector((1.6, -3.4, 7.5))),
    (0.56, Vector((-4.6, -3.8, 14.5)), Vector((0.0, 0.6, 18.0)), Vector((-3.0, -2.2, 15.0))),
    (0.80, Vector((-2.6, 3.4, 30.0)),  Vector((0.0, 0.0, 16.0)), Vector((-2.0, 2.4, 25.0))),
    (1.00, Vector((0.0, 0.25, 44.0)),  Vector((0.0, 0.0, 0.0)),  Vector((0.0, 0.0, 24.0))),
]

if PORTRAIT:
    # phones: keep the vortex centred in the tall frame, text sits over the lower third
    KEYS[0] = (0.00, Vector((20.0, -27.0, 0.5)), Vector((0.4, 0.3, 9.5)), Vector((0.0, 0.0, 8.0)))

def smooth(x):
    return x * x * (3 - 2 * x)

def catmull(p0, p1, p2, p3, s):
    s2, s3 = s * s, s * s * s
    return 0.5 * ((2 * p1) + (-p0 + p2) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s2 + (-p0 + 3 * p1 - 3 * p2 + p3) * s3)

def sample(t, idx):
    pts = [k[idx] for k in KEYS]
    ts = [k[0] for k in KEYS]
    for seg in range(len(ts) - 1):
        if ts[seg] <= t <= ts[seg + 1]:
            s = (t - ts[seg]) / (ts[seg + 1] - ts[seg])
            p0 = pts[max(seg - 1, 0)]
            p3 = pts[min(seg + 2, len(pts) - 1)]
            return catmull(p0, pts[seg], pts[seg + 1], p3, s)
    return pts[-1]

for f in range(1, N_FRAMES + 1):
    t = (f - 1) / (N_FRAMES - 1)
    te = 0.5 - 0.5 * math.cos(math.pi * t)  # ease in/out over whole move
    te = 0.5 * te + 0.5 * t                 # keep some linear speed
    cam.location = sample(te, 1)
    target.location = sample(te, 2)
    focus.location = sample(te, 3)
    cam_d.lens = 34 + 4 * smooth(min(1, max(0, (te - 0.75) / 0.25)))
    for ob, path in ((cam, "location"), (target, "location"), (focus, "location")):
        ob.keyframe_insert(path, frame=f)
    cam_d.keyframe_insert("lens", frame=f)

# ---------------------------------------------------------------- render
if SAVE:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, SAVE))

os.makedirs(OUT, exist_ok=True)
frames = []
for part in FRAMES.split(","):
    part = part.strip()
    if not part:
        continue
    if "-" in part:
        a, b = part.split("-")
        frames += list(range(int(a), int(b) + 1))
    else:
        frames.append(int(part))
for f in frames:
    scene.frame_set(f)
    scene.render.filepath = os.path.join(OUT, f"f{f:03d}.png")
    bpy.ops.render.render(write_still=True)
    print("rendered", f, flush=True)

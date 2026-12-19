"""The sea of Bard's demo video, made with Blender (EEVEE). An illustration: a stylised sea, beach and turtle.
The cooling of the water follows the real Bu Tinah readings of January 2025 (data/jan2025.json), shown by the HUD
that compose.py draws over these frames.

Usage: blender -b -P scene.py -- SHOT OUT_DIR N_FRAMES [frames like 1,60,120 | a-b] [samples]
SHOT is one of sea, swim, cool, float, beach. Nothing is keyframed: every frame sets its values and renders.
"""
import math, os, sys
import bpy
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
SHOT, OUT, N = argv[0], argv[1], int(argv[2])
SEL = argv[3] if len(argv) > 3 else f"1-{N}"
SAMPLES = int(argv[4]) if len(argv) > 4 else 24
FPS = 30
os.makedirs(OUT, exist_ok=True)
if "-" in SEL:
    a, b = SEL.split("-"); FRAMES = range(int(a), int(b) + 1)
else:
    FRAMES = [int(x) for x in SEL.split(",")]

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
for eng in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
    try:
        sc.render.engine = eng; break
    except Exception:
        pass
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1920, 1080, 100
sc.render.fps = FPS
sc.render.image_settings.file_format = "JPEG"; sc.render.image_settings.quality = 93
if os.environ.get("ENGINE") == "CYCLES":      # no graphics card (the HPC's CPU nodes): path tracing on every core, then denoise
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
    sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.03; sc.cycles.max_bounces = 4
    sc.render.use_persistent_data = True
    if os.environ.get("SCALE"): sc.render.resolution_percentage = int(os.environ["SCALE"])
for k, v in (("taa_render_samples", SAMPLES), ("use_raytracing", True), ("use_shadows", True)):
    try: setattr(sc.eevee, k, v)
    except Exception: pass
try: sc.view_settings.look = "AgX - Medium High Contrast"
except Exception: pass

lerp = lambda a, b, u: a + (b - a) * u
mix3 = lambda a, b, u: tuple(lerp(x, y, u) for x, y in zip(a, b))
ease = lambda u: (lambda v: v * v * (3 - 2 * v))(max(0.0, min(1.0, u)))


# ---------------------------------------------------------------- materials
def material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    return m, m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes["Principled BSDF"]

def setin(bsdf, **kw):
    for k, v in kw.items():
        key = k.replace("_", " ")
        if key in bsdf.inputs: bsdf.inputs[key].default_value = v

def ramp(nodes, stops):
    r = nodes.new("ShaderNodeValToRGB"); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(0.5)
    for el, (pos, col) in zip(e, stops): el.position = pos; el.color = (*col, 1)
    return r

# water: colour slides from the warm Gulf to a cold grey-blue with the value "cold"
water, N_, L_, B_ = material("water")
COLD = N_.new("ShaderNodeValue"); COLD.outputs[0].default_value = 0.0
mixc = N_.new("ShaderNodeMix"); mixc.data_type = "RGBA"
mixc.inputs[6].default_value = (0.010, 0.300, 0.330, 1)   # warm: clear turquoise
mixc.inputs[7].default_value = (0.012, 0.060, 0.115, 1)   # cold: slate blue
L_.new(COLD.outputs[0], mixc.inputs[0]); L_.new(mixc.outputs[2], B_.inputs["Base Color"])
setin(B_, Roughness=0.07, Metallic=0.0, IOR=1.33, Specular_IOR_Level=0.9)
# small ripples as a bump, so the surface catches the light between the big waves
tc = N_.new("ShaderNodeTexCoord"); mp = N_.new("ShaderNodeMapping"); nz = N_.new("ShaderNodeTexNoise"); bp = N_.new("ShaderNodeBump")
RIPPLE = mp.inputs["Location"]
nz.inputs["Scale"].default_value = 2.2; nz.inputs["Detail"].default_value = 6.0
bp.inputs["Strength"].default_value = 0.22; bp.inputs["Distance"].default_value = 0.25
L_.new(tc.outputs["Object"], mp.inputs["Vector"]); L_.new(mp.outputs["Vector"], nz.inputs["Vector"])
L_.new(nz.outputs["Fac"] if "Fac" in nz.outputs else nz.outputs[0], bp.inputs["Height"]); L_.new(bp.outputs["Normal"], B_.inputs["Normal"])

sand, N_, L_, B_ = material("sand")
tc = N_.new("ShaderNodeTexCoord"); nz = N_.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 0.6; nz.inputs["Detail"].default_value = 8.0
rp = ramp(N_, [(0.3, (0.60, 0.46, 0.29)), (0.7, (0.80, 0.66, 0.45))])
bp = N_.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = 0.35
nz2 = N_.new("ShaderNodeTexNoise"); nz2.inputs["Scale"].default_value = 40.0
L_.new(tc.outputs["Object"], nz.inputs["Vector"]); L_.new(nz.outputs[0], rp.inputs["Fac"]); L_.new(rp.outputs["Color"], B_.inputs["Base Color"])
L_.new(tc.outputs["Object"], nz2.inputs["Vector"]); L_.new(nz2.outputs[0], bp.inputs["Height"]); L_.new(bp.outputs["Normal"], B_.inputs["Normal"])
setin(B_, Roughness=0.92)

shell, N_, L_, B_ = material("shell")
tc = N_.new("ShaderNodeTexCoord"); vo = N_.new("ShaderNodeTexVoronoi"); vo.feature = "DISTANCE_TO_EDGE"; vo.inputs["Scale"].default_value = 5.5
rp = ramp(N_, [(0.0, (0.020, 0.015, 0.010)), (0.06, (0.20, 0.125, 0.045)), (1.0, (0.115, 0.105, 0.045))])
L_.new(tc.outputs["Object"], vo.inputs["Vector"]); L_.new(vo.outputs["Distance"], rp.inputs["Fac"]); L_.new(rp.outputs["Color"], B_.inputs["Base Color"])
setin(B_, Roughness=0.62, Coat_Weight=0.0, Specular_IOR_Level=0.22)

skin, N_, L_, B_ = material("skin")
tc = N_.new("ShaderNodeTexCoord"); vo = N_.new("ShaderNodeTexVoronoi"); vo.feature = "DISTANCE_TO_EDGE"; vo.inputs["Scale"].default_value = 26.0
rp = ramp(N_, [(0.0, (0.40, 0.42, 0.31)), (0.05, (0.060, 0.080, 0.060)), (1.0, (0.085, 0.105, 0.075))])
L_.new(tc.outputs["Object"], vo.inputs["Vector"]); L_.new(vo.outputs["Distance"], rp.inputs["Fac"]); L_.new(rp.outputs["Color"], B_.inputs["Base Color"])
setin(B_, Roughness=0.6, Specular_IOR_Level=0.3)

belly, N_, L_, B_ = material("belly"); setin(B_, Base_Color=(0.78, 0.72, 0.50, 1), Roughness=0.5)
eye, N_, L_, B_ = material("eye"); setin(B_, Base_Color=(0.005, 0.005, 0.005, 1), Roughness=0.1)


# ---------------------------------------------------------------- geometry
def smooth(o):
    for p in o.data.polygons: p.use_smooth = True
    return o

def ball(name, at, scale, mat, parent=None, rot=(0, 0, 0), seg=40):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=seg, ring_count=seg // 2, location=at, rotation=rot)
    o = bpy.context.object; o.name = name; o.scale = scale; o.data.materials.append(mat); smooth(o)
    if parent: o.parent = parent
    return o

def empty(name, at=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None); sc.collection.objects.link(e); e.location = at
    if parent: e.parent = parent
    return e

# the sea: a grid moved by Blender's ocean simulation, and a flat sheet far out to the horizon
bpy.ops.mesh.primitive_grid_add(x_subdivisions=420, y_subdivisions=420, size=420, location=(0, -150, 0))
sea = smooth(bpy.context.object); sea.name = "sea"; sea.data.materials.append(water)
oc = sea.modifiers.new("ocean", "OCEAN"); oc.geometry_mode = "DISPLACE"
oc.resolution = 15
try: oc.viewport_resolution = 15
except Exception: pass
oc.spatial_size = 90; oc.depth = 60; oc.wind_velocity = 9; oc.wave_alignment = 0.4; oc.wave_direction = math.radians(110); oc.choppiness = 0.8
bpy.ops.mesh.primitive_plane_add(size=9000, location=(0, -150, -1.2))
far = bpy.context.object; far.name = "far"; far.data.materials.append(water)

# the shore: sand that rises out of the water at y = 40 and runs along x
bpy.ops.mesh.primitive_grid_add(x_subdivisions=520, y_subdivisions=220, size=1, location=(0, 0, 0))
beach = smooth(bpy.context.object); beach.name = "beach"; beach.data.materials.append(sand)
SHORE = 40.0
def sand_z(x, y):
    d = y - SHORE
    rise = (0.2 * d if d < 0 else 0.16 * d if d < 5 else 0.8 + 1.2 * (1 - math.exp(-(d - 5) / 30.0))) / 0.6
    dunes = 0.9 * ease((d - 35) / 60) * (math.sin(x * 0.045 + 1.3) * 0.5 + math.sin(x * 0.11 + y * 0.05) * 0.3 + 0.8)
    return rise * 0.6 + dunes + 0.05 * math.sin(x * 0.7) * math.sin(y * 0.9) * (1 if d > 2 else 0)
for v in beach.data.vertices:
    x = math.copysign(abs(v.co.x * 2) ** 1.8, v.co.x) * 1800; y = SHORE - 25 + ((v.co.y + 0.5) ** 2.6) * 4000
    v.co = (x, y, sand_z(x, y))
beach.data.update()

# the turtle: forward is +Y, about 1.1 m long
T = empty("turtle")
ball("carapace", (0, 0, 0.035), (0.38, 0.50, 0.165), shell, T)
ball("plastron", (0, 0, -0.035), (0.345, 0.46, 0.085), belly, T)
ball("neck", (0, 0.50, 0.01), (0.075, 0.13, 0.062), skin, T)
HEAD = empty("headp", (0, 0.56, 0.015), T)
ball("head", (0, 0.07, 0.01), (0.082, 0.118, 0.078), skin, HEAD)
for s in (-1, 1): ball("eye", (s * 0.062, 0.105, 0.03), (0.017, 0.02, 0.019), eye, HEAD, seg=16)
ball("tail", (0, -0.52, -0.01), (0.03, 0.08, 0.022), skin, T)
FL = []   # (pivot, side) of the two front flippers
for s in (-1, 1):
    p = empty("shoulder", (s * 0.27, 0.30, -0.005), T); p.rotation_euler = (0, 0, s * math.radians(-18))
    ball("flipper", (s * 0.30, -0.035, 0), (0.33, 0.092, 0.018), skin, p)
    ball("fliptip", (s * 0.56, -0.10, 0), (0.12, 0.06, 0.014), skin, p, rot=(0, 0, s * math.radians(-28)))
    FL.append((p, s))
RE = []
for s in (-1, 1):
    p = empty("hip", (s * 0.21, -0.40, -0.01), T); p.rotation_euler = (0, 0, s * math.radians(-50))
    ball("rear", (s * 0.13, 0, 0), (0.15, 0.07, 0.016), skin, p)
    RE.append((p, s))

# light and sky
sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); sc.collection.objects.link(sun)
sun.data.angle = math.radians(1.5)
world = bpy.data.worlds.new("sky"); sc.world = world; world.use_nodes = True
wn, wl = world.node_tree.nodes, world.node_tree.links
bg = wn["Background"]; tc = wn.new("ShaderNodeTexCoord"); sp = wn.new("ShaderNodeSeparateXYZ"); mr = wn.new("ShaderNodeMapRange")
mr.inputs["From Min"].default_value = -0.02; mr.inputs["From Max"].default_value = 0.75
warm = ramp(wn, [(0.0, (0.86, 0.80, 0.70)), (0.18, (0.50, 0.70, 0.88)), (1.0, (0.10, 0.30, 0.66))])
cold = ramp(wn, [(0.0, (0.52, 0.56, 0.60)), (0.25, (0.33, 0.39, 0.47)), (1.0, (0.13, 0.17, 0.25))])
wmix = wn.new("ShaderNodeMix"); wmix.data_type = "RGBA"; WCOLD = wn.new("ShaderNodeValue")
wl.new(tc.outputs["Generated"], sp.inputs[0]); wl.new(sp.outputs["Z"], mr.inputs["Value"])
wl.new(mr.outputs[0], warm.inputs["Fac"]); wl.new(mr.outputs[0], cold.inputs["Fac"])
wl.new(WCOLD.outputs[0], wmix.inputs[0]); wl.new(warm.outputs["Color"], wmix.inputs[6]); wl.new(cold.outputs["Color"], wmix.inputs[7])
wl.new(wmix.outputs[2], bg.inputs["Color"])

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.clip_end = 6000; cam.data.sensor_width = 36
aim = empty("aim"); tr = cam.constraints.new("TRACK_TO"); tr.target = aim; tr.track_axis = "TRACK_NEGATIVE_Z"; tr.up_axis = "UP_Y"


# ---------------------------------------------------------------- per-frame state
def weather(c):
    """c = 0 warm and calm, 1 cold and windy."""
    COLD.outputs[0].default_value = c; WCOLD.outputs[0].default_value = c
    bg.inputs["Strength"].default_value = lerp(1.15, 0.75, c)
    sun.data.energy = lerp(4.6, 1.5, c); sun.data.color = mix3((1.0, 0.93, 0.80), (0.80, 0.87, 1.0), c)
    sun.rotation_euler = (math.radians(lerp(58, 66, c)), 0, math.radians(lerp(-140, -150, c)))
    oc.wave_scale = lerp(0.30, 1.05, c); oc.choppiness = lerp(0.5, 1.1, c)

def swim(t, amp, hz=0.55):
    """Front flippers beat, rear ones steer; amp in degrees."""
    ph = 2 * math.pi * hz * t
    for p, s in FL:
        p.rotation_euler = (0, s * math.radians(-0.33 * amp * math.sin(ph) + 3), s * math.radians(-22 + 0.8 * amp * math.cos(ph)))
    for p, s in RE:
        p.rotation_euler = (0, s * math.radians(0.25 * amp * math.sin(ph + 1.2)), s * math.radians(-50))
    HEAD.rotation_euler = (math.radians(-6 + 0.12 * amp * math.sin(ph * 0.5)), 0, 0)

def frame_state(f):
    t = (f - 1) / FPS; u = (f - 1) / max(1, N - 1)
    oc.time = 4.0 + t * 0.85
    RIPPLE.default_value = (t * 0.25, t * 0.12, t * 0.2)
    cam.data.lens = 40
    if SHOT == "sea":          # high over the warm Gulf, the shore far ahead, one turtle heading out
        weather(0.0)
        T.location = (3.0 - 0.45 * t, -8 - 0.5 * t, -0.055 + 0.02 * math.sin(t * 1.3)); T.rotation_euler = (0, 0, math.radians(140)); swim(t, 34)
        cam.location = (lerp(-9, -3.5, ease(u)), lerp(-62, -24, ease(u)), lerp(17, 4.2, ease(u))); cam.data.lens = 30
        aim.location = (lerp(0, 0.6, u), lerp(14, -11.5, ease(u)), lerp(1.0, 0.0, u))
    elif SHOT == "swim":       # close on the turtle, warm water
        weather(0.0)
        x = -1.2 + 0.5 * t
        T.location = (x, -20, -0.05 + 0.02 * math.sin(t * 1.5)); T.rotation_euler = (math.radians(2 * math.sin(t * 1.1)), math.radians(3 * math.sin(t * 0.8)), math.radians(-90)); swim(t, 36)
        cam.location = (x + lerp(2.5, 2.0, u), -20 - lerp(2.7, 2.3, u), lerp(1.35, 1.1, u)); cam.data.lens = 48
        aim.location = (x + 0.1, -20, 0.03)
    elif SHOT == "cool":       # the same sea turning cold and rough; the turtle slows
        c = ease((u - 0.08) / 0.8); weather(c)
        x = -0.5 + 0.5 * t * (1 - 0.8 * c)
        T.location = (x, -20, -0.05 + lerp(0.02, 0.05, c) * math.sin(t * 1.4)); T.rotation_euler = (math.radians(lerp(2, 7, c) * math.sin(t * 1.0)), math.radians(lerp(3, 9, c) * math.sin(t * 0.75)), math.radians(-90)); swim(t, lerp(34, 6, c), lerp(0.55, 0.3, c))
        cam.location = (x + lerp(2.6, 4.4, u), -20 - lerp(3.6, 5.6, u), lerp(1.3, 2.3, u)); cam.data.lens = 34
        aim.location = (x - 0.2, -20, 0.05)
    elif SHOT == "float":      # too weak to swim: it floats, and drifts toward the shore
        weather(1.0)
        y = 22 + 0.55 * t
        T.location = (0.3 * math.sin(t * 0.3), y, -0.035 + 0.05 * math.sin(t * 1.2)); T.rotation_euler = (math.radians(8 * math.sin(t * 0.9)), math.radians(11 * math.sin(t * 0.7 + 1)), math.radians(lerp(-18, 14, u))); swim(t, 2.5, 0.2)
        cam.location = (lerp(-2.6, -3.3, u), y - lerp(2.4, 3.1, u), lerp(1.0, 1.3, u)); cam.data.lens = 36
        aim.location = (0.15, y + 0.4, 0.1)
    elif SHOT == "beach":      # stranded at the water's edge; pull back along the empty shore
        weather(1.0)
        ty = SHORE + 4.5
        T.location = (0, ty, sand_z(0, ty) + 0.075); T.rotation_euler = (math.radians(3.5), math.radians(-4), math.radians(22)); swim(0, 0)
        e = ease(u)
        cam.location = (lerp(2.1, -44, e), lerp(ty + 2.7, ty + 7, e), lerp(sand_z(2.1, ty + 2.7) + 0.42, 10.5, e)); cam.data.lens = lerp(38, 30, e)
        aim.location = (lerp(0.0, 26, e), lerp(ty - 0.1, ty - 3, e), 0.15)

for f in FRAMES:
    sc.frame_set(f)
    frame_state(f)
    if SHOT != "beach":       # the turtle rides the simulated surface: mean wave height around it
        bpy.context.view_layer.update()
        me = sea.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
        co = np.empty(len(me.vertices) * 3, dtype=np.float32); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
        wx, wy = T.location.x - sea.location.x, T.location.y - sea.location.y
        near = (np.abs(co[:, 0] - wx) < 0.9) & (np.abs(co[:, 1] - wy) < 0.9)
        if near.any():
            h = float(co[near, 2].mean()); T.location.z += h; aim.location.z += h; cam.location.z += 0.6 * h
    sc.render.filepath = os.path.join(OUT, f"f_{f:04d}.jpg")
    bpy.ops.render.render(write_still=True)
print("rendered", SHOT, len(list(FRAMES)))

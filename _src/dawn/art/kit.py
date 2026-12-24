# 두 번째 새벽 그림 도구: 블렌더(bpy)로 장난감 같은 입체 그림을 만든다
import bpy, math, os, sys
from mathutils import Vector
R = math.radians
FINE = [1.0]  # 가까이서 보는 사람은 더 곱게
LOW = [False]  # 게임 안에서 움직이는 모형은 가볍게
def part(o, name): o["part"] = name; return o
def reset(w, h, samples=64, clear=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.samples = samples; s.cycles.use_denoising = True
    s.cycles.max_bounces = 5; s.render.resolution_x = w; s.render.resolution_y = h; s.render.film_transparent = clear
    s.view_settings.view_transform = "Khronos PBR Neutral"; s.view_settings.exposure = .28
    s.world = bpy.data.worlds.new("w"); s.world.use_nodes = True; MATS.clear(); return s
MATS = {}
def lin(h):
    h = h.lstrip("#"); h = "".join(x * 2 for x in h) if len(h) == 3 else h; c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]
def mat(col, rough=.45, glow=0, sss=0, metal=0, coat=0):
    k = (col, rough, glow, sss, metal, coat)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new(col); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; I = b.inputs
    I["Base Color"].default_value = lin(col); I["Roughness"].default_value = rough; I["Metallic"].default_value = metal; I["Coat Weight"].default_value = coat
    if sss: I["Subsurface Weight"].default_value = sss; I["Subsurface Scale"].default_value = .12; I["Subsurface Radius"].default_value = (1, .35, .2)
    if glow: I["Emission Color"].default_value = lin(col); I["Emission Strength"].default_value = glow
    m["col"] = col; m["cls"] = "leaf" if col == "#00ff00" else "tint" if col == "#0000ff" else "glow" if glow else "gloss" if (rough < .36 or coat or metal) else "clay"; MATS[k] = m; return m
def fin(o, m, par=None, smooth=True):
    o.data.materials.append(m if not isinstance(m, str) else mat(m))
    if smooth: o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
    if par: o.parent = par
    return o
def node(loc=(0, 0, 0), rot=(0, 0, 0), sc=1, par=None):
    e = bpy.data.objects.new("n", None); bpy.context.collection.objects.link(e); e.location = loc; e.rotation_euler = [R(a) for a in rot]; e.scale = (sc,) * 3 if not hasattr(sc, "__len__") else sc
    if par: e.parent = par
    return e
def ball(loc, r, m, sc=(1, 1, 1), rot=(0, 0, 0), par=None):
    n = int(max(10, min(28, int(10 + r * 26))) * FINE[0]) if LOW[0] else 40
    bpy.ops.mesh.primitive_uv_sphere_add(segments=n, ring_count=n * 3 // 5, radius=r, location=loc, rotation=[R(a) for a in rot]); o = bpy.context.object; o.scale = sc; return fin(o, m, par)
def box(loc, size, m, bev=.05, rot=(0, 0, 0), par=None, seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=[R(a) for a in rot]); o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bev: b = o.modifiers.new("b", "BEVEL"); b.width = min(bev, min(size) * .49); b.segments = (2 if seg <= 4 else 4) if LOW[0] else seg; b.limit_method = "NONE"
    return fin(o, m, par)
def cyl(loc, r, h, m, rot=(0, 0, 0), par=None, r2=None, bev=.02, v=40):
    if LOW[0]: v = 20
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r, radius2=r if r2 is None else r2, depth=h, location=loc, rotation=[R(a) for a in rot]); o = bpy.context.object
    if bev: b = o.modifiers.new("b", "BEVEL"); b.width = bev; b.segments = 3; b.limit_method = "ANGLE"
    fin(o, m, par); return o
def ring(loc, R1, r, m, rot=(0, 0, 0), par=None, sc=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R1, minor_radius=r, major_segments=int(20 * FINE[0]) if LOW[0] else 48, minor_segments=6 if LOW[0] else 14, location=loc, rotation=[R(a) for a in rot]); o = bpy.context.object; o.scale = sc; return fin(o, m, par)
def tube(pts, r, m, par=None, r1=None):
    c = bpy.data.curves.new("c", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 1 if LOW[0] else 6; c.use_fill_caps = True; sp = c.splines.new("NURBS"); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1); sp.points[i].radius = 1 if r1 is None else 1 + (r1 / r - 1) * i / (len(pts) - 1)
    sp.use_endpoint_u = True; sp.order_u = min(4, len(pts)); sp.resolution_u = 4 if LOW[0] else 14
    o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o); c.materials.append(mat(m) if isinstance(m, str) else m)
    if par: o.parent = par
    return o
def cut(o, tool):
    tool.hide_render = True; b = o.modifiers.new("x", "BOOLEAN"); b.operation = "DIFFERENCE"; b.object = tool; b.solver = "EXACT"; return o
def cam(loc, look, lens=60, ortho=None):
    c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); c.lens = lens
    if ortho: c.type = "ORTHO"; c.ortho_scale = ortho
    bpy.context.scene.camera = o; return o
def light(kind, loc, look, power, col="#ffffff", size=2):
    l = bpy.data.lights.new("l", kind); o = bpy.data.objects.new("l", l); bpy.context.collection.objects.link(o); o.location = loc; l.energy = power; l.color = lin(col)[:3]
    if kind == "AREA": l.size = size
    if kind == "SUN": l.angle = R(size)
    o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return o
def sky(top, bot, k=1):
    t = bpy.context.scene.world.node_tree; n = t.nodes; bg = n["Background"]; bg.inputs[1].default_value = k
    g = n.new("ShaderNodeValToRGB"); g.color_ramp.elements[0].position = .42; g.color_ramp.elements[0].color = lin(bot); g.color_ramp.elements[1].position = .8; g.color_ramp.elements[1].color = lin(top)
    c = n.new("ShaderNodeTexCoord"); s = n.new("ShaderNodeSeparateXYZ"); m = n.new("ShaderNodeMath"); m.operation = "MULTIPLY_ADD"; m.inputs[1].default_value = .5; m.inputs[2].default_value = .5
    t.links.new(c.outputs["Generated"], s.inputs[0]); t.links.new(s.outputs["Z"], m.inputs[0]); t.links.new(m.outputs[0], g.inputs[0]); t.links.new(g.outputs[0], bg.inputs[0])
def catcher(z=0):
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, z)); bpy.context.object.is_shadow_catcher = True
def shoot(path):
    s = bpy.context.scene; s.render.filepath = os.path.abspath(path); s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA" if s.render.film_transparent else "RGB"; bpy.ops.render.render(write_still=True)

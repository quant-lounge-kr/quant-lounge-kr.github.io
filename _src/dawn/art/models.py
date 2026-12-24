"""게임 안에서 움직이는 3D 모형 → dawn-build/raw/*.glb (다음: pack3d.mjs)"""
from kit import *
import kit, people, town
kit.LOW[0] = True
OUT = sys.argv[1]; bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()
from mathutils.bvhtree import BVHTree
import bmesh, random
CLS = {}
def cls(n):
    if n not in CLS: CLS[n] = bpy.data.materials.new(n); CLS[n].use_nodes = True
    return CLS[n]
DIRS = []
_q = random.Random(1)
while len(DIRS) < 44:
    v = Vector((_q.gauss(0, 1), _q.gauss(0, 1), _q.gauss(0, 1))).normalized()
    if v.z > .08: DIRS.append(v)
def finer(me, step):
    """그늘이 고르게 지도록 큰 면을 잘게"""
    b = bmesh.new(); b.from_mesh(me)
    for _ in range(5):
        l = [e for e in b.edges if e.calc_length() > step]
        if not l: break
        bmesh.ops.subdivide_edges(b, edges=l, cuts=1, use_grid_fill=True)
    b.to_mesh(me); b.free()
def bake(root, name, far=.9, floor=True, step=0, power=1.0, skip=0):
    """부품(part)마다 한 덩어리로 합치고, 색과 구석 그늘을 꼭짓점에 굽는다"""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); bag = {root: []}; kill = []
    def walk(o, g):
        for c in list(o.children):
            q = c if "part" in c else g
            if q not in bag: bag[q] = []
            if c.type in ("MESH", "CURVE") and not c.hide_render: bag[q].append(c)
            kill.append(c); walk(c, q)
    walk(root, root); parts = []; V = []; F = []
    for g, l in bag.items():
        for o in l:
            me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg); M = g.matrix_world.inverted() @ o.matrix_world; me.transform(M)
            if M.determinant() < 0: me.flip_normals()
            if step: finer(me, step)
            parts.append((g, me))
            if g.get("part") in ("talk", "snow") or skip and max(max(v.co[k] for v in me.vertices) - min(v.co[k] for v in me.vertices) for k in range(3)) < skip: continue  # 볼터치처럼 작은 것은 그늘을 만들지 않는다
            n = len(V); W = g.matrix_world; V += [W @ v.co for v in me.vertices]; F += [[n + i for i in p.vertices] for p in me.polygons]
    if floor: n = len(V); V += [Vector(v) for v in ((-30, -30, -.004), (30, -30, -.004), (30, 30, -.004), (-30, 30, -.004))]; F.append([n, n + 1, n + 2, n + 3])
    tree = BVHTree.FromPolygons(V, F) if F else None; got = {g: [] for g in bag}; dark = Vector((.36, .27, .5))
    for g, me in parts:
        W = g.matrix_world; N = W.to_3x3().inverted().transposed(); ao = []
        for v in me.vertices:
            p = W @ v.co; n = (N @ v.normal).normalized(); q = n.to_track_quat("Z", "Y"); s = 0; o = p + n * .012
            for d in DIRS:
                h = tree.ray_cast(o, q @ d, far)
                if h[0] is not None: s += d.z * (1 - (h[3] / far) ** 1.5)
            ao.append(max(0, 1 - s / sum(d.z for d in DIRS) * 1.05 * power))
        ca = me.color_attributes.new("Col", "FLOAT_COLOR", "CORNER"); ms = list(me.materials); data = [0.0] * (len(me.loops) * 4); idx = []
        order = []
        for p in me.polygons:
            m = ms[min(p.material_index, len(ms) - 1)]; c = m["cls"]; col = (1, 1, 1) if c in ("leaf", "tint") else lin(m["col"])[:3]
            if c not in order: order.append(c)
            idx.append(order.index(c))
            for li in p.loop_indices:
                a = 1 if c == "glow" else ao[me.loops[li].vertex_index]; data[li * 4:li * 4 + 4] = [col[k] * (dark[k] + (1 - dark[k]) * a) for k in range(3)] + [1]
        ca.data.foreach_set("color", data); me.materials.clear(); [me.materials.append(cls(c)) for c in order]; me.polygons.foreach_set("material_index", idx); me.color_attributes.active_color = ca
        x = bpy.data.objects.new("t", me); bpy.context.collection.objects.link(x); got[g].append(x)
    names = {}
    for g, objs in got.items():
        nm = name if g is root else f"{name}__{g['part']}"
        if objs:
            with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs, selected_objects=objs): bpy.ops.object.join()
            objs[0].name = "geo"
        e = bpy.data.objects.new(nm, None); bpy.context.collection.objects.link(e); names[g] = e  # 관절은 빈 축, 모양은 그 밑에 (압축이 축을 건드리지 않게)
        if objs: objs[0].parent = e
    for g, r in names.items():
        if g is root: r.matrix_world = root.matrix_world
        else:
            a = g.parent
            while a not in names: a = a.parent
            r.parent = names[a]; r.matrix_local = a.matrix_world.inverted() @ g.matrix_world
    for o in kill: bpy.data.objects.remove(o)
    bpy.data.objects.remove(root)
def new(name, f, **k): r = node(); f(r); bake(r, name, **k)
def export(file):
    bpy.ops.export_scene.gltf(filepath=f"{OUT}/{file}.glb", export_format="GLB", export_yup=True, export_apply=False, export_animations=False, export_extras=False, export_vertex_color="ACTIVE", use_visible=False)
    bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete()
# 사람
for w, a in people.WHO.items():
    a = {**a, "arm": "down"}; kit.FINE[0] = 1.25
    if a.get("mouth") == "open": a["mouth"] = "smile"  # 말할 때는 talk 입이 열린다
    new(w, lambda r: people.person(r, **a), far=.45, floor=False, power=.75, skip=.17)
kit.FINE[0] = 1.25
new("dog", people.dog, far=.4, floor=False); export("people"); kit.FINE[0] = 1.0
# 차·집·동네
for k in ("bike", "van", "truck", "cold", "ev"): new("ride_" + k, lambda r: town.ride(k, r))
for k in ("semi", "room", "villa", "newtown", "gangnam", "shop", "depot"): new("house_" + k, lambda r: (town.house(k, r), town.snow(k, r)), step=.6)
new("parcel", lambda r: people.parcel((0, 0, 0), .5, r)); new("tree", lambda r: town.tree(0, 0, 1, "#00ff00", r), far=.6); new("lamp", lambda r: town.lamp(0, 0, r)); new("post", lambda r: box((0, 0, .32), (.3, .24, .62), mat("#ff6b4a", .4), .08, par=r))
def city(r):
    q = town.random.Random(5); c = [mat(x, .9) for x in ("#a99ad6", "#b8a6de", "#c4aede", "#9c92d0")]
    for i in range(34):
        x = -17 + i * 1.0 + q.uniform(-.2, .2); h = q.uniform(1.8, 5.2); y = q.uniform(0, 5); box((x, y, h / 2), (q.uniform(.8, 1.15), .9, h), q.choice(c), 0, par=r); q.random() < .4 and box((x, y, h + .12), (.4, .4, .24), c[3], 0, par=r)
        for _ in range(int(h * 1.7)): box((x + q.uniform(-.28, .28), y - .47, q.uniform(.6, h - .25)), (.11, .02, .14), mat("#ffe3a0", .4, glow=1.5), 0, par=r)
new("city", city, step=1.2); export("town")
# 할 일마다 다른 장소
WOOD = mat("#d99a5c", .7); WOOD2 = mat("#b9764a", .7)
def framed(r, x, z, c, w=.5, h=.4): box((x, 1.67, z), (w, .06, h), WOOD2, .02, par=r); box((x, 1.635, z), (w - .1, .03, h - .1), c, 0, par=r)
def plant(r, x, y, s=1):
    n = node((x, y, 0), sc=s, par=r); cyl((0, 0, .17), .15, .34, "#fff1dc", par=n, r2=.2); cyl((0, 0, .335), .17, .02, "#6b4a3e", par=n)
    for i in range(7): a = i * .9; ball((math.cos(a) * .16, math.sin(a) * .16, .62 + (i % 3) * .1), .15, mat("#3f9f63" if i % 2 else "#58b974", .8), (.42, .42, 1.5), (math.sin(a) * -32, math.cos(a) * 32, 0), par=n)
def curtain(r, x, z, c):
    for s in (-1, 1):
        for i in range(4): cyl((x + s * (.52 + i * .09), 1.6, z), .055, 1.45, mat(c, .9), par=r)
    cyl((x, 1.6, z + .74), .03, 2.0, WOOD2, (0, 90, 0), r)
def room(r, wall, floor, rug=None):
    box((0, -2.1, -.1), (10.6, 7.8, .2), mat(floor, .8), 0, par=r); box((0, 1.78, 3.4), (10.6, .14, 7), mat(wall, .9), 0, par=r); box((0, 1.7, .1), (10.6, .06, .2), "#fff8ee", 0, par=r)
    if rug: cyl((0, -.2, .02), 1.75, .04, mat(rug, .95), par=r)
def window(r, x, z, night=True):
    box((x, 1.68, z), (1.3, .08, 1.2), "#fff8ee", .03, par=r); box((x, 1.65, z), (1.12, .08, 1.02), mat("#3b3f94" if night else "#8fd0f5", .4, glow=.6), .02, par=r); box((x, 1.6, z), (.05, .05, 1.02), "#fff8ee", 0, par=r)
    ball((x + .28, 1.6, z + .22), .15, mat("#ffe9a8", .4, glow=1.6), (1, .3, 1), par=r)
def study(r):
    room(r, "#7d8fe0", "#c98f5e", "#f3d58c"); window(r, -1.5, 1.9); box((1.55, 1.55, 1.55), (1.3, .4, 2.9), WOOD, .04, par=r)
    q = town.random.Random(2)
    for z in (.45, 1.15, 1.85, 2.5):
        box((1.55, 1.36, z - .1), (1.18, .1, .06), WOOD2, .01, par=r); x = 1.05
        while x < 2.0: h = q.uniform(.34, .5); box((x, 1.34, z - .07 + h / 2), (.1, .2, h), q.choice(["#ff6b4a", "#ffc94d", "#35b48a", "#4b82e8", "#fff1dc", "#e2558a"]), .01, par=r); x += .125
    box((0, -.55, .78), (2.3, .95, .1), WOOD, .04, par=r)
    for x in (-1.02, 1.02): box((x, -.55, .38), (.12, .8, .76), WOOD2, .03, par=r)
    curtain(r, -1.5, 1.9, "#ffc94d"); framed(r, 0, 2.55, "#ffd9c4"); framed(r, .55, 2.7, "#b8e6d0", .36, .36); plant(r, -2.65, 1.1, 1.15); box((3.0, 1.62, 2.2), (.8, .05, 1.0), "#fff8ee", .01, par=r); [box((2.72 + (k % 4) * .18, 1.585, 2.5 - k // 4 * .2), (.12, .02, .12), "#ff8a6b" if k == 9 else "#d9d2f0", 0, par=r) for k in range(16)]
    cyl((.45, -.8, .9), .075, .15, mat("#ffffff", .3), par=r); cyl((.45, -.8, .975), .06, .01, "#8a5230", par=r); [tube([(-.55 + k * .04, -.82, .86), (-.42 + k * .04, -.72, .86)], .012, c, r) for k, c in enumerate(("#ff6b4a", "#4b82e8", "#2a2350"))]
    b = part(node((0, -.62, .85), par=r), "book"); box((-.21, 0, .02), (.42, .52, .05), "#fffaf0", .02, (0, 7, 0), par=b); box((.21, 0, .02), (.42, .52, .05), "#fffaf0", .02, (0, -7, 0), par=b); box((0, 0, -.005), (.88, .56, .03), "#ff6b4a", .01, par=b)
    for i, c in enumerate(("#35b48a", "#ffc94d", "#4b82e8")): box((-.85, -.55, .88 + i * .1), (.44, .34, .09), c, .02, (0, 0, i * 9), par=r)
    cyl((.88, -.4, .86), .14, .05, "#2a2350", par=r); tube([(.88, -.4, .88), (1.0, -.38, 1.2), (.72, -.5, 1.5)], .03, "#2a2350", r); cyl((.68, -.52, 1.45), .19, .2, mat("#ffc94d", .4), (0, -24, 0), par=r, r2=.08); ball((.65, -.52, 1.37), .1, mat("#fff0b0", .3, glow=5), par=r)
def gym(r):
    room(r, "#4fbf97", "#e8c9a0"); box((0, -.3, .03), (2.9, 1.5, .07), mat("#ff7d5c", .9), .03, par=r); box((1.35, 1.66, 1.9), (1.7, .06, 1.7), mat("#d7efff", .1), .03, par=r); box((1.35, 1.7, 1.9), (1.85, .05, 1.85), "#fff8ee", .03, par=r)
    box((-1.6, 1.3, .55), (1.7, .4, .1), "#4a4454", .02, par=r); box((-1.6, 1.3, 1.05), (1.7, .4, .1), "#4a4454", .02, par=r)
    for x in (-2.4, -.8): box((x, 1.3, .6), (.1, .4, 1.2), "#4a4454", .02, par=r)
    for z in (.72, 1.22):
        for i in range(4): ball((-2.15 + i * .37, 1.25, z), .13, mat(["#ff6b4a", "#ffc94d", "#4b82e8", "#8a63d8"][i], .5), par=r); 
    ball((1.95, .35, .48), .48, mat("#8a63d8", .5), par=r); cyl((-2.1, -.2, .22), .11, .42, mat("#6fd0f0", .2), par=r); cyl((-2.1, -.2, .47), .06, .1, "#ffffff", par=r)
    framed(r, -1.6, 2.5, "#ffc94d", .9, .7); plant(r, 2.75, 1.2, 1.2); box((-.05, 1.6, 2.65), (1.1, .05, .5), "#2a2350", .02, par=r); [box((-.4 + i * .23, 1.565, 2.65), (.14, .02, .3 - (i % 2) * .1), mat("#ffc94d", .4, glow=1), .01, par=r) for i in range(4)]
    cyl((-3.1, .3, .35), .3, .7, mat("#ff6b4a", .6), par=r); cyl((-3.1, .3, 1.5), .3, 1.5, mat("#d8452a", .5), par=r); cyl((-3.1, .3, 2.6), .02, .8, "#c7c0cc", par=r); tube([(1.0, -.75, .1), (1.3, -.9, .1), (1.6, -.7, .1), (1.4, -.5, .1)], .025, "#4b82e8", r)
def dumbbell(r):
    cyl((0, 0, 0), .035, .5, "#c7c0cc", (0, 90, 0), r)
    for s in (-1, 1): cyl((s * .2, 0, 0), .16, .1, "#2a2350", (0, 90, 0), r); cyl((s * .28, 0, 0), .115, .07, "#ff6b4a", (0, 90, 0), r)
def tent(r):  # 포장마차
    box((0, -1, -.1), (10.6, 10, .2), mat("#6d668f", .9), 0, par=r); box((0, 1.55, 1.25), (4.9, .08, 2.5), mat("#ff8a5c", .8), .02, par=r)
    for i in range(7): box((-2.1 + i * .7, 1.5, 1.25), (.35, .06, 2.5), mat("#fff1dc", .8), .01, par=r)
    for i in range(8): box((-2.28 + i * .65, .55, 2.72), (.65, 2.3, .1), mat("#ff6b4a" if i % 2 else "#fff1dc", .8), .03, (10, 0, 0), par=r); ball((-2.28 + i * .65, -.62, 2.5), .2, mat("#ff6b4a" if i % 2 else "#fff1dc", .8), (1.6, .3, 1), par=r)
    for x in (-2.35, 2.35): cyl((x, -.5, 1.25), .05, 2.5, "#e4deea", par=r)
    for x in (-1.3, 0, 1.3): tube([(x, .2, 2.6), (x, .2, 2.35)], .015, "#2a2350", r); ball((x, .2, 2.24), .14, mat("#ffe08a", .3, glow=5), par=r)
    cyl((0, -.45, .72), .8, .08, mat("#ff5a48", .4), par=r); cyl((0, -.45, .36), .09, .7, "#e4deea", par=r); cyl((0, -.45, .04), .45, .06, "#e4deea", par=r)
    cyl((0, -.35, .84), .27, .16, "#e8dfe8", par=r, r2=.33); cyl((0, -.35, .925), .29, .02, mat("#f07a35", .4), par=r); [ball((-.12 + i * .12, -.4 + (i % 2) * .1, .945), .06, "#ffe9c0", par=r) for i in range(3)]
    for x, c in ((-1.95, "#4fae5a"), (-1.75, "#4fae5a"), (-1.55, "#c98a4a")): cyl((x, 1.1, 1.02), .07, .3, mat(c, .2), par=r); cyl((x, 1.1, 1.24), .03, .14, mat(c, .2), par=r)
    box((-1.7, 1.15, .43), (1.0, .5, .86), WOOD, .03, par=r); box((1.75, 1.15, .43), (1.0, .5, .86), WOOD, .03, par=r); cyl((1.75, 1.1, .95), .3, .2, "#c7c0cc", par=r); [tube([(1.6 + i * .1, 1.1, .95), (1.6 + i * .1, 1.05, 1.35)], .012, WOOD2, r) for i in range(4)]; [ball((1.6 + (i % 4) * .1, 1.06, 1.16 + i // 4 * .1), .055, "#f0a04a", par=r) for i in range(8)]
    for x, y in ((-.42, -.7), (.42, -.7)): cyl((x, y, .8), .05, .1, mat("#d9f2e0", .1), par=r)
    cyl((.25, -.15, .9), .055, .26, mat("#4fae5a", .2), par=r); cyl((.25, -.15, 1.07), .025, .1, mat("#4fae5a", .2), par=r); box((2.9, .6, .6), (.75, .6, 1.2), mat("#ffc94d", .5, glow=.6), .05, par=r); box((2.9, .28, .6), (.6, .03, 1.0), "#d8452a", .02, par=r)
def cup(r): cyl((0, 0, 0), .075, .16, mat("#fff8ea", .4), par=r, r2=.1); ring((0, 0, .0), .09, .012, "#ff6b4a", par=r); cyl((0, 0, .078), .083, .012, "#8a5230", par=r, bev=0); ring((.12, 0, 0), .045, .014, "#fff8ea", (90, 0, 0), r)
def dinner(r):
    room(r, "#f6c98a", "#c98f5e", "#ff9d86"); window(r, 1.6, 1.95, False); box((-1.65, 1.5, .55), (1.6, .45, 1.1), WOOD, .04, par=r); [box((-2.05 + i * .8, 1.26, .55), (.7, .04, .9), WOOD2, .03, par=r) for i in range(2)]
    box((-1.65, 1.5, 1.5), (1.0, .3, .72), "#3a3350", .06, par=r); box((-1.65, 1.33, 1.52), (.84, .03, .56), mat("#9fe0f5", .3, glow=.9), .03, par=r)
    box((.1, 1.66, 2.2), (.8, .05, .6), WOOD2, .02, par=r); box((.1, 1.63, 2.2), (.68, .05, .48), "#fff1dc", .01, par=r); [ball((-.1 + i * .2, 1.6, 2.15), .08, "#ffd2b0", par=r) for i in range(3)]
    cyl((0, -.6, .5), 1.0, .09, WOOD, par=r); cyl((0, -.6, .25), .5, .45, WOOD2, par=r)
    cyl((0, -.6, .63), .25, .18, "#4a4454", par=r, r2=.3); cyl((0, -.6, .725), .27, .02, mat("#e8502e", .4), par=r); [ball((.1 * math.cos(i * 2.1), -.6 + .1 * math.sin(i * 2.1), .74), .05, "#fff3d8", par=r) for i in range(3)]
    for x, y in ((-.6, -.75), (.6, -.75), (0, -1.2)): cyl((x, y, .6), .1, .1, "#ffffff", par=r, r2=.15); ball((x, y, .65), .13, "#fffdf5", (1, 1, .6), par=r)
    for x, y, c in ((-.42, -.28, "#d8452a"), (.42, -.28, "#4fae5a"), (.42, -1.05, "#ffc94d")): cyl((x, y, .57), .13, .04, "#ffffff", par=r); ball((x, y, .6), .1, c, (1, 1, .5), par=r)
    curtain(r, 1.6, 1.95, "#fff1dc"); plant(r, 2.85, .9, 1.2); box((-3.0, 1.2, 1.1), (.9, .8, 2.2), "#fff8ee", .06, par=r); box((-3.0, .78, 1.45), (.8, .04, 1.3), "#ffffff", .03, par=r); box((-2.7, .74, 1.4), (.05, .05, .5), "#c7c0cc", .02, par=r); [box((-3.2 + i * .2, .75, 1.75 - i % 2 * .2), (.13, .02, .13), c, .01, par=r) for i, c in enumerate(("#ff8a6b", "#ffc94d", "#6fd0f0"))]
    cyl((0, 1.0, 3.5), .02, 1.4, "#2a2350", par=r); cyl((0, 1.0, 2.86), .42, .28, mat("#ffd98a", .5, glow=1.2), par=r, r2=.16); box((-1.65, 1.35, 1.98), (.34, .1, .24), WOOD2, .02, par=r)
def bedroom(r):
    room(r, "#5a5cb8", "#9a7bc0", "#c9b8f0"); window(r, 1.4, 1.95)
    box((-.15, .1, .3), (3.0, 1.7, .4), WOOD, .08, par=r); box((-.15, .1, .56), (2.9, 1.6, .3), "#fffaf0", .13, par=r); box((-1.72, .1, .72), (.18, 1.8, 1.3), WOOD2, .08, par=r); box((-1.2, .1, .78), (.62, 1.1, .24), "#ffffff", .11, par=r)
    box((1.95, 1.2, .35), (.7, .6, .7), WOOD, .05, par=r); cyl((1.95, 1.15, .95), .05, .5, "#fff1dc", par=r); cyl((1.95, 1.15, 1.2), .3, .34, mat("#ffd98a", .5, glow=1.4), par=r, r2=.18)
    curtain(r, 1.4, 1.95, "#8a7be0"); framed(r, -1.0, 2.3, "#ffc2b0"); framed(r, -.4, 2.5, "#bfe3ff", .36, .36); plant(r, -2.75, 1.1, 1.1); cyl((1.75, 1.05, .78), .1, .12, "#ff6b4a", par=r); [box((2.05 + i * .02, 1.05, .74 + i * .06), (.3, .22, .055), c, .01, par=r) for i, c in enumerate(("#4b82e8", "#ffc94d"))]
    for x in (.35, .72): ball((x, -1.15, .06), .14, "#ff9db0", (.8, 1.4, .55), par=r)
    for i in range(9): ball((-3.2 + i * .8, 1.66, 3.1 + (i % 3) * .22), .04, mat("#ffe9a8", .4, glow=1.8), par=r)
def blanket(r): box((0, 0, 0), (1.95, 1.72, .5), mat("#6f7bea", .9), .22, par=r, seg=8); box((-.86, 0, .06), (.34, 1.74, .46), "#fff1dc", .16, par=r, seg=8); [ball((-.35 + i * .5, -.4 + (i % 2) * .75, .2), .11, "#ffc94d", (1, 1, .6), par=r) for i in range(3)]
for n, f in dict(set_study=study, set_body=gym, set_people=tent, set_home=dinner, set_rest=bedroom, dumbbell=dumbbell, cup=cup, blanket=blanket).items(): new(n, f, floor=False, **(dict(step=.55, far=1.4) if n.startswith("set_") else {}))
def door(r):  # 직접 배송: 현관 한 칸 (너비 1, 높이 1.6)
    box((0, .12, .8), (1.0, .1, 1.6), mat("#6b4a3e", .9), 0, par=r); box((0, .08, .78), (.86, .06, 1.44), mat("#ffdf9a", .5, glow=.7), .0, par=r)
    for x in (-.48, .48): box((x, 0, .8), (.1, .2, 1.66), "#fff8ee", .03, par=r)
    box((0, 0, 1.62), (1.08, .22, .12), "#fff8ee", .03, par=r); box((0, -.2, .02), (.9, .34, .05), mat("#e0705a", .95), .02, par=r)
    d = part(node((-.42, -.03, 0), par=r), "leaf"); box((.42, 0, .77), (.84, .08, 1.46), "#0000ff", .04, par=d); box((.42, -.055, 1.08), (.56, .05, .5), "#0000ff", .03, par=d); box((.42, -.055, .42), (.56, .05, .5), "#0000ff", .03, par=d); ball((.72, -.09, .74), .06, mat("#ffc94d", .3), par=d); cyl((.42, -.06, 1.42 - .1), .035, .03, "#2a2350", (90, 0, 0), par=d)
def lampwall(r): box((0, .0, 1.72), (.12, .1, .1), "#2a2350", .02, par=r); ball((0, -.07, 1.7), .075, mat("#ffe08a", .3, glow=1.6), (1.5, 1, .8), par=r); box((-.62, .02, .8), (.16, .1, .26), "#fff8ee", .02, par=r); box((-.62, -.04, .86), (.1, .02, .03), "#ff6b4a", 0, par=r)
new("door", lambda r: (door(r), lampwall(r)), step=.5); export("sets")
# 동네 소품
def pole(r):
    cyl((0, 0, 2.2), .09, 4.4, "#8f8798", par=r, r2=.065); box((0, 0, 4.0), (1.0, .08, .08), "#6d6478", .01, par=r); box((0, 0, 3.65), (.7, .08, .08), "#6d6478", .01, par=r); cyl((.24, -.05, 3.25), .15, .42, "#b8b0c0", par=r); [cyl((0, -.1, .5 + i * .28), .015, .2, "#c7c0cc", (90, 0, 0), r) for i in range(6)]
    for z in (.5, .78): cyl((0, 0, z), .097, .14, "#ffc94d", par=r); cyl((0, 0, z + .14), .096, .14, "#2a2350", par=r)
    for x, z in ((-.42, 4.06), (.42, 4.06), (0, 3.7)): ball((x, 0, z), .05, "#fff8ee", par=r); tube([(x, 0, z + .03), (x + 2.1, 0, z - .38), (x + 4.25, 0, z - .5), (x + 6.4, 0, z - .38), (x + 8.5, 0, z + .03)], .014, "#4a4454", r)
def bench(r):
    [box((0, -.12 + i * .13, .42), (1.2, .1, .05), WOOD, .015, par=r) for i in range(3)]; [box((0, .24, .58 + i * .15), (1.2, .05, .1), WOOD, .015, par=r) for i in range(2)]; [box((x, .05, .2), (.07, .4, .42), "#4a4454", .02, par=r) for x in (-.48, .48)]
def vending(r):
    box((0, 0, .85), (.9, .6, 1.7), mat("#e8402e", .3, coat=.5), .05, par=r); box((-.08, -.31, 1.1), (.62, .03, .86), mat("#dff4ff", .4, glow=1.1), .02, par=r)
    for i in range(12): cyl((-.3 + i % 4 * .15, -.35, .8 + i // 4 * .28), .045, .17, ["#ff6b4a", "#4fae5a", "#4b82e8", "#ffc94d"][(i + i // 4) % 4], par=r, v=12)
    box((.34, -.31, 1.1), (.1, .03, .3), "#2a2350", .01, par=r); box((-.05, -.31, .35), (.6, .03, .2), "#2a2350", .02, par=r)
def bush(r):
    for x, y, s in ((-.45, 0, .3), (-.12, -.08, .36), (.24, .02, .33), (.55, -.03, .26)): ball((x, y, s * .7), s, "#00ff00", par=r)
def flowers(r):
    box((0, 0, .14), (1.2, .4, .28), "#b9764a", .04, par=r); box((0, 0, .27), (1.1, .32, .04), "#5a4038", 0, par=r)
    for i in range(12): x, y = -.48 + (i % 6) * .19, -.08 + i // 6 * .16; cyl((x, y, .37), .012, .2, "#4fae5a", par=r, v=8); ball((x, y, .49 + (i % 3) * .03), .075, ["#ff8fa8", "#ffd15c", "#ffffff", "#c79bff"][i % 4], (1, 1, .65), par=r)
def phone(r):
    box((0, 0, .05), (.85, .8, .1), "#8f8798", .02, par=r); box((0, 0, 2.02), (.9, .85, .2), mat("#2f9a78", .4), .05, par=r); box((0, -.43, 2.02), (.6, .02, .11), mat("#fff8ee", .4, glow=.9), 0, par=r)
    for x in (-.38, .38):
        for y in (-.35, .35): box((x, y, 1.0), (.06, .06, 1.9), "#2f9a78", .01, par=r)
    box((0, .34, 1.0), (.7, .02, 1.8), mat("#bfe8f5", .15), 0, par=r); box((0, .22, 1.2), (.34, .2, .5), "#4b82e8", .03, par=r); box((-.09, .1, 1.24), (.09, .08, .36), "#2a2350", .03, par=r)
def charger(r):
    box((0, 0, .7), (.5, .34, 1.4), mat("#f7fbff", .3, coat=.5), .08, par=r); box((0, -.17, 1.05), (.34, .03, .34), mat("#7af0c0", .4, glow=1.3), .03, par=r); tube([(.24, -.05, .9), (.5, -.2, .7), (.45, -.25, .3), (.3, -.2, .6)], .03, "#2a2350", r); box((0, 0, .06), (.7, .5, .12), "#35c08c", .03, par=r)
def stop(r):
    for x in (-.95, .95): cyl((x, .3, 1.05), .045, 2.1, "#4a4a63", par=r)
    box((0, .1, 2.13), (2.3, 1.0, .1), mat("#4b82e8", .4), .04, par=r); box((0, .32, 1.15), (1.8, .04, 1.3), mat("#cfeaf7", .15), .02, par=r); box((0, .12, .45), (1.6, .3, .07), WOOD, .02, par=r); box((-1.3, .1, 1.2), (.06, .06, 2.4), "#4a4a63", .01, par=r); cyl((-1.3, .05, 2.3), .27, .05, mat("#ffc94d", .4), (90, 0, 0), r); box((.6, .29, 1.2), (.5, .02, .8), mat("#ffd9c4", .5, glow=.6), .01, par=r)
def car(r):
    T = mat("#0000ff"); glass = mat("#8fcbe6", .1, coat=1); box((0, 0, .45), (2.0, .95, .46), T, .16, par=r, seg=8); box((-.08, 0, .83), (1.2, .84, .5), T, .18, par=r, seg=8); box((-.08, 0, .85), (1.24, .74, .32), glass, .08, par=r); box((-.32, 0, .85), (.46, .87, .3), glass, .05, par=r); box((.2, 0, .85), (.46, .87, .3), glass, .05, par=r)
    for y in (-.32, .32): ball((.99, y, .5), .09, mat("#fff6cf", .3, glow=3), (.4, 1, .8), par=r); ball((-.99, y, .5), .08, mat("#ff4a3a", .3, glow=1.5), (.4, 1, .8), par=r)
    box((1.0, 0, .32), (.05, .8, .1), "#4a4454", .02, par=r); box((-1.0, 0, .32), (.05, .8, .1), "#4a4454", .02, par=r); box((1.01, 0, .36), (.03, .3, .08), "#ffffff", 0, par=r)
    for x in (-.62, .62): town.wheel(x, -.4, .23, r, .17); town.wheel(x, .4, .23, r, .17)
def bus(r):
    c = mat("#3f9a5f", .35, coat=.5); box((0, 0, .95), (3.6, 1.1, 1.5), c, .16, par=r, seg=8); box((0, 0, .5), (3.63, 1.13, .3), "#fff8ee", .04, par=r); [box((-1.45 + i * .58, 0, 1.2), (.5, 1.13, .5), mat("#a8dcf0", .15, coat=.8), .05, par=r) for i in range(5)]; box((1.66, 0, 1.15), (.32, .95, .75), mat("#a8dcf0", .15), .08, par=r); box((1.8, 0, 1.6), (.04, .7, .16), mat("#ffd15c", .4, glow=1.6), 0, par=r)
    for y in (-.38, .38): ball((1.79, y, .5), .1, mat("#fff6cf", .3, glow=3), (.4, 1, 1), par=r)
    for x in (-1.05, 1.1): town.wheel(x, -.46, .29, r, .18); town.wheel(x, .46, .29, r, .18)
def cat(r):
    f = mat("#f0a04a", .8); w = mat("#fff3e0", .8); d = mat("#22161a", .25); ball((0, .05, .2), .19, f, (.9, 1.05, 1.1), par=r); h = part(node((0, -.06, .5), par=r), "head"); ball((0, 0, 0), .2, f, (1.1, .95, .92), par=h); ball((0, -.15, -.05), .09, w, (1.2, .7, .7), par=h); ball((0, -.215, -.02), .022, "#e0705a", par=h)
    for s in (-1, 1): cyl((s * .12, 0, .19), .075, .15, f, (0, s * 14, 0), h, 0, v=12); ball((s * .08, -.175, .03), .03, d, (.8, .6, 1.2), par=h); ball((s * .08, -.13, .05), .06, w, (1, 1.2, .8), par=r)
    t = part(node((0, .22, .12), par=r), "tail"); tube([(0, 0, 0), (.1, .16, .08), (.12, .2, .32)], .045, f, t)
def bird(r):
    ball((0, 0, 0), .1, "#ffffff", (.8, 1.5, .8), par=r); ball((0, -.16, .05), .065, "#ffffff", par=r); cyl((0, -.24, .045), .025, .07, "#ffb03a", (90, 0, 0), r, 0, v=8)
    for s in (-1, 1): g = part(node((s * .05, 0, .04), par=r), "wingL" if s < 0 else "wingR"); ball((s * .15, 0, 0), .16, "#e9ecf8", (1, .5, .14), par=g)
def cloud(r): [ball((x, y, z), s, mat("#ffffff", 1), (1, .7, .8), par=r) for x, y, z, s in ((-.9, 0, 0, .5), (-.35, -.1, .2, .68), (.35, 0, .28, .74), (.95, -.05, .02, .52), (0, .1, -.12, .6))]
def crane(r):
    y = "#ffb52e"; box((0, 0, 3), (.22, .22, 6), y, .02, par=r); box((1.1, 0, 5.9), (4.6, .18, .2), y, .02, par=r); box((-1.0, 0, 5.75), (.5, .4, .4), "#8f8798", .03, par=r); box((.1, -.1, 5.6), (.4, .4, .4), "#fff8ee", .05, par=r); cyl((2.6, 0, 4.9), .012, 1.9, "#4a4454", par=r); box((2.6, 0, 3.9), (.5, .3, .2), "#d8452a", .02, par=r)
    box((2.2, .4, 1.3), (1.8, 1.4, 2.6), "#cfc6da", .02, par=r); [box((2.2, -.31, .5 + i * .55), (1.84, .04, .06), "#8f8798", 0, par=r) for i in range(4)]; [box((1.4 + i * .54, -.33, 1.3), (.05, .05, 2.7), "#8f8798", 0, par=r) for i in range(4)]
def fence(r):
    [box((-.9 + i * .3, 0, .27), (.09, .05, .54), "#fff8ee", .02, par=r) for i in range(7)]; [box((0, .03, z), (2.0, .04, .07), "#fff8ee", .01, par=r) for z in (.16, .4)]
def light(r):
    cyl((0, 0, 1.4), .05, 2.8, "#4a4a63", par=r); tube([(0, 0, 2.7), (0, -.5, 2.85), (0, -1.1, 2.85)], .04, "#4a4a63", r); box((0, -1.1, 2.75), (.26, .62, .26), "#2a2350", .06, par=r); [ball((.13, -1.3 + i * .2, 2.75), .08, mat(c, .3, glow=g), (.5, 1, 1), par=r) for i, (c, g) in enumerate((("#7a2a2a", 0), ("#7a6a2a", 0), ("#5affa0", 2)))]
def flagline(r):
    tube([(-2.2, 0, .3), (0, 0, 0), (2.2, 0, .3)], .015, "#4a4454", r)
    for i in range(12): x = -2.02 + i * .37; cyl((x, 0, x * x * .06 - .12), .14, .03, "#e8402e" if i % 2 else "#ffffff", (90, 180, 0), r, 0, bev=0, v=3)
for n, f in dict(pole=pole, bench=bench, vending=vending, bush=bush, flowers=flowers, phone=phone, charger=charger, stop=stop, car=car, bus=bus, cat=cat, bird=bird, cloud=cloud, crane=crane, fence=fence, light=light, flagline=flagline).items(): new(n, f, **(dict(floor=False) if n in ("bird", "cloud", "flagline") else {}))
new("pot", lambda r: plant(r, 0, 0)); export("life")

if len(sys.argv) > 2:  # 할 일 버튼 그림도 같이
    kit.LOW[0] = False
    def pic(name, f, lens, look=.4):
        reset(200, 200, 48, True); people.studio(); r = node(rot=(0, 0, 26)); f(r); cam((0, -6, 2.6), (0, 0, look), lens); shoot(f"{sys.argv[2]}/a-{name}.png")
    pic("work", lambda r: people.parcel((0, 0, .4), 1.0, r), 100)
    def books(r):
        for i, c in enumerate(("#4b82e8", "#ffc94d", "#ff6b4a")): n = node((0, 0, .14 + i * .25), (0, 0, (i - 1) * 14), par=r); box((0, 0, 0), (1.1, .8, .23), c, .05, par=n); box((.04, -.02, 0), (1.06, .8, .15), "#fffaf0", .01, par=n)
    pic("study", books, 100, .38); pic("body", lambda r: dumbbell(node((0, 0, .4), (0, -24, 0), 1.75, r)), 100)
    def cups(r): cup(node((-.33, 0, .4), (0, 12, 0), 3.9, r)); cup(node((.38, -.1, .4), (0, -12, 0), 3.9, r))
    pic("people", cups, 100); pic("home", lambda r: town.house("villa", node(sc=.42, par=r)), 92, .55)
    def bed(r): box((0, 0, .2), (1.35, .9, .22), WOOD, .06, par=r); box((0, 0, .36), (1.3, .85, .2), "#fffaf0", .08, par=r); box((-.68, 0, .42), (.1, .95, .7), WOOD2, .05, par=r); box((-.42, 0, .5), (.34, .6, .15), "#ffffff", .07, par=r); box((.2, 0, .44), (.92, .92, .24), "#6f7bea", .11, par=r)
    WOOD, WOOD2 = "#d99a5c", "#b9764a"; pic("rest", bed, 98)

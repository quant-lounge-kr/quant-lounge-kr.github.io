"""게임 안에서 움직이는 3D 모형 → dawn-build/raw/*.glb (다음: pack3d.mjs)"""
from kit import *
import kit, people, town
kit.LOW[0] = True
OUT = sys.argv[1]; bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()
def bake(root, name):
    """부품(part)마다 한 덩어리로 합친다"""
    dg = bpy.context.evaluated_depsgraph_get(); bag = {root: []}; todo = [(root, root)]; kill = []
    def walk(o, g):
        for c in list(o.children):
            q = c if "part" in c else g
            if q not in bag: bag[q] = []
            if c.type in ("MESH", "CURVE") and not c.hide_render: bag[q].append(c)
            kill.append(c); walk(c, q)
    walk(root, root); bpy.context.view_layer.update(); dg.update(); made = []
    for g, l in bag.items():
        nm = name if g is root else f"{name}__{g['part']}"
        objs = []
        for o in l:
            me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg); me.transform(g.matrix_world.inverted() @ o.matrix_world)
            if (g.matrix_world.inverted() @ o.matrix_world).determinant() < 0: me.flip_normals()
            n = bpy.data.objects.new("t", me); bpy.context.collection.objects.link(n); objs.append(n)
        made.append((g, nm, objs))
    names = {}
    for g, nm, objs in made:
        if objs:
            with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs, selected_objects=objs): bpy.ops.object.join()
            r = objs[0]
            r.name = "geo"
        e = bpy.data.objects.new(nm, None); bpy.context.collection.objects.link(e); names[g] = e  # 관절은 빈 축, 모양은 그 밑에 (압축이 축을 건드리지 않게)
        if objs: r.parent = e
    for g, r in names.items():
        if g is root: r.matrix_world = root.matrix_world
        else:
            a = g.parent
            while a not in names: a = a.parent
            r.parent = names[a]; r.matrix_local = a.matrix_world.inverted() @ g.matrix_world
    for o in kill: bpy.data.objects.remove(o)
    bpy.data.objects.remove(root)
def new(name, f): r = node(); f(r); bake(r, name)
def export(file):
    bpy.ops.export_scene.gltf(filepath=f"{OUT}/{file}.glb", export_format="GLB", export_yup=True, export_apply=False, export_animations=False, export_extras=False, use_visible=False)
    bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete()
# 사람
for w, a in people.WHO.items():
    if w in ("boss",): continue
    a = {**a, "arm": "down"}
    if w == "me_tired": a["mouth"] = "flat"
    new(w, lambda r: people.person(r, **a))
new("dog", people.dog); export("people")
# 차·집·동네
for k in ("bike", "van", "truck", "cold", "ev"): new("ride_" + k, lambda r: town.ride(k, r))
for k in ("semi", "room", "villa", "newtown", "gangnam", "shop", "depot"): new("house_" + k, lambda r: town.house(k, r))
new("parcel", lambda r: people.parcel((0, 0, 0), .5, r)); new("tree", lambda r: town.tree(0, 0, 1, "#00ff00", r)); new("lamp", lambda r: town.lamp(0, 0, r)); new("post", lambda r: box((0, 0, .32), (.3, .24, .62), mat("#ff6b4a", .4), .08, par=r))
def city(r):
    q = town.random.Random(5); c = [mat(x, .9) for x in ("#a99ad6", "#b8a6de", "#c4aede", "#9c92d0")]
    for i in range(34):
        x = -17 + i * 1.0 + q.uniform(-.2, .2); h = q.uniform(1.8, 5.2); y = q.uniform(0, 5); box((x, y, h / 2), (q.uniform(.8, 1.15), .9, h), q.choice(c), 0, par=r)
        for _ in range(int(h * 1.7)): box((x + q.uniform(-.28, .28), y - .47, q.uniform(.6, h - .25)), (.11, .02, .14), mat("#ffe3a0", .4, glow=1.5), 0, par=r)
new("city", city); export("town")
# 할 일마다 다른 장소
WOOD = mat("#d99a5c", .7); WOOD2 = mat("#b9764a", .7)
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
def cup(r): cyl((0, 0, 0), .075, .16, mat("#fff8ea", .4), par=r, r2=.1); ring((0, 0, .0), .09, .012, "#ff6b4a", par=r); cyl((0, 0, .078), .083, .012, "#8a5230", par=r, bev=0); ring((.12, 0, 0), .045, .014, "#fff8ea", (90, 0, 0), r)
def dinner(r):
    room(r, "#f6c98a", "#c98f5e", "#ff9d86"); window(r, 1.6, 1.95, False); box((-1.65, 1.5, .55), (1.6, .45, 1.1), WOOD, .04, par=r); [box((-2.05 + i * .8, 1.26, .55), (.7, .04, .9), WOOD2, .03, par=r) for i in range(2)]
    box((-1.65, 1.5, 1.5), (1.0, .3, .72), "#3a3350", .06, par=r); box((-1.65, 1.33, 1.52), (.84, .03, .56), mat("#9fe0f5", .3, glow=.9), .03, par=r)
    box((.1, 1.66, 2.2), (.8, .05, .6), WOOD2, .02, par=r); box((.1, 1.63, 2.2), (.68, .05, .48), "#fff1dc", .01, par=r); [ball((-.1 + i * .2, 1.6, 2.15), .08, "#ffd2b0", par=r) for i in range(3)]
    cyl((0, -.6, .5), 1.0, .09, WOOD, par=r); cyl((0, -.6, .25), .5, .45, WOOD2, par=r)
    cyl((0, -.6, .63), .25, .18, "#4a4454", par=r, r2=.3); cyl((0, -.6, .725), .27, .02, mat("#e8502e", .4), par=r); [ball((.1 * math.cos(i * 2.1), -.6 + .1 * math.sin(i * 2.1), .74), .05, "#fff3d8", par=r) for i in range(3)]
    for x, y in ((-.6, -.75), (.6, -.75), (0, -1.2)): cyl((x, y, .6), .1, .1, "#ffffff", par=r, r2=.15); ball((x, y, .65), .13, "#fffdf5", (1, 1, .6), par=r)
    for x, y, c in ((-.42, -.28, "#d8452a"), (.42, -.28, "#4fae5a"), (.42, -1.05, "#ffc94d")): cyl((x, y, .57), .13, .04, "#ffffff", par=r); ball((x, y, .6), .1, c, (1, 1, .5), par=r)
def bedroom(r):
    room(r, "#5a5cb8", "#9a7bc0", "#c9b8f0"); window(r, 1.4, 1.95)
    box((-.15, .1, .3), (3.0, 1.7, .4), WOOD, .08, par=r); box((-.15, .1, .56), (2.9, 1.6, .3), "#fffaf0", .13, par=r); box((-1.72, .1, .72), (.18, 1.8, 1.3), WOOD2, .08, par=r); box((-1.2, .1, .78), (.62, 1.1, .24), "#ffffff", .11, par=r)
    box((1.95, 1.2, .35), (.7, .6, .7), WOOD, .05, par=r); cyl((1.95, 1.15, .95), .05, .5, "#fff1dc", par=r); cyl((1.95, 1.15, 1.2), .3, .34, mat("#ffd98a", .5, glow=1.4), par=r, r2=.18)
def blanket(r): box((0, 0, 0), (1.95, 1.72, .5), mat("#6f7bea", .9), .22, par=r, seg=8); box((-.86, 0, .06), (.34, 1.74, .46), "#fff1dc", .16, par=r, seg=8); [ball((-.35 + i * .5, -.4 + (i % 2) * .75, .2), .11, "#ffc94d", (1, 1, .6), par=r) for i in range(3)]
for n, f in dict(set_study=study, set_body=gym, set_people=tent, set_home=dinner, set_rest=bedroom, dumbbell=dumbbell, cup=cup, blanket=blanket).items(): new(n, f)
def door(r):  # 직접 배송: 현관 한 칸 (너비 1, 높이 1.6)
    box((0, .12, .8), (1.0, .1, 1.6), mat("#6b4a3e", .9), 0, par=r); box((0, .08, .78), (.86, .06, 1.44), mat("#ffdf9a", .5, glow=.7), .0, par=r)
    for x in (-.48, .48): box((x, 0, .8), (.1, .2, 1.66), "#fff8ee", .03, par=r)
    box((0, 0, 1.62), (1.08, .22, .12), "#fff8ee", .03, par=r); box((0, -.2, .02), (.9, .34, .05), mat("#e0705a", .95), .02, par=r)
    d = part(node((-.42, -.03, 0), par=r), "leaf"); box((.42, 0, .77), (.84, .08, 1.46), mat("#4a7be0", .45), .04, par=d); box((.42, -.045, 1.08), (.56, .03, .5), mat("#3a63bd", .45), .03, par=d); box((.42, -.045, .42), (.56, .03, .5), mat("#3a63bd", .45), .03, par=d); ball((.72, -.09, .74), .06, mat("#ffc94d", .3), par=d); cyl((.42, -.06, 1.42 - .1), .035, .03, "#2a2350", (90, 0, 0), par=d)
new("door", door); export("sets")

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

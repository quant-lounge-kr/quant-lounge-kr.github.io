from kit import *
from people import person, WHO, parcel
import random
PAL = {  # 하늘 위, 하늘 아래, 해, 나뭇잎, 풀밭
    "spring": ("#8f8be0", "#ffc3b8", "#ffb08a", "#ffb3cb", "#a9d08a"), "summer": ("#5fa8e6", "#ffe2b0", "#ffc27a", "#58b368", "#86c46a"),
    "fall": ("#7a68c0", "#ffb489", "#ff9a5c", "#f08a3c", "#d9b45f"), "winter": ("#6f7fd0", "#e9cfe6", "#ffb79a", "#f6f8ff", "#f2f5ff"),
}
def wheel(x, y, r, par, w=.16):
    g = part(node((x, y, r), par=par), "wheel"); s = 1 if y > 0 else -1
    cyl((0, 0, 0), r, w, "#2a2630", (90, 0, 0), g, bev=.05); cyl((0, s * w * .51, 0), r * .55, .03, mat("#e9e4ec", .35), (90, 0, 0), g, bev=.01); box((0, s * w * .58, 0), (r * .8, .02, r * .16), "#a79db4", 0, par=g)
def ride(kind, par):
    """앞은 +X, 옆면이 카메라(-Y)를 본다"""
    red = mat("#ff6b4a", .32, coat=.6); glass = mat("#9fd8f0", .12, coat=.8); wh = mat("#fffaf0", .4, coat=.4); lampm = mat("#fff0a8", .3, glow=5)
    if kind == "bike":
        for x in (-.62, .66): wheel(x, 0, .27, par, .13)
        ball((-.42, 0, .5), .3, red, (1.35, .55, .75), par=par); box((.05, 0, .32), (.62, .26, .08), "#4a4454", .03, par=par); tube([(.66, 0, .3), (.56, 0, .7), (.46, 0, 1.05)], .06, red, par); ball((.55, 0, .72), .2, red, (.5, .8, 1.5), par=par)
        tube([(.44, -.3, 1.1), (.47, 0, 1.06), (.44, .3, 1.1)], .035, "#2a2630", par); ball((.62, 0, .98), .085, lampm, par=par); box((-.3, 0, .75), (.6, .3, .1), "#2a2630", .05, par=par)
        parcel((-.52, 0, 1.03), .56, par); return
    if kind == "van":
        b = box((-.05, 0, .82), (2.1, .98, 1.02), red, .24, par=par, seg=8); box((-.05, 0, .47), (2.14, 1.0, .2), wh, .06, par=par); box((.72, 0, 1.03), (.63, .9, .42), glass, .12, par=par)
        for x in (-.55, .18): box((x, 0, 1.05), (.58, 1.03, .36), glass, .07, par=par)
        box((-.05, 0, 1.38), (1.5, .7, .08), wh, .03, par=par); parcel((-.35, 0, 1.6), .42, par); parcel((.15, .05, 1.56), .34, par, 14, "#e0b277")
        for y in (-.32, .32): ball((1.0, y, .66), .09, lampm, (.5, 1, 1), par=par)
        for x in (-.65, .62): wheel(x, -.42, .25, par); wheel(x, .42, .25, par)
        return
    ev = kind == "ev"; cabm = mat("#35c08c", .32, coat=.6) if ev else mat("#4b82e8", .32, coat=.6) if kind == "truck" else red
    L = {"truck": 1.75, "cold": 2.0, "ev": 2.05}[kind]; H = {"truck": .95, "cold": 1.3, "ev": 1.36}[kind]; cx = -.52
    box((-.1, 0, .4), (L + 1.05, .7, .14), "#4a4454", .04, par=par)
    if kind == "truck":
        box((cx, 0, .52), (L, 1.08, .1), "#c7c0cc", .02, par=par)
        for y in (-.52, .52): box((cx, y, .72), (L, .06, .34), wh, .02, par=par)
        for i, (x, z, s, c) in enumerate(((-.62, .8, .5, "#d39a5f"), (-.08, .8, .52, "#e0b277"), (.44, .76, .44, "#d39a5f"), (-.36, 1.21, .46, "#e0b277"), (.16, 1.18, .4, "#d39a5f"))): parcel((cx + x, -.1, z), s, par, (i * 7) % 11 - 5, c)
    else:
        box((cx, 0, .5 + H / 2), (L, 1.12, H), wh if not ev else mat("#f3fff8", .35, coat=.5), .09, par=par); box((cx, 0, .5 + H * .3), (L + .02, 1.14, .16), cabm, .02, par=par)
        n = node((cx, -.575, .5 + H * .63), (90, 0, 0), 1, par); box((0, 0, 0), (.42, .36, .02), "#d39a5f", .02, par=n); box((0, 0, .008), (.1, .37, .02), "#ff8a5c", .005, par=n)
        if kind == "cold": box((cx + L / 2 + .06, 0, 1.55), (.22, .6, .34), "#dfe6f2", .06, par=par)
    fx = cx + L / 2 + .42
    box((fx, 0, .86), (.8, 1.02, .92), cabm, .2, par=par, seg=8); box((fx + .14, 0, 1.06), (.58, .92, .4), glass, .13, par=par); box((fx + .06, 0, 1.06), (.46, 1.07, .36), glass, .1, par=par); box((fx + .3, 0, .5), (.3, 1.04, .16), wh, .05, par=par)
    for y in (-.36, .36): ball((fx + .4, y, .68), .1, lampm, (.5, 1, 1), par=par)
    for x in (-1.02, fx + .05): wheel(x, -.44, .29, par, .18); wheel(x, .44, .29, par, .18)
WIN = "#ffd98a"
def win(x, y, z, w, h, par, on=True, face=-1):
    box((x, y, z), (w + .08, .05, h + .08), mat("#fff8ee", .5), .015, par=par); box((x, y + face * .02, z), (w, .05, h), mat(WIN, .4, glow=1.5) if on else mat("#8fb4d6", .15, coat=.7), .01, par=par); box((x, y + face * .045, z), (.025, .02, h), "#fff8ee", 0, par=par); box((x, y + face * .045, z), (w, .02, .025), "#fff8ee", 0, par=par)
def gable(x, y, z, w, d, h, m, par):
    me = bpy.data.meshes.new("g"); o = .16; W, D = w / 2 + o, d / 2 + o
    me.from_pydata([(-W, -D, 0), (W, -D, 0), (W, D, 0), (-W, D, 0), (-W, 0, h), (W, 0, h)], [], [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4), (0, 3, 2, 1)]); g = bpy.data.objects.new("g", me); bpy.context.collection.objects.link(g); g.location = (x, y, z); b = g.modifiers.new("b", "BEVEL"); b.width = .05; b.segments = 3; fin(g, m, par, False)
def house(kind, par, q=None):
    q = q or random.Random(3); snow = q.random() if False else 0
    if kind == "semi":  # 붉은 벽돌 다세대, 반지하 창
        wall = mat("#c9705a", .85); box((0, 0, 1.15), (2.7, 1.7, 2.3), wall, .05, par=par); box((0, 0, 2.36), (2.86, 1.86, .14), "#e8ddd0", .04, par=par); box((0, -.02, .28), (2.76, 1.76, .5), "#a99f9c", .04, par=par)
        for x in (-.8, .1): win(x, -.88, .3, .52, .24, par, x < 0)
        for z in (1.05, 1.85):
            for x in (-.85, .05): win(x, -.86, z, .5, .46, par, (x < 0) == (z > 1.5))
        box((.92, -.86, .86), (.5, .06, .95), "#5a7f8c", .02, par=par); box((.92, -1.0, .22), (.62, .4, .34), "#cfc8c4", .03, par=par); box((.92, -1.05, 1.46), (.8, .5, .07), "#e8ddd0", .02, par=par)
        cyl((-.7, .2, 2.72), .32, .5, mat("#f0c14b", .4), par=par, bev=.06); tube([(1.3, -.88, .1), (1.3, -.88, 1.6), (1.3, -.88, 2.3)], .035, "#e8ddd0", par)
    if kind == "room":  # 작은 원룸 건물
        box((0, 0, 1.55), (2.3, 1.7, 3.1), mat("#f7e3c6", .8), .07, par=par); box((0, 0, 3.15), (2.42, 1.82, .16), "#8bb8b0", .05, par=par); box((-.72, -.02, 1.6), (.62, 1.74, 3.0), mat("#8bb8b0", .7), .05, par=par)
        for i, z in enumerate((.85, 1.7, 2.55)):
            win(-.72, -.9, z, .4, .5, par, i == 1); win(.42, -.87, z, .85, .5, par, i != 0); box((.42, -1.0, z - .36), (1.1, .3, .06), "#fff8ee", .02, par=par)
            for k in range(7): box((-.08 + k * .167, -1.13, z - .22), (.025, .025, .26), "#fff8ee", 0, par=par)
        box((-.72, -.9, .3), (.44, .06, .6), "#4f6d78", .02, par=par)
    if kind == "villa":
        box((0, 0, .95), (2.7, 1.8, 1.9), mat("#fff1dc", .8), .06, par=par); gable(0, 0, 1.88, 2.7, 1.8, 1.0, mat("#e0705a", .7), par); box((.8, .35, 2.7), (.34, .34, .8), "#c9b6a8", .03, par=par)
        for x in (-.85, .85): win(x, -.92, 1.4, .56, .48, par); win(x, -.92, .62, .56, .48, par, x > 0); box((x, -1.02, .3), (.7, .18, .12), "#b98a5a", .03, par=par); [ball((x - .24 + i * .16, -1.03, .41), .08, mat(["#ff8fa8", "#ffd15c", "#ff8fa8", "#ffffff"][i], .6), par=par) for i in range(4)]
        box((0, -.92, .5), (.5, .07, .96), mat("#5b8f7d", .5), .03, par=par); ball((.16, -.97, .5), .035, "#ffd15c", par=par); gable(0, -1.02, 1.05, .8, .4, .3, mat("#e0705a", .7), par)
    if kind in ("newtown", "gangnam"):
        N = 2 if kind == "newtown" else 3
        for b in range(N):
            H = (4.6, 5.4, 4.1)[b] if kind == "newtown" else (4.3, 6.0, 5.1)[b]; x = (-.85, .95, 2.4)[b] if N == 2 else (-1.25, .1, 1.4)[b]; y = (0, .7, .4)[b]; w = 1.45 if N == 2 else 1.12
            body = mat("#fbf6f0", .75) if N == 2 else mat("#33406b", .2, coat=.8); box((x, y, H / 2), (w, 1.2, H), body, .06 if N == 2 else .13, par=par); ac = ["#ff8a6b", "#6ea4e0"][b % 2] if N == 2 else "#f2d9a8"
            box((x, y, H + .06), (w * .72, .8, .3), ac, .05, par=par)
            if N == 2: box((x - w / 2 + .14, y - .01, H / 2), (.2, 1.24, H - .1), ac, .03, par=par)
            else: box((x + w / 2 - .06, y - .02, H / 2), (.07, 1.22, H + .3), mat("#f2d9a8", .3, metal=.6), .02, par=par)
            z = .75; k = 0
            while z < H - .25:
                for cxx in ((-.05, .42) if N == 2 else (-.33, 0, .33)):
                    on = q.random() < .55; box((x + cxx, y - .6, z), (.34 if N == 2 else .24, .06, .27), mat(WIN, .4, glow=1.6) if on else mat("#8fb4d6" if N == 2 else "#7f9ad6", .12, coat=.8), .015, par=par)
                z += .43; k += 1
        box((0, -.75, .16), (3.3, .4, .32), "#9ccf83", .1, par=par); [ball((-1.5 + i * .5, -.85, .38), .2, mat("#6fb267", .9), par=par) for i in range(7)]
        if N == 3: box((0, -.98, .45), (.9, .1, .9), mat("#f2d9a8", .3, metal=.5), .04, par=par); box((0, -1.02, .4), (.66, .1, .72), mat("#fff0c0", .4, glow=2), .02, par=par)
    if kind == "shop":
        box((0, 0, 1.6), (2.6, 1.7, 3.2), mat("#e9dff0", .7), .06, par=par); box((0, 0, 3.24), (2.72, 1.82, .16), "#8f7fb5", .05, par=par)
        for z in (1.75, 2.6):
            for x in (-.8, 0, .8): win(x, -.87, z, .56, .5, par, (x + z) % 1 > .4)
        box((0, -.88, .62), (2.3, .06, .95), mat("#fff0c0", .3, glow=1.7), .02, par=par); box((0, -.98, 1.22), (2.62, .24, .26), mat("#3fb98a", .4), .05, par=par); [box((-1.05 + i * .35, -1.15, 1.04), (.18, .42, .06), "#ffffff" if i % 2 else "#3fb98a", .01, (24, 0, 0), par) for i in range(7)]
        [box((x, -.92, .62), (.05, .06, .95), "#5a5568", 0, par=par) for x in (-.55, .1, .75)]; [box((x, -.9, .35), (.4, .05, .3), c, .02, par=par) for x, c in ((-.85, "#ff8a6b"), (-.22, "#6ea4e0"), (.43, "#ffd15c"))]
    if kind == "depot":
        box((0, 0, .85), (3.3, 1.9, 1.7), mat("#7f9ad6", .6), .06, par=par); gable(0, 0, 1.68, 3.3, 1.9, .5, mat("#e8ecf6", .5), par)
        for i, x in enumerate((-1.05, 0, 1.05)):
            box((x, -.95, .72), (.8, .06, 1.0), "#4a5684" if i == 1 else "#f3f1ee", .02, par=par); box((x, -1.12, .2), (.86, .4, .22), "#ffc24a", .03, par=par)
            if i != 1: [box((x, -.99, .35 + k * .17), (.78, .02, .02), "#c7c0cc", 0, par=par) for k in range(6)]
        parcel((-.18, -.98, .5), .34, par); parcel((.2, -.98, .5), .3, par, 10, "#e0b277"); parcel((0, -.98, .82), .3, par, 4)
def snow(kind, par):
    """겨울에만 보이는 지붕 눈"""
    g = part(node(par=par), "snow"); w = mat("#ffffff", .9)
    if kind in ("villa", "depot"):
        W, D, h, z = (2.7, 1.8, 1.0, 1.98) if kind == "villa" else (3.3, 1.9, .5, 1.78); gable(0, 0, z, W - .1, D - .1, h, w, g)
    else:
        for x, y, z, a, b in {"semi": ((0, 0, 2.47, 2.7, 1.7),), "room": ((0, 0, 3.26, 2.26, 1.66),), "shop": ((0, 0, 3.35, 2.56, 1.66),), "newtown": ((-.85, 0, 4.86, 1.0, .76), (.95, .7, 5.66, 1.0, .76)), "gangnam": ((-1.25, 0, 4.55, .78, .76), (.1, .7, 6.25, .78, .76), (1.4, .4, 5.35, .78, .76))}[kind]: box((x, y, z), (a, b, .16), w, .07, par=g)
def tree(x, y, s, col, par, bare=False):
    n = node((x, y, 0), sc=s, par=par); cyl((0, 0, .45), .08, .95, "#8a5f48", par=n, r2=.055)
    for a, b, c, r in ((0, 0, 1.2, .46), (-.28, -.05, 1.0, .31), (.29, .02, 1.03, .33), (.05, -.15, 1.52, .29)): ball((a, b, c), r, mat(col, .85, sss=.1), par=n)
def lamp(x, y, par):
    cyl((x, y, 1.05), .035, 2.1, "#4a4a63", par=par); tube([(x, y, 2.05), (x + .1, y - .02, 2.2), (x + .36, y - .06, 2.18)], .03, "#4a4a63", par); ball((x + .38, y - .06, 2.12), .1, mat("#fff0b0", .3, glow=9), (1.3, 1, .6), par=par)
def ground(p, winter):
    road = mat("#5b5a78", .85); box((0, -1.55, -.12), (40, 2.0, .24), road, 0); box((0, -.42, -.03), (40, .34, .16), mat("#d8cfd8" if not winter else "#f4f6ff", .8), .03); box((0, 4.0, -.06), (40, 8.6, .16), mat(p[4], .95), 0); box((0, -4.6, -.05), (40, 4.2, .16), mat("#d8cfd8" if not winter else "#f4f6ff", .8), .03)
    for i in range(-9, 10): box((i * 1.15, -1.55, .005), (.6, .07, .012), "#ffe6a8", 0)
def city(p, seed=5, y=9, k=1):
    q = random.Random(seed); c = [mat(x, .9) for x in ("#a99ad6", "#b8a6de", "#c4aede", "#9c92d0")]
    for i in range(34):
        x = -17 + i * 1.02 + q.uniform(-.2, .2); h = q.uniform(1.6, 4.6) * k; yy = y + q.uniform(0, 5); box((x, yy, h / 2), (q.uniform(.8, 1.2), .9, h), q.choice(c), .05)
        for _ in range(int(h * 1.6)): box((x + q.uniform(-.3, .3), yy - .47, q.uniform(.6, h - .25)), (.11, .02, .14), mat("#ffe3a0", .4, glow=2.2), 0)
def sun_light(p, pow=3.1): light("SUN", (6, -5, 4.6), (0, 0, 0), pow, p[2], 5); light("AREA", (-6, -7, 6), (0, 0, 1), 380, "#b9b0ff", 6); light("AREA", (4, -8, 3), (0, -1, .6), 120, "#ffe0c8", 4)
W, H = 960, 840
def view(): cam((.35, -12.6, 4.4), (.2, 0, 1.62), 62)
def scene(kind, season, out, smp):
    p = PAL[season]; reset(W, H, smp, True); sky(p[0], p[1], 1.0); sun_light(p); ground(p, season == "winter"); city(p)
    ball((3.6, 26, 4.2), 2.0, mat("#ffe9b8", .5, glow=1.6)); house(kind, node((-1.35, 1.35, 0), (0, 0, 9)))
    tree(1.75, .9, 1.15, p[3], None); tree(3.1, 1.9, 1.35, p[3], None); tree(-3.7, 1.5, 1.25, p[3], None); tree(2.55, .3, .7, p[3], None); lamp(.95, -.38, None)
    q = random.Random(8)
    for i in range(16): ball((q.uniform(.6, 4.2), q.uniform(.1, 2.6), .06), q.uniform(.08, .16), mat(p[3] if season != "summer" else "#ffe27a", .9), (1.2, 1, .5))
    box((3.35, -.42, .32), (.3, .24, .62), mat("#ff6b4a", .4, coat=.5), .08); view(); shoot(out)
def sprite(kind, out, smp):
    reset(W, H, smp, True); p = PAL["spring"]; sky(p[0], p[1], .9); sun_light(p); catcher(0)
    if kind.startswith("me"): person(node((2.02, -1.75, 0), (0, 0, -12)), **WHO["me" if kind == "me" else "me_tired"])
    else: ride(kind, node((-.55 if kind != "bike" else .1, -1.6, 0), (0, 0, 10), 1.0))
    view(); shoot(out)
def thumb(kind, out, smp):
    veh = kind in ("bike", "van", "truck", "cold", "ev"); reset(360, 300, smp, True); p = PAL["spring"]; sky(p[0], p[1], .9); sun_light(p, 3.4); catcher(0); n = node(rot=(0, 0, 24 if veh else 26))
    if veh: ride(kind, n); cam((0, -9, 3.6), (.05 if kind != "bike" else 0, 0, .72), 86 if kind == "bike" else 78 if kind == "van" else 62)
    else: house(kind, n); h = {"villa": 1.35, "newtown": 2.6, "gangnam": 3.0, "shop": 1.65, "depot": 1.0}[kind]; cam((0, -13, 3 + h), (0.1, 0, h), {"newtown": 58, "gangnam": 52, "shop": 82, "depot": 86}.get(kind, 88))
    shoot(out)
def title(out, smp):
    p = PAL["fall"]; reset(900, 1500, smp, True); sky("#6a5fc4", "#ffb48c", 1.0); sun_light(p, 3.3); ground(p, False); city(p, 9, 8, 1.35); ball((.2, 26, 6.6), 3.3, mat("#ffe3a4", .5, glow=2.8))
    ride("cold", node((-.35, -.95, 0), (0, 0, 22), 1.15)); person(node((1.05, -2.75, 0), (0, 0, -8), 1.0), **WHO["me"])
    parcel((-1.05, -2.75, .26), .62, None, 14); parcel((-.4, -2.95, .2), .48, None, -8, "#e0b277"); parcel((-.98, -2.75, .72), .46, None, -6, "#e0b277"); tree(2.6, .8, 1.3, p[3], None); tree(-2.9, 1, 1.4, p[3], None); lamp(-2.1, -.38, None)
    cam((.1, -12.4, 2.1), (.1, 0, 3.05), 47); shoot(out)
def boxes(out, smp):
    reset(360, 300, smp, True); studio_lights(); cam((0, -6, 2.6), (0, 0, .4), 92); parcel((0, 0, .4), 1.0, None, 28); shoot(out)
if __name__ == "__main__":
    out, smp = sys.argv[1], int(sys.argv[2])
    for j in sys.argv[3:]:
        a = j.split(":")
        if a[0] == "bg": scene(a[1], a[2], f"{out}/bg-{a[1]}-{a[2]}.png", smp)
        elif a[0] == "sp": sprite(a[1], f"{out}/sp-{a[1]}.png", smp)
        elif a[0] == "th": thumb(a[1], f"{out}/th-{a[1]}.png", smp)
        elif a[0] == "title": title(f"{out}/title.png", smp)

from kit import *
SKIN = "#ffd2b0"
def person(par, skin=SKIN, hair="#2b1d18", style="short", top="#3d6fd1", low="#2f3a55", eyes="dot", brow=0, mouth="smile", cap=None, vest=None, extra=(), arm="down", old=False, sc=1, tired=False, glasses=False, blush=True):
    """머리가 큰 인형. 앞은 -Y"""
    p = node(par=par, sc=sc); sk = mat(skin, .5, sss=.25); hm = mat(hair, .55); tm = mat(top, .75); lm = mat(low, .8); dark = mat("#22161a", .25, coat=.6)
    # 다리·몸
    for x in (-.17, .17):
        g = part(node((x, 0, .46), par=p), "legL" if x < 0 else "legR"); cyl((0, 0, -.21), .135, .42, lm, par=g, r2=.15); box((0, -.06, -.4), (.24, .38, .14), "#f4efe6" if not old else "#7a5a48", .07, par=g); box((0, -.06, -.45), (.25, .4, .05), "#c9b8a8" if not old else "#4f382c", .02, par=g); ring((0, 0, -.3), .142, .022, low, par=g)
    ball((0, 0, .72), .39, tm, (1, .82, 1.08), par=p); ball((0, 0, .5), .355, tm, (1, .85, .6), par=p)
    if vest:
        v = ball((0, 0, .74), .408, mat(vest, .6), (1, .84, 1.02), par=p); cut(v, box((0, -.4, .8), (.2, .5, 1.4), "#fff", 0, par=p)); ring((0, 0, .66), .392, .028, mat("#f7f7ee", .25, glow=.25), par=p, sc=(1.02, .85, 1))
    ring((0, -.01, 1.07), .235, .05, tm, (6, 0, 0), p, (1.05, 1, 1)); ring((0, 0, .42), .325, .03, mat(low, .8), par=p, sc=(1.02, .87, 1))
    if vest:
        for x in (-.2, .2): box((x, -.352, .53), (.17, .05, .13), mat(vest, .6), .025, (4, 0, x * 60), par=p); box((x, -.38, .575), (.18, .03, .035), "#ffffff", .01, (4, 0, x * 60), par=p)
        box((.2, -.352, .84), (.13, .02, .08), "#fff8ea", .01, (-8, 0, 22), par=p)
    elif style != "part":
        for z in (.82, .68, .54): ball((0, -.335 + abs(z - .68) * .12, z), .026, mat("#fff3df", .5), par=p)
    # 팔
    def armt(a, b, c):
        g = part(node(a, par=p), "armL" if a[0] < 0 else "armR"); f = lambda q: tuple(u - v for u, v in zip(q, a)); tube([(0, 0, 0), f(b), f(c)], .112, tm, g, .1); ball(f(c), .115, sk, par=g); ball((0, 0, 0), .125, tm, par=g); d = (Vector(f(c)) - Vector(f(b))).normalized(); w = Vector(f(c)) - d * .1; q = d.to_track_quat("Z", "Y").to_euler(); ring(tuple(w), .098, .026, mat("#fff3df" if vest else top, .7), [math.degrees(v) for v in q], g); ball(tuple(Vector(f(c)) + Vector((-.07 if a[0] > 0 else .07, -.07, .03))), .045, sk, par=g)
    L = {"down": ((-.34, 0, .92), (-.52, -.03, .72), (-.47, -.1, .47)), "wave": ((-.34, 0, .92), (-.66, -.08, .95), (-.72, -.14, 1.34)), "hold": ((-.33, -.05, .9), (-.5, -.26, .68), (-.25, -.5, .66)), "chin": ((-.34, 0, .92), (-.5, -.28, .72), (-.2, -.47, 1.0))}
    l = L[arm]; r = L["hold" if arm == "hold" else "down"]; armt(*l); armt(*[(-a, b, c) for a, b, c in r])
    # 머리
    h = part(node((0, -.02, 1.6), par=p), "head"); ball((0, 0, 0), .56, sk, (1.04, .95, .95), par=h)
    for x in (-1, 1): ball((x * .575, .02, -.04), .105, sk, (.6, 1, 1.1), par=h)
    ball((0, -.545, -.08), .05, mat("#e79f77", .5, sss=.3), (1, .8, .8), par=h)
    ey = part(node((0, 0, .02), par=h), "eyes")
    for x in (-.2, .2):
        if eyes == "dot":
            ball((x, -.497, 0), .072, dark, (.86, .45, 1.18), par=ey); ball((x - .022, -.533, .034), .023, mat("#ffffff", .2, glow=1), par=ey); ball((x + .02, -.531, -.032), .011, mat("#ffffff", .2, glow=1), par=ey)
        elif eyes == "smile": tube([(x - .08, -.505, 0), (x, -.525, .062), (x + .08, -.505, 0)], .017, dark, h)
        elif eyes == "closed": tube([(x - .08, -.505, .03), (x, -.525, -.02), (x + .08, -.505, .03)], .017, dark, h)
        if tired: tube([(x - .06, -.51, -.09), (x, -.52, -.115), (x + .06, -.51, -.09)], .012, mat("#b9785f", .6), h)
        s = 1 if x > 0 else -1; tube([(x - .085, -.488, .17 + (brow * -s * .035)), (x, -.508, .195), (x + .085, -.488, .17 + (brow * s * .035))], .021 if not old else .018, hm, h)
        if blush: ball((x * 1.72, -.42, -.13), .075, mat("#f08a72", .6, sss=.2), (1, .32, .62), (0, 0, 36 * s), par=h)
    if glasses:
        for x in (-.2, .2): ring((x, -.56, .015), .125, .014, "#3a2c2c", (90, 0, 0), h)
        tube([(-.08, -.565, .03), (0, -.585, .045), (.08, -.565, .03)], .012, "#3a2c2c", h)
    mo = part(node((0, -.5, -.24), par=h), "mouth"); tk = part(node((0, -.49, -.245), par=h), "talk")  # talk: 말할 때 벌어지는 입
    ball((0, 0, 0), .085, mat("#8c2f35", .4), (1, .5, .9), par=tk); ball((0, -.03, -.04), .05, mat("#ef7f7a", .4), (1.1, .4, .6), par=tk); ball((0, -.035, .035), .05, mat("#ffffff", .3), (1.15, .3, .3), par=tk)
    H = h; h = node((0, .5, .24), par=mo)
    if mouth == "smile": tube([(-.09, -.508, -.22), (0, -.512, -.265), (.09, -.508, -.22)], .017, dark, h)
    elif mouth == "open": ball((0, -.49, -.245), .08, mat("#8c2f35", .4), (1.15, .5, .85), par=h); ball((0, -.525, -.215), .05, mat("#ffffff", .3), (1.3, .3, .3), par=h)
    elif mouth == "flat": tube([(-.07, -.51, -.24), (0, -.515, -.24), (.07, -.51, -.24)], .016, dark, h)
    elif mouth == "sad": tube([(-.08, -.505, -.27), (0, -.51, -.23), (.08, -.505, -.27)], .017, dark, h)
    h = H
    # 머리카락
    if style != "bald":
        c = ball((0, .035, .045 if not cap else -.02), .605 if not cap else .6, hm, (1.03, .98, .985), par=h)
        front = {"short": ((0, -.62, -.36), (1.1, .9, 1.08)), "bowl": ((0, -.62, -.4), (1.1, .9, .98)), "bob": ((0, -.62, -.34), (.84, .86, .96)), "long": ((0, -.62, -.34), (.84, .86, .96)), "perm": ((0, -.62, -.36), (.96, .88, 1.02)), "part": ((0, -.62, -.3), (1.05, .9, 1.08))}[style]
        cut(c, box((front[0][0], front[0][1], front[0][2]), tuple(front[1]), "#fff", .22, par=h, seg=8))
        if style in ("short", "part", "bowl"): cut(c, box((0, .1, -.62), (2, 1.6, .62), "#fff", .1, par=h))
        if style == "short" and not cap:
            for a, z, r in ((-.3, .33, .15), (-.1, .38, .17), (.12, .37, .16), (.32, .3, .14)): ball((a, -.42 + abs(a) * .3, z), r, hm, (1.1, .7, .75), (0, a * 60, 0), par=h)
            ball((.1, 0, .6), .1, hm, (1.3, 1, .7), (0, 25, 0), par=h)
        if style == "part": ball((-.16, -.38, .4), .24, hm, (1.5, .62, .6), (0, -14, 0), par=h); ball((.3, -.34, .36), .16, hm, (1.1, .7, .8), (0, 34, 0), par=h)
        if style == "bowl":
            for a in (-.36, -.2, -.02, .16, .33): ball((a, -.43 + abs(a) * .3, .27), .135, hm, (.95, .6, 1.1), par=h)
        if style in ("bob", "long"):
            for s in (-1, 1): ball((s * .5, -.02, -.3), .2, hm, (.62, 1.1, 1.7), (0, s * -6, 0), par=h)
            for a in (-.3, -.1, .12, .32): ball((a, -.44 + abs(a) * .35, .31), .14, hm, (1.1, .6, .85), (0, a * 50, 0), par=h)
        if style == "perm":
            import random; q = random.Random(4)
            for i in range(74):
                a, z = q.uniform(-2.75, 2.75) + math.pi / 2, q.uniform(-.3, .64); rr = math.sqrt(max(0, .62 - z * z)) * .78
                x, y = rr * math.cos(a), rr * math.sin(a)
                if y < -.22 and z < .27: continue
                ball((x, y, z), q.uniform(.12, .17), hm, par=h)
            for x, y, z in ((0, -.4, .42), (-.17, -.42, .36), (.17, -.42, .37), (.06, -.26, .55), (-.14, -.24, .56), (0, 0, .62)): ball((x, y, z), .15, hm, par=h)
    if cap:
        cm = mat(cap, .6); k = ball((0, .04, .2), .625, cm, (1.03, 1, .8), par=h); cut(k, box((0, 0, -.28), (3, 3, 1), "#fff", 0, par=h))
        b = ball((0, -.5, .285), .4, cm, (1, .7, .13), (-9, 0, 0), par=h); ball((0, 0, .7), .05, mat("#f7f7ee"), par=h); ball((0, -.53, .43), .12, mat("#fff4d8", .5), (1, .3, .8), (-30, 0, 0), par=h)
    p["head"] = 1; return p, h
def parcel(loc, s=.5, par=None, rot=0, col="#d39a5f"):
    n = node(loc, (0, 0, rot), 1, par); box((0, 0, 0), (s, s * .9, s * .78), mat(col, .8), .025, par=n); box((0, 0, 0), (s * .2, s * .915, s * .8), mat("#ff8a5c", .35), .01, par=n); box((s * .27, -s * .455, s * .12), (s * .3, .01, s * .24), "#fff8ea", 0, par=n); return n
def studio():
    sky("#c9c4ff", "#ffd9c7", .55); light("AREA", (-3, -4.5, 4.5), (0, 0, 1.2), 420, "#ffe3c4", 3); light("AREA", (4, -2, 3), (0, 0, 1.2), 150, "#b9c4ff", 3); light("AREA", (1.5, 4, 3.5), (0, 0, 1.4), 520, "#ff9e7a", 2)
WHO = {
    "me": dict(cap="#ff6b4a", vest="#ff6b4a", top="#4a63c8", arm="wave", mouth="open"),
    "me_tired": dict(cap="#ff6b4a", vest="#ff6b4a", top="#4a63c8", eyes="closed", mouth="flat", tired=True, brow=-1),
    "mom": dict(style="perm", hair="#5b4640", top="#d9739a", low="#6d5a8c", eyes="smile", arm="hold", old=True),
    "bro": dict(style="bowl", hair="#33241f", top="#45b58a", low="#3b4a78", arm="wave", mouth="open"),
    "gi": dict(style="short", hair="#4b4541", top="#6c7a5a", low="#3c3f4c", vest="#ffc24a", tired=True, mouth="smile", brow=-1, arm="hold", glasses=False),
    "boss": dict(style="part", hair="#6a6462", top="#8a6b4f", low="#3c3f4c", glasses=True, arm="chin"),
    "granny": dict(style="perm", hair="#e6e2e4", top="#a988c9", low="#7d6a9a", eyes="smile", arm="hold", old=True),
    "suit": dict(style="part", hair="#1f1a1e", top="#2f3550", low="#2f3550", glasses=True, mouth="smile"),
    "young": dict(style="bowl", hair="#7a4a2c", top="#f4a742", low="#3b4a78", vest="#3fa7d6", mouth="open"),
    "tenant": dict(style="bob", hair="#3b2620", top="#f1d8a8", low="#5d7aa8", mouth="sad", brow=-1),
    "love": dict(style="bob", hair="#7b3f2c", top="#fff0e6", low="#6fae8c", vest="#5fb08a", eyes="smile", mouth="open", arm="hold"),
    "kid": dict(style="bob", hair="#2e2020", top="#ff9db0", low="#6ea4e0", arm="wave", mouth="open", sc=.78),
}
def dog(par):
    par = part(node(par=par), "head") if LOW[0] else par
    f = mat("#e8b878", .8); w = mat("#fff3e0", .8); d = mat("#22161a", .25, coat=.6)
    ball((0, .1, .4), .34, f, (.9, 1.1, .95), par=par); ball((0, -.18, .36), .22, w, (.9, .6, 1.1), par=par); ball((0, -.18, .92), .36, f, (1.05, .95, .92), par=par); ball((0, -.47, .82), .16, w, (1.15, .8, .8), par=par); ball((0, -.6, .87), .06, d, (1.2, .7, .8), par=par)
    for s in (-1, 1):
        ball((s * .14, -.5, .99), .05, d, par=par); ball((s * .3, -.08, 1.12), .15, mat("#b97e48", .8), (.6, .5, 1.3), (0, s * 38, 0), par=par); cyl((s * .17, -.2, .12), .085, .26, w, par=par); ball((s * .17, -.24, .06), .1, w, (1, 1.2, .6), par=par)
    tube([(0, .42, .42), (.05, .62, .6), (.12, .56, .82)], .07, f, par); ring((0, -.13, .66), .235, .04, mat("#ff6b4a"), (14, 0, 0), par)
def portrait(who, out, w=640, h=720, smp=64):
    reset(w, h, smp, True); studio(); g = node(rot=(0, 0, 14 if who != "suit" else -12))
    if who == "dog": parcel((0, .1, .2), 1.05, g); dog(node((0, -.05, .34), par=g)); cam((0, -7, 1.6), (0, 0, .86), 85)
    else:
        a = dict(WHO[who]); person(g, **a)
        if who in ("gi",): cyl((0, -.6, .74), .1, .22, mat("#fff8ea", .5), par=g, r2=.125); ring((0, -.6, .72), .115, .02, "#c8553d", par=g)
        if who == "suit":
            ball((0, -.17, .86), .2, mat("#ffffff", .6), (.8, .82, 1), par=g); box((0, -.355, .78), (.085, .03, .3), "#ff6b4a", .02, (8, 0, 0), par=g)
        if who == "mom": ball((0, -.62, .72), .16, mat("#e9e4f4", .3), (1.2, 1, .6), par=g)
        if who == "granny": cyl((0, -.6, .72), .12, .2, mat("#ffe7b8", .25), par=g, r2=.13)
        if who == "kid": cam((0, -7.5, 1.45), (0, 0, 1.06), 118)
        else: cam((0, -7.5, 1.85), (0, 0, 1.36), 98)
    shoot(out)
if __name__ == "__main__":
    a = sys.argv[1:]; out = a[0]; smp = int(a[1])
    for w in a[2:]: portrait(w, f"{out}/{w}.png", *( (640, 720, smp) if smp > 30 else (320, 360, smp)))

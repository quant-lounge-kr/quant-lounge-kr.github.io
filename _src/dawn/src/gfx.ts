/** 움직이는 3D: 동네 길과 할 일 장소(Stage), 직접 배송 아파트(Porch). app.js와 따로 받아서 준비되면 켜진다 */
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type ActId = "work" | "study" | "body" | "people" | "home" | "rest";
export interface Look { month: number; home: string; ride: string; tired: boolean }
type O = T.Object3D;
const lib = new Map<string, O>(), mats = new Map<string, T.MeshStandardMaterial>();
const LEAF = new T.MeshStandardMaterial({ roughness: .85 }), GRASS = new T.MeshStandardMaterial({ roughness: 1 }), WALK = new T.MeshStandardMaterial({ roughness: .9 });
const PAL: Record<string, [string, string, string, string]> = { spring: ["#ffb0ca", "#9fd07c", "#ddd3e2", "#ffd9b8"], summer: ["#4fba66", "#7cc862", "#ddd3e2", "#ffe6b0"], fall: ["#f58a3a", "#dcb257", "#ddd0d8", "#ffcf9a"], winter: ["#f4f7ff", "#eef2ff", "#f6f8ff", "#ffe0d0"] };
const seasonOf = (m: number) => (m <= 2 || m === 12 ? "winter" : m <= 5 ? "spring" : m <= 8 ? "summer" : "fall");
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), io = (t: number) => t * t * (3 - 2 * t), back = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2, sin = Math.sin;
const swap = (m: T.MeshStandardMaterial) => {
  const c = m.color; if (c.g > .9 && c.r < .1 && c.b < .1) return LEAF;
  const k = [c.getHexString(), m.roughness.toFixed(2), m.emissive.getHexString(), m.emissiveIntensity.toFixed(1)].join();
  if (!mats.has(k)) mats.set(k, new T.MeshStandardMaterial({ color: c, roughness: m.roughness, metalness: 0, emissive: m.emissive, emissiveIntensity: Math.min(1.1, m.emissiveIntensity * .5) })); return mats.get(k)!;
};
const get = (n: string) => { const o = lib.get(n); if (!o) throw Error("모형 없음 " + n); const c = o.clone(true); return c; };
const box = (w: number, h: number, d: number, m: T.Material, x = 0, y = 0, z = 0) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.receiveShadow = true; return b; };

/** 관절 있는 인형 */
class Doll {
  o: O; head!: O; armL!: O; armR!: O; legL!: O; legR!: O;
  constructor(n: string) { this.o = get(n); this.o.traverse((c) => { const k = c.name.split("__")[1]; if (k) (this as unknown as Record<string, O>)[k] = c; }); }
  pose(p: { aL?: number; aR?: number; lL?: number; lR?: number; hx?: number; hy?: number; hz?: number; wave?: number }) {
    this.armL?.rotation.set(p.aL || 0, 0, -(p.wave || 0)); this.armR?.rotation.set(p.aR || 0, 0, 0); this.legL?.rotation.set(p.lL || 0, 0, 0); this.legR?.rotation.set(p.lR || 0, 0, 0); this.head?.rotation.set(p.hx || 0, p.hy || 0, p.hz || 0);
  }
  hand(s: "armL" | "armR", o: O) { this[s].add(o); o.position.set(s === "armL" ? -.13 : .13, -.47, .13); return o; }
}
const lights = (s: T.Scene, shadow: boolean, gl: T.WebGLRenderer) => {
  const env = new T.PMREMGenerator(gl); s.environment = env.fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .38; env.dispose();
  s.add(new T.HemisphereLight("#f0ecff", "#e6b49c", 1.75)); const sun = new T.DirectionalLight("#ffe6c4", 2.5); sun.position.set(-5, 8.5, 7); s.add(sun, sun.target);
  if (shadow) { sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -5, near: 1, far: 30 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 4; }
  const rim = new T.DirectionalLight("#ff9e7a", .9); rim.position.set(4, 5, -7); s.add(rim); return sun;
};

const LAP = 34;
class Stage {
  s = new T.Scene(); cam = new T.PerspectiveCamera(30, 1, .5, 80); sun: T.DirectionalLight; street = new T.Group(); ring: { o: O; x: number }[] = []; dash = new T.Group(); city = new T.Group(); homeAt = new T.Group(); rideAt = new T.Group();
  me = new Doll("me"); sleepy = new Doll("me_tired"); wheels: O[] = []; look: Look | null = null; off = 0; cityOff = 0; sets = new Map<ActId, { g: T.Group; tick: (t: number) => void }>(); boxes: { o: O; t: number; from: T.Vector3; to: T.Vector3 }[] = []; coins: { o: O; t: number; v: T.Vector3 }[] = [];
  run: { steps: { a: ActId | "idle"; n: number; at: number; d: number }[]; t: number; len: number; step: number; on: (i: number) => void; end: () => void; shot: number } | null = null; dirty = true;
  constructor(gl: T.WebGLRenderer) {
    this.sun = lights(this.s, true, gl); const st = this.street, road = new T.MeshStandardMaterial({ color: "#6d6a8e", roughness: .9 }), line = new T.MeshStandardMaterial({ color: "#ffe6a8", roughness: .8 });
    st.add(box(70, .2, 2.1, road, 0, -.12, 1.6), box(70, .2, .42, WALK, 0, -.03, .4), box(70, .2, 14, GRASS, 0, -.08, -6.8), box(70, .2, 8, WALK, 0, -.03, 6.6));
    for (let i = 0; i < 32; i++) this.dash.add(box(.62, .02, .08, line, -17 + i * (LAP / 32), -.01, 1.62)); st.add(this.dash);
    const put = (n: string | O, x: number, z: number, k = 1, r = 0) => { const o = typeof n === "string" ? get(n) : n; o.scale.setScalar(k); o.rotation.y = r; o.position.z = z; st.add(o); this.ring.push({ o, x }); };
    put(this.homeAt, -1.45, -1.45, 1, .16); put("tree", 1.75, -.95, 1.1); put("tree", 3.2, -2, 1.35); put("tree", -3.75, -1.5, 1.25); put("lamp", .95, .38); put("post", 3.55, .42);
    ([["house_shop", 6.4], ["house_villa", 10.4], ["house_semi", 14.2], ["house_room", 17.6], ["house_depot", -14.4], ["house_villa", -10.6], ["house_shop", -7]] as const).forEach(([n, x], i) => { put(n, x, -1.6, 1, (i % 3 - 1) * .1); put("tree", x + 1.95, -.8 - (i % 2), .9 + (i % 3) * .15); if (i % 2) put("lamp", x - 1.7, .38); });
    const c = get("city"); c.position.set(0, 0, -9.5); const c2 = c.clone(); c2.position.x = 34; this.city.add(c, c2); st.add(this.city);
    const sunBall = new T.Mesh(new T.CircleGeometry(2.7, 48), new T.MeshBasicMaterial({ color: "#fff0c0", toneMapped: false })); sunBall.position.set(4.4, 7, -24); st.add(sunBall);
    st.add(this.rideAt, this.me.o, this.sleepy.o); this.s.add(st); this.buildSets(); this.cast(this.s);
    const cg = new T.CylinderGeometry(.13, .13, .045, 18).rotateX(Math.PI / 2), cm = new T.MeshStandardMaterial({ color: "#ffc93c", roughness: .3, emissive: "#c98200", emissiveIntensity: .5 });
    for (let i = 0; i < 14; i++) { const o = new T.Mesh(cg, cm); o.visible = false; this.s.add(o); this.coins.push({ o, t: 9, v: new T.Vector3() }); }
    for (let i = 0; i < 5; i++) { const o = get("parcel"); o.visible = false; st.add(o); this.boxes.push({ o, t: 9, from: new T.Vector3(), to: new T.Vector3() }); }
  }
  cast(o: O) { o.traverse((c) => { if ((c as T.Mesh).isMesh && !c.parent?.name.startsWith("city")) { c.castShadow = !(c as T.Mesh).geometry.type.startsWith("Box") && !c.parent?.name.startsWith("set_"); c.receiveShadow = true; } }); }
  buildSets() {
    const mk = (a: ActId, f: (g: T.Group) => (t: number) => void) => { const g = new T.Group(); g.add(get("set_" + a)); const tick = f(g); g.visible = false; this.s.add(g); this.sets.set(a, { g, tick }); };
    const put = (g: O, d: Doll, x: number, y: number, z: number, r = 0) => { d.o.position.set(x, y, z); d.o.rotation.y = r; g.add(d.o); return d; };
    mk("study", (g) => { const m = put(g, new Doll("me"), 0, .08, -.28); return (t) => { m.pose({ aL: -1.15 + sin(t * 9) * .06, aR: -1.2 + sin(t * 22) * .09, hx: .22 + sin(t * 4) * .05, hy: sin(t * 5) * .14 }); }; });
    mk("body", (g) => { const m = put(g, new Doll("me"), 0, .07, .35), a = m.hand("armL", get("dumbbell")), b = m.hand("armR", get("dumbbell")); a.scale.setScalar(1.15); b.scale.setScalar(1.15); return (t) => { const k = sin(t * 9); m.pose({ aL: -1.05 - k * .95, aR: -1.05 + k * .95, hz: k * .06, hx: -.05 }); m.o.position.y = .07 + Math.abs(sin(t * 9)) * .06; }; });
    mk("people", (g) => { const m = put(g, new Doll("me"), -1.2, 0, .35, 1.0), y = put(g, new Doll("gi"), 1.2, 0, .35, -1.0), a = m.hand("armR", get("cup")), b = y.hand("armL", get("cup")); a.scale.setScalar(1.3); b.scale.setScalar(1.3); return (t) => { const k = Math.max(0, sin(t * 5)); m.pose({ aR: -1.0 - k * .75, hx: -k * .12, hz: sin(t * 5) * .06 }); y.pose({ aL: -1.0 - k * .75, hx: -k * .12, hz: -sin(t * 5) * .06 }); m.o.position.y = k * .06; y.o.position.y = k * .06; }; });
    mk("home", (g) => { const m = put(g, new Doll("me"), -1.5, -.34, .75, 1.15), o = put(g, new Doll("mom"), 0, -.1, -.62), b = put(g, new Doll("bro"), 1.5, -.34, .75, -1.15); return (t) => { m.pose({ lL: -1.5, lR: -1.5, aR: -1.1 - Math.max(0, sin(t * 7)) * .5, hz: sin(t * 5) * .05 }); b.pose({ lL: -1.5, lR: -1.5, aL: -1.1 - Math.max(0, sin(t * 7 + 2)) * .5, hz: sin(t * 6) * .07 }); o.pose({ aL: -.7, aR: -.7 - Math.max(0, sin(t * 6)) * .5, hz: sin(t * 4) * .09 }); }; });
    mk("rest", (g) => { const m = new Doll("me_tired"), q = new T.Group(); q.add(m.o); q.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, .8, -.6), new T.Vector3(-1, 0, 0), new T.Vector3(0, .6, .8))); q.position.set(.52, 1.18, .02); m.pose({ hz: .05 }); g.add(q); const b = get("blanket"); b.position.set(.6, 1.1, .02); g.add(b); return (t) => { const k = sin(t * 3); b.scale.y = 1.55 + k * .1; m.head.rotation.z = .05 + k * .04; }; });
  }
  set(l: Look) {
    const p = PAL[seasonOf(l.month)]; LEAF.color.set(p[0]); GRASS.color.set(p[1]); WALK.color.set(p[2]); this.sun.color.set(p[3]);
    if (l.home !== this.look?.home) { this.homeAt.clear(); this.homeAt.add(get("house_" + l.home)); this.cast(this.homeAt); }
    if (l.ride !== this.look?.ride) { this.rideAt.clear(); this.rideAt.add(get("ride_" + l.ride)); this.cast(this.rideAt); this.wheels = []; this.rideAt.traverse((c) => { if (c.name.includes("__wheel")) this.wheels.push(c); }); }
    this.look = { ...l }; this.dirty = true;
  }
  play(plan: ActId[], many: boolean, on: (i: number) => void, end: () => void) {
    this.run?.end(); const u: { a: ActId | "idle"; n: number; at: number; d: number }[] = []; plan.forEach((a) => { const f = u.find((x) => x.a === a); if (f) f.n++; else u.push({ a, n: 1, at: 0, d: 0 }); });
    const raw = u.reduce((s, x) => s + (x.a === "work" ? 1.7 : 1.15), 0), k = Math.min(1, (many ? 2.4 : 3.6) / raw); let at = 0; u.forEach((x) => { x.at = at; x.d = (x.a === "work" ? 1.7 : 1.15) * k; at += x.d; }); if (u[u.length - 1].a !== "work") { u.push({ a: "idle", n: 0, at, d: .38 }); at += .38; }
    this.run = { steps: u, t: 0, len: at, step: -1, on, end, shot: 0 };
  }
  stop() { const r = this.run; this.run = null; this.off = 0; this.dirty = true; r?.end(); }
  burst(x: number, y: number, z: number, n: number) { let k = 0; for (const c of this.coins) if (c.t > 1 && k++ < n) { c.t = 0; c.o.position.set(x, y, z); c.v.set((Math.random() - .5) * 3, 3 + Math.random() * 2.2, 1 + Math.random()); c.o.visible = true; } }
  tick(t: number, dt: number): void {
    const r = this.run, bike = this.look?.ride === "bike"; let cur: { a: ActId | "idle"; n: number; at: number; d: number } | null = null, prev: ActId | "idle" | null = null, u = 0;
    if (r) { r.t += dt; if (r.t >= r.len) { this.stop(); return this.tick(t, 0); } const i = r.steps.findIndex((x) => r.t < x.at + x.d); cur = r.steps[i]; prev = i ? r.steps[i - 1].a : null; u = (r.t - cur.at) / cur.d; if (i !== r.step) { r.step = i; r.shot = 0; r.on(cur.a === "idle" ? -1 : i); } }
    // 장면은 옆으로 밀려 들어온다 (앞 장면을 밀어내면서)
    const W = 10.6, inn = prev ? io(clamp((u * cur!.d) / .26)) : 1, isSt = (a: string | null) => !a || a === "work" || a === "idle", work = isSt(cur?.a ?? null);
    this.sets.forEach((x, a) => { const now = cur?.a === a, was = prev === a && inn < 1; x.g.visible = now || was; if (now || was) { x.g.position.x = now ? (1 - inn) * W : -inn * W; x.tick(t); } });
    this.street.visible = work || (isSt(prev) && inn < 1); this.street.position.x = work ? (1 - inn) * W : -inn * W;
    // 길: 한 바퀴 돌아 다시 집 앞으로
    const go = cur?.a === "work" ? clamp((u - .1) / .82) : 0, was = this.off; this.off = io(go) * LAP; const v = Math.max(0, this.off - was); this.cityOff = (this.cityOff + v * .16) % 34;
    for (const { o, x } of this.ring) o.position.x = ((x - this.off + LAP * 2.5) % LAP) - LAP / 2; this.dash.position.x = -(this.off % (LAP / 32)); this.city.position.x = -this.cityOff;
    const riding = go > 0 && go < 1, ride = this.rideAt, sp = riding ? io(clamp(go / .15)) * io(clamp((1 - go) / .15)) : 0;
    ride.position.set((bike ? -.1 : -.62) + sp * .55, Math.abs(sin(t * 26)) * .035 * sp, 1.68); ride.rotation.set(0, .17 * (1 - sp), sp * .035 * (go < .3 ? 1 : go > .75 ? -1.6 : 0)); this.wheels.forEach((w) => { w.rotation.z -= v / .28; });
    const tired = !!this.look?.tired, m = tired ? this.sleepy : this.me; this.me.o.visible = !tired; this.sleepy.o.visible = tired; const hop = cur?.a === "work" ? io(clamp(u / .1)) * io(clamp((1 - u) / .08)) : 0, o = m.o;
    if (bike) { o.position.set(2.02 + (ride.position.x + .02 - 2.02) * hop, sin(hop * Math.PI) * .9 + .4 * hop + ride.position.y, 1.85 - .17 * hop); o.rotation.set(0, -.2 + (Math.PI / 2 + .1) * hop, 0); o.scale.setScalar(1 - .12 * hop); }
    else { o.position.set(2.02 - 1.3 * hop, sin(hop * Math.PI) * .9 + hop * .3, 1.85 - .2 * hop); o.rotation.set(0, -.2, 0); o.scale.setScalar(Math.max(.001, 1 - hop)); o.visible = hop < .98; }
    const w = t % 6, wav = !r && !tired && w < 1.6 ? sin(clamp(w / .3) * Math.PI / 2) * clamp((1.6 - w) / .3) : 0, br = sin(t * 2.2);
    if (hop > .5 && bike) m.pose({ aL: -1.1, aR: -1.1, lL: -1.35, lR: -1.35, hx: -.05 }); else m.pose({ wave: wav * (2.35 + sin(t * 13) * .28), aR: br * .05, hx: tired ? .24 + br * .06 : br * .02, hz: wav * .1, hy: !r && !tired ? sin(t * .7) * .16 : 0 }); if (!hop) o.scale.y = 1 + br * .008;
    if (r && cur?.a === "work") { const want = Math.min(4, 2 + cur.n); if (go > .16 + r.shot * (.62 / want) && r.shot < want) { r.shot++; const b = this.boxes.find((x) => x.t > 1); if (b) { b.t = 0; b.from.set(ride.position.x - .5, 1.5, 1.4); b.to.set(-3 + Math.random() * 1.5, .5, -.6); b.o.visible = true; } this.burst(.3, 1.8, 1.9, 3); } }
    for (const b of this.boxes) if (b.t <= 1) { b.t += dt * 2.6; const k = Math.min(1, b.t); b.o.position.lerpVectors(b.from, b.to, k); b.o.position.y += sin(k * Math.PI) * 1.5; b.o.rotation.set(k * 5, k * 4, 0); if (b.t > 1) b.o.visible = false; }
    for (const c of this.coins) if (c.t <= 1) { c.t += dt * 1.25; c.v.y -= dt * 9; c.o.position.addScaledVector(c.v, dt); c.o.rotation.y += dt * 12; if (c.t > 1) c.o.visible = false; }
    // 카메라: 길과 방을 오간다
    const a = this.cam.aspect, sway = sin(t * .5) * .14, q = !r ? 0 : work ? (prev && !isSt(prev) ? 1 - inn : 0) : isSt(prev) && prev ? inn : 1, mix = (x: number, y: number) => x + (y - x) * q, tan = mix(6.15 / 2 / 12.6, 5.3 / 2 / 9.8) / Math.min(a, 1.25); this.cam.fov = 2 * Math.atan(tan) * 57.3;
    const y = mix(3.9, 3.3), z = mix(14.2, 9.8), low = this.pad; this.cam.position.set(mix(.35, 0) + sway + sp * .4, y, z); this.cam.lookAt(mix(.15, 0), mix(.62, .8) + (tan * z) * low, 0); this.cam.updateProjectionMatrix();
  }
  /** 화면 아래쪽 여백(0 = 가운데) */ pad = .3;
  get busy() { return !!this.run || this.coins.some((c) => c.t <= 1); }
}

/** 직접 배송: 단추 위치에 맞춰 문을 세운다 (단위 = 화면 픽셀) */
class Porch {
  s = new T.Scene(); cam = new T.OrthographicCamera(0, 1, 0, 1, -1000, 1000); doors = new Map<string, { o: O; leaf: O; t: number; who: Doll | null; w: number; k: number; x: number; y: number }>(); fly: { o: O; t: number; to: [number, number]; d: string; k: number }[] = []; me = new Doll("me"); from: [number, number, number] = [0, 0, 1]; swing = 9; sad = 9; W = 1; H = 1; pool: Doll[] = [];
  constructor(gl: T.WebGLRenderer) { lights(this.s, false, gl); this.s.add(this.me.o); for (let i = 0; i < 4; i++) { const o = get("parcel"); o.visible = false; this.s.add(o); this.fly.push({ o, t: 9, to: [0, 0], d: "", k: 1 }); } this.pool = ["granny", "kid", "tenant", "young", "dog", "suit", "mom", "bro"].map((n) => { const d = new Doll(n); d.o.visible = false; this.s.add(d.o); return d; }); }
  lay(W: number, H: number, doors: [string, DOMRect][], belt: DOMRect, ox: number, oy: number) {
    this.W = W; this.H = H; Object.assign(this.cam, { left: 0, right: W, top: H, bottom: 0 }); this.cam.position.z = 500; this.cam.updateProjectionMatrix();
    for (const [n, r] of doors) { let d = this.doors.get(n); if (!d) { const o = get("door"); let leaf = o; o.traverse((c) => { if (c.name.includes("__leaf")) leaf = c; }); this.s.add(o); d = { o, leaf, t: 9, who: null, w: 0, k: 1, x: 0, y: 0 }; this.doors.set(n, d); } d.k = Math.min(r.height * .87 / 1.7, r.width * .5 / 1.08); d.x = r.left - ox + r.width * .3; d.y = H - (r.bottom - oy) + 3; d.o.scale.setScalar(d.k); d.o.position.set(d.x, d.y, 0); d.o.rotation.set(.1, .3, 0); }
    const k = belt.height * .84 / 2.35; this.me.o.scale.setScalar(k); this.from = [belt.right - ox - k * 1.05, H - (belt.bottom - oy) + 8, k]; this.me.o.position.set(this.from[0], this.from[1], 200); this.me.o.rotation.set(.12, -.45, 0);
  }
  hit(d: string) { this.swing = 0; const b = this.fly.find((x) => x.t > 1); if (!b) return; const at = this.doors.get(d); b.t = 0; b.d = d; b.to = at ? [at.x, at.y + at.k * .3] : [this.W / 2, this.from[1] + 130]; b.k = at ? at.k * .9 : 40; b.o.visible = true; }
  miss() { this.sad = 0; }
  tick(t: number, dt: number) {
    this.swing += dt * 4; this.sad += dt * 2.2; const g = this.swing < 1 ? sin(this.swing * Math.PI) : 0, no = this.sad < 1; this.me.pose({ aL: -g * 2.3, aR: -g * 2.3, hy: no ? sin(this.sad * 18) * .4 : 0, hx: no ? .2 : -g * .15, lL: g * .4 }); this.me.o.position.y = this.from[1] + g * 12 + Math.abs(sin(t * 5)) * 2;
    for (const b of this.fly) if (b.t <= 1) { b.t += dt * 4; const k = Math.min(1, b.t); b.o.position.set(this.from[0] + (b.to[0] - this.from[0]) * k, this.from[1] + 60 + (b.to[1] - this.from[1] - 60) * k + sin(k * Math.PI) * 50, 300); b.o.scale.setScalar(70 + (b.k - 70) * k); b.o.rotation.set(k * 6, k * 5, 0); if (b.t > 1) { b.o.visible = false; const d = this.doors.get(b.d); if (d) { d.t = 0; if (d.who) d.who.o.visible = false; const i = Math.floor(Math.random() * 3); d.who = this.pool.splice(i, 1)[0]; this.pool.push(d.who); this.doors.forEach((x) => { if (x !== d && x.who === d.who) x.who = null; }); } } }
    for (const d of this.doors.values()) { d.t += dt; const a = d.t < 1.5 ? io(clamp(d.t / .12)) * io(clamp((1.5 - d.t) / .25)) : 0; d.leaf.rotation.y = -a * 2; if (d.who) { const o = d.who.o, p = back(clamp((d.t - .06) / .22)) * io(clamp((1.45 - d.t) / .2)); o.visible = p > .02; o.scale.setScalar(Math.max(.01, p) * d.k * .56); o.position.set(d.x + d.k * .08, d.y + Math.abs(sin(d.t * 9)) * d.k * .12, 90); o.rotation.set(.1, .1, 0); d.who.pose({ wave: 2.3 + sin(t * 16) * .3, hz: sin(t * 9) * .1 }); if (d.t > 1.5) { o.visible = false; d.who = null; } } }
  }
}

export class Gfx {
  gl = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" }); el = this.gl.domElement; stage: Stage; porch: Porch | null = null; mode: "stage" | "porch" = "stage"; last = 0; raf = 0; skip = false; calm = matchMedia("(prefers-reduced-motion: reduce)").matches; host: HTMLElement | null = null; ro = new ResizeObserver(() => this.fit()); acc = 0; ratio = Math.min(2, devicePixelRatio || 1); slow = 0;
  constructor() { const g = this.gl; g.toneMapping = T.NeutralToneMapping; g.toneMappingExposure = 1.06; g.shadowMap.enabled = true; g.shadowMap.type = T.PCFSoftShadowMap; g.setPixelRatio(this.ratio); this.stage = new Stage(g); }
  mount(host: HTMLElement, mode: "stage" | "porch") { this.host = host; this.mode = mode; host.append(this.el); if (mode === "porch") this.porch ??= new Porch(this.gl); this.ro.disconnect(); this.ro.observe(host); this.fit(); cancelAnimationFrame(this.raf); this.last = 0; this.loop(performance.now()); }
  unmount(host: HTMLElement) { if (this.host !== host) return; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.host = null; this.el.remove(); this.stage.stop(); }
  fit() { const h = this.host; if (!h || !h.clientWidth) return; this.gl.setSize(h.clientWidth, h.clientHeight, false); this.stage.cam.aspect = h.clientWidth / h.clientHeight; this.stage.dirty = true; this.draw(performance.now() / 1000, 0); }
  draw(t: number, dt: number) { const x = this.mode === "stage" ? this.stage : this.porch!; x.tick(t, dt); this.gl.render(x.s, x.cam); }
  loop = (n: number) => {
    this.raf = requestAnimationFrame(this.loop); const st = this.mode === "stage", busy = !st || this.stage.busy; if (document.hidden) { this.last = n; return; }
    if (this.calm && st) { if (this.stage.dirty) { this.stage.dirty = false; this.draw(0, 0); } return; } if (!busy && (this.skip = !this.skip)) return;
    const ms = this.last ? n - this.last : 16; this.last = n; if (busy && ms < 400) { this.slow = this.slow * .95 + ms * .05; if (this.slow > 30 && this.ratio > 1) { this.ratio = Math.max(1, this.ratio - .5); this.slow = 16; this.gl.setPixelRatio(this.ratio); this.fit(); } } this.draw(n / 1000, Math.min(.06, ms / 1000));
  };
}
export async function boot(base: string, v: string) {
  const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder); const f = await Promise.all(["people", "town", "sets"].map((n) => l.loadAsync(`${base}3d/${n}.glb?v=${v}`)));
  for (const g of f) { g.scene.traverse((c) => { const m = c as T.Mesh; if (m.isMesh) m.material = swap(m.material as T.MeshStandardMaterial); }); for (const c of [...g.scene.children]) { const w = new T.Group(); w.add(c); lib.set(c.name, w); } } const g = new Gfx(); (globalThis as unknown as { dawnGfx: Gfx }).dawnGfx = g; return g;
}

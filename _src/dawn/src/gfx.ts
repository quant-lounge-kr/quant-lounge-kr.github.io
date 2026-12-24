/** 움직이는 3D. 동네(Stage), 직접 배송(Porch), 사건과 엔딩의 인물(Talk). app.js와 따로 받아서 준비되면 켜진다 */
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type ActId = "work" | "study" | "body" | "people" | "home" | "rest";
export interface Look { month: number; year: number; home: string; ride: string; tired: boolean }
export type Mode = "stage" | "title" | "porch" | "talk";
type O = T.Object3D; type Season = "spring" | "summer" | "fall" | "winter";
const lib = new Map<string, O>(), seasonOf = (m: number): Season => (m <= 2 || m === 12 ? "winter" : m <= 5 ? "spring" : m <= 8 ? "summer" : "fall");
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), io = (t: number) => t * t * (3 - 2 * t), back = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2, { sin, cos, abs, max, min, PI, random } = Math, mod = (a: number, b: number) => ((a % b) + b) % b;
const C = (h: string) => new T.Color(h);

/* 재질 5가지. 색과 구석 그늘은 꼭짓점에 구워져 있다 */
const uGlow = { value: 1 };
const std = (o: T.MeshStandardMaterialParameters) => new T.MeshStandardMaterial({ vertexColors: true, metalness: 0, ...o });
const glowMat = std({ roughness: .5 }); glowMat.onBeforeCompile = (s) => { s.uniforms.uGlow = uGlow; s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uGlow;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = vColor.rgb * uGlow;"); };
const MAT: Record<string, T.MeshStandardMaterial> = { clay: std({ roughness: .78 }), gloss: std({ roughness: .24, envMapIntensity: 1.5 }), glow: glowMat, leaf: std({ roughness: .85 }), tint: std({ roughness: .3, envMapIntensity: 1.4 }) };
const CLOUD = std({ roughness: 1, emissive: "#fff", emissiveIntensity: .42 }), cloud = () => { const o = get("cloud"); o.traverse((x) => { if ((x as T.Mesh).isMesh) (x as T.Mesh).material = CLOUD; }); return o; };
const plain = (color: string, roughness = .9) => new T.MeshStandardMaterial({ color, roughness }), GRASS = plain("#fff"), WALK = plain("#fff"), PAVE = plain("#fff");
const get = (n: string) => { const o = lib.get(n); if (!o) throw Error("모형 없음 " + n); return o.clone(true); };
const paint = (o: O, c: T.Material) => { o.traverse((x) => { const m = x as T.Mesh; if (m.isMesh && m.material === MAT.tint) m.material = c; }); return o; };
const tint = new Map<string, T.Material>(), tinted = (c: string, r = .3) => { const k = c + r; if (!tint.has(k)) tint.set(k, std({ color: c, roughness: r, envMapIntensity: 1.4 })); return tint.get(k)!; };
const box = (w: number, h: number, d: number, m: T.Material, x = 0, y = 0, z = 0) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.receiveShadow = true; return b; };
const parts = (o: O, k: string) => { const l: O[] = []; o.traverse((c) => { if (c.name.includes("__" + k)) l.push(c); }); return l; };
const cast = (o: O, on = true) => { o.traverse((c) => { if ((c as T.Mesh).isMesh) { c.castShadow = on; c.receiveShadow = true; } }); return o; };

/* 발밑 그늘 */
let blobTex: T.Texture | null = null;
const blob = (w: number, d: number, a = .42) => { if (!blobTex) { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!, g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, "rgba(38,24,70,1)"); g.addColorStop(.5, "rgba(38,24,70,.55)"); g.addColorStop(1, "rgba(38,24,70,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); blobTex = new T.CanvasTexture(c); } const m = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: a, depthWrite: false })); m.position.y = .014; m.renderOrder = 1; return m; };
/** 비우면서 그 자리에서 만든 것(간판, 그늘, 바닥)은 메모리도 돌려준다. 받아 온 모형은 함께 쓰니 그대로 둔다 */
const empty = (g: O) => { g.traverse((c) => { const m = c as T.Mesh; if (!m.isMesh || m.geometry.type === "BufferGeometry" || m.geometry === coinG || m.geometry === paperG) return; m.geometry.dispose(); const k = m.material as T.MeshStandardMaterial; if (k.map && k.map !== blobTex) k.map.dispose(); if (k !== PAVE && k !== WALK && k !== GRASS) k.dispose(); }); g.clear(); };
/* 간판 */
const sign = (text: string, bg: string, fg: string, w: number, h: number) => { const c = document.createElement("canvas"); c.width = 384; c.height = Math.round(384 * h / w); const x = c.getContext("2d")!; x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = fg; x.lineWidth = 7; x.strokeRect(10, 10, c.width - 20, c.height - 20); x.fillStyle = fg; x.textAlign = "center"; x.textBaseline = "middle"; let s = c.height * .62; do x.font = `400 ${s -= 2}px "Bagel S", "Pret S", sans-serif`; while (x.measureText(text).width > c.width - 46 && s > 12); x.fillText(text, c.width / 2, c.height / 2 + s * .04); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: "#fff", emissiveIntensity: .35, roughness: .6 })); };

/* 하늘: 위아래 색, 해, 별. 화면 전체에 깐다 */
class Sky {
  u = { top: { value: C("#5a55d6") }, bot: { value: C("#ffb3a0") }, sun: { value: new T.Vector2(.68, .78) }, glow: { value: C("#fff0c0") }, disc: { value: 1 }, star: { value: 0 }, asp: { value: 1 }, hz: { value: .4 }, t: { value: 0 } };
  mesh = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: this.u, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}", fragmentShader: `varying vec2 v;uniform vec3 top,bot,glow;uniform vec2 sun;uniform float disc,star,asp,hz,t;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
void main(){float y=clamp((v.y-hz)/(1.-hz),0.,1.);vec3 c=mix(bot,top,pow(y,.8));vec2 d=(v-sun)*vec2(asp,1.);float r=length(d);c+=glow*(.34*exp(-r*3.2)+.3*exp(-r*11.));c=mix(c,glow*1.04+.05,disc*smoothstep(.112,.106,r));
vec2 g=v*vec2(asp,1.)*26.;vec2 i=floor(g);float k=h(i);vec2 q=fract(g)-vec2(.2+.6*h(i+3.),.2+.6*h(i+7.));c+=star*step(.8,k)*smoothstep(.09,.0,length(q))*(.65+.35*sin(t*3.+k*60.))*y*1.6;
c+=(h(v*913.)-.5)*.012;gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}` }));
  constructor() { this.mesh.frustumCulled = false; this.mesh.renderOrder = -10; }
}
const DAWN: Record<Season, [string, string]> = { spring: ["#6f86ee", "#ffc9cf"], summer: ["#4a9cf2", "#ffe3b0"], fall: ["#6a58cf", "#ffab7c"], winter: ["#5a70d8", "#f6d6ea"] };
/** [시각, 하늘 위, 아래, 햇빛 색, 햇빛, 주변빛, 등불, 별] 한 달이 지날 때 하루가 흐른다 */
type Key = [number, string, string, string, number, number, number, number];
const DAY: Key[] = [[0, "", "", "#ffe0bd", 2.5, 1.5, .62, 0], [.24, "#3f9cf4", "#cfeeff", "#fff4de", 3, 1.75, .3, 0], [.52, "#5a48bd", "#ff9563", "#ffa56a", 2.7, 1.25, .8, 0], [.74, "#11123c", "#4d3f97", "#8f9dff", 1.15, .95, 1.7, 1], [1, "", "", "#ffe0bd", 2.5, 1.5, .62, 0]];
const RAIN: Key = [0, "#5d6d94", "#b4c0d6", "#d6e0f2", 1.35, 1.6, .8, 0];

const lights = (s: T.Scene, shadow: boolean, gl: T.WebGLRenderer) => {
  const env = new T.PMREMGenerator(gl); s.environment = env.fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .32; env.dispose();
  const hemi = new T.HemisphereLight("#efeaff", "#e9b59a", 1.5), sun = new T.DirectionalLight("#ffe6c4", 2.5), rim = new T.DirectionalLight("#ff9e7a", .9); sun.position.set(-5, 8.5, 7); rim.position.set(4, 5, -7); s.add(hemi, sun, sun.target, rim);
  if (shadow) { sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -5, near: 1, far: 32 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; } return { hemi, sun, rim };
};

/** 관절 있는 인형. 눈을 깜빡이고 말을 한다 */
interface Pose { aL?: number; aR?: number; lL?: number; lR?: number; hx?: number; hy?: number; hz?: number; wave?: number; both?: number }
class Doll {
  o: O; head!: O; armL!: O; armR!: O; legL!: O; legR!: O; eyes!: O; mouth!: O; talk!: O; seed = random() * 9; shut = 0; say = 0;
  constructor(public n: string) { this.o = get(n); this.o.traverse((c) => { const k = c.name.split("__")[1]; if (k) (this as unknown as Record<string, O>)[k] = c; }); if (this.talk) this.talk.visible = false; cast(this.o); }
  pose(p: Pose) { this.armL?.rotation.set(p.aL || 0, 0, -(p.wave || 0) - (p.both || 0)); this.armR?.rotation.set(p.aR || 0, 0, p.both || 0); this.legL?.rotation.set(p.lL || 0, 0, 0); this.legR?.rotation.set(p.lR || 0, 0, 0); this.head?.rotation.set(p.hx || 0, p.hy || 0, p.hz || 0); }
  live(t: number) { const k = (t + this.seed) % 3.7, b = k < .13 ? abs(k / .065 - 1) : 1; if (this.eyes) this.eyes.scale.y = max(.08, b); if (this.talk) { const on = this.say > 0, m = abs(sin(t * 11) * sin(t * 6.3 + 1)); this.talk.visible = on && m > .16; this.mouth.visible = !this.talk.visible; this.talk.scale.set(.85 + m * .25, .35 + m, 1); } }
  walk(t: number, k = 1): Pose { const w = sin(t * 9) * .62 * k; return { lL: w, lR: -w, aL: -w * .8, aR: w * .8, hz: sin(t * 9) * .04 * k }; }
  hand(s: "armL" | "armR", o: O) { this[s].add(cast(o)); o.position.set(s === "armL" ? -.13 : .13, -.47, .13); return o; }
}

/** 눈, 꽃잎, 낙엽, 비 */
class Weather {
  n = 90; m = new T.InstancedMesh(new T.PlaneGeometry(.11, .11), new T.MeshBasicMaterial({ color: "#fff", side: T.DoubleSide, transparent: true, opacity: .95 }), this.n); p = Array.from({ length: this.n }, () => [random() * 13 - 6.5, random() * 8, random() * 8 - 2.6, random() * 6]); d = new T.Object3D(); kind = ""; k = 0;
  constructor() { this.m.frustumCulled = false; }
  set(month: number) { const s = seasonOf(month); this.kind = month === 7 ? "rain" : s === "summer" ? "" : s; (this.m.material as T.MeshBasicMaterial).color.set(this.kind === "rain" ? "#cfe3ff" : s === "winter" ? "#ffffff" : s === "spring" ? "#ffb3cb" : "#ff9a3a"); (this.m.material as T.MeshBasicMaterial).opacity = this.kind === "rain" ? .55 : .95; }
  tick(t: number, dt: number, vx: number) {
    const rain = this.kind === "rain", snow = this.kind === "winter", cnt = !this.kind ? 0 : rain ? this.n : snow ? 80 : 34; this.m.count = cnt; const d = this.d;
    for (let i = 0; i < cnt; i++) { const p = this.p[i]; p[1] -= dt * (rain ? 11 : snow ? .8 : .7) * (.7 + (i % 5) * .12); p[0] += dt * ((rain ? -.8 : sin(t + p[3]) * .5 - .25)) - vx * .5; if (p[1] < 0) { p[1] = 7.5 + random(); p[0] = random() * 13 - 6.5; } p[0] = mod(p[0] + 6.5, 13) - 6.5; d.position.set(p[0], p[1], p[2]); if (rain) { d.rotation.set(0, 0, -.07); d.scale.set(.13, 4.6, 1); } else { d.rotation.set(t * (snow ? .3 : 1.6) + p[3], t + p[3] * 2, p[3]); d.scale.setScalar(snow ? .55 + (i % 4) * .2 : 1); } d.updateMatrix(); this.m.setMatrixAt(i, d.matrix); }
    this.m.instanceMatrix.needsUpdate = true;
  }
}
/** 튀어 나오는 작은 것들 (동전, 하트, 색종이, 먼지) */
class Pops {
  l: { o: O; t: number; v: T.Vector3; life: number; g: number; s: number }[] = [];
  constructor(s: O, mk: () => O, n: number, private size = 1, private flat = false) { for (let i = 0; i < n; i++) { const o = mk(); o.visible = false; s.add(o); this.l.push({ o, t: 9, v: new T.Vector3(), life: 1, g: 9, s: 1 }); } }
  fire(n: number, at: [number, number, number], v: (i: number) => [number, number, number], life = .85, g = 9) { let k = 0; for (const p of this.l) if (p.t >= p.life && k < n) { p.t = 0; p.life = life * (.8 + random() * .4); p.g = g; p.s = this.size * (.8 + random() * .4); p.o.position.set(...at); p.v.set(...v(k++)); p.o.visible = true; } }
  tick(dt: number) { for (const p of this.l) if (p.t < p.life) { p.t += dt; p.v.y -= dt * p.g; p.o.position.addScaledVector(p.v, dt); if (this.flat) p.o.rotation.set(0, sin(p.t * 5) * .5, sin(p.t * 7) * .2); else { p.o.rotation.y += dt * 9; p.o.rotation.x += dt * 3; } const k = p.t / p.life; p.o.scale.setScalar(p.s * max(.001, k < .15 ? k / .15 : k > .7 ? (1 - k) / .3 : 1)); if (k >= 1) p.o.visible = false; } }
  get on() { return this.l.some((p) => p.t < p.life); }
}
const coin = () => new T.Mesh(coinG, coinM), coinG = new T.CylinderGeometry(.14, .14, .045, 22).rotateX(PI / 2), coinM = new T.MeshStandardMaterial({ color: "#ffc93c", roughness: .22, emissive: "#c98200", emissiveIntensity: .55 });
const heartG = (() => { const h = new T.Shape(); h.moveTo(0, -.42); h.bezierCurveTo(-.5, -.08, -.56, .2, -.4, .36); h.bezierCurveTo(-.24, .5, -.06, .42, 0, .22); h.bezierCurveTo(.06, .42, .24, .5, .4, .36); h.bezierCurveTo(.56, .2, .5, -.08, 0, -.42); return new T.ExtrudeGeometry(h, { depth: .1, bevelEnabled: true, bevelSize: .07, bevelThickness: .08, bevelSegments: 4, curveSegments: 10 }).translate(0, 0, -.05); })(), heartM = new T.MeshStandardMaterial({ color: "#ff4d70", roughness: .25, emissive: "#c01840", emissiveIntensity: .35 }), heart = () => new T.Mesh(heartG, heartM);
const paperM = ["#ff6b4a", "#ffc94d", "#45c08a", "#5a8cff", "#c79bff"].map((c) => new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })), paperG = new T.PlaneGeometry(.1, .17), paper = () => new T.Mesh(paperG, paperM[Math.floor(random() * 5)]);
const puffM = plain("#f3eaf4", 1), puffG = new T.IcosahedronGeometry(.16, 2), puff = () => new T.Mesh(puffG, puffM);

const LAP = 34, NEAR = 1.98, ERAS: [string, string, string][][] = [
  [["비디오 대여", "#d8452a", "#fff4d8"], ["PC통신방", "#2f4fa8", "#ffe58a"], ["삐삐·시티폰", "#17805b", "#ffffff"]], [["PC방", "#3a2f86", "#7af0c0"], ["핸드폰 가게", "#ff8a1c", "#ffffff"], ["찜질방", "#a8403a", "#ffe9c0"]],
  [["스마트폰", "#1f2433", "#9fe0ff"], ["커피집", "#6b4a3e", "#ffe9c0"], ["치킨", "#ffc94d", "#a3271a"]], [["카페", "#f3e6d8", "#5a4038"], ["24시 편의점", "#17805b", "#ffffff"], ["셀프 사진", "#ff8fa8", "#ffffff"]], [["무인가게", "#2a2350", "#7af0c0"], ["새벽배송", "#ff6b4a", "#ffffff"], ["로봇 카페", "#e8f2ff", "#2a62d8"]]];
const eraOf = (y: number) => (y < 2002 ? 0 : y < 2008 ? 1 : y < 2014 ? 2 : y < 2020 ? 3 : 4);
interface Step { a: ActId | "idle"; n: number; at: number; d: number }
class Stage {
  s = new T.Scene(); sky = new Sky(); cam = new T.PerspectiveCamera(30, 1, .5, 90); L: ReturnType<typeof lights>; street = new T.Group(); ring: { o: O; x: number; v: number }[] = []; eraAt = new T.Group(); eraRing: { o: O; x: number; v: number }[] = []; dash = new T.Group(); city = new T.Group(); clouds = new T.Group(); homeAt = new T.Group(); rideAt = new T.Group(); rideBlob = blob(3.6, 1.7);
  me = new Doll("me"); sleepy = new Doll("me_tired"); meBlob = blob(1.25, 1.0); wheels: O[] = []; look: Look | null = null; off = 0; cityOff = 0; sets = new Map<ActId, { g: T.Group; tick: (t: number, dt: number) => void }>(); walkers: { d: Doll; x: number; v: number; z: number }[] = []; cars: { o: O; x: number; v: number; w: O[] }[] = []; birds: { o: O; w: O[]; x: number; y: number; z: number }[] = []; cat!: { o: O; head: O; tail: O };
  boxes: { o: O; t: number; from: T.Vector3; to: T.Vector3 }[] = []; coins: Pops; dust: Pops; hearts: Pops; wx = new Weather(); beam: T.Mesh; era = -1; first = true; pal = { leaf: C("#fff"), grass: C("#fff"), walk: C("#fff"), pave: C("#fff"), top: C("#fff"), bot: C("#fff") }; want = { ...this.pal }; tmp = [C("#fff"), C("#fff"), C("#fff"), C("#fff")];
  run: { steps: Step[]; t: number; len: number; step: number; on: (i: number) => void; end: () => void; shot: number; many: boolean } | null = null; title = false; speed = 0; dirty = true; pad = .19; phase = 0;
  constructor(gl: T.WebGLRenderer) {
    this.L = lights(this.s, true, gl); const st = this.street, road = plain("#77739b"), line = plain("#fff3c4", .8), edge = plain("#fffaf0", .8); this.s.add(this.sky.mesh); for (const k in this.want) (this.want as Record<string, T.Color>)[k] = C("#fff");
    st.add(box(80, .2, 2.72, road, 0, -.12, 1.62), box(80, .22, .16, PAVE, 0, -.03, .2), box(80, .2, .5, WALK, 0, -.035, -.1), box(80, .2, 14, GRASS, 0, -.09, -7.3), box(80, .22, .16, PAVE, 0, -.03, 3.04), box(80, .2, 9, WALK, 0, -.035, 7.6), box(80, .01, .05, edge, 0, -.015, .4), box(80, .01, .05, edge, 0, -.015, 2.86));
    for (let i = 0; i < 24; i++) this.dash.add(box(.75, .012, .08, line, -17 + i * (LAP / 24), -.013, 1.5)); const joint = plain("#c9bfd2"); for (let i = 0; i < 34; i++) this.dash.add(box(.03, .01, 9, joint, -17 + i, .068, 7.6)); st.add(this.dash);
    const put = (n: string | O, x: number, z: number, k = 1, r = 0, sh = 0, v = 0) => { const o = typeof n === "string" ? cast(get(n)) : n; o.scale.setScalar(k); o.rotation.y = r; o.position.z = z; if (sh) o.add(blob(sh, sh * .75)); st.add(o); this.ring.push({ o, x, v }); return o; };
    put(this.homeAt, -1.45, -1.75, 1, .16, 4.6); put("tree", 1.95, -1.1, 1.1, 0, 1.7); put("tree", 3.4, -2.2, 1.35, 1, 2); put("tree", -3.95, -1.6, 1.25, 2, 1.9); put("bush", .95, -.75, .9, 0, 1.3); put("bush", -3.35, -.75, 1, 1, 1.4); put("flowers", 2.75, -.62, .95); put("fence", 4.75, -.72); put("lamp", .72, .02); put("post", 3.65, 0); put("bench", 4.75, -.38, 1, 0, 1.4);
    for (let i = 0; i < 4; i++) put("pole", -13 + i * 8.5, -.42); put("stop", 12.3, -.32, .95, 0, 2); put("light", -5.0, 3.3, 1.05, 0); put("vending", 8.35, -.62, .95, .05, 1.2);
    for (let i = 0; i < 6; i++) put(box(.24, .012, 2.3, edge), -5.9 + i * .42, 1.62); for (const x of [6, -9.5, 15]) put(new T.Mesh(new T.CircleGeometry(.24, 20).rotateX(-PI / 2), plain("#5a5678")), x, 2.3).position.y = -.012;
    ([["house_shop", 6.4], ["house_villa", 10.4], ["house_shop", 14.3], ["house_room", 17.9], ["house_depot", -13.8], ["house_semi", -10], ["house_shop", -6.6]] as const).forEach(([n, x], i) => { put(n, x, -1.85, 1, (i % 3 - 1) * .07, 4.4); put("tree", x + 1.98, -1 - (i % 2) * .9, .9 + (i % 3) * .15, i, 1.6); if (i % 2) put("lamp", x - 1.75, .02); if (i % 3 === 0) put("bush", x + 1.6, -.7, .8, i, 1.1); });
    st.add(this.eraAt); const c = cast(get("city"), false), c2 = c.clone(); c.position.z = c2.position.z = -10.5; c2.position.x = 34; this.city.add(c, c2); st.add(this.city);
    for (let i = 0; i < 6; i++) { const o = cloud(); o.position.set(-12 + i * 4.6, 3.7 + (i * 1.3) % 1.7, -13 - (i % 3) * 2); o.scale.setScalar(.8 + (i % 3) * .35); this.clouds.add(o); } this.s.add(this.clouds);
    st.add(this.rideAt, this.rideBlob, this.me.o, this.sleepy.o, this.meBlob); this.s.add(st); this.buildSets();
    this.beam = new T.Mesh(new T.ConeGeometry(.62, 3, 28, 1, true).translate(0, -1.5, 0).rotateZ(PI / 2 - .06), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { a: { value: 0 } }, vertexShader: "varying float k;void main(){k=1.-clamp(position.x/3.,0.,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying float k;uniform float a;void main(){gl_FragColor=vec4(1.,.9,.6,k*k*.4*a);}" })); st.add(this.beam);
    [["granny", -3, .42], ["kid", 6, .85], ["young", 12, .7], ["suit", -11, -.75], ["tenant", 15, -.6]].forEach(([n, x, v], i) => { const d = new Doll(n as string); d.o.add(blob(1.1, .9)); d.o.scale.setScalar(.86); st.add(d.o); this.walkers.push({ d, x: x as number, v: v as number, z: -.02 - (i % 2) * .12 }); });
    [["car", "#5a8cff", 9, -2.6], ["car", "#ffc94d", 24, -3.1], ["bus", "", 40, -2.2]].forEach(([n, col, x, v]) => { const o = cast(get(n as string)); if (col) paint(o, tinted(col as string)); o.add(blob(n === "bus" ? 4.2 : 2.5, 1.4)); o.rotation.y = PI; o.position.z = .92; st.add(o); this.cars.push({ o, x: x as number, v: v as number, w: parts(o, "wheel") }); });
    for (let i = 0; i < 4; i++) { const o = cast(get("bird"), false); o.rotation.y = PI / 2; o.scale.setScalar(1.1); this.s.add(o); this.birds.push({ o, w: [...parts(o, "wingL"), ...parts(o, "wingR")], x: -9 - i * .75, y: 5.4 + (i % 2) * .4 + i * .12, z: -6 - i * .4 }); }
    const k = cast(get("cat")); k.add(blob(.7, .6)); this.cat = { o: k, head: parts(k, "head")[0], tail: parts(k, "tail")[0] }; put(k, 1.45, -.05, 1.05, -.2);
    this.coins = new Pops(this.s, coin, 18); this.dust = new Pops(st, puff, 14); this.hearts = new Pops(this.s, heart, 8, .42, true); st.add(this.wx.m);
    for (let i = 0; i < 6; i++) { const o = cast(get("parcel")); o.visible = false; st.add(o); this.boxes.push({ o, t: 9, from: new T.Vector3(), to: new T.Vector3() }); }
  }
  buildSets() {
    const mk = (a: ActId, f: (g: T.Group) => (t: number, dt: number) => void) => { const g = new T.Group(), r = get("set_" + a); r.traverse((c) => { c.receiveShadow = true; }); g.add(r); const tick = f(g); g.visible = false; this.s.add(g); this.sets.set(a, { g, tick }); };
    const put = (g: O, d: Doll, x: number, y: number, z: number, r = 0) => { d.o.position.set(x, y, z); d.o.rotation.y = r; g.add(d.o); if (y > -.05 && y < .2) { const b = blob(1.3, 1); b.position.set(x, y + .05, z); g.add(b); } return d; };
    mk("study", (g) => { const m = put(g, new Doll("me"), 0, .08, -.28), pg = new T.Mesh(new T.PlaneGeometry(.38, .46).translate(.19, 0, 0).rotateX(-PI / 2), new T.MeshStandardMaterial({ color: "#fffaf0", side: T.DoubleSide })); pg.position.set(0, .92, .62); g.add(pg); return (t) => { const f = (t * 1.3) % 1; pg.rotation.z = io(f) * PI; m.pose({ aL: -1.15 + sin(t * 9) * .06, aR: -1.2 + sin(t * 22) * .09, hx: .2 + sin(t * 4) * .05, hy: sin(t * 5) * .16 }); m.live(t); }; });
    mk("body", (g) => { const m = put(g, new Doll("me"), 0, .07, .35), a = m.hand("armL", get("dumbbell")), b = m.hand("armR", get("dumbbell")); a.scale.setScalar(1.15); b.scale.setScalar(1.15); return (t) => { const k = sin(t * 9); m.pose({ aL: -1.05 - k * .95, aR: -1.05 + k * .95, hz: k * .06, hx: -.05 }); m.o.position.y = .07 + abs(k) * .06; m.o.scale.y = 1 - abs(cos(t * 9)) * .025; m.live(t); }; });
    mk("people", (g) => { const m = put(g, new Doll("me"), -1.2, 0, .35, 1.0), y = put(g, new Doll("gi"), 1.2, 0, .35, -1.0), a = m.hand("armR", get("cup")), b = y.hand("armL", get("cup")); a.scale.setScalar(1.3); b.scale.setScalar(1.3); return (t) => { const k = max(0, sin(t * 5)); m.pose({ aR: -1.0 - k * .75, hx: -k * .12, hz: sin(t * 5) * .06 }); y.pose({ aL: -1.0 - k * .75, hx: -k * .12, hz: -sin(t * 5) * .06 }); m.o.position.y = k * .06; y.o.position.y = k * .06; y.say = 1; m.live(t); y.live(t); }; });
    mk("home", (g) => { const m = put(g, new Doll("me"), -1.5, -.34, .75, 1.15), o = put(g, new Doll("mom"), 0, -.1, -.62), b = put(g, new Doll("bro"), 1.5, -.34, .75, -1.15), st = new Pops(g, puff, 6, .5); let k = 0; return (t, dt) => { m.pose({ lL: -1.5, lR: -1.5, aR: -1.1 - max(0, sin(t * 7)) * .5, hz: sin(t * 5) * .05 }); b.pose({ lL: -1.5, lR: -1.5, aL: -1.1 - max(0, sin(t * 7 + 2)) * .5, hz: sin(t * 6) * .07 }); o.pose({ aL: -.7, aR: -.7 - max(0, sin(t * 6)) * .5, hz: sin(t * 4) * .09 }); o.say = 1; m.live(t); b.live(t); o.live(t); if ((k += dt) > .22) { k = 0; st.fire(1, [random() * .2 - .1, .8, .6], () => [random() * .2 - .1, .9, 0], .8, 0); } st.tick(dt); }; });
    mk("rest", (g) => { const m = new Doll("me_tired"), q = new T.Group(); q.add(m.o); q.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, .8, -.6), new T.Vector3(-1, 0, 0), new T.Vector3(0, .6, .8))); q.position.set(.52, 1.18, .02); m.pose({ hz: .05 }); g.add(q); const b = cast(get("blanket")); b.position.set(.6, 1.1, .02); g.add(b); const k = cast(get("cat")); k.position.set(1.32, 1.4, .1); k.rotation.y = -.5; k.scale.setScalar(.9); g.add(k); const tail = parts(k, "tail")[0]; return (t) => { const w = sin(t * 3); b.scale.y = 1.55 + w * .1; m.head.rotation.z = .05 + w * .04; k.position.y = 1.4 + w * .04; tail.rotation.y = sin(t * 2.4) * .5; }; });
    this.sets.forEach((x) => x.g.traverse((c) => { if ((c as T.Mesh).isMesh && c.parent && !c.parent.name.startsWith("set_")) { let p: O | null = c; while (p && p !== x.g) { if (p.name.startsWith("set_")) return; p = p.parent; } } }));
  }
  set(l: Look) {
    const s = seasonOf(l.month), p = ({ spring: ["#ffa9c6", "#96cf74", "#e6dbe8"], summer: ["#48b562", "#76c65e", "#e6dbe8"], fall: ["#f58434", "#d9ae52", "#e2d5da"], winter: ["#fbfcff", "#f1f4ff", "#f6f8ff"] } as const)[s], w = this.want; w.leaf.set(p[0]); w.grass.set(p[1]); w.walk.set(p[2]); w.pave.set(s === "winter" ? "#ffffff" : "#cbbfd2"); w.top.set(DAWN[s][0]); w.bot.set(DAWN[s][1]); if (this.first) { this.first = false; for (const k in w) (this.pal as Record<string, T.Color>)[k].copy((w as Record<string, T.Color>)[k]); }
    if (l.home !== this.look?.home) { empty(this.homeAt); this.homeAt.add(cast(get("house_" + l.home)), blob(4.8, 3.6)); }
    if (l.ride !== this.look?.ride) { empty(this.rideAt); this.rideAt.add(cast(get("ride_" + l.ride))); this.wheels = parts(this.rideAt, "wheel"); const v = l.ride === "bike" ? [2.2, 1.0] : l.ride === "van" ? [2.8, 1.5] : [4.1, 1.7]; this.rideBlob.scale.set(v[0] / 3.6, 1, v[1] / 1.7); }
    const e = eraOf(l.year); if (e !== this.era) this.build(e); this.city.children.forEach((c) => { c.scale.y = .62 + clamp((l.year - 1998) / 28) * .62; }); this.wx.set(l.month); parts(this.street, "snow").forEach((o) => { o.visible = s === "winter"; });
    this.look = { ...l }; this.dirty = true;
  }
  /** 시대가 바뀌면 간판과 소품이 바뀐다 */
  build(e: number) {
    this.era = e; empty(this.eraAt); this.eraRing = []; const put = (o: O, x: number, z: number, y = 0, r = 0, k = 1) => { o.position.set(0, y, z); o.rotation.y = r; o.scale.setScalar(k); this.eraAt.add(o); this.eraRing.push({ o, x, v: 0 }); };
    [6.4, 14.3, -6.6].forEach((x, i) => { const [t, b, f] = ERAS[e][i], ry = [-.07, .07, -.07][i]; put(sign(t, b, f, 2.4, .42), x + sin(ry) * 1.2, -1.85 + 1.2, 1.3, ry); });
    if (e < 2) put(cast(get("phone")), 9.35, -.55, 0, 0, .95); if (e === 1) for (const x of [-1.6, 6.8, -10.2]) put(get("flagline"), x, .1, 2.9); if (e === 1 || e === 2) put(cast(get("crane"), false), 3.2, -8.2, 0, 0, .95); if (e === 3) put(cast(get("flowers")), 9.3, -.5); if (e === 4) { put(cast(get("charger")), 9.35, -.5, 0, -.1); put(cast(get("charger")), -4.6, -.5); }
  }
  play(plan: ActId[], many: boolean, on: (i: number) => void, end: () => void) {
    this.run?.end(); const u: Step[] = []; plan.forEach((a) => { const f = u.find((x) => x.a === a); if (f) f.n++; else u.push({ a, n: 1, at: 0, d: 0 }); });
    const D = (a: string) => (a === "work" ? 2.0 : 1.25), raw = u.reduce((s, x) => s + D(x.a), 0), k = min(1, (many ? 2.6 : 4) / raw); let at = 0; u.forEach((x) => { x.at = at; x.d = D(x.a) * k; at += x.d; }); if (u[u.length - 1].a !== "work") { u.push({ a: "idle", n: 0, at, d: .42 }); at += .42; }
    this.run = { steps: u, t: 0, len: at, step: -1, on, end, shot: 0, many };
  }
  stop() { const r = this.run; this.run = null; if (!this.title) this.off = 0; this.dirty = true; r?.end(); }
  light(ph: number, q: number, dt: number) {
    const p = this.pal, w = this.want, k = dt ? 1 - Math.exp(-dt * 2.2) : 1; for (const n in w) (p as Record<string, T.Color>)[n].lerp((w as Record<string, T.Color>)[n], k); MAT.leaf.color.copy(p.leaf); GRASS.color.copy(p.grass); WALK.color.copy(p.walk); PAVE.color.copy(p.pave);
    let i = 0; while (i < DAY.length - 2 && ph > DAY[i + 1][0]) i++; const a = DAY[i], b = DAY[i + 1], f = io(clamp((ph - a[0]) / (b[0] - a[0]))), [c1, c2, c3, c4] = this.tmp, col = (h: string, d: T.Color, o: T.Color) => (h ? o.set(h) : o.copy(d)), mix = (n: number) => (a[n] as number) + ((b[n] as number) - (a[n] as number)) * f, u = this.sky.u;
    u.top.value.copy(col(a[1], p.top, c1)).lerp(col(b[1], p.top, c2), f); u.bot.value.copy(col(a[2], p.bot, c3)).lerp(col(b[2], p.bot, c4), f); const sc = this.L.sun.color.set(a[3]).lerp(c1.set(b[3]), f); let sun = mix(4), hem = mix(5), gl = mix(6), star = mix(7);
    const wet = this.wx.kind === "rain" ? .72 : 0; if (wet) { u.top.value.lerp(c1.set(RAIN[1]), wet); u.bot.value.lerp(c1.set(RAIN[2]), wet); sc.lerp(c1.set(RAIN[3]), wet); sun += (RAIN[4] * (star > .5 ? .6 : 1) - sun) * wet; gl = max(gl, .8); star *= .2; }
    // 방 안은 늘 포근한 저녁 불빛
    sun += (2.35 - sun) * q; hem += (1.55 - hem) * q; gl += (.75 - gl) * q; sc.lerp(c1.set("#ffe2bd"), q);
    this.L.sun.intensity = sun; this.L.hemi.intensity = hem; this.L.rim.intensity = .9 - star * .3; uGlow.value = gl; u.star.value = star; CLOUD.emissive.copy(u.bot.value); u.disc.value = 1 - wet; u.glow.value.set(star > .5 ? "#dfe4ff" : "#fff0c0").multiplyScalar(wet ? .5 : 1); const day = ph < .62 ? ph / .62 : (ph - .62) / .38; u.sun.value.set(.7 - day * .1 * sin(ph * PI), .8 + sin(ph * PI * 2) * .06); this.L.sun.position.set(-5 + sin(ph * PI) * 6, 8.5, 7 - sin(ph * PI) * 2);
    (this.beam.material as T.ShaderMaterial).uniforms.a.value = clamp((gl - .9) * 1.6) * (1 - q);
  }
  tick(t: number, dt: number): void {
    const r = this.run, bike = this.look?.ride === "bike"; let cur: Step | null = null, prev: string | null = null, u = 0;
    if (r) { r.t += dt; if (r.t >= r.len) { this.stop(); return this.tick(t, 0); } const i = r.steps.findIndex((x) => r.t < x.at + x.d); cur = r.steps[i]; prev = i ? r.steps[i - 1].a : null; u = (r.t - cur.at) / cur.d; if (i !== r.step) { r.step = i; r.shot = 0; r.on(cur.a === "idle" ? -1 : i); if (cur.a === "home" || cur.a === "people") for (let h = -1; h < 2; h++) this.hearts.fire(1, [h * .75, 1.9 + abs(h) * .2, .9], () => [h * .5, 1.1 + random() * .5, .3], 1.2, 1); } }
    // 장면은 옆으로 밀려 들어온다 (앞 장면을 밀어내면서)
    const W = 10.6, inn = prev ? io(clamp((u * cur!.d) / .3)) : 1, isSt = (a: string | null) => !a || a === "work" || a === "idle", work = isSt(cur?.a ?? null);
    this.sets.forEach((x, a) => { const now = cur?.a === a, was = prev === a && inn < 1; x.g.visible = now || was; if (now || was) { x.g.position.x = now ? (1 - inn) * W : -inn * W; x.tick(t, dt); } });
    this.street.visible = this.clouds.visible = work || (isSt(prev) && inn < 1); this.street.position.x = work ? (1 - inn) * W : -inn * W; this.birds.forEach((b) => { b.o.visible = this.street.visible; });
    // 길: 한 바퀴 돌아 다시 집 앞으로
    const go = cur?.a === "work" ? clamp((u - .1) / .82) : 0; let v: number; if (this.title) { v = dt * 4.6; this.off = mod(this.off + v, LAP); } else { const was = this.off; this.off = io(go) * LAP; v = max(0, this.off - was); } this.cityOff = (this.cityOff + v * .14) % 34; this.speed = dt ? v / dt : 0;
    const wrap = (x: number) => mod(x - this.off + LAP / 2, LAP) - LAP / 2; for (const { o, x } of this.ring) { o.position.x = wrap(x); o.visible = abs(o.position.x) < 11; } for (const { o, x } of this.eraRing) { o.position.x = wrap(x); o.visible = abs(o.position.x) < 11; } this.dash.position.x = -(this.off % (LAP / 24 * 12) % (LAP / 34)) ; this.city.position.x = -this.cityOff; this.dash.children.forEach((c, i) => { if (i < 24) c.position.x = mod(-17 + i * (LAP / 24) - this.off - this.dash.position.x + 17, LAP) - 17; });
    this.clouds.children.forEach((c, i) => { c.position.x = mod(-12 + i * 4.6 + t * (.12 + (i % 3) * .05) - this.cityOff * .5 + 14, 28) - 14; });
    // 살아 있는 동네
    for (const w of this.walkers) { w.x += w.v * dt; const x = wrap(w.x); w.d.o.visible = abs(x) < 7.5; if (!w.d.o.visible) continue; w.d.o.position.set(x, .065 + abs(sin(t * 9 + w.x)) * .03, w.z); w.d.o.rotation.y = w.v > 0 ? 1.25 : -1.25; w.d.pose(w.d.walk(t + w.z * 9, min(1, abs(w.v) + .35))); w.d.live(t); }
    for (const c of this.cars) { c.x += c.v * dt - v * .55; if (c.x < -13) c.x = 15 + random() * 26; c.o.position.x = c.x; c.o.visible = c.x < 13; c.o.position.y = abs(sin(t * 17 + c.v)) * .012; c.w.forEach((w) => { w.rotation.z -= (dt * -c.v + v * .55) / .23; }); }
    for (const b of this.birds) { b.x += dt * 1.15 - v * .06; if (b.x > 11) b.x = -13 - random() * 9; b.o.position.set(b.x, b.y + sin(t * 1.6 + b.z) * .22, b.z); const f = sin(t * 13 + b.z * 3) * .75; b.w[0].rotation.z = f; b.w[1].rotation.z = -f; }
    this.cat.tail.rotation.z = sin(t * 2.2) * .4; this.cat.head.rotation.set(0, sin(t * .8) * .5, sin(t * 1.3) * .08);
    const drive = this.title || (go > 0 && go < 1), ride = this.rideAt, sp = this.title ? 1 : drive ? io(clamp(go / .15)) * io(clamp((1 - go) / .15)) : 0;
    ride.position.set((bike ? -.1 : -.62) + sp * .55, abs(sin(t * 26)) * .03 * sp, NEAR); ride.rotation.set(0, .17 * (1 - sp), sp * .035 * (this.title ? .5 + sin(t * 2) * .4 : go < .3 ? 1 : go > .75 ? -1.6 : 0)); this.rideBlob.position.set(ride.position.x, .012, NEAR + .05); this.wheels.forEach((w) => { w.rotation.z -= v / .28; });
    const nose = ride.position.x + (bike ? .7 : this.look?.ride === "van" ? 1.02 : 1.15); this.beam.position.set(nose, bike ? .95 : .68, NEAR + .2); this.beam.visible = sp > .02 || uGlow.value > 1;
    if (sp > .3 && dt && random() < dt * 16) this.dust.fire(1, [ride.position.x - (bike ? .9 : 1.7), .15, NEAR + random() * .4], () => [-1.6 - random(), .5, 0], .55, 0);
    const tired = !!this.look?.tired && !this.title, m = tired ? this.sleepy : this.me; this.me.o.visible = !tired; this.sleepy.o.visible = tired; const hop = this.title ? 1 : cur?.a === "work" ? io(clamp(u / .1)) * io(clamp((1 - u) / .08)) : 0, o = m.o, X = 1.9, Z = 3.06;
    if (bike) { o.position.set(X + (ride.position.x + .02 - X) * hop, sin(hop * PI) * .9 + .4 * hop + ride.position.y + .06 * (1 - hop), Z + (NEAR - Z) * hop); o.rotation.set(0, -.2 + (PI / 2 - .12) * hop, ride.rotation.z * hop); o.scale.setScalar(1 - .1 * hop); }
    else { o.position.set(X - 1.3 * hop, sin(hop * PI) * .9 + hop * .3 + .06, Z + (NEAR - Z) * hop); o.rotation.set(0, -.2, 0); o.scale.setScalar(max(.001, 1 - hop)); if (hop > .98) o.visible = false; }
    this.meBlob.position.set(X, .085, Z + .04); this.meBlob.visible = hop < .5; m.live(t); const w = t % 6.5, wav = !r && !tired && w < 1.7 ? sin(clamp(w / .3) * PI / 2) * clamp((1.7 - w) / .3) : 0, br = sin(t * 2.2);
    if (hop > .5 && bike) m.pose({ aL: -1.1, aR: -1.1, lL: -1.35, lR: -1.35, hx: -.05 + sin(t * 3) * .03, hy: this.title ? -.45 + sin(t * .9) * .3 : -.2 }); else m.pose({ wave: wav * (2.35 + sin(t * 13) * .28), aR: br * .05, hx: tired ? .24 + br * .06 : br * .02, hz: wav * .1, hy: !r && !tired ? sin(t * .7) * .16 : 0 }); if (!hop) o.scale.set(1, 1 + br * .009, 1);
    if (r && cur?.a === "work") { const want = min(5, 2 + cur.n); if (go > .14 + r.shot * (.66 / want) && r.shot < want) { r.shot++; const b = this.boxes.find((x) => x.t > 1); if (b) { b.t = 0; b.from.set(ride.position.x - .5, 1.5, NEAR - .2); b.to.set(-3 + random() * 1.5, .5, -.8); b.o.visible = true; } this.coins.fire(4, [.3, 1.8, 2.1], () => [(random() - .5) * 3, 3 + random() * 2.2, 1 + random()]); } }
    for (const b of this.boxes) if (b.t <= 1) { b.t += dt * 2.4; const k = min(1, b.t); b.o.position.lerpVectors(b.from, b.to, k); b.o.position.y += sin(k * PI) * 1.5; b.o.rotation.set(k * 5, k * 4, 0); if (b.t > 1) { b.o.visible = false; this.dust.fire(3, [b.to.x, .3, b.to.z], () => [random() * 2 - 1, 1, 1], .4, 0); } }
    this.coins.tick(dt); this.dust.tick(dt); this.hearts.tick(dt); this.wx.tick(t, dt, v);
    // 카메라: 길과 방을 오간다
    const a = this.cam.aspect, q = !r ? 0 : work ? (prev && !isSt(prev) ? 1 - inn : 0) : isSt(prev) && prev ? inn : 1, mix = (x: number, y: number) => x + (y - x) * q, sway = sin(t * .5) * .16, tan = mix(this.title ? .185 : .25 + sp * .012, .27) / min(a, 1.25), z = mix(14.2, 9.8), aim = this.title ? .35 : .15;
    this.cam.fov = 2 * Math.atan(tan) * 57.3; this.cam.position.set(mix(aim + .2, 0) + sway + sp * .35, mix(this.title ? 2.7 : 4.0, 3.3) + sin(t * .37) * .06, z); this.cam.lookAt(mix(aim, 0), mix(.72, .8) + tan * z * this.pad, 0); this.cam.updateProjectionMatrix();
    this.phase = this.title ? .985 - .06 * (.5 + sin(t * .12) * .5) : r ? r.t / r.len : 0; this.light(this.phase, q, dt); const su = this.sky.u; su.asp.value = a; su.t.value = t; su.hz.value = .38; if (this.title) su.sun.value.set(.5, .5);
  }
  get busy() { return !!this.run || this.title || this.coins.on; }
}

/** 직접 배송: 단추 위치에 맞춰 문을 세운다 (단위 = 화면 픽셀) */
interface Gate { o: O; leaf: O; t: number; who: Doll | null; k: number; x: number; y: number; sh: O }
class Porch {
  s = new T.Scene(); cam = new T.OrthographicCamera(0, 1, 0, 1, -1000, 1000); doors = new Map<string, Gate>(); fly: { o: O; t: number; to: [number, number]; d: string; k: number }[] = []; me = new Doll("me"); from: [number, number, number] = [0, 0, 1]; swing = 9; sad = 9; joy = 9; W = 1; H = 1; pool: Doll[] = []; hearts: Pops; papers: Pops; deco = new T.Group();
  constructor(gl: T.WebGLRenderer) { lights(this.s, false, gl); this.s.add(this.me.o, this.deco); for (let i = 0; i < 4; i++) { const o = get("parcel"); o.visible = false; this.s.add(o); this.fly.push({ o, t: 9, to: [0, 0], d: "", k: 1 }); } this.pool = ["granny", "kid", "tenant", "young", "dog", "suit", "mom", "bro", "boss", "gi"].map((n) => { const d = new Doll(n); d.o.visible = false; this.s.add(d.o); return d; }); this.hearts = new Pops(this.s, heart, 12, 15, true); this.papers = new Pops(this.s, paper, 40, 62); }
  lay(W: number, H: number, doors: [string, DOMRect][], belt: DOMRect, ox: number, oy: number) {
    this.W = W; this.H = H; Object.assign(this.cam, { left: 0, right: W, top: H, bottom: 0 }); this.cam.position.z = 500; this.cam.updateProjectionMatrix(); const hue = ["#4a7be0", "#e8604a", "#2fae84", "#f0a52e", "#8a63d8"]; this.deco.clear();
    doors.forEach(([n, r], i) => { let d = this.doors.get(n); if (!d) { const o = paint(get("door"), tinted(hue[Number(n[0]) - 1], .45)), sh = blob(1.5, .5, .5); this.s.add(o, sh); d = { o, leaf: parts(o, "leaf")[0], t: 9, who: null, k: 1, x: 0, y: 0, sh }; this.doors.set(n, d); } d.k = min(r.height * .85 / 1.7, r.width * .5 / 1.3); d.x = r.left - ox + r.width * .31; d.y = H - (r.bottom - oy) + 4; d.o.scale.setScalar(d.k); d.o.position.set(d.x, d.y, 0); d.o.rotation.set(.1, .3, 0); if (i % 4 === 1 || i % 7 === 3) { const p = get("pot"); p.scale.setScalar(d.k * .5); p.position.set(r.right - ox - r.width * .12, d.y - 1, 40); this.deco.add(p); } });
    const k = belt.height * .84 / 2.35; this.me.o.scale.setScalar(k); this.from = [belt.right - ox - k * 1.05, H - (belt.bottom - oy) + 8, k]; this.me.o.position.set(this.from[0], this.from[1], 200); this.me.o.rotation.set(.12, -.45, 0);
  }
  hit(d: string, combo = 0) { this.swing = 0; if (combo && combo % 10 === 0) { this.joy = 0; this.papers.fire(40, [this.W / 2, this.H * .5, 350], () => [(random() - .5) * 640, 120 + random() * 520, 0], 1.5, 620); } const b = this.fly.find((x) => x.t > 1); if (!b) return; const at = this.doors.get(d); b.t = 0; b.d = d; b.to = at ? [at.x, at.y + at.k * .3] : [this.W / 2, this.from[1] + 130]; b.k = at ? at.k * .9 : 40; b.o.visible = true; }
  miss() { this.sad = 0; }
  tick(t: number, dt: number) {
    uGlow.value = .9; this.swing += dt * 4; this.sad += dt * 2.2; this.joy += dt * 1.2; const g = this.swing < 1 ? sin(this.swing * PI) : 0, no = this.sad < 1, j = this.joy < 1 ? abs(sin(this.joy * PI * 3)) : 0; this.me.pose({ aL: -g * 2.3, aR: -g * 2.3, both: j * 2.2, hy: no ? sin(this.sad * 18) * .4 : 0, hx: no ? .2 : -g * .15, lL: g * .4 }); this.me.live(t); this.me.o.position.y = this.from[1] + g * 12 + j * 18 + abs(sin(t * 5)) * 2; this.hearts.tick(dt); this.papers.tick(dt);
    for (const b of this.fly) if (b.t <= 1) { b.t += dt * 4; const k = min(1, b.t); b.o.position.set(this.from[0] + (b.to[0] - this.from[0]) * k, this.from[1] + 60 + (b.to[1] - this.from[1] - 60) * k + sin(k * PI) * 50, 300); b.o.scale.setScalar(70 + (b.k - 70) * k); b.o.rotation.set(k * 6, k * 5, 0); if (b.t > 1) { b.o.visible = false; const d = this.doors.get(b.d); if (d) { d.t = 0; if (d.who) d.who.o.visible = false; const i = Math.floor(random() * 4); d.who = this.pool.splice(i, 1)[0]; this.pool.push(d.who); this.doors.forEach((x) => { if (x !== d && x.who === d.who) x.who = null; }); for (let h = -1; h < 2; h++) this.hearts.fire(1, [d.x + h * 17, d.y + d.k * (1.15 - abs(h) * .2), 320], () => [h * 26, 46 + random() * 30, 0], .85, 20); } } }
    for (const d of this.doors.values()) { d.t += dt; d.sh.position.set(d.x + d.k * .1, d.y + 1, 0); d.sh.scale.set(d.k, 1, d.k); d.sh.rotation.x = 1.1; const a = d.t < 1.5 ? io(clamp(d.t / .12)) * io(clamp((1.5 - d.t) / .25)) : 0; d.leaf.rotation.y = -a * 2; if (d.who) { const o = d.who.o, p = back(clamp((d.t - .06) / .22)) * io(clamp((1.45 - d.t) / .2)); o.visible = p > .02; o.scale.setScalar(max(.01, p) * d.k * .56); o.position.set(d.x + d.k * .08, d.y + abs(sin(d.t * 9)) * d.k * .12, 90); o.rotation.set(.1, .1, 0); d.who.say = 1; d.who.live(t); d.who.pose({ wave: 2.3 + sin(t * 16) * .3, hz: sin(t * 9) * .1 }); if (d.t > 1.5) { o.visible = false; d.who = null; } } }
  }
}

/** 사건에서 말하는 인물, 엔딩에서 함께 선 사람들 */
const PLACE: Record<string, string> = { mom: "home", bro: "home", gi: "people", me: "study", me_tired: "rest", granny: "door", tenant: "door", kid: "door", boss: "depot", young: "depot", dog: "depot", suit: "street", love: "door" };
class Talk {
  s = new T.Scene(); cam = new T.PerspectiveCamera(30, 1, .5, 90); L: ReturnType<typeof lights>; sky = new Sky(); bg = new T.Group(); cast = new T.Group(); dolls: Doll[] = []; t0 = 0; until = 0; mood = ""; mt = 9; papers: Pops; hearts: Pops; crew = false; now = 0; clouds = new T.Group();
  constructor(gl: T.WebGLRenderer) { this.L = lights(this.s, true, gl); this.s.add(this.sky.mesh, this.bg, this.cast, this.clouds); this.papers = new Pops(this.s, paper, 60, 1); this.hearts = new Pops(this.s, heart, 8, .42, true); for (let i = 0; i < 4; i++) { const o = cloud(); o.position.set(-6 + i * 4, 4.4 + (i % 2) * 1.2, -9); this.clouds.add(o); } }
  show(names: string[], crew = false) {
    this.crew = crew; empty(this.bg); empty(this.cast); this.dolls = []; this.t0 = this.now; this.mt = 9; this.until = this.now + 2.6; const place = crew ? "crew" : PLACE[names[0]] || "street", add = (o: O, x = 0, y = 0, z = 0, r = 0, k = 1) => { o.position.set(x, y, z); o.rotation.y = r; o.scale.setScalar(k); this.bg.add(o); return o; }, ground = (c: string) => add(box(40, .2, 24, plain(c), 0, 0, 0), 0, -.1, -4);
    this.clouds.visible = ["crew", "depot", "street"].includes(place); this.sky.u.top.value.set(crew ? "#5f4fd0" : "#7d86ee"); this.sky.u.bot.value.set(crew ? "#ffb585" : "#ffd3bd");
    if (["home", "people", "study", "rest"].includes(place)) add(get("set_" + place), 0, 0, -2.6); else if (place === "door") { ground("#d9b99a"); add(box(20, 8, .2, plain("#ffe3c8")), 0, 4, -2.2); add(paint(cast(get("door")), tinted("#4a7be0", .45)), -1.45, 0, -1.95, 0, 1.75); add(paint(cast(get("door")), tinted("#4a7be0", .45)), 2.3, 0, -1.95, 0, 1.75); add(cast(get("pot")), .95, 0, -1.6, 0, 1.3); add(box(20, .5, .24, plain("#e0a27e")), 0, .25, -2.15); }
    else if (place === "depot") { ground("#cfc6dc"); add(cast(get("house_depot")), 0, 0, -4.6, .05, 1.35); add(cast(get("ride_truck")), -2.9, 0, -1.9, .35, .9); for (const [x, y, z, k] of [[1.7, .3, -1.2, 1.5], [2.25, .26, -.8, 1.3], [1.85, .88, -1.15, 1.2]]) add(cast(get("parcel")), x, y, z, x, k); } else { ground(crew ? "#cbb2d6" : "#d6cadc"); if (crew) { const c = add(get("city"), 0, 0, -13); c.scale.y = 1.15; add(cast(get("tree")), -3.6, 0, -3, 0, 1.3); add(cast(get("tree")), 3.8, 0, -3.4, 1, 1.4); } else { add(cast(get("house_shop")), -2.2, 0, -3.8, .1, 1.1); add(cast(get("tree")), 2.2, 0, -2.6, 0, 1.3); add(cast(get("lamp")), 1.2, 0, -1.4); add(paint(cast(get("car")), tinted("#2a2350")), 1.9, 0, -.95, -.25, .95); } }
    parts(this.bg, "snow").forEach((o) => { o.visible = false; }); names.forEach((n, i) => { const d = new Doll(n); d.o.position.x = (i - (names.length - 1) / 2) * 1.35; d.o.add(blob(1.35, 1.1)); if (n === "dog") { const p = cast(get("parcel")); p.scale.setScalar(1.9); p.position.y = .37; d.o.position.y = .74; this.cast.add(p); } if (!crew) { if (n === "granny") d.hand("armR", get("cup")).scale.setScalar(1.4); if (n === "gi") d.hand("armR", get("cup")).scale.setScalar(1.3); if (n === "young" || n === "me") { const p = d.hand("armR", get("parcel")); p.scale.setScalar(.75); p.position.set(.05, -.6, .12); } } this.cast.add(d.o); this.dolls.push(d); });
  }
  react(good: boolean) { this.mt = 0; this.mood = good ? "joy" : "sad"; this.until = this.now + 1.8; if (good) for (let h = 0; h < 6; h++) this.hearts.fire(1, [-1 + h * .4, 1.6 + (h % 2) * .5, .8], () => [(-1 + h * .4) * .5, .9 + random() * .6, .2], 1.4, .6); }
  tick(t: number, dt: number) {
    this.now += dt; const n = this.now - this.t0; this.mt += dt; uGlow.value = .75; this.L.sun.intensity = 2.5; this.papers.tick(dt); this.hearts.tick(dt); if (this.crew && dt && random() < dt * 9) this.papers.fire(3, [random() * 6 - 3, 4.6, .6], () => [random() - .5, -.4, 0], 2.6, .7);
    this.dolls.forEach((d, i) => { const k = back(clamp((n - .05 - i * .16) / .45)), w = t * 1.9 + i, say = this.now < this.until, j = this.mt < 1.1 && this.mood === "joy" ? abs(sin(this.mt * PI * 2.8)) : 0, sad = this.mt < 9 && this.mood === "sad" ? clamp(this.mt / .4) : 0, hop = this.crew ? max(0, sin(t * 4.2 + i * .9)) ** 2 * .3 : j * .24; d.say = say && !this.crew ? 1 : 0; d.o.scale.setScalar(max(.01, k)); d.o.position.y = (d.n === "dog" ? .74 : 0) + hop; d.live(t); d.pose(this.crew ? { both: 1.9 + sin(t * 8 + i) * .35, hz: sin(t * 4.2 + i) * .08 } : { aL: say ? -.55 - max(0, sin(w * 2.6)) * .5 : sin(w) * .05, aR: d.n === "granny" || d.n === "gi" ? -.95 + sin(w) * .06 : say ? -.25 - max(0, sin(w * 2.1 + 2)) * .35 : -sin(w) * .05, both: j * 1.7, hx: sad * .3 + (say ? sin(t * 5) * .04 : 0), hy: sin(w * .6) * .13, hz: sin(w * 1.1) * .06 }); if (!hop) d.o.scale.y *= 1 + sin(w) * .008; });
    const a = this.cam.aspect, wide = this.crew ? 1.6 + this.dolls.length * .72 : 1.62, tan = max(this.crew ? wide / a / 9 : .172, this.crew ? .16 : wide / a / 9 * .72), low = this.crew ? .2 : .13; this.cam.fov = 2 * Math.atan(tan) * 57.3; this.cam.position.set(sin(t * .4) * .14, 1.75, 9 + (1 - io(clamp(n / .7))) * 1.4); this.cam.lookAt(0, (this.crew ? 1.15 : 1.22) + tan * 9 * low, 0); this.cam.updateProjectionMatrix(); this.sky.u.asp.value = a; this.sky.u.hz.value = .35; this.sky.u.sun.value.set(.5, .72); this.sky.u.t.value = t; this.clouds.children.forEach((c, i) => { c.position.x = mod(-6 + i * 4 + t * .15 + 9, 18) - 9; });
  }
}

export class Gfx {
  gl = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" }); el = this.gl.domElement; stage: Stage; porch: Porch | null = null; talk: Talk | null = null; mode: Mode = "stage"; last = 0; raf = 0; skip = false; calm = matchMedia("(prefers-reduced-motion: reduce)").matches; host: HTMLElement | null = null; ro = new ResizeObserver(() => this.fit()); ratio = min(2, devicePixelRatio || 1); slow = 16; clock = 3;
  constructor() { const g = this.gl; g.toneMapping = T.NeutralToneMapping; g.toneMappingExposure = 1.06; g.shadowMap.enabled = true; g.shadowMap.type = T.PCFSoftShadowMap; g.setPixelRatio(this.ratio); this.stage = new Stage(g); }
  /** 화면은 하나. 새 자리가 붙으면 옮겨 오고, 떼면 앞자리로 돌려준다 */
  back: [HTMLElement, Mode][] = [];
  mount(host: HTMLElement, mode: Mode) { if (this.host && this.host !== host) this.back.push([this.host, this.mode]); this.put(host, mode); }
  put(host: HTMLElement, mode: Mode) { this.host = host; this.mode = mode; host.append(this.el); if (mode === "porch") this.porch ??= new Porch(this.gl); if (mode === "talk") this.talk ??= new Talk(this.gl); this.stage.title = mode === "title"; if (mode === "title") this.stage.set({ month: 10, year: 2026, home: "villa", ride: "bike", tired: false }); this.ro.disconnect(); this.ro.observe(host); this.fit(); cancelAnimationFrame(this.raf); this.last = 0; this.loop(performance.now()); }
  unmount(host: HTMLElement) { this.back = this.back.filter(([h]) => h !== host && h.isConnected); if (this.host !== host) return; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.host = null; this.el.remove(); if (this.stage.title) { this.stage.title = false; this.stage.first = true; } if (this.stage.run) this.stage.stop(); this.stage.off = 0; const b = this.back.pop(); if (b) this.put(...b); }
  fit() { const h = this.host; if (!h || !h.clientWidth || !h.clientHeight) return; this.gl.setSize(h.clientWidth, h.clientHeight, false); this.stage.cam.aspect = h.clientWidth / h.clientHeight; if (this.talk) this.talk.cam.aspect = this.stage.cam.aspect; this.stage.dirty = true; this.draw(this.clock, 0); }
  redraw() { if (this.calm) this.draw(this.clock, this.mode === "talk" ? 2 : 0); }
  draw(t: number, dt: number) { const x = this.mode === "porch" ? this.porch! : this.mode === "talk" ? this.talk! : this.stage; x.tick(t, dt); this.gl.render(x.s, x.cam); }
  loop = (n: number) => {
    this.raf = requestAnimationFrame(this.loop); const st = this.mode === "stage", busy = !st || this.stage.busy; if (document.hidden) { this.last = n; return; }
    if (this.calm && this.mode !== "porch") { if (this.stage.dirty) { this.stage.dirty = false; this.redraw(); } return; } if (!busy && (this.skip = !this.skip)) return;
    const ms = this.last ? n - this.last : 16; this.last = n; if (busy && ms < 400) { this.slow = this.slow * .95 + ms * .05; if (this.slow > 30) { this.slow = 16; if (this.ratio > 1) { this.ratio = max(1, this.ratio - .5); this.gl.setPixelRatio(this.ratio); this.fit(); } else if (this.gl.shadowMap.enabled) { this.gl.shadowMap.enabled = false; Object.values(MAT).forEach((m) => { m.needsUpdate = true; }); } } } const dt = min(this.stage.run ? .2 : .06, ms / 1000); this.clock += dt; this.draw(this.clock, dt);
  };
}
export async function boot(base: string, v: string) {
  const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder); const [f] = await Promise.all([Promise.all(["people", "town", "sets", "life"].map((n) => l.loadAsync(`${base}3d/${n}.glb?v=${v}`))), document.fonts.load('20px "Bagel S"', "가").catch(() => [])]);
  for (const g of f) { g.scene.traverse((c) => { const m = c as T.Mesh; if (m.isMesh) m.material = MAT[(m.material as T.Material).name] || MAT.clay; }); for (const c of [...g.scene.children]) { const w = new T.Group(); w.add(c); lib.set(c.name, w); } } const g = new Gfx(); (globalThis as unknown as { dawnGfx: Gfx }).dawnGfx = g; return g;
}

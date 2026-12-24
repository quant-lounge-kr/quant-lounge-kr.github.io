// raw/*.glb → dawn/3d/*.glb (면 줄이기, 압축). 실행: dawn-build 안에서 node pack3d.mjs <raw> <out>
import { NodeIO } from "@gltf-transform/core"; import { ALL_EXTENSIONS } from "@gltf-transform/extensions"; import { dedup, prune, weld, simplify, meshopt } from "@gltf-transform/functions"; import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer"; import fs from "fs";
const [, , raw, out] = process.argv; await MeshoptEncoder.ready; await MeshoptSimplifier.ready; fs.mkdirSync(out, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
for (const f of fs.readdirSync(raw).filter((x) => x.endsWith(".glb"))) {
  const d = await io.read(`${raw}/${f}`), tri = () => d.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((a, p) => a + (p.getIndices()?.getCount() || 0) / 3, 0), a = tri();
  await d.transform(dedup(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: .4, error: .0012 }), prune(), meshopt({ encoder: MeshoptEncoder, level: "high" })); await io.write(`${out}/${f}`, d);
  console.log(f, "면", a | 0, "→", tri() | 0, (fs.statSync(`${out}/${f}`).size / 1024 | 0) + "KB");
}

// Runs IFF-Sentinel's checks against the in-page demo server and compares with the results
// IFF-Sentinel saved from the real Python server: node tools/iff-web/check.mjs <IFF-Sentinel folder>
import { readFileSync } from "node:fs";
import { webcrypto } from "node:crypto";
globalThis.crypto ??= webcrypto;
const { load } = await import("../../iff-sentinel/engine.js");
const { DemoServer, HOLES, TARGET } = await import("../../iff-sentinel/server.js");

const engine = await load(readFileSync(new URL("../../iff-sentinel/iff-sentinel.wasm", import.meta.url)), { random: (u8) => webcrypto.getRandomValues(u8) });
let problems = 0;
const runAll = (fixed) => { const s = new DemoServer(new Set(fixed)); return engine.checks.map((_, i) => engine.run(i, TARGET, s)); };
for (const mode of ["before", "after"]) {
  const saved = JSON.parse(readFileSync(`${process.argv[2]}/demo/${mode}/probe_results.json`, "utf8")).probes;
  const ours = runAll(mode === "after" ? HOLES.map((h) => h.id) : []);
  for (const s of saved) {
    const o = ours.find((r) => r.id === s.id);
    if (!o || o.result !== s.result) { problems++; console.log("DIFFERENT", mode, s.id, "saved", s.result, "here", o?.result, o?.actual_behavior, o?.error); }
  }
  console.log(mode, ours.map((r) => r.result[0]).join(""));
}
// Closing one hole must change exactly its own check.
const base = runAll([]);
for (const h of HOLES) {
  const r = runAll([h.id]);
  const changed = r.filter((x, i) => x.result !== base[i].result).map((x) => x.id);
  if (changed.length !== 1 || changed[0] !== h.id) { problems++; console.log("HOLE", h.id, "changed", changed); }
}
console.log(problems ? `${problems} problems` : "Same verdicts as IFF-Sentinel's saved runs, and each switch changes only its own check.");
process.exitCode = problems ? 1 : 0;

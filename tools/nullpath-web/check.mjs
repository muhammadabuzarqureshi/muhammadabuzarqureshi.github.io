// Checks the browser build of NullPath: node tools/nullpath-web/check.mjs
import { readFileSync } from "node:fs";
import { webcrypto } from "node:crypto";
import { load } from "../../nullpath/np.js";

const np = await load(readFileSync(new URL("../../nullpath/nullpath.wasm", import.meta.url)), {
  random: (u8) => webcrypto.getRandomValues(u8), now: () => performance.now(),
});
let problems = 0;
const fail = (m) => { console.log("FAIL", m); problems++; };
const N = 4;
const hs = np.start(N);
if (hs.hello.length !== 144 || hs.reply.length !== 144) fail("handshake size");
const spread = Array(N).fill(0);
for (let i = 0; i < 400; i++) {
  const from = i % 2, m = np.send(from, "msg " + i, "id-" + i);
  if (m.envs.length !== N || m.envs.some((e) => e.length !== 1024)) fail("envelope size");
  spread[np.realSlot(from, m)]++;
  if (np.receive(1 - from, m).text !== "msg " + i) fail("receive " + i);
}
const sizes = new Set(["a", "x".repeat(992)].map((t) => np.send(0, t, "s" + t.length).envs.map((e) => e.length).join()));
if (sizes.size !== 1) fail("sizes differ by message length");
np.start(N);
const m = np.send(0, "hello", "t1");
if (np.receive(1, m).text !== "hello") fail("first receive");
if (np.receive(1, m).error !== -1) fail("replay should be refused");
const t = np.send(0, "secret", "t2"), ts = np.realSlot(0, t); t.envs[ts][40] ^= 1;
if (np.receive(1, t).error !== -7) fail("tampering should fail authentication");
const d = np.send(0, "decoy", "t3"); d.envs[(np.realSlot(0, d) + 1) % N][40] ^= 1;
if (np.receive(1, d).text !== "decoy") fail("damaging a decoy should not matter");
const a = np.send(0, "first", "o1"), b = np.send(0, "second", "o2");
if (np.receive(1, b).text !== "second" || np.receive(1, a).text !== "first") fail("out of order");
if (np.send(0, "x".repeat(993), "big").error !== -5) fail("too long should be refused");
console.log(problems ? `${problems} problems` : `All checks passed. Real envelope positions over 400 messages: ${spread.join(", ")}`);
process.exitCode = problems ? 1 : 0;

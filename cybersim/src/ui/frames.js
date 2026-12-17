// Opening one frame: its real bits or bytes, and what each part means.
import { h, num, swap } from "./dom.js";
import { decode, FIELDS, LABELS, SSM } from "../core/arinc429.js";
import { buildFrame } from "../core/afdx.js";
import * as adsb from "../core/adsb.js";
import { payloadOf } from "../core/sim.js";
import { nodeOf } from "../core/world.js";

export const PROTOCOL = { "429": "ARINC 429", afdx: "AFDX", acars: "ACARS", adsb: "ADS-B" };
const value = (f) => `${num(f.value)} ${LABELS[f.key].unit}`;
export function describe(f) {
  if (f.proto === "429") { const d = decode(f.word); return `${d.octal}  ${d.def ? `${num(d.value)} ${d.def.unit}` : "unknown label"}`; }
  if (f.proto === "afdx") return f.filler ? `VL ${f.vl}  ${f.len} bytes of nothing` : `VL ${f.vl}  ${value(f)}`;
  if (f.proto === "acars") return f.wire;
  return `${f.icao}  ${adsb.decode(f.bytes).kind}`;
}

const facts = (rows) => h("dl", { class: "facts" }, rows.filter(Boolean).map(([k, v, cls]) => h("div", {}, h("dt", {}, k), h("dd", { class: cls }, v))));

function word(f, saw) {
  const root = h("div");
  let now = f.word;
  const draw = () => {
    const d = decode(now), flips = Array.from({ length: 32 }, (_, i) => ((now ^ f.word) >>> i) & 1).reduce((a, b) => a + b);
    const field = (bit) => FIELDS.find((x) => bit <= x.from && bit >= x.to);
    swap(root,
      h("p", { class: "hint" }, "Press a bit to flip it, as noise on the wire would."),
      h("div", { class: "bits", role: "group", "aria-label": "32 bits, from bit 32 down to bit 1" }, Array.from({ length: 32 }, (_, i) => {
        const bit = 32 - i, on = (now >>> (bit - 1)) & 1, changed = ((now ^ f.word) >>> (bit - 1)) & 1;
        return h("button", { type: "button", class: `f-${field(bit).key}${changed ? " changed" : ""}`, "data-key": `bit${bit}`, onclick: () => { now = (now ^ (1 << (bit - 1))) >>> 0; const c = [...Array(32)].filter((_, k) => ((now ^ f.word) >>> k) & 1).length; if (c === 1) saw("flip1"); if (c === 2 && decode(now).parityOk) saw("flip2"); draw(); } }, h("small", {}, bit), h("span", { class: "sr" }, ` ${field(bit).name}, `), String(on));
      })),
      h("p", { class: `verdict ${d.parityOk ? (flips ? "bad" : "good") : "good"}` }, !flips ? "Parity is correct. The receiver accepts this word." : !d.parityOk ? `${flips} flipped. Parity is wrong, so the receiver throws the word away.` : `${flips} flipped. Parity still looks correct, so the receiver accepts a damaged word.`),
      facts([["Label", `${d.octal} octal${d.def ? `: ${d.def.name}` : ": unknown"}`], ["Value", d.def ? `${num(d.value, d.def.unit === "ft" ? 0 : 1)} ${d.def.unit}` : "cannot be read", flips ? "false" : ""], ["Status", SSM[d.ssm]], ["As hex", now.toString(16).toUpperCase().padStart(8, "0")]]),
      h("ul", { class: "key" }, FIELDS.map((x) => h("li", { class: `f-${x.key}` }, h("b", {}, x.name), ` ${x.note}`))),
      flips > 0 && h("button", { type: "button", "data-key": "restore", onclick: () => { now = f.word; draw(); } }, "Put the bits back"));
  };
  draw();
  return root;
}
const dump = (bytes, partOf) => h("div", { class: "bytes", "aria-hidden": "true" }, Array.from(bytes.subarray(0, 160), (b, i) => h("span", { class: `f-${partOf(i)}` }, b.toString(16).toUpperCase().padStart(2, "0"))), bytes.length > 160 && h("span", {}, `… ${bytes.length - 160} more`));

function ethernet(f, w) {
  const source = w.nodes.findIndex((n) => n.id === f.from) + 1;
  const { bytes, parts } = buildFrame({ vl: f.vl, seq: f.seq, payload: payloadOf(f), length: f.len, source });
  return h("div", {}, facts([["Stream", `VL ${f.vl}`], ["Number", String(f.seq)], !f.filler && ["Value", value(f), f.bad ? "false" : ""], ["Length", `${f.len} bytes`], ["Signature", f.tag ? "8 bytes" : "none"]]),
    dump(bytes, (i) => parts.find((p) => i >= p.from && i <= p.to).key),
    h("ul", { class: "key" }, parts.map((p) => h("li", { class: `f-${p.key}` }, h("b", {}, p.name), ` ${p.note}`))));
}
function text(f) {
  const n = f.bytes.length, part = (i) => (i < 13 ? "label" : i < n - 4 ? "data" : i < n - 1 ? "parity" : "pad");
  const kind = /^X[0-9A-F]{8}/.test(f.wire) ? "encrypted and signed" : /^S[0-9A-F]{8}/.test(f.wire) ? "signed, but readable" : "plain text, no signature";
  return h("div", {}, facts([["On the air", f.wire], ["Meaning", f.text, f.bad ? "false" : ""], ["For", f.reg], ["Protection", kind]]), dump(f.bytes, part),
    h("ul", { class: "key" }, h("li", { class: "f-label" }, h("b", {}, "Address"), " Aircraft, message type and block."), h("li", { class: "f-data" }, h("b", {}, "Text"), " Up to 220 characters."), h("li", { class: "f-parity" }, h("b", {}, "Checksum"), " Finds damage only.")));
}
function broadcast(f) {
  const d = adsb.decode(f.bytes);
  return h("div", {}, facts([["Aircraft", d.icao, f.bad ? "false" : ""], d.kind === "ident" && ["Name", d.callsign], d.kind === "position" && ["Altitude", `${num(d.alt)} ft`], d.kind === "position" && ["Position", `${d.odd ? "odd" : "even"} half; two messages make a position`], d.kind === "velocity" && ["Speed", `${num(d.speed)} kt, heading ${num(d.track)}°`], ["Check code", d.ok ? "correct" : "wrong"]]),
    dump(f.bytes, (i) => (i < 1 ? "head" : i < 4 ? "label" : i < 11 ? "data" : "parity")),
    h("ul", { class: "key" }, h("li", { class: "f-label" }, h("b", {}, "Aircraft address"), " 24 bits. Anyone can put any address here."), h("li", { class: "f-data" }, h("b", {}, "Message"), " Name, position or speed."), h("li", { class: "f-parity" }, h("b", {}, "Check code"), " Finds damage. It is not a signature.")));
}

const FALSE = { alter: "This value was changed on the way.", spoof: "This frame pretends to come from a sensor.", replay: "This is an old recording.", flood: "This frame exists only to fill the cable.", fake: "The airline never sent this.", ghost: "This aircraft does not exist." };
export function openFrame(entry, w, saw, close) {
  const { f } = entry;
  saw(`open${f.proto}`);
  return h("div", { class: "frame" },
    h("div", { class: "framehead" }, h("h2", { tabindex: -1 }, `${PROTOCOL[f.proto]} ${f.proto === "429" ? "word" : f.proto === "afdx" ? "frame" : "message"} from ${nodeOf(w, f.from)?.name ?? "a removed device"}`), h("button", { type: "button", onclick: close }, "Back to traffic")),
    f.bad && h("p", { class: "lie" }, FALSE[f.bad]),
    f.proto === "429" ? word(f, saw) : f.proto === "afdx" ? ethernet(f, w) : f.proto === "acars" ? text(f) : broadcast(f));
}

// The network a person draws: devices, links, and the rules for joining them.
// Plain data, so it can be saved, opened and compared.
import { LABELS } from "./arinc429.js";
import { BAGS } from "./afdx.js";

export const TYPES = {
  sensor: { name: "Sensor", tag: "ADC", about: "Measures altitude or speed and sends it to the cockpit.", cfg: { quantity: "altitude", bag: 32 } },
  switch: { name: "AFDX switch", tag: "SW", about: "Sends each stream only where it is allowed to go.", cfg: { network: "A", binding: true, policing: true, buffer: 64 } },
  display: { name: "Flight display", tag: "PFD", about: "Shows the values to the pilots.", cfg: { crossCheck: false, auth: false, timeout: 250 } },
  monitor: { name: "Intrusion monitor", tag: "IDS", about: "Watches a switch and raises alerts. It blocks nothing.", cfg: {} },
  radio: { name: "ACARS unit", tag: "ACARS", about: "Text messages on board the aircraft.", cfg: { auth: false, encrypt: false } },
  ground: { name: "Ground station", tag: "GND", about: "The airline's side of ACARS.", cfg: { every: 4 } },
  transponder: { name: "Transponder", tag: "XPDR", about: "Broadcasts the aircraft's position (ADS-B).", cfg: {} },
  atc: { name: "Air traffic control", tag: "ATC", about: "Receives ADS-B and draws the aircraft on a scope.", cfg: { mlat: false } },
  attacker: { name: "Attacker", tag: "ATK", about: "What it can do depends on what you connect it to.", cfg: { mode: "listen", start: 5, stop: 20, offset: 3000, ramp: false, rate: 100, text: "CLIMB TO FL390 NOW" } },
};

const PAIRS = new Set([
  "sensor switch", "sensor display", "sensor attacker", "switch display", "switch switch", "switch monitor", "switch attacker",
  "attacker display", "radio ground", "radio attacker", "ground attacker", "transponder atc", "transponder attacker", "atc attacker",
].flatMap((p) => [p, p.split(" ").reverse().join(" ")]));
const ACARS = new Set(["radio", "ground"]);
const ADSB = new Set(["transponder", "atc"]);

export const ATTACKS = {
  inline: ["listen", "alter", "block", "replay"],
  port: ["flood", "spoof"],
  wire: ["spoof"],
  acars: ["listen", "fake", "replay", "jam"],
  adsb: ["ghost", "jam"],
  none: [],
};
export const ATTACK_NAMES = {
  listen: ["Listen", "Reads everything that passes and changes nothing."],
  alter: ["Change values", "Rewrites the value and repairs the checksum."],
  block: ["Block", "Lets nothing through."],
  replay: ["Replay", "Records real data, then sends the old recording again."],
  flood: ["Flood", "Sends the biggest frames as fast as the cable allows."],
  spoof: ["Pretend to be a sensor", "Sends made-up values under a real sensor's name."],
  fake: ["Send a fake message", "Sends text that claims to come from the airline."],
  jam: ["Jam the radio", "Adds noise so that messages arrive damaged."],
  ghost: ["Ghost aircraft", "Broadcasts an aircraft that does not exist."],
};
export const PLACES = {
  inline: "in the middle of a cable", port: "plugged into a switch", wire: "wired to a display",
  acars: "on the ACARS radio channel", adsb: "on the ADS-B radio channel", none: "not connected",
};

export const LIMITS = { buffer: [4, 1024], timeout: [60, 5000], every: [1, 60], start: [0, 600], stop: [0, 600], offset: [-60000, 60000], rate: [1, 8000] };
const ID = /^[a-z]{1,12}[0-9]{1,4}$/;

export const emptyWorld = () => ({ version: 1, title: "My network", seconds: 20, nodes: [], links: [] });
export const clone = (w) => JSON.parse(JSON.stringify(w));
export const nodeOf = (w, id) => w.nodes.find((n) => n.id === id);
export const linksOf = (w, id) => w.links.filter((l) => l.a === id || l.b === id);
export const otherEnd = (l, id) => (l.a === id ? l.b : l.a);
const neighbours = (w, id) => linksOf(w, id).map((l) => nodeOf(w, otherEnd(l, id)));
const family = (t) => (ACARS.has(t) ? "acars" : ADSB.has(t) ? "adsb" : "wire");

export function addNode(w, type, x, y, cfg = {}, name) {
  const def = TYPES[type];
  if (!def) throw new RangeError(`Unknown device: ${type}`);
  let n = 1;
  while (nodeOf(w, type + n)) n++;
  const node = { id: type + n, type, name: name ?? `${def.name} ${n}`, x: Math.round(x), y: Math.round(y), cfg: { ...def.cfg, ...cfg } };
  w.nodes.push(node);
  return node;
}

export function attackPlace(w, node) {
  const near = neighbours(w, node.id).map((n) => n.type);
  if (!near.length) return "none";
  if (family(near[0]) !== "wire") return family(near[0]);
  if (near.length === 2) return "inline";
  return near[0] === "switch" ? "port" : near[0] === "display" ? "wire" : "none";
}
export function attackMode(w, node) {
  const modes = ATTACKS[attackPlace(w, node)];
  return modes.includes(node.cfg.mode) ? node.cfg.mode : modes[0] ?? null;
}

/** "429", "afdx", "acars" or "adsb". Worked out from what the link joins. */
export function linkKind(w, link) {
  const a = nodeOf(w, link.a), b = nodeOf(w, link.b);
  for (const n of [a, b]) if (family(n.type) !== "wire") return family(n.type);
  if (a.type === "switch" || b.type === "switch") return "afdx";
  const atk = a.type === "attacker" ? a : b.type === "attacker" ? b : null;
  return atk && neighbours(w, atk.id).some((n) => n.type === "switch") ? "afdx" : "429";
}

/** Why two devices cannot be joined, or null when they can. */
export function whyNot(w, idA, idB) {
  const a = nodeOf(w, idA), b = nodeOf(w, idB);
  if (!a || !b || idA === idB) return "Choose two different devices.";
  if (w.links.some((l) => (l.a === idA && l.b === idB) || (l.a === idB && l.b === idA))) return "These two are already connected.";
  if (!PAIRS.has(`${a.type} ${b.type}`)) return `${a.name} and ${b.name} have no plug in common.`;
  const atk = a.type === "attacker" ? a : b.type === "attacker" ? b : null;
  if (atk) {
    const peer = (atk === a ? b : a).type;
    const near = neighbours(w, atk.id).map((n) => n.type);
    if (near.some((t) => family(t) !== family(peer))) return "One attacker works on one kind of link. Add a second attacker.";
    if (family(peer) === "wire" && near.length >= 2) return "An attacker in the middle of a cable has two ends, and both are used.";
    if (family(peer) === "wire" && near[0] === peer && peer !== "switch") return "Connect one end to the sender and the other to the receiver.";
  }
  return null;
}
export function addLink(w, idA, idB, extra = {}) {
  const why = whyNot(w, idA, idB);
  if (why) throw new Error(why);
  let n = 1;
  while (w.links.some((l) => l.id === "link" + n)) n++;
  const link = { id: "link" + n, a: idA, b: idB, noise: 0, cutAt: null, ...extra };
  w.links.push(link);
  return link;
}
export function removeNode(w, id) {
  w.nodes = w.nodes.filter((n) => n.id !== id);
  w.links = w.links.filter((l) => l.a !== id && l.b !== id);
}
export function removeLink(w, id) {
  w.links = w.links.filter((l) => l.id !== id);
}

export function canTap(w, link) {
  const ends = [nodeOf(w, link.a).type, nodeOf(w, link.b).type];
  return ["429", "afdx"].includes(linkKind(w, link)) && !ends.includes("attacker") && !ends.includes("monitor");
}
/** Put an attacker in the middle of an existing cable. */
export function tapLink(w, linkId, cfg = {}) {
  const link = w.links.find((l) => l.id === linkId);
  if (!link || !canTap(w, link)) return null;
  const a = nodeOf(w, link.a), b = nodeOf(w, link.b);
  const atk = addNode(w, "attacker", (a.x + b.x) / 2, (a.y + b.y) / 2, cfg);
  removeLink(w, linkId);
  addLink(w, a.id, atk.id);
  addLink(w, atk.id, b.id);
  return atk;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export function cleanValue(key, value, def) {
  if (typeof def === "boolean") return value === true;
  if (typeof def === "number") {
    const v = Number(value);
    if (value === "" || value === null || !Number.isFinite(v)) return def;
    if (key === "bag") return BAGS.includes(v) ? v : def;
    return LIMITS[key] ? clamp(v, ...LIMITS[key]) : v;
  }
  if (key === "quantity") return Object.hasOwn(LABELS, value) ? value : def;
  if (key === "network") return value === "B" ? "B" : "A";
  if (key === "mode") return Object.hasOwn(ATTACK_NAMES, value) ? value : def;
  return String(value).replace(/[^\x20-\x7e]/g, "").slice(0, 80);
}

/** Read a network from a file. Nothing in it is trusted. */
export function parseWorld(text) {
  const bad = (why) => new Error(why ?? "This file is not a CyberSim network.");
  let raw;
  try { raw = JSON.parse(text); } catch { throw bad(); }
  if (raw?.version !== 1 || !Array.isArray(raw.nodes) || !Array.isArray(raw.links)) throw bad();
  if (raw.nodes.length > 60 || raw.links.length > 200) throw bad("This network is too big: 60 devices and 200 links at most.");
  const w = emptyWorld();
  w.title = String(raw.title ?? w.title).slice(0, 80);
  w.seconds = clamp(Number(raw.seconds) || 20, 5, 120);
  for (const n of raw.nodes) {
    if (!n || !Object.hasOwn(TYPES, n.type) || !ID.test(n.id) || nodeOf(w, n.id)) throw bad("The file has a device this version does not know.");
    const cfg = { ...TYPES[n.type].cfg };
    for (const [k, def] of Object.entries(cfg)) if (n.cfg && Object.hasOwn(n.cfg, k)) cfg[k] = cleanValue(k, n.cfg[k], def);
    w.nodes.push({ id: n.id, type: n.type, name: String(n.name ?? n.id).slice(0, 40), x: clamp(Number(n.x) || 0, 0, 2000), y: clamp(Number(n.y) || 0, 0, 2000), cfg });
  }
  for (const l of raw.links) addLink(w, l?.a, l?.b, { noise: clamp(Number(l?.noise) || 0, 0, 0.1), cutAt: l?.cutAt == null ? null : clamp(Number(l.cutAt) || 0, 0, 120) });
  return w;
}

/** AFDX streams and the fixed route of each one, as a switch table would hold. */
export function planRoutes(w) {
  const vls = [];
  const tables = new Map(w.nodes.filter((n) => n.type === "switch").map((n) => [n.id, new Map()]));
  w.nodes.filter((n) => n.type === "sensor").forEach((n, i) => vls.push({ vl: 101 + i, node: n, bagMs: n.cfg.bag, maxBytes: 128 }));
  w.nodes.filter((n) => n.type === "attacker" && attackPlace(w, n) === "port").forEach((n, i) => vls.push({ vl: 901 + i, node: n, bagMs: 128, maxBytes: 1518 }));
  // An attacker in the middle of a cable is invisible, so follow it through.
  const farEnd = (fromId, link) => {
    let at = fromId, l = link;
    for (;;) {
      at = otherEnd(l, at);
      const node = nodeOf(w, at);
      if (node.type !== "attacker" || attackPlace(w, node) !== "inline") return { node, link: l };
      l = linksOf(w, at).find((x) => x !== l);
    }
  };
  for (const v of vls) {
    const walk = [];
    const visit = (fromId, link) => {
      const end = farEnd(fromId, link);
      if (end.node.type !== "switch") return end.node.type === "display";
      const table = tables.get(end.node.id);
      if (table.has(v.vl)) return false;
      table.set(v.vl, { in: end.link.id, out: [] });
      walk.push(end.node);
      return true;
    };
    for (const l of linksOf(w, v.node.id)) if (linkKind(w, l) === "afdx") visit(v.node.id, l);
    while (walk.length) {
      const sw = walk.shift(), entry = tables.get(sw.id).get(v.vl);
      for (const l of linksOf(w, sw.id)) if (l.id !== entry.in && visit(sw.id, l)) entry.out.push(l.id);
    }
  }
  return { vls, tables };
}

/** Every protection in this network that can be switched on or off. */
export function defences(w) {
  const out = [];
  const add = (n, key, label, how) => out.push({ id: `${n.type}.${key}`, node: n.id, key, label, how, on: n.cfg[key] === true });
  for (const n of w.nodes) {
    if (n.type === "switch") {
      add(n, "binding", "Port binding", "Each stream may only enter on its own port.");
      add(n, "policing", "Speed limit", "Each stream may only use the share agreed for it.");
    } else if (n.type === "display") {
      add(n, "crossCheck", "Compare sensors", "Two sensors: warn when they differ. Three: use the middle value.");
      if (linksOf(w, n.id).some((l) => linkKind(w, l) === "afdx")) add(n, "auth", "Signed sensor data", "Accept only values signed with a secret key. An experiment: AFDX does not have this.");
    } else if (n.type === "radio") {
      add(n, "auth", "Signed messages", "Show only messages signed by the airline.");
      add(n, "encrypt", "Encrypted messages", "Hide the text from anyone listening. This signs it too.");
    } else if (n.type === "atc") add(n, "mlat", "Check positions", "Work out where the signal really came from, using four receivers.");
  }
  return out;
}
/** The same protections grouped by kind, so all switches change together. */
export function defenceGroups(w) {
  const groups = new Map();
  for (const d of defences(w)) {
    if (!groups.has(d.id)) groups.set(d.id, { id: d.id, label: d.label, how: d.how, members: [] });
    groups.get(d.id).members.push(d);
  }
  return [...groups.values()].map((g) => ({ ...g, on: g.members.every((m) => m.on) }));
}
export function withDefences(w, onIds) {
  const copy = clone(w);
  for (const d of defences(copy)) nodeOf(copy, d.node).cfg[d.key] = onIds.includes(d.id);
  return copy;
}
export function withoutAttack(w) {
  const copy = clone(w);
  for (const n of copy.nodes) if (n.type === "attacker") n.cfg.start = n.cfg.stop = 0;
  return copy;
}

// Ready-made networks for the lessons and the free lab.
import { addLink, addNode, emptyWorld } from "./world.js";

const build = (title, fn) => () => {
  const w = emptyWorld();
  w.title = title;
  const add = (type, x, y, cfg, name) => addNode(w, type, x, y, cfg, name).id;
  const join = (a, b, extra) => addLink(w, a, b, extra);
  fn({ w, add, join });
  return w;
};

const OPEN = { binding: false, policing: false };

export const LABS = {
  word: { name: "One sensor, one wire", about: "ARINC 429, the oldest bus still flying.", make: build("One sensor, one wire", ({ add, join }) => {
    const s = add("sensor", 160, 220, {}, "Air data 1"), d = add("display", 620, 220, {}, "Captain's display");
    join(s, d);
  }) },
  wire: { name: "A lying wire", about: "Someone sits in the middle of an ARINC 429 cable.", make: build("A lying wire", ({ add, join }) => {
    const s = add("sensor", 120, 140, {}, "Air data 1"), a = add("attacker", 380, 140, { mode: "alter" }, "Hidden box");
    const s2 = add("sensor", 120, 320, {}, "Air data 2"), d = add("display", 640, 230, {}, "Captain's display");
    join(s, a); join(a, d); join(s2, d);
  }) },
  network: { name: "First AFDX network", about: "Three sensors share one switch.", make: build("First AFDX network", ({ add, join }) => {
    const sw = add("switch", 400, 230, {}, "Switch A"), d = add("display", 680, 230, {}, "Captain's display");
    [["Air data 1", {}], ["Airspeed", { quantity: "airspeed" }], ["Compass", { quantity: "heading", bag: 64 }]].forEach(([name, cfg], i) => join(add("sensor", 120, 90 + i * 140, cfg, name), sw));
    join(sw, d);
  }) },
  flood: { name: "Flood", about: "Two infected devices fill the cable to the display.", make: build("Flood", ({ add, join }) => {
    const s = add("sensor", 120, 120, {}, "Air data 1"), sw = add("switch", 400, 180, OPEN, "Switch A"), d = add("display", 680, 120, {}, "Captain's display");
    const m = add("monitor", 680, 290, {}, "Monitor");
    join(s, sw); join(sw, d); join(sw, m);
    join(add("attacker", 260, 370, { mode: "flood" }, "Infected tablet"), sw);
    join(add("attacker", 480, 370, { mode: "flood" }, "Infected printer"), sw);
  }) },
  spoof: { name: "False altitude", about: "A device pretends to be the altitude sensor.", make: build("False altitude", ({ add, join }) => {
    const s = add("sensor", 120, 120, {}, "Air data 1"), sw = add("switch", 400, 180, OPEN, "Switch A"), d = add("display", 680, 120, {}, "Captain's display");
    join(s, sw); join(sw, d);
    join(sw, add("monitor", 680, 290, {}, "Monitor"));
    join(add("attacker", 260, 350, { mode: "spoof" }, "Infected tablet"), sw);
  }) },
  twin: { name: "Two networks", about: "Every frame travels twice, by two separate paths.", make: build("Two networks", ({ add, join }) => {
    const s = add("sensor", 120, 220, {}, "Air data 1"), d = add("display", 680, 220, {}, "Captain's display");
    const a = add("switch", 400, 110, { network: "A" }, "Switch A"), b = add("switch", 400, 330, { network: "B" }, "Switch B");
    join(s, a, { cutAt: 8 }); join(a, d); join(s, b); join(b, d);
  }) },
  acars: { name: "A message from nobody", about: "A false text message reaches the cockpit by radio.", make: build("A message from nobody", ({ add, join }) => {
    const g = add("ground", 140, 160, {}, "Airline office"), r = add("radio", 640, 160, {}, "Aircraft ACARS");
    join(g, r);
    join(add("attacker", 390, 340, { mode: "fake" }, "Laptop and antenna"), r);
  }) },
  adsb: { name: "Ghost aircraft", about: "An aircraft that does not exist appears on the scope.", make: build("Ghost aircraft", ({ add, join }) => {
    const c = add("atc", 620, 220, {}, "Approach control");
    join(add("transponder", 160, 110, {}, "Flight SIM101"), c);
    join(add("transponder", 160, 240, {}, "Flight SIM102"), c);
    join(add("attacker", 160, 370, { mode: "ghost" }, "Laptop and antenna"), c);
  }) },
  aircraft: { name: "The whole aircraft", about: "Five attacks at once. Every protection starts switched off.", make: build("The whole aircraft", ({ add, join }) => {
    const s = [0, 1, 2].map((i) => add("sensor", 100, 80 + i * 110, {}, `Air data ${i + 1}`));
    const a = add("switch", 450, 120, { ...OPEN, network: "A" }, "Switch A"), b = add("switch", 450, 270, { ...OPEN, network: "B" }, "Switch B");
    const d = add("display", 800, 190, {}, "Captain's display");
    const tap = add("attacker", 275, 80, { mode: "alter", offset: -2500, start: 4 }, "Hidden box");
    join(s[0], tap); join(tap, a); join(s[0], b);
    for (const x of [s[1], s[2]]) { join(x, a); join(x, b); }
    join(a, d); join(b, d);
    join(a, add("monitor", 800, 60, {}, "Monitor"));
    join(add("attacker", 625, 40, { mode: "flood", start: 6 }, "Infected tablet"), a);
    join(add("attacker", 625, 350, { mode: "spoof", start: 8 }, "Infected printer"), b);
    const g = add("ground", 100, 440, {}, "Airline office"), r = add("radio", 450, 440, {}, "Aircraft ACARS");
    join(g, r); join(add("attacker", 275, 530, { mode: "fake", start: 5 }, "Laptop 1"), r);
    const x = add("transponder", 625, 440, {}, "Transponder"), c = add("atc", 975, 440, {}, "Approach control");
    join(x, c); join(add("attacker", 800, 530, { mode: "ghost", start: 5 }, "Laptop 2"), c);
  }) },
  empty: { name: "Empty sheet", about: "Build your own from nothing.", make: build("My network", () => {}) },
};

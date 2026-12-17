// Holds the state of the page and joins the simulation to the screen.
import { $, h, store, swap, secs } from "./dom.js";
import { makeCanvas } from "./canvas.js";
import { drawScreens } from "./screens.js";
import { describe, openFrame, PROTOCOL } from "./frames.js";
import { courseList, devicePanel, lessonPanel, linkPanel, numbersPanel, partsPanel, protectionPanel, summary } from "./panels.js";
import { download, experiment, resultsView } from "./results.js";
import { Sim } from "../core/sim.js";
import { LABS } from "../core/labs.js";
import { checkTasks, LESSONS } from "../core/lessons.js";
import * as W from "../core/world.js";

const ROWS = 60;
const state = {
  w: null, sim: null, mode: "learn", lesson: null, labFor: null, sel: null, connecting: null, tab: "protect", filter: "all",
  playing: false, speed: 2, open: null, saw: new Set(), progress: store.get("progress", {}), past: [], result: null, running: null, seed: 1,
};

const ui = Object.fromEntries(["left", "sheet", "status", "traffic", "cockpit", "panel", "results", "run", "step", "finish", "reset", "clock", "progress", "undo", "file", "theme", "speed"].map((id) => [id, document.getElementById(id)]));
const say = (text) => { ui.status.textContent = text; };

/* ---------- the network ---------- */
const canvas = makeCanvas(ui.sheet, {
  busy: () => state.connecting !== null,
  select(sel) {
    if (state.connecting !== null) return sel.kind === "node" ? connectStep(sel.id) : undefined;
    state.sel = sel;
    state.tab = "selected";
    draw();
    drawPanel();
    if (!state.playing) say(sel.kind === "node" ? `${W.nodeOf(state.w, sel.id).name} selected. Change it under "Selected".` : "Link selected. Change it under \"Selected\".");
    const side = ui.panel.parentElement;
    if (getComputedStyle(side).overflowY === "auto" && ui.panel.getBoundingClientRect().top > innerHeight - 300) side.scrollTo({ top: ui.panel.offsetTop - side.offsetTop });
  },
  move(id, x, y) { change((w) => Object.assign(W.nodeOf(w, id), { x, y }), { keepRun: true }); },
  remove: (id) => removeThing(id),
  add: (type, x, y) => addDevice(type, x, y),
  redraw: () => draw(),
});

function restart() {
  state.sim = new Sim(state.w, { seed: state.seed });
  state.open = null;
  state.finished = false;
  canvas.clear();
  play(false);
}
/** Every edit goes through here, so undo and restart always work. */
function change(fn, { keepRun = false, refit = false } = {}) {
  state.past.push(JSON.stringify(state.w));
  if (state.past.length > 100) state.past.shift();
  fn(state.w);
  afterEdit(keepRun, refit);
}
function afterEdit(keepRun, refit) {
  if (state.sel && !(state.sel.kind === "node" ? W.nodeOf(state.w, state.sel.id) : state.w.links.some((l) => l.id === state.sel.id))) { state.sel = null; state.tab = "protect"; }
  if (!keepRun) { state.result = null; restart(); say(""); }
  if (state.mode === "lab") store.set("sheet", state.w);
  draw(refit);
  drawAll();
}
function load(w, message) {
  state.w = w;
  state.sel = state.connecting = null;
  state.past = [];
  state.tab = "protect";
  state.saw = new Set();
  state.result = null;
  restart();
  draw(true);
  drawAll();
  if (message) say(message);
}
function addDevice(type, x, y) {
  const at = x === undefined ? freeSpot() : { x, y };
  let id;
  change((w) => { id = W.addNode(w, type, at.x, at.y).id; });
  state.sel = { kind: "node", id };
  state.tab = "selected";
  draw();
  drawPanel();
  say(`${W.nodeOf(state.w, id).name} added. Use "Connect to" to join it.`);
}
function freeSpot() {
  const c = canvas.centre();
  for (let ring = 0; ring < 12; ring++) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const x = Math.max(80, c.x + dx * ring * 80), y = Math.max(40, c.y + dy * ring * 40);
    if (state.w.nodes.every((n) => Math.abs(n.x - x) > 145 || Math.abs(n.y - y) > 62)) return { x, y };
  }
  return c;
}
function removeThing(id) {
  const name = W.nodeOf(state.w, id)?.name ?? "The link";
  change((w) => (W.nodeOf(w, id) ? W.removeNode(w, id) : W.removeLink(w, id)));
  say(`${name} was removed. Undo brings it back.`);
  ui.sheet.focus({ preventScroll: true });
}
function connect(a, b) {
  const why = W.whyNot(state.w, a, b);
  if (why) return say(why);
  change((w) => W.addLink(w, a, b));
  say(`${W.nodeOf(state.w, a).name} and ${W.nodeOf(state.w, b).name} are connected.`);
}
function connectStep(id) {
  const from = state.connecting;
  if (from === "") { state.connecting = id; say(`Now choose what ${W.nodeOf(state.w, id).name} connects to. Esc to stop.`); return draw(); }
  state.connecting = null;
  if (from === id) say("Connecting stopped.");
  else connect(from, id);
  draw();
}

/* ---------- running ---------- */
let last = 0, slow = 0;
function play(on) {
  if (on && state.sim.done) restartOnly();
  state.playing = on && !state.sim.done;
  ui.run.textContent = state.playing ? "Pause" : state.sim.now > 0 && !state.sim.done ? "Resume" : state.sim.done ? "Run again" : "Run";
  if (state.playing) { last = performance.now(); say(""); }
  wake();
}
function restartOnly() { restart(); draw(); }
let awake = false;
function wake() { if (!awake) { awake = true; requestAnimationFrame(loop); } }
function loop(now) {
  awake = false;
  if (state.playing) {
    const real = Math.min(100, now - last);
    last = now;
    state.sim.runUntil(state.sim.now + real * 1000 * state.speed);
    canvas.fly(state.sim.hops, now);
    state.sim.hops.length = 0;
    if (now - slow > 120) { slow = now; tick(); }
    if (state.sim.done) finished();
  }
  const moving = canvas.frame(now);
  if (state.playing || moving) wake();
}
function tick() {
  drawClock();
  drawCockpit();
  drawBadges();
  if (!state.open) drawRows();
  if (state.tab === "numbers") drawPanel();
  checkLesson();
}
function finished() {
  play(false);
  if (state.tab !== "numbers") state.tab = "numbers";
  tick();
  drawPanel();
  if (!state.finished) say(`Run finished. ${summary(state.w, state.sim.report()).map((x) => x.text).join(" ")}`);
  state.finished = true;
}

/* ---------- drawing ---------- */
const draw = (refit) => { canvas.render(state.w, { sel: state.sel, connecting: state.connecting, refit }); drawBadges(); };
function drawClock() {
  ui.clock.textContent = `${(state.sim.now / 1e6).toFixed(3)} s of ${state.w.seconds}`;
  ui.progress.value = state.sim.now / state.sim.end;
}
const drawCockpit = () => ui.cockpit.replaceChildren(...drawScreens(state.w, state.sim));
function drawBadges() {
  for (const n of state.w.nodes) {
    const st = state.sim.state.get(n.id);
    if (!st) continue;
    if (n.type === "display") {
      const flag = Object.values(st.shown).find((v) => v.flag)?.flag, wrong = Object.values(st.shown).some((v) => v.wrong);
      canvas.badge(n.id, flag ?? (wrong ? "WRONG" : ""), flag ? "warn" : "bad");
    } else if (n.type === "monitor") canvas.badge(n.id, state.sim.alerts.length ? `${state.sim.alerts.length} ALERTS` : "", "warn");
    else if (n.type === "attacker") {
      const t = state.sim.now / 1e6, on = t > 0 && t >= n.cfg.start && t < n.cfg.stop && W.attackMode(state.w, n);
      canvas.badge(n.id, on ? "ACTIVE" : "", "bad");
    }
  }
}

const WHAT = { send: "sent", forward: "passed on", drop: "stopped", accept: "accepted", ignore: "ignored", alert: "ALERT", read: "read by attacker", alter: "changed", block: "held back", replay: "replaced" };
const FILTERS = { all: ["All", () => true], stopped: ["Stopped", (e) => ["drop", "alert", "block"].includes(e.what)], accepted: ["Accepted", (e) => e.what === "accept"], false: ["False", (e) => e.f.bad] };
let rows = [];
function drawTraffic() {
  if (state.open) {
    swap(ui.traffic, openFrame(state.open, state.w, (what) => { state.saw.add(what); checkLesson(); }, () => { const key = `row${state.openRow}`; state.open = null; drawTraffic(); ui.traffic.querySelector(`[data-key="${key}"]`)?.focus(); }));
    return;
  }
  rows = Array.from({ length: ROWS }, (_, i) => {
    const cells = ["t", "node", "what", "data", "why"].map((c) => h("span", { class: `c-${c}` }));
    const row = { cells, entry: null, el: h("button", { type: "button", "data-key": `row${i}`, hidden: true, onpointerdown: () => { row.held = row.entry; }, onclick: () => showFrame(row.held ?? row.entry, i) }, cells) };
    return row;
  });
  swap(ui.traffic,
    h("div", { class: "traffichead" }, h("h2", {}, "Traffic"),
      h("div", { class: "filters", role: "group", "aria-label": "Show" }, Object.entries(FILTERS).map(([k, [name]]) => h("button", { type: "button", "data-key": `filter-${k}`, "aria-pressed": state.filter === k ? "true" : "false", onclick: () => { state.filter = k; drawTraffic(); } }, name)))),
    h("div", { class: "rows" }, rows.map((r) => r.el)), h("p", { class: "quiet", id: "norows" }));
  drawRows();
}
function drawRows() {
  const test = FILTERS[state.filter][1], found = [], { log } = state.sim;
  for (let i = log.length - 1; i >= 0 && found.length < ROWS; i--) if (test(log[i])) found.push(log[i]);
  rows.forEach((r, i) => {
    const e = found[i];
    r.el.hidden = !e;
    if (!e || r.entry === e) return;
    r.entry = e;
    const text = [(e.t / 1e6).toFixed(6), W.nodeOf(state.w, e.node)?.name ?? "", WHAT[e.what], `${PROTOCOL[e.f.proto]}  ${describe(e.f)}`, e.why];
    r.cells.forEach((c, k) => { c.textContent = text[k]; });
    r.el.className = `w-${e.what}${e.f.bad ? " false" : ""}`;
  });
  const none = $("#norows", ui.traffic);
  if (none) none.textContent = found.length ? "" : state.sim.now ? "Nothing of this kind yet." : "Press Run. Every frame will be listed here, and you can open each one.";
}
function showFrame(entry, i) {
  if (!entry) return;
  play(false);
  state.open = entry;
  state.openRow = i;
  drawTraffic();
  $("h2", ui.traffic).focus({ preventScroll: true });
}

function drawLeft() {
  ui.left.hidden = state.mode === "results";
  ui.left.setAttribute("aria-label", state.mode === "lab" ? "Devices and examples" : "Lessons");
  if (state.mode === "lab") {
    swap(ui.left, partsPanel({ w: state.w, add: (t) => addDevice(t), saved: store.get("sheet", null), restore: () => { state.labFor = null; try { load(W.parseWorld(JSON.stringify(store.get("sheet", null))), "Your last network is back."); } catch (e) { say(e.message); } },
      load: (id) => { state.labFor = null; load(LABS[id].make(), `${LABS[id].name} is ready. Press Run.`); }, clear: () => { state.labFor = null; change((w) => { w.nodes = []; w.links = []; w.title = "My network"; }, { refit: true }); } }));
  } else if (state.lesson) {
    const at = LESSONS.indexOf(state.lesson);
    swap(ui.left, lessonPanel({
      lesson: state.lesson, add: (t) => addDevice(t), progress: state.progress, back: () => { state.lesson = null; drawLeft(); ui.left.querySelector("button")?.focus(); },
      next: LESSONS[at + 1] && (() => openLesson(LESSONS[at + 1])), reload: () => load(LABS[state.lesson.lab].make(), "The lab is back as it was."),
      answer: (i) => { (state.progress[state.lesson.id] ??= {}).quiz = i; store.set("progress", state.progress); drawLeft(); },
    }));
  } else swap(ui.left, courseList({ progress: state.progress, open: openLesson }));
}
function openLesson(lesson) {
  state.lesson = lesson;
  state.labFor = lesson.id;
  load(LABS[lesson.lab].make(), "");
  ui.left.scrollTop = 0;
  $("h2", ui.left).focus({ preventScroll: true });
  if (matchMedia("(max-width: 900px)").matches) scrollTo({ top: 0 });
}
function checkLesson() {
  const { lesson } = state;
  if (!lesson || state.mode === "lab" || state.labFor !== lesson.id) return;
  const p = (state.progress[lesson.id] ??= {}), before = p.tasks ?? [];
  const now = checkTasks(lesson, { w: state.w, r: state.sim.report(), end: state.sim.done, saw: state.saw });
  const next = now.map((ok, i) => ok || before[i] === true);
  const fresh = next.findIndex((ok, i) => ok && !before[i]);
  if (fresh < 0) return;
  p.tasks = next;
  store.set("progress", state.progress);
  drawLeft();
  say(`Task ${fresh + 1} done.`);
}

const TABS = { protect: "Protections", selected: "Selected", numbers: "Measured" };
function drawPanel() {
  const { w, sel } = state;
  if (state.tab === "selected" && !sel) state.tab = "protect";
  const tabs = h("div", { class: "tabs", role: "tablist", "aria-label": "Details" }, Object.entries(TABS).map(([k, name]) => h("button", {
    type: "button", role: "tab", id: `tab-${k}`, "data-key": `tab-${k}`, "aria-selected": state.tab === k ? "true" : "false", "aria-controls": "tabpanel", tabindex: state.tab === k ? 0 : -1, disabled: k === "selected" && !sel,
    onclick: () => { state.tab = k; drawPanel(); },
    onkeydown: (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      const keys = Object.keys(TABS).filter((x) => x !== "selected" || sel);
      state.tab = keys[(keys.indexOf(state.tab) + step + keys.length) % keys.length];
      drawPanel();
      ui.panel.querySelector(`#tab-${state.tab}`).focus();
    },
  }, name)));
  const body = state.tab === "protect" ? protectionPanel(w, (g, on) => change((x) => { for (const m of g.members) W.nodeOf(x, m.node).cfg[m.key] = on; }))
    : state.tab === "numbers" ? numbersPanel(w, state.sim.report())
    : sel.kind === "node" ? devicePanel(w, sel.id, {
      set: (key, v) => change((x) => { const n = W.nodeOf(x, sel.id); n.cfg[key] = W.cleanValue(key, v, W.TYPES[n.type].cfg[key]); }),
      rename: (v) => change((x) => { W.nodeOf(x, sel.id).name = v.trim().slice(0, 40) || W.TYPES[W.nodeOf(x, sel.id).type].name; }, { keepRun: true }),
      remove: () => removeThing(sel.id), connect: (b) => connect(sel.id, b), pickLink: (id) => { state.sel = { kind: "link", id }; draw(); drawPanel(); },
      startConnect: () => { state.connecting = sel.id; say(`Choose what ${W.nodeOf(w, sel.id).name} connects to. Esc to stop.`); draw(); },
    }) : linkPanel(w, sel.id, {
      setLink: (key, v) => change((x) => { x.links.find((l) => l.id === sel.id)[key] = v; }), remove: () => removeThing(sel.id),
      tap: () => { let atk; change((x) => { atk = W.tapLink(x, sel.id, { mode: "alter" }); }); state.sel = { kind: "node", id: atk.id }; state.tab = "selected"; draw(); drawPanel(); say("The attacker now sits inside the cable."); },
    });
  swap(ui.panel, tabs, h("div", { id: "tabpanel", role: "tabpanel", "aria-labelledby": `tab-${state.tab}` }, body));
}
function drawResults() {
  resultsView(ui.results, { world: state.w, result: state.result, running: state.running, onRun: async () => {
    const w = W.clone(state.w), stamp = JSON.stringify(w);
    state.running = 0;
    drawResults();
    const result = await experiment(w, (p) => { state.running = p; const b = ui.results.querySelector("[data-key=experiment]"); if (b) b.textContent = `Running… ${Math.round(p * 100)}%`; });
    state.running = null;
    if (stamp === JSON.stringify(state.w)) { state.result = result; state.saw.add("compare"); checkLesson(); }
    drawResults();
  } });
}
function drawAll() {
  for (const b of document.querySelectorAll("[data-mode]")) b.setAttribute("aria-current", b.dataset.mode === state.mode ? "page" : "false");
  document.body.dataset.view = state.mode;
  ui.results.hidden = state.mode !== "results";
  ui.undo.disabled = !state.past.length;
  drawLeft();
  drawClock();
  drawCockpit();
  drawTraffic();
  drawPanel();
  if (state.mode === "results") drawResults();
}

/* ---------- controls ---------- */
function setMode(mode) {
  play(false);
  state.mode = mode;
  ui.left.scrollTop = 0;
  if (mode === "learn" && state.lesson && state.labFor !== state.lesson.id) { state.labFor = state.lesson.id; return load(LABS[state.lesson.lab].make()); }
  drawAll();
}
for (const b of document.querySelectorAll("[data-mode]")) b.addEventListener("click", () => setMode(b.dataset.mode));
ui.run.addEventListener("click", () => { play(!state.playing); drawTrafficIfClosed(); });
const drawTrafficIfClosed = () => { if (state.open && state.playing) { state.open = null; drawTraffic(); } };
ui.step.addEventListener("click", () => {
  play(false);
  if (state.sim.done) restartOnly();
  state.sim.step();
  const now = performance.now();
  canvas.clear();
  canvas.fly(state.sim.hops, now);
  state.sim.hops.length = 0;
  if (state.open) { state.open = null; drawTraffic(); }
  tick();
  const e = state.sim.log.at(-1);
  if (e) say(`${W.nodeOf(state.w, e.node).name}: ${PROTOCOL[e.f.proto]} ${WHAT[e.what]}${e.why ? `, ${e.why}` : ""}.`);
  if (state.sim.done) finished();
  wake();
});
ui.finish.addEventListener("click", () => {
  if (state.sim.done) restartOnly();
  play(false);
  if (state.open) { state.open = null; drawTraffic(); }
  state.sim.run();
  state.sim.hops.length = 0;
  canvas.clear();
  finished();
});
ui.reset.addEventListener("click", () => { restart(); draw(); drawAll(); say("Back to the start."); });
ui.speed.addEventListener("change", () => { state.speed = Number(ui.speed.value); });
ui.undo.addEventListener("click", undo);
function undo() {
  if (!state.past.length) return;
  state.w = JSON.parse(state.past.pop());
  afterEdit(false);
  say("Last change undone.");
}
$("#save").addEventListener("click", () => { download(`${state.w.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "network"}.json`, JSON.stringify(state.w, null, 2), "application/json"); say("Saved as a file."); });
$("#open").addEventListener("click", () => ui.file.click());
ui.file.addEventListener("change", async () => {
  const [file] = ui.file.files;
  ui.file.value = "";
  if (!file) return;
  try {
    if (file.size > 1e6) throw new Error("This file is too big to be a CyberSim network.");
    const w = W.parseWorld(await file.text());
    state.mode = "lab";
    state.labFor = null;
    load(w, `${w.title} is open.`);
  } catch (e) { say(e.message); }
});
function setTheme(dark) {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  ui.theme.setAttribute("aria-pressed", String(dark));
  $("meta[name=theme-color]").content = dark ? "#0e1822" : "#f1f4f6";
}
ui.theme.addEventListener("click", () => { const dark = document.documentElement.dataset.theme !== "dark"; setTheme(dark); store.set("dark", dark); });
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && state.connecting !== null) { state.connecting = null; draw(); say("Connecting stopped."); }
  const typing = e.target.matches?.("input:not([type=checkbox]):not([type=radio]), select, textarea");
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !typing) { e.preventDefault(); undo(); }
});
document.addEventListener("visibilitychange", () => { last = performance.now(); });

/* ---------- start ---------- */
setTheme(store.get("dark", matchMedia("(prefers-color-scheme: dark)").matches));
load(LABS.spoof.make());
say("Press Run to see an attack on the altitude display, or start with the first lesson.");
// For tests and for curious people: look, but the page does not need it.
globalThis.cybersim = { state, Sim, secs };

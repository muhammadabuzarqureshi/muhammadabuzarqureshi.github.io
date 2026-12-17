// The panels around the drawing: lessons, parts, device settings, protections
// and the measured numbers.
import { h, num, percent, micros, secs } from "./dom.js";
import { icon } from "./canvas.js";
import { LABELS } from "../core/arinc429.js";
import { BAGS } from "../core/afdx.js";
import { LABS } from "../core/labs.js";
import { GLOSSARY, LESSONS } from "../core/lessons.js";
import { attackMode, attackPlace, ATTACK_NAMES, ATTACKS, canTap, defenceGroups, defences, LIMITS, linkKind, linksOf, nodeOf, otherEnd, PLACES, TYPES, whyNot } from "../core/world.js";

/* ---------- learn ---------- */
export function courseList({ progress, open }) {
  const finished = (l) => (progress[l.id]?.tasks ?? []).filter(Boolean).length === l.tasks.length;
  return [
    h("h2", {}, "Learn how aircraft talk"),
    h("p", { class: "lead" }, "Nine short lessons. In each one you run a network, attack it, and fix it."),
    h("ol", { class: "route" }, LESSONS.map((l, i) => {
      const n = (progress[l.id]?.tasks ?? []).filter(Boolean).length;
      return h("li", { class: finished(l) ? "done" : n ? "part" : "" }, h("button", { type: "button", "data-key": `lesson-${l.id}`, onclick: () => open(l) },
        h("b", {}, l.title), h("span", {}, `${l.topic} · ${l.minutes} min${finished(l) ? " · done" : n ? ` · ${n} of ${l.tasks.length} tasks` : ""}`)));
    })),
    h("details", {}, h("summary", {}, "Words used here"), h("dl", { class: "glossary" }, GLOSSARY.map(([t, d]) => h("div", {}, h("dt", {}, t), h("dd", {}, d))))),
    h("p", { class: "hint" }, "Made by ", h("a", { href: "https://muhammadabuzarqureshi.github.io/" }, "Muhammad Abu Zar Qureshi"), ". A simulation for learning: nothing is transmitted."),
  ];
}
export function lessonPanel({ lesson, progress, add, back, next, reload, answer }) {
  const p = progress[lesson.id] ?? {}, at = LESSONS.indexOf(lesson), all = lesson.tasks.every((_, i) => p.tasks?.[i]);
  const q = lesson.quiz;
  return [
    h("button", { type: "button", class: "plain", "data-key": "back", onclick: back }, "← All lessons"),
    h("h2", { tabindex: -1 }, lesson.title), h("p", { class: "topic" }, `Lesson ${at + 1} of ${LESSONS.length} · ${lesson.topic}`),
    lesson.text.map((t) => h("p", {}, t)), h("p", { class: "aside" }, lesson.note),
    h("h3", {}, "Your tasks"),
    h("ol", { class: "tasks" }, lesson.tasks.map(([t], i) => h("li", { class: p.tasks?.[i] ? "done" : "" }, h("span", { class: "tick", "aria-hidden": "true" }), h("span", {}, t, p.tasks?.[i] && h("span", { class: "sr" }, " Done."))))),
    lesson.parts && h("div", { class: "row" }, lesson.parts.map((t) => h("button", { type: "button", "data-key": `add-${t}`, onclick: () => add(t) }, `Add a ${TYPES[t].name.toLowerCase()}`))),
    h("button", { type: "button", class: "plain", "data-key": "reload", onclick: reload }, "Put the lab back as it was"),
    h("fieldset", { class: "quiz" }, h("legend", {}, q.q), q.a.map((a, i) => h("label", { class: p.quiz === i ? (i === q.right ? "right" : "miss") : "" }, h("input", { type: "radio", name: "quiz", "data-key": `quiz${i}`, checked: p.quiz === i, onchange: () => answer(i) }), a)),
      p.quiz !== undefined && h("p", { class: p.quiz === q.right ? "good" : "bad", role: "status" }, p.quiz === q.right ? `Right. ${q.why}` : "Not this one. Try another.")),
    all && h("p", { class: "good finishline" }, at === LESSONS.length - 1 ? "The aircraft is safe. You have finished the course." : "All tasks done."),
    next && h("button", { type: "button", class: all ? "go" : "", "data-key": "next", onclick: next }, "Next lesson"),
  ];
}

/* ---------- lab ---------- */
export function partsPanel({ w, add, load, clear, saved, restore }) {
  return [
    h("h2", {}, "Devices"), h("p", { class: "lead" }, "Press to add one, or drag it onto the sheet."),
    h("ul", { class: "parts" }, Object.entries(TYPES).map(([type, t]) => h("li", {}, h("button", { type: "button", class: `t-${type}`, draggable: "true", "data-key": `add-${type}`, onclick: () => add(type), ondragstart: (e) => e.dataTransfer.setData("text/cybersim", type) }, icon(type), h("span", {}, h("b", {}, t.name), h("small", {}, t.about)))))),
    h("h2", {}, "Examples"),
    h("ul", { class: "examples" }, saved?.nodes?.length > 0 && h("li", {}, h("button", { type: "button", "data-key": "restore", onclick: restore }, h("b", {}, "Your last network"), h("small", {}, `"${saved.title}", as you left it.`))), Object.entries(LABS).map(([id, l]) => h("li", {}, h("button", { type: "button", "data-key": `ex-${id}`, "aria-pressed": w.title === l.name ? "true" : "false", onclick: () => (id === "empty" ? clear() : load(id)) }, h("b", {}, l.name), h("small", {}, l.about))))),
  ];
}

/* ---------- device settings ---------- */
const FIELD = {
  quantity: ["Measures"], bag: ["Sends every", "ms"], network: ["Network"], buffer: ["Frames that can wait"], timeout: ["Shows NO DATA after", "ms"],
  every: ["Sends a message every", "s"], start: ["Attack starts at", "s"], stop: ["Attack stops at", "s"], offset: ["Adds to the value", "ft"],
  ramp: ["Change it slowly"], rate: ["Frames a second"], text: ["Message text"],
};
const USES = { alter: ["offset", "ramp"], spoof: ["offset", "ramp", "rate"], fake: ["text"] };

function select(key, value, options, set) {
  return h("select", { id: `f-${key}`, "data-key": key, onchange: (e) => set(e.target.value) }, options.map(([v, t]) => h("option", { value: v, selected: String(v) === String(value) }, t)));
}
function field(n, key, set) {
  const [label, unit] = FIELD[key], v = n.cfg[key];
  if (typeof v === "boolean") return toggle(key, label, "", v, (on) => set(key, on));
  const input = key === "quantity" ? select(key, v, Object.entries(LABELS).map(([k, d]) => [k, d.name]), (x) => set(key, x))
    : key === "bag" ? select(key, v, BAGS.map((b) => [b, b]), (x) => set(key, Number(x)))
    : key === "network" ? select(key, v, [["A", "A"], ["B", "B"]], (x) => set(key, x))
    : h("input", { id: `f-${key}`, "data-key": key, type: typeof v === "number" ? "number" : "text", value: String(v), maxlength: 80, min: LIMITS[key]?.[0], max: LIMITS[key]?.[1], onchange: (e) => set(key, e.target.value) });
  return h("div", { class: "field" }, h("label", { for: `f-${key}` }, label), h("span", {}, input, unit && h("small", {}, unit)));
}
function toggle(key, label, how, on, set) {
  return h("label", { class: "toggle" }, h("input", { type: "checkbox", role: "switch", "data-key": key, checked: on, onchange: (e) => set(e.target.checked) }), h("span", {}, h("b", {}, label), how && h("small", {}, how)));
}

export function devicePanel(w, id, { set, rename, remove, connect, startConnect, pickLink }) {
  const n = nodeOf(w, id), t = TYPES[n.type];
  const can = w.nodes.filter((x) => x.id !== id && !whyNot(w, id, x.id));
  const own = defences(w).filter((d) => d.node === id);
  const out = [h("div", { class: "field" }, h("label", { for: "f-name" }, "Name"), h("input", { id: "f-name", "data-key": "name", type: "text", value: n.name, maxlength: 40, onchange: (e) => rename(e.target.value) })), h("p", { class: "hint" }, t.about)];
  if (n.type === "attacker") {
    const place = attackPlace(w, n), mode = attackMode(w, n);
    out.push(h("p", {}, `It is ${PLACES[place]}.`));
    if (mode) {
      out.push(h("div", { class: "field" }, h("label", { for: "f-mode" }, "Attack"), h("span", {}, select("mode", mode, ATTACKS[place].map((m) => [m, ATTACK_NAMES[m][0]]), (x) => set("mode", x)))), h("p", { class: "hint" }, ATTACK_NAMES[mode][1]),
        ...[...(USES[mode] ?? []), "start", "stop"].map((k) => field(n, k, set)));
    } else out.push(h("p", { class: "hint" }, "Connect it to a switch, a display or a radio. To sit inside a cable, select that cable."));
  } else for (const k of Object.keys(n.cfg)) if (FIELD[k]) out.push(field(n, k, set));
  if (own.length) out.push(h("h3", {}, "Protections"), own.map((d) => toggle(d.key, d.label, d.how, d.on, (on) => set(d.key, on))));
  const links = linksOf(w, id);
  out.push(h("h3", {}, "Cables"), links.length ? h("ul", { class: "cables" }, links.map((l) => h("li", {}, h("button", { type: "button", "data-key": `to-${l.id}`, onclick: () => pickLink(l.id) }, nodeOf(w, otherEnd(l, id)).name)))) : h("p", { class: "hint" }, "Not connected yet."));
  if (can.length) out.push(h("div", { class: "field" }, h("label", { for: "f-connect" }, "Connect to"), h("span", {}, select("connect", "", [["", "Choose…"], ...can.map((x) => [x.id, x.name])], (x) => x && connect(x)))));
  out.push(h("div", { class: "row" }, h("button", { type: "button", "data-key": "pick", onclick: startConnect }, "Connect on the sheet"), h("button", { type: "button", class: "danger", "data-key": "remove", onclick: remove }, "Remove")));
  return out;
}
export function linkPanel(w, id, { setLink, remove, tap }) {
  const l = w.links.find((x) => x.id === id), kind = linkKind(w, l), wired = kind === "429" || kind === "afdx";
  const out = [h("p", {}, `From ${nodeOf(w, l.a).name} to ${nodeOf(w, l.b).name}.`)];
  if (wired) {
    out.push(h("div", { class: "field" }, h("label", { for: "f-noise" }, "Noise on the cable"), h("span", {}, select("noise", l.noise, [[0, "None"], ...(kind === "429" ? [[0.002, "Some: 1 bit in 500"], [0.02, "Heavy: 1 bit in 50"]] : [[0.00001, "Some: 1 bit in 100,000"], [0.0002, "Heavy: 1 bit in 5,000"]])], (x) => setLink("noise", Number(x))))),
      toggle("cut", "Cut this cable", "", l.cutAt !== null, (on) => setLink("cutAt", on ? 8 : null)));
    if (l.cutAt !== null) out.push(h("div", { class: "field" }, h("label", { for: "f-cutAt" }, "Cut it at"), h("span", {}, h("input", { id: "f-cutAt", "data-key": "cutAt", type: "number", min: 0, max: 120, value: String(l.cutAt), onchange: (e) => setLink("cutAt", Math.min(120, Math.max(0, Number(e.target.value) || 0))) }), h("small", {}, "s"))));
    if (canTap(w, l)) out.push(h("button", { type: "button", "data-key": "tap", onclick: tap }, "Put an attacker in this cable"));
  } else out.push(h("p", { class: "hint" }, "A radio link. Everyone on this channel hears everything."));
  out.push(h("button", { type: "button", class: "danger", "data-key": "remove", onclick: remove }, "Remove this link"));
  return out;
}

/* ---------- protections and numbers ---------- */
export function protectionPanel(w, set) {
  const groups = defenceGroups(w);
  if (!groups.length) return [h("p", { class: "hint" }, "Nothing here can be protected yet. Add a switch, a display, an ACARS unit or air traffic control.")];
  return [h("p", { class: "hint" }, "Each change starts the run again, so that results are never mixed."), groups.map((g) => toggle(g.id, g.label, g.how, g.on, (on) => set(g, on)))];
}

/** What happened, in sentences. Every number comes from the run. */
export function summary(w, r) {
  const has = (t) => w.nodes.some((n) => n.type === t), out = [];
  const add = (ok, text) => out.push({ ok, text });
  const units = new Set(w.nodes.filter((n) => n.type === "sensor").map((n) => LABELS[n.cfg.quantity].unit));
  const unit = units.size === 1 ? ` ${[...units][0]}` : "";
  if (has("display") && r.sent) {
    if (r.wrongSeconds) add(false, `The display was wrong for ${secs(r.wrongSeconds)} with no warning, by up to ${num(r.worstError)}${unit}.`);
    if (r.warnedSeconds) add(null, `The display showed a warning for ${secs(r.warnedSeconds)}.`);
    if (!r.wrongSeconds && !r.warnedSeconds) add(true, "The display was right the whole time.");
    if (r.lost > 0.0005) add(null, `${percent(r.lost)} of the real data never arrived.`);
  }
  if (has("radio") && r.messagesSent) {
    add(!r.fakeShown, r.fakeShown ? `${r.fakeShown} false ${r.fakeShown === 1 ? "message" : "messages"} reached the crew.` : "No false message reached the crew.");
    if (r.messagesShown < r.messagesSent) add(null, `${r.messagesShown} of ${r.messagesSent} real messages arrived so far.`);
    if (r.overheard) add(false, `A stranger read ${r.overheard} ${r.overheard === 1 ? "message" : "messages"}.`);
  }
  if (has("atc") && r.attacked && (r.ghostSeconds || r.ghostsFlagged)) add(!r.ghostSeconds, r.ghostSeconds ? `The ghost was on the scope for ${secs(r.ghostSeconds)}.` : "The ghost was refused.");
  if (r.realFlagged) add(false, "A real aircraft was refused by mistake.");
  if (r.attacked) add(r.noticedAfter === null ? false : true, r.noticedAfter === null ? "Nothing warned that an attack was going on." : `The first warning came ${r.noticedAfter < 0.01 ? "at once" : `${num(r.noticedAfter, 2)} s after the attack began`}.`);
  return out;
}
export function numbersPanel(w, r) {
  const rows = [];
  const add = (k, v) => rows.push(h("div", {}, h("dt", {}, k), h("dd", {}, v)));
  if (r.sent) {
    add("Real values sent", num(r.sent)); add("Arrived", num(r.delivered));
    if (r.delivered) { add("Average delay", micros(r.latencyMean)); add("99% arrived within", micros(r.latencyP99)); add("Longest delay", micros(r.latencyMax)); }
  }
  if (r.falseSent) { add("False frames sent", num(r.falseSent)); add("False frames believed", num(r.falseAccepted + r.fakeShown)); }
  if (r.damagedRejected || r.damagedAccepted) { add("Damaged and refused", num(r.damagedRejected)); add("Damaged but believed", num(r.damagedAccepted)); }
  if (r.alerts || w.nodes.some((n) => n.type === "monitor")) { add("Monitor alerts", num(r.alerts)); add("False alarms", num(r.falseAlarms)); }
  for (const [why, n] of Object.entries(r.drops).sort((a, b) => b[1] - a[1])) add(`Stopped: ${why}`, num(n));
  return [h("ul", { class: "summary" }, summary(w, r).map((x) => h("li", { class: x.ok === true ? "good" : x.ok === false ? "bad" : "" }, x.text))), rows.length ? h("dl", { class: "facts" }, rows) : h("p", { class: "hint" }, "Press Run to measure this network.")];
}

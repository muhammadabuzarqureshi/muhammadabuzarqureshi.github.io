// What the people see: the pilots' display, the ACARS screen, the ATC scope.
// Pink always means "false", and only you can see it.
import { h, s, num } from "./dom.js";
import { LABELS } from "../core/arinc429.js";
import { toMetres } from "../core/truth.js";

function altitudeTape(v) {
  const g = [], now = v?.value ?? null, per = 0.16; // pixels per foot
  if (now !== null) {
    for (let a = Math.ceil((now - 560) / 100) * 100; a < now + 560; a += 100) {
      const y = 90 - (a - now) * per;
      g.push(s("path", { d: `M0 ${y}h${a % 200 ? 6 : 11}`, class: "tick" }));
      if (a % 200 === 0 && Math.abs(y - 90) > 17) g.push(s("text", { x: 16, y: y + 4, class: "scale" }, num(a)));
    }
    const off = Math.max(-84, Math.min(84, (now - v.truth) * per));
    if (v.wrong) g.push(s("path", { d: `M78 ${90 + off}l10-6v12z`, class: "real" }));
  }
  return s("svg", { viewBox: "0 0 90 180", class: "tape", "aria-hidden": "true" },
    s("rect", { width: 90, height: 180, class: "tapebg" }), g,
    now !== null && s("g", {}, s("path", { d: "M2 90l8-12h78v24H10z", class: "window" }), s("text", { x: 82, y: 95.5, class: "now", "text-anchor": "end" }, num(now))),
    v?.flag === "NO DATA" && s("path", { d: "M0 0l90 180M90 0L0 180", class: "cross" }));
}
function display(n, state, waiting) {
  const shown = state.shown, alt = shown.altitude, others = Object.entries(shown).filter(([k]) => k !== "altitude");
  const any = Object.values(shown);
  const flag = waiting ? null : !any.length ? "NO DATA" : any.find((v) => v.flag)?.flag ?? null;
  const note = any.find((v) => v.note)?.note;
  const wrong = any.some((v) => v.wrong);
  const line = (k, v) => h("div", {}, h("dt", {}, LABELS[k].name), h("dd", { class: v.wrong ? "false" : "" }, v.value === null ? "– – –" : `${num(v.value)} ${LABELS[k].unit}`));
  return h("article", { class: "screen" }, h("h3", {}, n.name),
    h("div", { class: "pfd" }, (alt || !others.length) && altitudeTape(alt),
      h("div", { class: "side" },
        h("p", { class: `flag ${flag ? "warn" : note ? "note" : ""}` }, waiting ? "WAITING" : flag ?? note ?? "NORMAL"),
        h("dl", {}, alt && h("div", {}, h("dt", {}, "Shown"), h("dd", { class: alt.wrong ? "false" : "" }, alt.value === null ? "– – –" : `${num(alt.value)} ft`)),
          alt && h("div", {}, h("dt", {}, "Really"), h("dd", {}, `${num(alt.truth)} ft`)), others.map(([k, v]) => line(k, v))),
        wrong && h("p", { class: "lie" }, "Wrong, and nobody is warned."))));
}
function messages(n, state) {
  const last = state.messages.slice(-5);
  return h("article", { class: "screen" }, h("h3", {}, n.name),
    h("ul", { class: "acars" }, last.length ? last.map((m) => h("li", { class: m.bad ? "false" : "" }, h("time", {}, `${num(m.t / 1e6, 1)}`), h("span", {}, m.text), m.bad && h("em", {}, "false"))) : h("li", { class: "quiet" }, "NO MESSAGES")));
}
function scope(n, state) {
  const R = 100, px = (p) => { const m = toMetres(p); return [(m.x / 36e3) * R, (-m.y / 36e3) * R]; };
  const tracks = [...state.tracks.values()].filter((t) => t.pos);
  return h("article", { class: "screen" }, h("h3", {}, n.name),
    s("svg", { viewBox: "-104 -104 208 208", class: "scope", role: "img", "aria-label": tracks.length ? `Scope: ${tracks.map((t) => `${t.callsign || t.icao}${t.flag ? " refused" : ""}`).join(", ")}` : "Scope, empty" },
      [33, 66, 100].map((r) => s("circle", { r, class: "ring" })), s("path", { d: "M-100 0H100M0-100V100", class: "ring" }),
      tracks.map((t) => {
        const [x, y] = px(t.pos), left = x > 40;
        return s("g", { class: `track${t.bad ? " false" : ""}${t.flag ? " refused" : ""}` },
          s("polyline", { points: t.trail.map((p) => px(p).map((v) => v.toFixed(1)).join()).join(" ") }),
          s("rect", { x: x - 3, y: y - 3, width: 6, height: 6 }), t.flag && s("path", { d: `M${x - 7} ${y - 7}l14 14m0-14l-14 14` }),
          s("text", { x: x + (left ? -8 : 8), y: y - 4, "text-anchor": left ? "end" : "start" }, t.callsign || t.icao),
          s("text", { x: x + (left ? -8 : 8), y: y + 7, "text-anchor": left ? "end" : "start" }, t.flag ? "REFUSED" : `${num(t.pos.alt)} ft`));
      })));
}

export function drawScreens(w, sim) {
  const out = [];
  for (const n of w.nodes) {
    const st = sim.state.get(n.id);
    if (n.type === "display") out.push(display(n, st, sim.now < 5e5));
    if (n.type === "radio") out.push(messages(n, st));
    if (n.type === "atc") out.push(scope(n, st));
  }
  return out.length ? out : [h("p", { class: "quiet" }, "Add a flight display, an ACARS unit or air traffic control to see its screen here.")];
}

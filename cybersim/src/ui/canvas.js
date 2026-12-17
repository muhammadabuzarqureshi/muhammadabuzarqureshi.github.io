// The drawing sheet: devices, cables and the frames that move along them.
import { s, h } from "./dom.js";
import { linkKind, nodeOf, TYPES } from "../core/world.js";

const W = 138, H = 54, GRID = 10;
const ICONS = {
  sensor: "M2 12h7l3-7v14l-3-7M15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14",
  switch: "M3 7h15l-3-3M21 17H6l3 3M3 12h18",
  display: "M3 4h18v13H3zM8 21h8M12 4v13M3 10h9",
  monitor: "M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  radio: "M3 5h18v11H9l-5 4v-4H3zM7 9h10M7 12h6",
  ground: "M12 9v12M7 21h10M12 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4M6 3a8 8 0 0 0 0 8M18 3a8 8 0 0 1 0 8",
  transponder: "M12 2v20M12 9 3 15v2l9-2 9 2v-2zM12 19l-3 2h6z",
  atc: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 12l6-6M12 8a4 4 0 1 0 0 8",
  attacker: "M12 3 2 21h20zM12 10v5M12 18v.5",
};
export const icon = (type) => s("svg", { viewBox: "0 0 24 24", class: "icon", "aria-hidden": "true" }, s("path", { d: ICONS[type] }));
const KIND_NAME = { "429": "ARINC 429 wire", A: "AFDX, network A", B: "AFDX, network B", acars: "ACARS radio", adsb: "ADS-B radio" };
const calm = matchMedia("(prefers-reduced-motion: reduce)");

export function wireClass(w, l) {
  const kind = linkKind(w, l);
  if (kind !== "afdx") return kind;
  // Through a box in the middle, the colour comes from the switch behind it.
  const near = (id, from) => {
    const n = nodeOf(w, id);
    if (n.type === "switch") return n.cfg.network;
    if (n.type !== "attacker") return null;
    const other = w.links.find((x) => x !== from && (x.a === id || x.b === id));
    return other ? near(other.a === id ? other.b : other.a, other) : null;
  };
  return near(l.a, l) ?? near(l.b, l) ?? "A";
}

export function makeCanvas(root, on) {
  const wires = s("g"), packets = s("g", { class: "packets" }), boxes = s("g");
  const svg = s("svg", { class: "drawing", role: "group", "aria-label": "Network drawing" }, wires, packets, boxes);
  const legend = h("ul", { class: "legend", "aria-label": "Cable colours" });
  const empty = h("p", { class: "empty" }, "The sheet is empty. Add a device from the left, or open an example.");
  root.append(svg, legend, empty);
  let world = null, view = null, paths = new Map(), drag = null;
  const flying = new Set(), lastDot = new Map();

  const point = (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return { x: p.x, y: p.y };
  };
  const snap = (v) => Math.min(2000, Math.max(0, Math.round(v / GRID) * GRID));

  function fit() {
    const xs = world.nodes.map((n) => n.x), ys = world.nodes.map((n) => n.y);
    const box = xs.length ? [Math.min(...xs) - 100, Math.min(...ys) - 65, Math.max(...xs) + 100, Math.max(...ys) + 65] : [0, 0, 760, 420];
    const width = Math.max(720, box[2] - box[0]), height = Math.max(380, box[3] - box[1]);
    view = [(box[0] + box[2] - width) / 2, (box[1] + box[3] - height) / 2, width, height];
    svg.setAttribute("viewBox", view.join(" "));
    svg.style.aspectRatio = `${width} / ${height}`;
  }
  const inside = (n) => n.x - W / 2 > view[0] && n.x + W / 2 < view[0] + view[2] && n.y - H / 2 > view[1] && n.y + H / 2 < view[1] + view[3];

  /** Where the line from a to b leaves the box of a. */
  function edge(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const k = Math.min(W / 2 / Math.max(1e-6, Math.abs(dx)), H / 2 / Math.max(1e-6, Math.abs(dy)), 0.5);
    return { x: a.x + dx * k, y: a.y + dy * k };
  }

  function render(w, { sel, connecting, refit } = {}) {
    world = w;
    if (refit || !view || !w.nodes.every(inside)) fit();
    empty.hidden = w.nodes.length > 0;
    const focused = document.activeElement?.dataset?.key;
    paths = new Map();
    wires.replaceChildren(...w.links.map((l) => {
      const a = nodeOf(w, l.a), b = nodeOf(w, l.b), p = edge(a, b), q = edge(b, a), cls = wireClass(w, l);
      const d = `M${p.x} ${p.y}L${q.x} ${q.y}`, mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
      const line = s("path", { d, class: `wire k-${cls}` });
      paths.set(l.id, { line, p, q, a: l.a });
      const name = `${KIND_NAME[cls]} from ${a.name} to ${b.name}${l.noise ? ", noisy" : ""}${l.cutAt !== null ? `, cut at ${l.cutAt} s` : ""}`;
      const pick = () => on.select({ kind: "link", id: l.id });
      return s("g", { class: `link${sel?.id === l.id ? " selected" : ""}`, role: "button", tabindex: 0, "aria-label": name, "data-key": l.id, onclick: pick, onkeydown: (e) => keys(e, pick, l) },
        s("path", { d, class: "grab" }), line,
        s("rect", { x: p.x - 3.5, y: p.y - 3.5, width: 7, height: 7, class: `pin k-${cls}` }), s("rect", { x: q.x - 3.5, y: q.y - 3.5, width: 7, height: 7, class: `pin k-${cls}` }),
        l.cutAt !== null && s("path", { d: `M${mx - 7} ${my - 7}l14 14m0-14l-14 14`, class: "cut" }),
        l.noise > 0 && s("path", { d: `M${mx - 16} ${my}l5-8 5 16 6-16 5 16 5-8`, class: "noise" }));
    }));
    boxes.replaceChildren(...w.nodes.map((n) => {
      const pick = () => on.select({ kind: "node", id: n.id });
      const g = s("g", { class: `device t-${n.type}${sel?.id === n.id ? " selected" : ""}${connecting === n.id ? " from" : ""}`, transform: `translate(${n.x - W / 2} ${n.y - H / 2})`, role: "button", tabindex: 0, "data-name": n.name, "aria-pressed": sel?.id === n.id ? "true" : "false", "data-key": n.id, onkeydown: (e) => keys(e, pick, n) },
        s("rect", { width: W, height: H, class: "box" }),
        s("svg", { x: 9, y: 8, width: 16, height: 16, viewBox: "0 0 24 24", class: "icon" }, s("path", { d: ICONS[n.type] })),
        s("text", { x: 31, y: 20.5, class: "tag" }, TYPES[n.type].tag), s("text", { x: W - 9, y: 20.5, class: "badge", "text-anchor": "end", "data-badge": n.id }),
        s("text", { x: 9, y: 42, class: "name" }, n.name.length > 19 ? n.name.slice(0, 18) + "…" : n.name));
      g.addEventListener("pointerdown", (e) => {
        if (e.button) return;
        drag = { n, g, from: point(e), x: n.x, y: n.y, moved: false };
        g.setPointerCapture(e.pointerId);
      });
      g.addEventListener("pointermove", (e) => {
        if (!drag || drag.g !== g || on.busy()) return;
        const p = point(e), dx = p.x - drag.from.x, dy = p.y - drag.from.y;
        if (!drag.moved && Math.hypot(dx, dy) < 5) return;
        drag.moved = true;
        g.setAttribute("transform", `translate(${snap(drag.x + dx) - W / 2} ${snap(drag.y + dy) - H / 2})`);
        drag.to = { x: snap(drag.x + dx), y: snap(drag.y + dy) };
      });
      const up = () => {
        const d = drag;
        drag = null;
        if (d?.moved) on.move(n.id, d.to.x, d.to.y);
        else if (d) pick();
      };
      g.addEventListener("pointerup", up);
      g.addEventListener("pointercancel", () => { drag = null; on.redraw(); });
      return g;
    }));
    legend.replaceChildren(...[...new Set(w.links.map((l) => wireClass(w, l)))].map((k) => h("li", { class: `k-${k}` }, KIND_NAME[k])));
    if (focused) svg.querySelector(`[data-key="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
  }

  function keys(e, pick, item) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); }
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); on.remove(item.id); }
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (step && item.type) { e.preventDefault(); on.move(item.id, snap(item.x + step[0] * 20), snap(item.y + step[1] * 20)); }
  }

  root.addEventListener("dragover", (e) => e.dataTransfer.types.includes("text/cybersim") && e.preventDefault());
  root.addEventListener("drop", (e) => {
    const type = e.dataTransfer.getData("text/cybersim"), p = point(e);
    if (type) { e.preventDefault(); on.add(type, snap(p.x), snap(p.y)); }
  });

  /** Draw a few of the frames that moved. At real speed there are too many. */
  function fly(hops, now) {
    for (const hop of hops) {
      const path = paths.get(hop.link), key = hop.link + hop.from + hop.bad;
      if (!path || flying.size > 70 || now - (lastDot.get(key) ?? -1e9) < 110) continue;
      lastDot.set(key, now);
      if (calm.matches) { path.line.classList.toggle("busy", true); continue; }
      const back = hop.from !== path.a;
      const el = s("rect", { x: -4.5, y: -4.5, width: 9, height: 9, class: `dot${hop.bad ? " bad" : ""}` });
      packets.append(el);
      flying.add({ el, a: back ? path.q : path.p, b: back ? path.p : path.q, t: now, stop: hop.lost ? 0.5 : 1 });
    }
  }
  function frame(now) {
    for (const f of flying) {
      const k = (now - f.t) / 480;
      if (k >= f.stop) { f.el.remove(); flying.delete(f); continue; }
      f.el.setAttribute("transform", `translate(${f.a.x + (f.b.x - f.a.x) * k} ${f.a.y + (f.b.y - f.a.y) * k})`);
    }
    return flying.size > 0;
  }
  function badge(id, text, cls = "") {
    const el = boxes.querySelector(`[data-badge="${id}"]`);
    if (!el || el.textContent === text) return;
    el.textContent = text;
    el.setAttribute("class", `badge ${cls}`);
  }
  function clear() { packets.replaceChildren(); flying.clear(); lastDot.clear(); }
  const centre = () => ({ x: snap(view[0] + view[2] / 2), y: snap(view[1] + view[3] / 2) });
  return { render, fly, frame, badge, clear, centre };
}

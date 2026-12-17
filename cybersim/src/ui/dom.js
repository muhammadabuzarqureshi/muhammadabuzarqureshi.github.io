// Small helpers for building elements. Text is always text, never HTML.
const SVG = "http://www.w3.org/2000/svg";
function fill(el, attrs, kids) {
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "value" || k === "checked" || k === "selected") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat(9).filter((k) => k !== null && k !== undefined && k !== false));
  return el;
}
export const h = (tag, attrs, ...kids) => fill(document.createElement(tag), attrs, kids);
export const s = (tag, attrs, ...kids) => fill(document.createElementNS(SVG, tag), attrs, kids);
export const $ = (sel, root = document) => root.querySelector(sel);

export const num = (v, digits = 0) => v.toLocaleString("en", { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const secs = (v) => `${num(v, 1)} s`;
export const percent = (v) => `${num(v * 100, v > 0 && v < 0.1 ? 1 : 0)}%`;
export const micros = (v) => (v >= 1000 ? `${num(v / 1000, 1)} ms` : `${num(v, v < 100 ? 1 : 0)} µs`);

/** Replace what is inside, and put the keyboard back where it was. */
export function swap(root, ...kids) {
  const key = root.contains(document.activeElement) ? document.activeElement.dataset.key : null;
  root.replaceChildren(...kids.flat(9).filter(Boolean));
  if (key) root.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
}

export const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(`cybersim.${key}`)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(`cybersim.${key}`, JSON.stringify(value)); } catch { /* private window: nothing is kept */ } },
};

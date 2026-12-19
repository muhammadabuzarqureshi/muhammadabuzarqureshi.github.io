// The IFF-Sentinel demo page: switches for the demo server's holes, then the real checks.
import { load } from "./engine.js";
import { DemoServer, HOLES, TARGET, SITE } from "./server.js";

const $ = (s) => document.querySelector(s);
const GROUP = { oauth: "OAuth login", api_key: "API keys", session: "Sessions" };
const fixed = new Set();
let engine, findings = {}, traffic = [], current = "";

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (v !== false) e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kids.filter((k) => k !== null && k !== undefined && k !== false));
  return e;
}

function drawHoles() {
  const list = $("#hole-list");
  list.textContent = "";
  for (const h of HOLES) {
    const box = el("input", { type: "checkbox", id: `h-${h.id}`, checked: fixed.has(h.id), onchange: (e) => { e.target.checked ? fixed.add(h.id) : fixed.delete(h.id); drawHoles(); $(`#h-${h.id}`).focus(); } });
    list.append(el("li", {}, el("label", { class: "hole", for: `h-${h.id}` }, box,
      el("b", {}, h.name),
      el("span", { class: "cat" }, `${GROUP[h.id.split("_")[0] === "api" ? "api_key" : h.id.split("_")[0]]} · ${fixed.has(h.id) ? "closed" : "open"}`),
      el("code", {}, fixed.has(h.id) ? h.fix : `# ${h.open}`))));
  }
}

const tag = (result) => el("span", { class: `tag ${result}` }, { PASS: "PASS", FAIL: "FAIL", ERROR: "ERROR", WAIT: "…" }[result]);

function resultItem(check, r) {
  const f = findings[check.id];
  const sent = r.request_sent;
  const more = el("div", { class: "more" },
    el("div", {}, el("h3", {}, "Expected"), el("p", {}, check.expected)),
    sent && el("div", {}, el("h3", {}, "Attack request"), el("pre", {}, `${sent.method} ${sent.url}` + Object.entries(sent.headers ?? {}).map(([k, v]) => `\n${k}: ${v}`).join("") + (sent.body ? `\n\n${sent.body}` : ""))),
    r.evidence && el("div", {}, el("h3", {}, "Evidence"), el("pre", {}, r.evidence)),
    r.result === "FAIL" && f && el("div", {}, el("h3", {}, f.title), el("p", {}, f.explanation), el("p", {}, el("b", {}, "Fix: "), f.recommendation)),
    r.result === "FAIL" && f?.ai && el("div", { class: "ai" }, el("h3", {}, `What ${f.model} said in a saved run`), el("p", {}, f.ai)));
  return el("li", { class: "pop" }, el("details", {}, el("summary", {}, tag(r.result), el("span", { class: "what" }, check.description), el("span", { class: "actual" }, r.actual_behavior)), more));
}

const pause = () => new Promise((r) => setTimeout(r, 40));

async function run() {
  const btn = $("#run");
  btn.disabled = true;
  const server = new DemoServer(new Set(fixed));
  const list = $("#result-list");
  list.textContent = "";
  traffic = [];
  const counts = { PASS: 0, FAIL: 0, ERROR: 0 };
  $("#pills").hidden = false;
  let lastGroup = "";
  for (const [i, check] of engine.checks.entries()) {
    if (check.category !== lastGroup) { lastGroup = check.category; list.append(el("li", { class: "group-h" }, el("h3", {}, GROUP[check.category]))); }
    const waiting = el("li", {}, el("details", {}, el("summary", {}, tag("WAIT"), el("span", { class: "what" }, check.description))));
    list.append(waiting);
    $("#progress").textContent = `Running check ${i + 1} of ${engine.checks.length}: ${check.id}`;
    await pause();
    current = check.id;
    const r = engine.run(i, TARGET, server);
    const result = r.error ? { result: "ERROR", actual_behavior: r.error } : r;
    counts[result.result]++;
    waiting.replaceWith(resultItem(check, result));
    for (const k of Object.keys(counts)) $(`#n-${k.toLowerCase()}`).textContent = counts[k];
  }
  $("#n-req").textContent = `${traffic.length} requests sent`;
  $("#progress").textContent = counts.FAIL ? `Done. ${counts.FAIL} attacks got through. Open a result to see why, close the hole on the left, and run again.` : "Done. Every attack was stopped.";
  drawTraffic();
  btn.disabled = false;
  btn.textContent = "Run the 14 checks again";
}

function drawTraffic() {
  const body = $("#traffic");
  body.textContent = "";
  for (const t of traffic) {
    const path = t.url.replace(SITE, "");
    body.append(el("tr", {}, el("td", {}, t.check), el("td", {}, `${t.method} ${path.length > 90 ? path.slice(0, 90) + "…" : path}`), el("td", {}, String(t.status))));
  }
}

$("#open-all").addEventListener("click", () => { fixed.clear(); drawHoles(); });
$("#fix-all").addEventListener("click", () => { HOLES.forEach((h) => fixed.add(h.id)); drawHoles(); });
$("#run").addEventListener("click", run);
drawHoles();

try {
  [engine, findings] = await Promise.all([
    load(fetch("iff-sentinel.wasm").then((r) => r.arrayBuffer()), {
      random: (u8) => crypto.getRandomValues(u8),
      onRequest: (req, res) => traffic.push({ check: current, method: req.method, url: req.url, status: res.status ?? "no answer" }),
    }),
    fetch("findings.json").then((r) => r.json()),
  ]);
  const btn = $("#run");
  btn.disabled = false;
  btn.textContent = "Run the 14 checks";
} catch (err) {
  $("#progress").textContent = `IFF-Sentinel could not start in this browser: ${err.message}`;
}

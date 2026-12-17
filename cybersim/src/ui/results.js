// The experiment: the same attack against each protection in turn, several
// times over, so that protections are compared by numbers.
import { h, swap, secs, percent, micros, num } from "./dom.js";
import { defenceGroups, linkKind, withDefences, withoutAttack } from "../core/world.js";
import { Sim } from "../core/sim.js";

const time = (v) => (v < 0.005 ? "0 s" : secs(v));
const some = (v) => num(v, Number.isInteger(v) ? 0 : 1);
const SEEDS = [1, 2, 3, 4, 5];
const METRICS = [
  { key: "wrongSeconds", name: "Display wrong, no warning", show: time, harm: true, needs: "display" },
  { key: "warnedSeconds", name: "Display with a warning", show: time, harm: true, needs: "display" },
  { key: "lost", name: "Real data lost", show: percent, harm: true, needs: "display" },
  { key: "latencyMean", name: "Average delay", show: (v) => (v ? micros(v) : "–"), needs: "display" },
  { key: "fakeShown", name: "False messages shown", show: some, harm: true, needs: "radio" },
  { key: "overheard", name: "Messages read by a stranger", show: some, harm: true, needs: "radio" },
  { key: "ghostSeconds", name: "Ghost on the scope", show: time, harm: true, needs: "atc" },
  { key: "noticedAfter", name: "First warning after", show: (v) => (v === null ? "never" : v < 0.01 ? "under 0.01 s" : `${num(v, 2)} s`) },
];

export function plan(w) {
  const groups = defenceGroups(w);
  return [
    { id: "none", name: "No attack", world: withoutAttack(withDefences(w, [])) },
    { id: "open", name: "Attack, no protection", world: withDefences(w, []) },
    ...groups.map((g) => ({ id: g.id, name: `Only: ${g.label}`, world: withDefences(w, [g.id]) })),
    ...(groups.length > 1 ? [{ id: "all", name: "Everything on", world: withDefences(w, groups.map((g) => g.id)) }] : []),
  ];
}

export async function experiment(w, progress) {
  const rows = plan(w), total = rows.length * SEEDS.length;
  let done = 0;
  for (const row of rows) {
    const runs = [];
    for (const seed of SEEDS) {
      runs.push(new Sim(row.world, { seed, logLimit: 10 }).run().report());
      progress(++done / total);
      await new Promise((r) => setTimeout(r));
    }
    row.mean = {}; row.low = {}; row.high = {};
    for (const { key } of METRICS) {
      const all = runs.map((r) => r[key]).filter((v) => v !== null);
      row.mean[key] = all.length ? all.reduce((a, b) => a + b, 0) / all.length : null;
      if (key === "noticedAfter" && !runs[0].attacked) row.quiet = true;
      row.low[key] = Math.min(...all); row.high[key] = Math.max(...all);
    }
    delete row.world;
  }
  const have = new Set(w.nodes.map((n) => n.type));
  const metrics = METRICS.filter((m) => !m.needs || have.has(m.needs)).filter((m) => m.key !== "overheard" || rows.some((r) => r.mean.overheard));
  return { title: w.title, seconds: w.seconds, rows, metrics: metrics.map((m) => m.key) };
}

/** Plain sentences, worked out from the table. */
export function findings(result) {
  const out = [], open = result.rows.find((r) => r.id === "open"), all = result.rows.find((r) => r.id === "all");
  for (const m of METRICS.filter((x) => x.harm && result.metrics.includes(x.key))) {
    const before = open.mean[m.key];
    if (!before || before < 0.005) continue;
    const helps = result.rows.filter((r) => !["none", "open", "all"].includes(r.id) && r.mean[m.key] <= before * 0.05).map((r) => r.name.slice(6));
    const label = m.name.toLowerCase().replace(", no warning", " with no warning");
    if (helps.length) {
      const left = Math.max(...helps.map((name) => result.rows.find((r) => r.name === `Only: ${name}`).mean[m.key]));
      out.push(`${m.name.replace(", no warning", " with no warning")}: ${m.show(before)} without protection. ${helps.map((name) => `"${name}"`).join(" or ")} ${left < 0.005 ? "stops it completely" : `cuts it to ${m.show(left)} or less`}${helps.length > 1 ? ", each on its own" : ""}.`);
    }
    else if (all && all.mean[m.key] <= before * 0.05) out.push(`No single protection fixes "${label}" (${m.show(before)}). Everything together does.`);
    else out.push(`Nothing here fixes "${label}" (${m.show(before)}).`);
  }
  return out.length ? out : ["This attack did no measurable harm. Try another attack, or another network."];
}

const csv = (result) => {
  const ms = METRICS.filter((m) => result.metrics.includes(m.key)), q = (t) => `"${String(t).replaceAll('"', '""')}"`;
  return [["Setup", ...ms.flatMap((m) => [m.key, `${m.key} lowest`, `${m.key} highest`])].map(q).join(","),
    ...result.rows.map((r) => [q(r.name), ...ms.flatMap((m) => [r.mean[m.key], r.low[m.key], r.high[m.key]].map((v) => (v === null || !Number.isFinite(v) ? "" : v)))].join(","))].join("\r\n");
};

export function download(name, text, type) {
  const a = h("a", { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function resultsView(root, { world, result, running, onRun }) {
  const attackers = world.nodes.filter((n) => n.type === "attacker" && world.links.some((l) => l.a === n.id || l.b === n.id)).length;
  const kinds = new Set(world.links.map((l) => linkKind(world, l)));
  const head = h("div", { class: "reshead" }, h("div", {}, h("h2", { tabindex: -1 }, `Which protection works? ${world.title}`),
    h("p", {}, `Runs the same attack against each protection in turn, ${SEEDS.length} times each, and measures what the crew would have seen.`)),
    h("button", { type: "button", class: "go", "data-key": "experiment", disabled: running !== null || !attackers || !kinds.size, onclick: onRun }, running !== null ? `Running… ${Math.round(running * 100)}%` : result ? "Run again" : "Run the experiment"));
  if (!attackers) return swap(root, head, h("p", { class: "quiet" }, "This network has no connected attacker, so there is nothing to compare. Add one in the Lab."));
  if (!result) return swap(root, head, h("p", { class: "quiet" }, "No results yet for this network."));
  const ms = METRICS.filter((m) => result.metrics.includes(m.key));
  const top = Object.fromEntries(ms.map((m) => [m.key, Math.max(...result.rows.map((r) => r.mean[m.key] ?? 0))]));
  swap(root, head,
    h("ul", { class: "findings" }, findings(result).map((t) => h("li", {}, t))),
    h("div", { class: "tablewrap", tabindex: 0, role: "region", "aria-label": "Results table" }, h("table", {},
      h("caption", {}, `Average of ${SEEDS.length} runs of ${result.seconds} simulated seconds.`),
      h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Setup"), ms.map((m) => h("th", { scope: "col" }, m.name)))),
      h("tbody", {}, result.rows.map((r) => h("tr", { class: r.id === "none" ? "base" : r.id === "open" ? "open" : "" }, h("th", { scope: "row" }, r.name), ms.map((m) => {
        const v = r.mean[m.key], spread = v !== null && r.high[m.key] - r.low[m.key] > Math.max(0.05, Math.abs(v) * 0.02);
        const bar = h("i", { class: "meter" });
        if (m.harm) bar.style.width = `${top[m.key] ? (v / top[m.key]) * 100 : 0}%`;
        const ok = m.harm && r.id !== "none" && v < 1e-9;
        return h("td", { class: m.harm ? (ok ? "zero" : v > 1e-9 ? "harm" : "") : "" }, m.harm && bar, h("span", {}, r.quiet && m.key === "noticedAfter" ? "–" : m.show(v)), spread && h("small", {}, `${m.show(r.low[m.key])} to ${m.show(r.high[m.key])}`));
      })))))),
    h("button", { type: "button", onclick: () => download("cybersim-results.csv", csv(result), "text/csv") }, "Download as CSV"));
}

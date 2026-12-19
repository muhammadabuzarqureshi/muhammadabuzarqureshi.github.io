// The Achivex demo page: crawl this website with Achivex's own code, then search and audit it.
import { SearchIndex, crawlPage, robotsAllows } from "./engine.js";

const $ = (s) => document.querySelector(s);
const SITE = "https://muhammadabuzarqureshi.github.io";
const index = new SearchIndex([]);
const audits = new Map(); // url -> seo report
let robots = "", pageList = [];

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
  }
  e.append(...kids.filter((k) => k !== null && k !== undefined && k !== false));
  return e;
}
const gradeClass = (score) => (score >= 80 ? "good" : score >= 60 ? "mid" : "bad");
const short = (url) => url.replace(SITE, "") || "/";
// The site's addresses are on GitHub Pages; when this page runs elsewhere, read them from here.
const local = (url) => (url.startsWith(SITE) ? location.origin + url.slice(SITE.length) : url);

async function start() {
  try {
    robots = await fetch("/robots.txt").then((r) => (r.ok ? r.text() : ""));
    const xml = new DOMParser().parseFromString(await fetch("/sitemap.xml").then((r) => r.text()), "application/xml");
    pageList = Array.from(xml.querySelectorAll("url > loc"), (n) => n.textContent.trim());
    $("#robots").textContent = `The sitemap lists ${pageList.length} pages. robots.txt: ${robots.trim().split(/\r?\n/).filter(Boolean).join(" · ") || "none"}`;
    $("#crawl").disabled = false;
  } catch (err) {
    $("#robots").textContent = `Could not read the sitemap: ${err.message}`;
  }
}

async function crawlAll() {
  const btn = $("#crawl"), list = $("#pages");
  btn.disabled = true;
  list.textContent = "";
  let done = 0, skipped = 0;
  for (const url of pageList) {
    $("#crawl-status").textContent = `Crawling ${done + skipped + 1} of ${pageList.length}: ${short(url)}`;
    if (!robotsAllows(robots, url)) { skipped++; list.append(el("li", { class: "skip-row" }, `${short(url)}: robots.txt does not allow it`)); continue; }
    try {
      const res = await fetch(local(url));
      const type = res.headers.get("content-type") || "";
      if (type && !/text\/html|application\/xhtml\+xml|text\/plain/i.test(type)) { skipped++; continue; }
      const { doc, seo } = crawlPage(await res.text(), url);
      index.add(doc);
      audits.set(url, seo);
      list.append(pageRow(doc, seo));
      done++;
    } catch (err) {
      skipped++;
      list.append(el("li", { class: "skip-row" }, `${short(url)}: ${err.message}`));
    }
  }
  $("#crawl-status").textContent = `${done} pages indexed${skipped ? `, ${skipped} skipped` : ""}. ${index.termCount.toLocaleString("en")} terms in the index.`;
  btn.textContent = "Crawl again";
  btn.disabled = false;
  ready();
}

function pageRow(doc, seo) {
  return el("li", { class: "pop" },
    el("button", { type: "button", onclick: () => showSeo(doc.url) }, doc.title),
    el("span", { class: `grade ${gradeClass(seo.score)}`, title: "SEO score" }, `${seo.score} ${seo.grade}`),
    el("span", { class: "path" }, `${short(doc.url)} · ${seo.wordCount} words`));
}

function ready() {
  for (const f of document.querySelectorAll("#search-form input, #search-form button")) f.disabled = false;
  $("#q").placeholder = "Search, for example: aircraft network";
  if (!$("#q").value) { $("#q").value = "aircraft network"; search(); }
}

function search() {
  const q = $("#q").value.trim();
  const { results, terms } = index.search(q);
  const list = $("#results");
  list.textContent = "";
  $("#stats").textContent = q ? `${results.length} result${results.length === 1 ? "" : "s"} from ${index.documents.length} pages and ${index.termCount.toLocaleString("en")} terms.` : "";
  for (const r of q ? results.slice(0, 20) : []) {
    const snip = el("p", { class: "snip" });
    snip.innerHTML = index.snippet(r.doc.content, q); // Achivex's snippet escapes page text, only <mark> is added
    list.append(el("li", { class: "pop" },
      el("a", { href: local(r.doc.url) }, r.doc.title),
      el("div", { class: "url" }, r.doc.url),
      snip,
      el("p", { class: "meta" }, `Score ${r.score.toFixed(2)} · `, el("button", { type: "button", class: "linkish", onclick: () => showSeo(r.doc.url) }, "SEO check"))));
  }
  if (q && !results.length) list.append(el("li", {}, "No page matches. Try another word."));
  const why = $("#why"), body = $("#terms");
  body.textContent = "";
  why.hidden = !terms.length;
  for (const t of terms.slice(0, 30)) body.append(el("tr", {}, el("td", {}, t.query), el("td", {}, t.term), el("td", {}, String(t.docs)), el("td", {}, t.idf.toFixed(3))));
}

function showSeo(url) {
  const s = audits.get(url);
  if (!s) return;
  const doc = index.documents.find((d) => d.url === url);
  const ring = el("div", { class: "ring", role: "img", "aria-label": `SEO score ${s.score} of 100, grade ${s.grade}` }, el("span", {}, String(s.score)));
  ring.style.setProperty("--p", s.score);
  ring.style.setProperty("--c", `var(--${s.score >= 80 ? "good" : s.score >= 60 ? "signal-text" : "bad"})`);
  const row = (k, v) => el("tr", {}, el("th", { scope: "row" }, k), el("td", {}, String(v)));
  const body = $("#seo-body");
  body.textContent = "";
  body.append(
    el("div", { class: "seo-head" }, ring, el("div", {}, el("p", {}, el("b", {}, doc.title)), el("p", { class: "muted small" }, url), el("p", { class: "small" }, `Grade ${s.grade} · ${s.wordCount} words · ${s.internalLinks} internal and ${s.externalLinks} external links`))),
    el("div", { class: "seo-cols" },
      el("div", {}, el("h3", {}, `To fix (${s.issues.length})`), el("ul", { class: "no" }, ...s.issues.map((i) => el("li", {}, i)))),
      el("div", {}, el("h3", {}, `Done well (${s.passed.length})`), el("ul", { class: "ok" }, ...s.passed.map((i) => el("li", {}, i)))),
      el("div", {}, el("h3", {}, "Details"), el("table", {}, el("tbody", {},
        row("Title length", `${s.titleLength} characters`), row("Description length", `${s.descriptionLength} characters`),
        row("Headings", Object.entries(s.headings).map(([k, v]) => `${k}: ${v}`).join(", ") || "none"),
        row("Images without alt text", `${s.missingAlts} of ${s.totalImages}`), row("Open Graph tags", Object.keys(s.openGraph).length),
        row("Structured data", s.structuredData.join(", ") || "none"), row("Canonical", s.canonical))))),
    el("div", {}, el("h3", {}, "Top keywords"), el("div", { class: "kw" }, ...s.topKeywords.map((k) => el("span", {}, `${k.word} ${k.count}`)))));
  $("#seo").hidden = false;
  $("#seo-h").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  $("#seo-h").setAttribute("tabindex", "-1");
  $("#seo-h").focus({ preventScroll: true });
}

$("#crawl").addEventListener("click", crawlAll);
$("#search-form").addEventListener("submit", (e) => { e.preventDefault(); search(); });
$("#q").addEventListener("input", () => {
  const list = $("#suggest");
  list.textContent = "";
  for (const s of index.suggestions($("#q").value)) list.append(el("option", { value: s }));
});
$("#paste-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const url = $("#paste-url").value.trim();
  try {
    const { doc, seo } = crawlPage($("#paste-html").value, url, "pasted");
    index.add(doc);
    audits.set(url, seo);
    $("#pages").append(pageRow(doc, seo));
    $("#paste-status").textContent = `Added. SEO score ${seo.score} (${seo.grade}).`;
    ready();
    showSeo(url);
  } catch (err) {
    $("#paste-status").textContent = `Could not read that page: ${err.message}`;
  }
});
start();

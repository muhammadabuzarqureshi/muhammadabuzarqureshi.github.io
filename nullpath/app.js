// The NullPath demo page. All cryptography happens in NullPath's Rust code (np.js loads it).
import { load, errorText } from "./np.js";

const $ = (s) => document.querySelector(s);
const NAMES = ["Alice", "Bob"];
const hex = (u8, n = 24) => Array.from(u8.slice(0, n), (b) => b.toString(16).padStart(2, "0")).join(" ") + " …";
const fmt = (n) => n.toLocaleString("en");

let np, paths = 4, groups = [], idCounter = 0;
const score = { guesses: 0, right: 0 };

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
  }
  e.append(...kids.filter((k) => k !== null && k !== undefined));
  return e;
}

// Draws the 1,024 bytes as a 32 x 32 grid of greys: real and decoy envelopes look alike.
function texture(bytes) {
  const c = el("canvas", { width: 32, height: 32, "aria-hidden": "true" });
  const ctx = c.getContext("2d"), img = ctx.createImageData(32, 32);
  for (let i = 0; i < 1024; i++) { const v = bytes[i]; img.data.set([v, v, v, 255], i * 4); }
  ctx.putImageData(img, 0, 0);
  return c;
}

function say(to, text, cls = "") {
  const list = $(`#chat-${to}`);
  list.append(el("li", { class: `pop ${cls}` }, text));
  list.scrollTop = list.scrollHeight;
}

function updateScore() {
  const chance = Math.round(100 / paths);
  $("#score").textContent = score.guesses
    ? `You found the real envelope ${score.right} of ${score.guesses} times (${Math.round((100 * score.right) / score.guesses)}%). A blind guess with ${paths} envelopes is right ${chance}% of the time.`
    : `Guess a few times. With ${paths} envelopes, a blind guess is right ${chance}% of the time.`;
}

function addSize(text, sent) {
  const body = $("#sizes");
  if (body.querySelector("td[colspan]")) body.textContent = "";
  const bytes = new TextEncoder().encode(text).length;
  body.prepend(el("tr", { class: "pop" }, el("td", {}, text), el("td", {}, `${fmt(12 + bytes + 16)} bytes`), el("td", {}, `${sent} × 1,024 = ${fmt(sent * 1024)} bytes`)));
}

function start() {
  paths = Number($("#paths").value);
  const hs = np.start(paths);
  groups = []; idCounter = 0; score.guesses = score.right = 0;
  $("#groups").textContent = ""; $("#empty").hidden = false;
  for (const i of [0, 1]) { $(`#chat-${i}`).textContent = ""; say(i, `New channel. Handshake done, ${paths} envelopes per message.`, "sys"); }
  const p = $("#handshake");
  p.textContent = "";
  p.append("Handshake done: one message each way, 144 bytes each, signed with long-term keys. Every message after this uses a new key.",
    el("span", { class: "hs" }, el("code", { class: "mono", title: "Alice to Bob" }, "Alice → Bob  " + hex(hs.hello)), el("code", { class: "mono", title: "Bob to Alice" }, "Bob → Alice  " + hex(hs.reply))));
  for (const f of document.querySelectorAll(".say input, .say button")) f.disabled = false;
  $("#sizes").innerHTML = '<tr><td colspan="3" class="muted">Send a short and a long message to compare.</td></tr>';
  updateScore();
}

function send(from, text) {
  const id = `${NAMES[from][0].toLowerCase()}-${idCounter++}`;
  const msg = np.send(from, text, id);
  if (msg.error) { say(from, errorText(msg.error), "sys bad"); return; }
  say(from, text, "out");
  addSize(text, msg.envs.length);
  const g = { from, text, msg, delivered: false, guessed: null, real: null };
  groups.push(g);
  $("#empty").hidden = true;
  $("#groups").prepend(render(g));
}

function reveal(g) {
  if (g.real === null) g.real = np.realSlot(g.from, g.msg);
  return g.real;
}

function render(g) {
  const to = 1 - g.from;
  const result = el("p", { class: "result", "aria-live": "polite" });
  const tiles = g.msg.envs.map((bytes, i) => el("button", {
    type: "button", class: "env", onclick: () => guess(i),
  }, texture(bytes), el("span", {}, `#${i + 1}\n1,024 B`), el("i", { class: "vh" }, ": guess this envelope is the real one")));

  function showReal() {
    const r = reveal(g);
    tiles.forEach((t, i) => { t.disabled = true; t.classList.toggle("real", i === r); t.querySelector("span").textContent = `#${i + 1}\n${i === r ? "real" : "decoy"}`; t.querySelector("i").textContent = ""; });
  }

  function guess(i) {
    if (g.guessed !== null) return;
    g.guessed = i;
    const right = reveal(g) === i;
    score.guesses++; if (right) score.right++;
    tiles[i].classList.add(right ? "guess" : "wrong");
    showReal();
    result.textContent = right ? `Right: envelope #${i + 1} was real. Lucky, or did something give it away?` : `Wrong: you picked #${i + 1}, the real one was #${g.real + 1}. Nothing on the wire tells them apart.`;
    updateScore();
  }

  function deliver(tamper) {
    const msg = { ...g.msg, envs: g.msg.envs.map((e) => e.slice()) };
    let which = null;
    if (tamper) { which = Math.floor(Math.random() * msg.envs.length); msg.envs[which][100] ^= 0x01; }
    const r = np.receive(to, msg);
    const realIdx = reveal(g);
    if (r.error) {
      say(to, errorText(r.error), "sys bad");
      result.textContent = tamper ? `One bit changed in envelope #${which + 1}, the real one. ${NAMES[to]} noticed and refused the whole message.` : errorText(r.error);
    } else {
      say(to, r.text);
      result.textContent = tamper
        ? `One bit changed in envelope #${which + 1}, a decoy. ${NAMES[to]} only opens the real one, so the message still arrived.`
        : `${NAMES[to]} opened envelope #${realIdx + 1} with the key for message ${g.msg.seq} and ignored the decoys.`;
      g.delivered = true;
      deliverBtn.disabled = tamperBtn.disabled = true;
      replayBtn.disabled = false;
    }
    showReal();
  }

  function replay() {
    const r = np.receive(to, g.msg);
    say(to, r.error ? errorText(r.error) : `Accepted a copy: ${r.text}`, r.error ? "sys bad" : "sys");
    result.textContent = r.error ? `The eavesdropper sent the same envelopes again. ${NAMES[to]} had already received message ${g.msg.seq} and refused the copy.` : "The copy was accepted.";
  }

  const deliverBtn = el("button", { type: "button", class: "btn small go", onclick: () => deliver(false) }, `Deliver to ${NAMES[to]}`);
  const tamperBtn = el("button", { type: "button", class: "btn small", onclick: () => deliver(true) }, "Change one bit, then deliver");
  const replayBtn = el("button", { type: "button", class: "btn small", disabled: "", onclick: replay }, "Send it again (replay)");

  return el("li", { class: "group pop" },
    el("header", {}, el("span", {}, el("b", {}, `${NAMES[g.from]} → ${NAMES[to]}`), `, message ${g.msg.seq}`), el("span", { class: "muted" }, `${g.msg.envs.length} envelopes · ${fmt(g.msg.envs.length * 1024)} bytes`)),
    el("div", { class: "envs" }, ...tiles),
    el("div", { class: "acts" }, deliverBtn, tamperBtn, replayBtn),
    result);
}

for (const f of document.querySelectorAll(".say")) {
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = f.querySelector("input"), text = input.value.trim();
    if (!text) return;
    send(Number(f.dataset.from), text);
    input.value = "";
  });
}
$("#start").addEventListener("click", start);

try {
  np = await load(fetch("nullpath.wasm").then((r) => r.arrayBuffer()), { random: (u8) => crypto.getRandomValues(u8), now: () => performance.now() });
  start();
  send(0, "Hi Bob");
  send(1, "Meet me at the north gate at 9:40, bring the second key and the blue folder");
} catch (err) {
  $("#handshake").textContent = `NullPath could not start in this browser: ${err.message}`;
}

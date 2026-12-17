// The simulation. One queue of events in time order, measured in microseconds.
// Every frame carries a hidden note of whether it is genuine, so each result
// below is counted from what really happened. No device can see that note.
import { makeRng } from "./rng.js";
import { hmac, utf8 } from "./sha256.js";
import { Heap } from "./heap.js";
import * as a429 from "./arinc429.js";
import * as afdx from "./afdx.js";
import * as acars from "./acars.js";
import * as adsb from "./adsb.js";
import { attackMode, attackPlace, linkKind, linksOf, nodeOf, otherEnd, planRoutes } from "./world.js";
import { aircraftAt, ATTACKER_AT, GHOST, LIGHT, MESSAGES, RECEIVERS, toLatLon, toMetres, TRUTH } from "./truth.js";

const KEY = utf8("cybersim-training-key");
const TICK = 20000;
const WARM_UP = 5e5;

export class Sim {
  constructor(world, { seed = 1, logLimit = 2000 } = {}) {
    this.w = world;
    this.rng = makeRng(seed);
    this.now = 0;
    this.end = world.seconds * 1e6;
    this.queue = new Heap();
    this.log = [];
    this.logCount = 0;
    this.logLimit = logLimit;
    this.hops = []; // what moved, for the drawing; the screen empties it
    this.ids = 0;
    this.links = new Map(world.links.map((l) => [l.id, { ...l, kind: linkKind(world, l) }]));
    this.ports = new Map(world.nodes.map((n) => [n.id, linksOf(world, n.id).map((l) => this.links.get(l.id))]));
    this.places = new Map(world.nodes.filter((n) => n.type === "attacker").map((n) => [n.id, { place: attackPlace(world, n), mode: attackMode(world, n) }]));
    this.out = new Map();
    this.state = new Map();
    this.alerts = [];
    this.m = {
      sent: 0, delivered: 0, latencySum: 0, latencyMax: 0, latencies: [], drops: {},
      falseSent: 0, falseAccepted: 0, falseRejected: 0, damagedAccepted: 0, damagedRejected: 0,
      wrongUs: 0, warnedUs: 0, watchedUs: 0, worstError: 0,
      messagesSent: 0, messagesShown: 0, fakeShown: 0, overheard: 0, unreadable: 0,
      ghostUs: 0, ghostsFlagged: 0, realFlagged: 0, flooded: 0, falseAlarms: 0, firstAttack: null, firstNotice: null,
    };
    const plan = planRoutes(world);
    this.vls = new Map(plan.vls.map((v) => [v.vl, v]));
    this.tables = plan.tables;
    this.reach = new Map([...this.vls.keys()].map((vl) => [vl, this._displaysOf(vl)]));
    this._setup();
  }

  // ---- running ----
  get done() { return this.now >= this.end; }
  at(t, fn) { if (t < this.end) this.queue.push(t, fn); }
  _next() { const e = this.queue.pop(); this.now = e.t; e.fn(); }
  runUntil(t) {
    const stop = Math.min(t, this.end);
    while (this.queue.peek() <= stop) this._next();
    this.now = stop;
    return this;
  }
  /** Go on until something new is written in the log. */
  step() {
    const before = this.logCount;
    while (this.logCount === before && this.queue.peek() < this.end) this._next();
    if (this.logCount === before) this.now = this.end;
  }
  run() { return this.runUntil(this.end); }

  _log(node, what, f, why = "") {
    this.log.push({ n: ++this.logCount, t: this.now, node: node.id, what, f, why });
    if (this.log.length > this.logLimit * 1.5) this.log.splice(0, this.log.length - this.logLimit);
  }
  _attackStarts() { this.m.firstAttack ??= this.now; }
  _noticed() { if (this.m.firstAttack !== null) this.m.firstNotice ??= this.now; }
  _count(why) { this.m.drops[why] = (this.m.drops[why] ?? 0) + 1; }
  _drop(node, f, why) {
    this._count(why);
    if (f.bad) this.m.falseRejected++;
    this._log(node, "drop", f, why);
  }
  _hop(link, from, f, lost = false) {
    if (this.hops.length < 400) this.hops.push({ link: link.id, from, t: this.now, proto: f.proto, bad: !!f.bad, lost });
  }
  _active(n) { return this.now >= n.cfg.start * 1e6 && this.now < n.cfg.stop * 1e6; }
  _rank(id) { return this.w.nodes.findIndex((n) => n.id === id); }
  _far(l, id) { return nodeOf(this.w, otherEnd(l, id)); }

  _setup() {
    const { w, rng } = this;
    // Radios that can reach each other, even through a third, share a channel.
    const channels = new Map();
    const channelOf = (id) => {
      if (channels.has(id)) return channels.get(id);
      const ch = { members: [], busyUntil: 0, jammers: [] }, stack = [id];
      while (stack.length) {
        const at = stack.pop();
        if (channels.has(at)) continue;
        channels.set(at, ch);
        ch.members.push(nodeOf(w, at));
        for (const l of this.ports.get(at)) stack.push(otherEnd(l, at));
      }
      return ch;
    };
    let planes = 0, radios = 0;
    for (const n of w.nodes) {
      const s = {};
      this.state.set(n.id, s);
      if (n.type === "sensor") {
        Object.assign(s, { seq: 0, first: rng.next() * Math.min(n.cfg.bag * 1000, 20000) });
        if (this.ports.get(n.id).length) this.at(s.first, () => this._sensor(n, 0));
      } else if (n.type === "switch") {
        s.policers = new Map([...this.tables.get(n.id).keys()].map((vl) => [vl, new afdx.Policer(this.vls.get(vl))]));
      } else if (n.type === "display") Object.assign(s, { rx: new Map(), counters: new Map(), src: new Map(), shown: {}, got: new Set() });
      else if (n.type === "monitor") Object.assign(s, { buckets: new Map(), last: new Map() });
      else if (n.type === "radio") Object.assign(s, { messages: [], counter: -1, reg: `SIM-0${++radios}`, ch: channelOf(n.id) });
      else if (n.type === "ground") {
        Object.assign(s, { i: 0, ch: channelOf(n.id) });
        this.at(1e6, () => this._groundSends(n, s));
      } else if (n.type === "transponder") {
        const i = planes++;
        Object.assign(s, { icao: (0x4d2000 + i + 1).toString(16).toUpperCase(), callsign: `SIM${101 + i}`, ch: channelOf(n.id) });
        const where = (t) => aircraftAt(i, t);
        if (s.ch.members.length > 1) this._squitter(n, { ...s, velocity: { vx: 253, vy: 87, climb: 2400 }, claim: where, where }, rng.next() * 4e5);
      } else if (n.type === "atc") Object.assign(s, { tracks: new Map(), ch: channelOf(n.id) });
      else if (n.type === "attacker") this._attacker(n, s, channelOf);
    }
    this.at(WARM_UP, () => this._tick());
  }

  // ---- sensors ----
  _sensor(n, k) {
    const s = this.state.get(n.id), key = n.cfg.quantity, wires = this.ports.get(n.id);
    const value = TRUTH[key](this.now) + this.rng.gauss() * a429.LABELS[key].tolerance * 0.02;
    const old = wires.filter((l) => l.kind === "429"), air = wires.filter((l) => l.kind === "afdx");
    if (old.length) {
      const f = this._word(n, key, value);
      this._log(n, "send", f);
      for (const l of old) { if (this._leadsToDisplay(n.id, l)) this.m.sent++; this._wire(n, l, f); }
    }
    if (air.length) {
      const { vl } = [...this.vls.values()].find((v) => v.node === n);
      const f = this._frame(n, vl, s.seq, key, value, this.reach.get(vl).some((d) => d.cfg.auth));
      s.seq = afdx.nextSeq(s.seq);
      this.m.sent += this.reach.get(vl).length;
      this._log(n, "send", f);
      for (const l of air) this._cable(n, l, f);
    }
    this.at(s.first + (k + 1) * n.cfg.bag * 1000 + this.rng.next() * 300, () => this._sensor(n, k + 1));
  }
  _leadsToDisplay(from, l) {
    const n = this._far(l, from);
    if (n.type !== "attacker") return n.type === "display";
    const next = this.ports.get(n.id).find((x) => x !== l);
    return !!next && this._far(next, n.id).type === "display";
  }
  _displaysOf(vl) {
    const found = new Set();
    for (const [sw, table] of this.tables) for (const id of table.get(vl)?.out ?? []) if (this._leadsToDisplay(sw, this.links.get(id))) {
      let n = this._far(this.links.get(id), sw);
      if (n.type === "attacker") n = this._far(this.ports.get(n.id).find((x) => x.id !== id), n.id);
      found.add(n);
    }
    return [...found];
  }
  _word(n, key, value) {
    return { id: ++this.ids, proto: "429", from: n.id, t0: this.now, key, value, word: a429.encode(key, value), bad: null };
  }
  _frame(n, vl, seq, key, value, sign, bytes) {
    const f = { id: ++this.ids, proto: "afdx", from: n.id, t0: this.now, vl, seq, key, value, count: Math.floor(this.now), tag: null, bad: null };
    if (sign) f.tag = signature(f);
    f.len = bytes ?? afdx.frameLength(payloadOf(f).length);
    return f;
  }

  // ---- cables ----
  _cut(n, l, f) {
    if (l.cutAt === null || this.now < l.cutAt * 1e6) return false;
    this._hop(l, n.id, f, true);
    this._count("cable cut");
    return true;
  }
  _wire(n, l, f) {
    if (this._cut(n, l, f)) return;
    let flips = 0;
    for (let i = 0; l.noise && i < 32; i++) if (this.rng.next() < l.noise) flips |= 1 << i;
    const g = flips ? { ...f, word: (f.word ^ flips) >>> 0, damaged: true } : f;
    this._hop(l, n.id, g);
    this.at(this.now + a429.WORD_BITS * 10, () => this._arrive(this._far(l, n.id), l, g)); // 100 kbit/s
  }
  _cable(n, l, f) {
    const key = l.id + n.id;
    let o = this.out.get(key);
    if (!o) this.out.set(key, (o = { freeAt: 0, left: [], head: 0 }));
    while (o.head < o.left.length && o.left[o.head] <= this.now) o.head++;
    if (o.head > 5000) { o.left.splice(0, o.head); o.head = 0; }
    if (o.left.length - o.head >= (n.type === "switch" ? n.cfg.buffer : 64)) return this._drop(n, f, "queue full");
    const doneAt = Math.max(this.now, o.freeAt) + afdx.txTimeUs(f.len);
    o.freeAt = doneAt;
    o.left.push(doneAt);
    if (this._cut(n, l, f)) return;
    const damaged = l.noise > 0 && this.rng.next() < 1 - (1 - l.noise) ** (f.len * 8);
    this._hop(l, n.id, f);
    const to = this._far(l, n.id);
    this.at(doneAt, () => {
      if (!damaged) return this._arrive(to, l, f);
      this.m.damagedRejected++;
      this._drop(to, f, "bad checksum");
    });
  }
  _arrive(n, l, f) {
    if (n.type === "switch") this._switch(n, l, f);
    else if (n.type === "attacker") this._intercept(n, l, f);
    else if (n.type === "display") f.proto === "429" ? this._readWord(n, l, f) : this._readFrame(n, l, f);
  }

  // ---- switch and monitor ----
  _switch(n, l, f) {
    const entry = this.tables.get(n.id).get(f.vl);
    for (const p of this.ports.get(n.id)) {
      const m = this._far(p, n.id);
      if (m.type === "monitor") this._monitor(m, n, entry, l, f);
    }
    if (!entry) return this._drop(n, f, "unknown stream");
    if (n.cfg.binding && entry.in !== l.id) return this._drop(n, f, "wrong port");
    if (n.cfg.policing && !this.state.get(n.id).policers.get(f.vl).allow(this.now, f.len)) return this._drop(n, f, "over speed limit");
    this.at(this.now + afdx.SWITCH_US, () => {
      this._log(n, "forward", f);
      for (const id of entry.out) if (id !== l.id) this._cable(n, this.links.get(id), f);
    });
  }
  _monitor(m, sw, entry, l, f) {
    const s = this.state.get(m.id), bucket = sw.id + f.vl;
    let rule = null;
    if (!entry) rule = "unknown stream";
    else if (entry.in !== l.id) rule = "stream on the wrong port";
    else {
      if (!s.buckets.has(bucket)) s.buckets.set(bucket, new afdx.Policer(this.vls.get(f.vl)));
      if (!s.buckets.get(bucket).allow(this.now, f.len)) rule = "stream over its limit";
    }
    if (!rule || this.now - (s.last.get(rule + bucket) ?? -Infinity) < 1e6) return;
    s.last.set(rule + bucket, this.now);
    if (this.m.firstAttack === null) this.m.falseAlarms++;
    this._noticed();
    this.alerts.push({ t: this.now, node: m.id, rule, vl: f.vl });
    this._log(m, "alert", f, rule);
  }

  // ---- flight display ----
  _readWord(n, l, f) {
    const d = a429.decode(f.word);
    if (!d.parityOk) { this.m.damagedRejected++; return this._drop(n, f, "bad parity"); }
    if (!d.def) return this._drop(n, f, "unknown label");
    if (d.ssm !== 3) return this._drop(n, f, "marked not normal");
    if (f.damaged) this.m.damagedAccepted++;
    this._accept(n, l.id, this._rank(f.from), f, d.def.key, d.value);
  }
  _readFrame(n, l, f) {
    if (f.filler) return this._log(n, "ignore", f, "not for this display");
    const s = this.state.get(n.id);
    if (!s.rx.has(f.vl)) s.rx.set(f.vl, new afdx.Receiver());
    const verdict = s.rx.get(f.vl).take(l.id, f.seq, this.now);
    if (verdict === "duplicate") return this._log(n, "ignore", f, "second copy");
    if (verdict === "order") return this._drop(n, f, "wrong sequence number");
    if (n.cfg.auth) {
      const want = signature(f);
      if (!f.tag || want.some((b, i) => b !== f.tag[i])) { this._noticed(); return this._drop(n, f, "bad signature"); }
      if (f.count <= (s.counters.get(f.vl) ?? -1)) { this._noticed(); return this._drop(n, f, "old message"); }
      s.counters.set(f.vl, f.count);
    }
    this._accept(n, "vl" + f.vl, this._rank(this.vls.get(f.vl).node.id), f, f.key, f.value);
  }
  /** `rank` is the input's fixed place on the display: the first one is its main source. */
  _accept(n, source, rank, f, key, value) {
    const s = this.state.get(n.id);
    s.src.set(source, { key, value, at: this.now, rank });
    if (f.bad) this.m.falseAccepted++;
    else if (!s.got.has(f.id)) { // a very late second copy is not a second arrival
      s.got.add(f.id);
      const late = this.now - f.t0;
      this.m.delivered++;
      this.m.latencySum += late;
      this.m.latencyMax = Math.max(this.m.latencyMax, late);
      this.m.latencies.push(late);
    }
    this._log(n, "accept", f);
  }

  /** 50 times a second: what does each screen show, and is it true? */
  _tick() {
    for (const n of this.w.nodes) {
      if (n.type === "display" && this.ports.get(n.id).length) this._look(n);
      if (n.type !== "atc") continue;
      const { tracks } = this.state.get(n.id);
      for (const [id, t] of tracks) {
        if (this.now - t.at > 8e6) tracks.delete(id);
        else if (t.bad && t.pos && !t.flag) this.m.ghostUs += TICK;
      }
    }
    this.at(this.now + TICK, () => this._tick());
  }
  _look(n) {
    const s = this.state.get(n.id), groups = {};
    for (const v of [...s.src.values()].sort((a, b) => a.rank - b.rank)) (groups[v.key] ??= []).push(v);
    let wrong = false, warned = !s.src.size;
    for (const [key, all] of Object.entries(groups)) {
      const { tolerance } = a429.LABELS[key];
      const live = all.filter((v) => this.now - v.at <= n.cfg.timeout * 1000);
      const out = { value: live[0]?.value ?? null, flag: live.length ? null : "NO DATA", note: null };
      if (n.cfg.crossCheck && live.length === 2 && Math.abs(live[0].value - live[1].value) > tolerance) out.flag = "DISAGREE";
      if (n.cfg.crossCheck && live.length > 2) {
        out.value = live.map((v) => v.value).sort((a, b) => a - b)[live.length >> 1];
        const odd = live.filter((v) => Math.abs(v.value - out.value) > tolerance);
        if (odd.length) out.note = odd.length === 1 ? "1 SOURCE IGNORED" : `${odd.length} SOURCES IGNORED`;
      }
      if (n.cfg.crossCheck && live.length && live.length < all.length && !out.flag) out.note ??= "SOURCE LOST";
      out.truth = TRUTH[key](this.now);
      const error = out.value === null ? 0 : Math.abs(out.value - out.truth);
      if (out.flag) warned = true;
      else if (error > tolerance) { wrong = true; this.m.worstError = Math.max(this.m.worstError, error); }
      out.wrong = !out.flag && error > tolerance;
      if (out.flag || out.note) this._noticed();
      s.shown[key] = out;
    }
    this.m.watchedUs += TICK;
    if (warned) this.m.warnedUs += TICK;
    else if (wrong) this.m.wrongUs += TICK;
  }

  // ---- radio ----
  _air(n, ch, f, us, deliver) {
    if (this.now < ch.busyUntil) return this.at(ch.busyUntil + 100 + this.rng.next() * us * 0.2, () => this._air(n, ch, f, us, deliver));
    f.t0 = this.now;
    ch.busyUntil = this.now + us;
    this._log(n, "send", f);
    for (const l of this.ports.get(n.id)) this._hop(l, n.id, f);
    const noise = ch.jammers.some((j) => this._active(j)) ? 0.02 : 0;
    if (noise) this._attackStarts();
    this.at(this.now + us, () => {
      for (const m of ch.members) {
        if (m === n) continue;
        const bytes = Uint8Array.from(f.bytes);
        for (let i = 0; noise && i < bytes.length * 8; i++) if (this.rng.next() < noise) bytes[i >> 3] ^= 1 << (i & 7);
        deliver(m, { ...f, bytes });
      }
    });
  }
  _groundSends(n, s) {
    const aircraft = s.ch.members.filter((x) => x.type === "radio"), radio = aircraft[s.i % aircraft.length];
    const text = MESSAGES[s.i++ % MESSAGES.length];
    if (radio) {
      const { auth, encrypt } = radio.cfg;
      this.m.messagesSent++;
      const counter = Math.floor(this.now / 1000);
      this._text(n, s.ch, radio, text, auth || encrypt ? acars.protect(text, { key: KEY, counter, encrypt }) : text);
    }
    this.at(this.now + n.cfg.every * 1e6, () => this._groundSends(n, s));
  }
  _text(n, ch, to, text, wire, bad = null) {
    const { reg } = this.state.get(to.id);
    const bytes = acars.encode({ reg, text: wire });
    const f = { id: ++this.ids, proto: "acars", from: n.id, t0: this.now, reg, text, wire, bytes, bad };
    this._air(n, ch, f, acars.airTimeUs(bytes.length), (m, g) => this._hearText(m, g));
  }
  _hearText(m, f) {
    const d = acars.decode(f.bytes), s = this.state.get(m.id);
    if (m.type === "attacker") {
      if (!d.ok || f.bad) return;
      s.record ??= { text: d.text, reg: d.reg };
      if (this.places.get(m.id).mode !== "listen" || !this._active(m)) return;
      this._attackStarts();
      if (/^X[0-9A-F]{8}/.test(d.text)) { this.m.unreadable++; this._log(m, "read", f, "cannot read it"); }
      else { this.m.overheard++; this._log(m, "read", f, d.text); }
      return;
    }
    if (m.type !== "radio") return;
    if (!d.ok) { this.m.damagedRejected++; return this._drop(m, f, "bad checksum"); }
    if (d.reg !== s.reg) return this._log(m, "ignore", f, `for ${d.reg}`);
    let { text } = d;
    if (m.cfg.auth || m.cfg.encrypt) {
      const open = acars.unprotect(text, KEY);
      if (!open) { this._noticed(); return this._drop(m, f, "bad signature"); }
      if (open.counter <= s.counter) { this._noticed(); return this._drop(m, f, "old message"); }
      s.counter = open.counter;
      ({ text } = open);
    }
    s.messages.push({ t: this.now, text, bad: f.bad });
    if (f.bad) this.m.fakeShown++; else this.m.messagesShown++;
    this._log(m, "accept", f);
  }
  _squitter(n, p, t, i = 0) {
    this.at(t, () => {
      if (p.bad && !this._active(n)) return;
      if (p.bad) { this._attackStarts(); this.m.falseSent++; }
      const at = p.claim(this.now);
      const bytes = i % 10 === 0 ? adsb.encodeIdent(p.icao, p.callsign) : i % 5 === 3 ? adsb.encodeVelocity(p.icao, p.velocity)
        : adsb.encodePosition(p.icao, { ...toLatLon(at), alt: at.z / 0.3048 }, i % 2 === 1);
      const f = { id: ++this.ids, proto: "adsb", from: n.id, t0: this.now, icao: p.icao, bytes, bad: p.bad ?? null, origin: p.where(this.now) };
      this._air(n, p.ch, f, 120, (m, g) => this._hearPlane(m, g));
      this._squitter(n, p, this.now + 4e5 + this.rng.next() * 1e5, i + 1);
    });
  }
  _hearPlane(m, f) {
    if (m.type !== "atc") return;
    const d = adsb.decode(f.bytes), { tracks } = this.state.get(m.id);
    if (!d.ok) { this.m.damagedRejected++; return this._drop(m, f, "bad checksum"); }
    if (!tracks.has(d.icao)) tracks.set(d.icao, { icao: d.icao, callsign: "", pos: null, trail: [], flag: false });
    const t = tracks.get(d.icao);
    Object.assign(t, { at: this.now, bad: f.bad });
    if (d.kind === "ident") t.callsign = d.callsign;
    if (d.kind === "velocity") Object.assign(t, { speed: d.speed, heading: d.track });
    if (d.kind === "position") {
      t[d.odd ? "odd" : "even"] = { x: d.x, y: d.y, t: this.now };
      const p = t.odd && t.even && Math.abs(t.odd.t - t.even.t) < 1e7 ? adsb.resolvePosition(t.even, t.odd, d.odd ? "odd" : "even") : null;
      if (p) {
        t.pos = { ...p, alt: d.alt };
        t.trail = [...t.trail.slice(-40), p];
        if (m.cfg.mlat) {
          const was = t.flag;
          t.residual = this._residual(f.origin, { ...toMetres(p), z: d.alt * 0.3048 });
          t.flag = t.residual > 1;
          if (t.flag && !was) f.bad ? this.m.ghostsFlagged++ : this.m.realFlagged++;
        }
      }
    }
    if (t.flag) { this._noticed(); return this._drop(m, f, "signal came from elsewhere"); }
    if (f.bad) this.m.falseAccepted++;
    this._log(m, "accept", f);
  }
  /** How far the arrival times at four receivers are from the claim, in µs. */
  _residual(origin, claim) {
    const far = (p, r) => Math.hypot(p.x - r.x, p.y - r.y, p.z - r.z) / LIGHT;
    const diff = RECEIVERS.map((r) => far(origin, r) + this.rng.gauss() * 0.05 - far(claim, r));
    const mean = diff.reduce((a, b) => a + b) / diff.length;
    return Math.sqrt(diff.reduce((a, d) => a + (d - mean) ** 2, 0) / diff.length);
  }

  // ---- attacker ----
  _attacker(n, s, channelOf) {
    const { place, mode } = this.places.get(n.id), [port] = this.ports.get(n.id);
    Object.assign(s, { tape: [], i: 0 });
    if (place === "acars" || place === "adsb") {
      s.ch = channelOf(n.id);
      if (mode === "jam") s.ch.jammers.push(n);
    }
    const repeat = (every, fn) => {
      const go = () => { if (this._active(n)) { this._attackStarts(); fn(); this.at(this.now + every, go); } };
      this.at(n.cfg.start * 1e6, go);
    };
    const streams = [...this.vls.values()];
    if (place === "acars" && (mode === "fake" || mode === "replay")) repeat(5e6, () => {
      const wire = mode === "fake" ? n.cfg.text : s.record?.text;
      const to = s.ch.members.find((m) => m.type === "radio" && (mode === "fake" || this.state.get(m.id).reg === s.record?.reg));
      if (wire && to) { this.m.falseSent++; this._text(n, s.ch, to, wire, wire, mode); }
    });
    if (place === "adsb" && mode === "ghost") this._squitter(n, { ...GHOST, ch: s.ch, where: () => ATTACKER_AT, bad: "ghost" }, n.cfg.start * 1e6);
    if (place === "wire") repeat(1e6 / Math.min(n.cfg.rate, 2500), () => {
      const f = { ...this._word(n, "altitude", this._lie(n, "altitude", TRUTH.altitude(this.now))), bad: "spoof" };
      this.m.falseSent++;
      this._log(n, "send", f);
      this._wire(n, port, f);
    });
    if (place === "port" && mode === "flood") {
      const own = streams.find((v) => v.node === n);
      repeat(afdx.txTimeUs(1518), () => {
        s.i = afdx.nextSeq(s.i);
        this.m.flooded++;
        this._cable(n, port, { ...this._frame(n, own.vl, s.i, "altitude", 0, false, 1518), filler: true, bad: "flood" });
      });
    }
    if (place === "port" && mode === "spoof") {
      const table = this.tables.get(otherEnd(port, n.id));
      const target = streams.find((v) => v.node.type === "sensor" && table.has(v.vl));
      if (target) repeat(1e6 / n.cfg.rate, () => {
        const key = target.node.cfg.quantity;
        s.i = afdx.nextSeq(s.i);
        const f = { ...this._frame(n, target.vl, s.i, key, this._lie(n, key, TRUTH[key](this.now)), false), bad: "spoof" };
        this.m.falseSent++;
        this._log(n, "send", f);
        this._cable(n, port, f);
      });
    }
  }
  /** The offset is given in feet and scaled for other quantities. */
  _lie(n, key, value) {
    const share = n.cfg.ramp ? Math.min(1, (this.now / 1e6 - n.cfg.start) / Math.max(1, n.cfg.stop - n.cfg.start)) : 1;
    return value + (share * n.cfg.offset * a429.LABELS[key].tolerance) / 200;
  }
  _intercept(n, l, f) {
    const { place, mode } = this.places.get(n.id), s = this.state.get(n.id);
    if (place !== "inline") return;
    const onward = this.ports.get(n.id).find((x) => x !== l);
    let g = f;
    if (!this._active(n)) { s.tape.push(f); if (s.tape.length > 64) s.tape.shift(); }
    else {
      this._attackStarts();
      if (mode === "listen") { this.m.overheard++; this._log(n, "read", f, `${Math.round(f.value)} ${a429.LABELS[f.key].unit}`); }
      if (mode === "block") return this._log(n, "block", f);
      if (mode === "alter") {
        const value = this._lie(n, f.key, f.value);
        g = { ...f, value, bad: "alter" };
        if (f.proto === "429") g.word = a429.encode(f.key, value);
      }
      if (mode === "replay" && s.tape.length) {
        // The recording runs again and again, with fresh sequence numbers.
        g = { ...s.tape[s.i++ % s.tape.length], id: f.id, t0: f.t0, seq: f.seq, bad: "replay" };
      }
      if (g !== f) { this.m.falseSent++; this._log(n, mode, g); }
    }
    f.proto === "429" ? this._wire(n, onward, g) : this._cable(n, onward, g);
  }

  /** The measured results so far. */
  report() {
    const m = this.m, sorted = Float64Array.from(m.latencies).sort();
    const share = (a, b) => (b ? a / b : 0);
    const { drops, sent, delivered, latencyMax, falseSent, falseAccepted, falseRejected, damagedAccepted, damagedRejected, worstError } = m;
    const { messagesSent, messagesShown, fakeShown, overheard, unreadable, ghostsFlagged, realFlagged, falseAlarms } = m;
    return {
      seconds: this.now / 1e6, sent, delivered,
      lost: share(Math.max(0, sent - delivered), sent),
      latencyMean: share(m.latencySum, delivered),
      latencyP99: sorted.length ? sorted[Math.ceil(sorted.length * 0.99) - 1] : 0,
      latencyMax, falseSent, falseAccepted, falseRejected, damagedAccepted, damagedRejected,
      wrong: share(m.wrongUs, m.watchedUs), warned: share(m.warnedUs, m.watchedUs), worstError,
      wrongSeconds: m.wrongUs / 1e6, warnedSeconds: m.warnedUs / 1e6,
      messagesSent, messagesShown, fakeShown, overheard, unreadable,
      ghostSeconds: m.ghostUs / 1e6, ghostsFlagged, realFlagged,
      alerts: this.alerts.length, falseAlarms,
      noticedAfter: m.firstNotice === null ? null : (m.firstNotice - m.firstAttack) / 1e6,
      attacked: m.firstAttack !== null,
      drops: { ...drops },
    };
  }
}

/** The data inside an AFDX sensor frame, as bytes. */
export function payloadOf(f) {
  const out = new Uint8Array(f.tag ? 20 : 12), view = new DataView(out.buffer);
  view.setUint16(0, f.vl);
  view.setUint8(2, Object.keys(a429.LABELS).indexOf(f.key));
  view.setUint8(3, 3); // status: normal
  view.setFloat32(4, f.value);
  view.setUint32(8, f.count);
  if (f.tag) out.set(f.tag, 12);
  return out;
}
const signature = (f) => hmac(KEY, payloadOf({ ...f, tag: null })).slice(0, 8);

/** Average of several runs that differ only in their random seed. */
export function measure(world, seeds = [1, 2, 3]) {
  const runs = seeds.map((seed) => new Sim(world, { seed, logLimit: 10 }).run().report());
  const out = {};
  for (const [k, v] of Object.entries(runs[0])) {
    if (typeof v !== "number" && v !== null) { out[k] = v; continue; }
    const all = runs.map((r) => r[k]).filter((x) => x !== null);
    out[k] = all.length ? all.reduce((a, b) => a + b, 0) / all.length : null;
  }
  return { ...out, runs };
}

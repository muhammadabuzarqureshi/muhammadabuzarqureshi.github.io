// Loads NullPath's own Rust library, compiled to WebAssembly, and wraps its calls.
// The source of the bridge is tools/nullpath-web in this site's repository.
const ERRORS = {
  "-1": "Refused: this message was already received (replay).",
  "-2": "Refused: the key for this old message is gone.",
  "-3": "Refused: the sequence number is too far ahead.",
  "-4": "Refused: the message ID is too long.",
  "-5": "Refused: the message is longer than 992 bytes.",
  "-6": "Refused: the message is too long for the receiver.",
  "-7": "Refused: authentication failed. The envelope was changed or is not for this key.",
  "-8": "Refused: wrong number of envelopes.",
  "-11": "The channel has not been started.",
};

export const errorText = (code) => ERRORS[code] || `Error ${code}`;

export async function load(source, { random, now }) {
  source = await source;
  let mem;
  const view = () => new DataView(mem.buffer);
  // The six WASI calls Rust's standard library needs here: a clock, random bytes, and no files.
  const wasi = {
    random_get: (p, n) => { random(new Uint8Array(mem.buffer, p, n)); return 0; },
    clock_time_get: (_id, _prec, p) => { view().setBigUint64(p, BigInt(Math.round(now() * 1e6)), true); return 0; },
    environ_sizes_get: (a, b) => { view().setUint32(a, 0, true); view().setUint32(b, 0, true); return 0; },
    environ_get: () => 0,
    fd_write: (_fd, iovs, n, written) => {
      let total = 0;
      for (let i = 0; i < n; i++) total += view().getUint32(iovs + i * 8 + 4, true);
      view().setUint32(written, total, true);
      return 0;
    },
    proc_exit: (c) => { throw new Error(`NullPath stopped (${c})`); },
  };
  const { instance } = source instanceof WebAssembly.Module
    ? { instance: await WebAssembly.instantiate(source, { wasi_snapshot_preview1: wasi }) }
    : await WebAssembly.instantiate(source, { wasi_snapshot_preview1: wasi });
  const x = instance.exports;
  mem = x.memory;
  x._initialize?.();

  const E = x.np_envelope_len();
  const enc = new TextEncoder(), dec = new TextDecoder();
  const bytes = (p, n) => new Uint8Array(mem.buffer, p, n);
  // Each call copies its inputs in and its outputs out, then frees the memory.
  function withBufs(parts, fn) {
    const ptrs = parts.map((u8) => { const p = x.np_alloc(Math.max(1, u8.length)); bytes(p, u8.length).set(u8); return [p, Math.max(1, u8.length), u8.length]; });
    try { return fn(ptrs); } finally { for (const [p, cap] of ptrs) x.np_free(p, cap); }
  }
  const join = (envs) => { const all = new Uint8Array(envs.length * E); envs.forEach((e, i) => all.set(e, i * E)); return all; };
  let paths = 0;

  return {
    envelopeLength: E,
    start(n) {
      return withBufs([new Uint8Array(288)], ([[out]]) => {
        if (x.np_start(n, out) !== 0) throw new Error("Handshake failed");
        paths = n;
        const hs = bytes(out, 288).slice();
        return { hello: hs.slice(0, 144), reply: hs.slice(144) };
      });
    },
    send(from, text, id) {
      return withBufs([enc.encode(text), enc.encode(id), new Uint8Array(E * paths)], ([[m, , ml], [i, , il], [out]]) => {
        const seq = Number(x.np_send(from, m, ml, i, il, out));
        if (seq < 0) return { error: seq };
        const all = bytes(out, E * paths);
        return { seq, id, envs: Array.from({ length: paths }, (_, k) => all.slice(k * E, (k + 1) * E)) };
      });
    },
    receive(to, msg) {
      return withBufs([join(msg.envs), enc.encode(msg.id), new Uint8Array(992)], ([[e, , el], [i, , il], [out]]) => {
        const n = x.np_receive(to, e, el, BigInt(msg.seq), i, il, out, 992);
        return n < 0 ? { error: n } : { text: dec.decode(bytes(out, n)) };
      });
    },
    realSlot(from, msg) {
      return withBufs([join(msg.envs), enc.encode(msg.id)], ([[e, , el], [i, , il]]) => x.np_real_slot(from, e, el, BigInt(msg.seq), i, il));
    },
  };
}

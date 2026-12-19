// Loads IFF-Sentinel's own checks (Rust, compiled to WebAssembly) and connects them to the
// demo server in this page. The bridge's source is tools/iff-web in this site's repository.
export async function load(source, { random, onRequest }) {
  source = await source;
  let mem, answer = new Uint8Array(0), server = null;
  const enc = new TextEncoder(), dec = new TextDecoder();
  const view = () => new DataView(mem.buffer);
  const wasi = {
    random_get: (p, n) => { random(new Uint8Array(mem.buffer, p, n)); return 0; },
    environ_sizes_get: (a, b) => { view().setUint32(a, 0, true); view().setUint32(b, 0, true); return 0; },
    environ_get: () => 0,
    fd_write: (_fd, iovs, n, written) => { let t = 0; for (let i = 0; i < n; i++) t += view().getUint32(iovs + i * 8 + 4, true); view().setUint32(written, t, true); return 0; },
    proc_exit: (c) => { throw new Error(`IFF-Sentinel stopped (${c})`); },
  };
  // Every request a check sends comes here, synchronously, and goes to the demo server.
  const http = {
    exchange: (p, n) => {
      const req = JSON.parse(dec.decode(new Uint8Array(mem.buffer, p, n)));
      const res = server.handle(req);
      onRequest?.(req, res);
      answer = enc.encode(JSON.stringify(res.error ? { status: 0, headers: [], body: "", error: res.error } : { ...res, error: null }));
      return answer.length;
    },
    take: (p) => new Uint8Array(mem.buffer, p, answer.length).set(answer),
  };
  const { instance } = await WebAssembly.instantiate(source, { wasi_snapshot_preview1: wasi, http });
  const x = instance.exports;
  mem = x.memory;

  const read = (len) => { const p = x.iff_alloc(Math.max(1, len)); x.iff_take(p); const s = dec.decode(new Uint8Array(mem.buffer, p, len)); x.iff_free(p, Math.max(1, len)); return JSON.parse(s); };
  const checks = read(x.iff_list());

  return {
    checks,
    run(index, target, demoServer) {
      server = demoServer;
      const t = enc.encode(target), p = x.iff_alloc(t.length);
      new Uint8Array(mem.buffer, p, t.length).set(t);
      try { return read(x.iff_run(index, p, t.length)); } finally { x.iff_free(p, t.length); }
    },
  };
}

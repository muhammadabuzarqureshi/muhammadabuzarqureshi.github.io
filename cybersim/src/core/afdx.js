// AFDX (ARINC 664 Part 7): Ethernet with fixed routes and a speed limit for
// every stream. A stream is called a virtual link (VL).
export const RATE = 100e6;
export const WIRE_OVERHEAD = 20; // preamble 7 + start 1 + gap 12
export const MAX_JITTER_US = 500;
export const SWITCH_US = 16;
export const SKEW_MAX_US = 5000;
export const BAGS = [1, 2, 4, 8, 16, 32, 64, 128];

export const wireBytes = (frameBytes) => frameBytes + WIRE_OVERHEAD;
export const txTimeUs = (frameBytes) => (wireBytes(frameBytes) * 8 * 1e6) / RATE;

// Sequence numbers: 0 only after a restart, then 1..255 round and round.
export const nextSeq = (n) => (n >= 255 ? 1 : n + 1);
export const seqAhead = (from, to) => (from === 0 || to === 0 ? 1 : (to - from + 255) % 255);

/** Token bucket for one VL, as an AFDX switch applies it on arrival. */
export class Policer {
  constructor({ bagMs, maxBytes, jitterUs = MAX_JITTER_US }) {
    this.perUs = wireBytes(maxBytes) / (bagMs * 1000);
    this.cap = wireBytes(maxBytes) * (1 + jitterUs / (bagMs * 1000));
    this.credit = this.cap;
    this.last = 0;
  }
  allow(now, frameBytes) {
    this.credit = Math.min(this.cap, this.credit + (now - this.last) * this.perUs);
    this.last = now;
    const need = wireBytes(frameBytes);
    if (this.credit + 1e-6 < need) return false;
    this.credit -= need;
    return true;
  }
}

/** Receiver side: integrity check per network, then "first valid frame wins". */
export class Receiver {
  constructor(skewUs = SKEW_MAX_US) {
    this.prev = new Map();
    this.accepted = null;
    this.acceptedAt = -Infinity;
    this.skew = skewUs;
  }
  take(network, seq, now) {
    const prev = this.prev.get(network);
    this.prev.set(network, seq);
    if (prev !== undefined && seq !== 0) {
      const step = seqAhead(prev, seq);
      if (prev !== 0 ? step !== 1 && step !== 2 : seq > 2) return "order";
    }
    if (this.accepted !== null && now - this.acceptedAt <= this.skew) {
      const step = seqAhead(this.accepted, seq);
      if (seq === this.accepted || step > 127) return "duplicate";
    }
    this.accepted = seq;
    this.acceptedAt = now;
    return "ok";
  }
}

const CRC32 = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
export function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC32[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export const frameLength = (payloadBytes) => Math.max(64, 14 + 28 + payloadBytes + 1 + 4);

/** The real bytes of a frame, with the part of the frame each byte belongs to. */
export function buildFrame({ vl, seq, payload, length = frameLength(payload.length), network = "A", source = 1 }) {
  const out = new Uint8Array(length);
  const view = new DataView(out.buffer);
  out.set([0x03, 0, 0, 0, vl >> 8, vl & 0xff], 0);
  out.set([0x02, 0, 0, 0, source & 0xff, network === "B" ? 0x40 : 0x20], 6);
  view.setUint16(12, 0x0800);
  const ipLength = length - 14 - 1 - 4;
  out.set([0x45, 0], 14);
  view.setUint16(16, ipLength);
  out.set([1, 17], 22);
  out.set([10, 1, source & 0xff, 1], 26);
  out.set([224, 224, vl >> 8, vl & 0xff], 30);
  let sum = 0;
  for (let i = 14; i < 34; i += 2) sum += view.getUint16(i);
  while (sum > 0xffff) sum = (sum & 0xffff) + (sum >>> 16);
  view.setUint16(24, ~sum & 0xffff);
  view.setUint16(34, 1024);
  view.setUint16(36, 1024);
  view.setUint16(38, 8 + payload.length);
  out.set(payload.subarray(0, length - 47), 42);
  out[length - 5] = seq;
  view.setUint32(length - 4, crc32(out.subarray(0, length - 4)), true);
  const parts = [
    { name: "Virtual link address", from: 0, to: 5, key: "label", note: `Goes to everyone on VL ${vl}.` },
    { name: "Sender address", from: 6, to: 11, key: "sdi", note: `Network ${network}. Nothing proves it is true.` },
    { name: "Type, IP and UDP", from: 12, to: 41, key: "head", note: "The same headers as ordinary networks." },
    { name: "Data", from: 42, to: Math.min(41 + payload.length, length - 6), key: "data", note: "The values this frame carries." },
    { name: "Padding", from: 42 + payload.length, to: length - 6, key: "pad", note: "Fills the frame up to 64 bytes." },
    { name: "Sequence number", from: length - 5, to: length - 5, key: "ssm", note: `Frame ${seq} on this link.` },
    { name: "Checksum", from: length - 4, to: length - 1, key: "parity", note: "Finds damage. An attacker can compute it too." },
  ].filter((p) => p.to >= p.from);
  return { bytes: out, parts };
}

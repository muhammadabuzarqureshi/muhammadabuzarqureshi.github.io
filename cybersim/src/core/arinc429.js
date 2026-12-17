// ARINC 429: one 32-bit word. Bit 1 is the lowest bit of the number here.
//   1-8 label (octal, sent highest digit first) | 9-10 SDI | 11-29 data
//   30-31 SSM | 32 odd parity
export const LABELS = {
  altitude: { label: 0o203, name: "Pressure altitude", unit: "ft", range: 131072, bits: 17, tolerance: 200 },
  airspeed: { label: 0o206, name: "Computed airspeed", unit: "kt", range: 1024, bits: 14, tolerance: 10 },
  heading: { label: 0o320, name: "Magnetic heading", unit: "°", range: 180, bits: 15, tolerance: 5 },
  radioHeight: { label: 0o164, name: "Radio height", unit: "ft", range: 8192, bits: 16, tolerance: 20 },
};
export const SSM = ["Failure warning", "No computed data", "Functional test", "Normal operation"];
export const WORD_BITS = 32;
export const GAP_BITS = 4;

const byLabel = new Map(Object.entries(LABELS).map(([key, v]) => [v.label, { key, ...v }]));

export const reverse8 = (b) => {
  let r = 0;
  for (let i = 0; i < 8; i++) if (b & (1 << i)) r |= 0x80 >> i;
  return r;
};

export function ones(word) {
  let n = 0;
  for (let w = word >>> 0; w; w &= w - 1) n++;
  return n;
}
export const parityOk = (word) => ones(word) % 2 === 1;
const withParity = (word) => (ones(word & 0x7fffffff) % 2 === 0 ? (word | 0x80000000) >>> 0 : (word & 0x7fffffff) >>> 0);

// BNR: two's complement. Bit 29 is the sign and the value sits below it.
export function encode(key, value, { ssm = 3, sdi = 0 } = {}) {
  const def = LABELS[key];
  if (!def) throw new RangeError(`Unknown quantity: ${key}`);
  const step = def.range / 2 ** def.bits;
  const limit = 2 ** def.bits;
  const raw = Math.max(-limit, Math.min(limit - 1, Math.round(value / step)));
  const field = (raw & (2 ** (def.bits + 1) - 1)) << (18 - def.bits);
  return withParity((reverse8(def.label) | (sdi << 8) | (field << 10) | (ssm << 29)) >>> 0);
}

export function decode(word) {
  const label = reverse8(word & 0xff);
  const def = byLabel.get(label) ?? null;
  const out = { label, octal: label.toString(8).padStart(3, "0"), sdi: (word >>> 8) & 3, ssm: (word >>> 29) & 3, parityOk: parityOk(word), def, value: null };
  if (def) {
    let raw = ((word >>> 10) & 0x7ffff) >>> (18 - def.bits);
    if (raw >= 2 ** def.bits) raw -= 2 ** (def.bits + 1);
    out.value = (raw * def.range) / 2 ** def.bits;
  }
  return out;
}

export const FIELDS = [
  { from: 32, to: 32, key: "parity", name: "Parity", note: "Makes the number of 1s odd. Catches one flipped bit, never two." },
  { from: 31, to: 30, key: "ssm", name: "Status (SSM)", note: "Says if the value is normal, a test, missing or failed." },
  { from: 29, to: 11, key: "data", name: "Data", note: "The value itself. Bit 29 is the sign." },
  { from: 10, to: 9, key: "sdi", name: "Source (SDI)", note: "Which of up to four units sent it, or is meant to read it." },
  { from: 8, to: 1, key: "label", name: "Label", note: "What the value means, written in octal. 203 is altitude." },
];

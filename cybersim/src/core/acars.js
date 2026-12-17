// ACARS: short text messages between an aircraft and the ground by radio.
// 2400 bit/s, 7-bit characters with odd parity, a 16-bit check, no protection.
import { hmac, hex, unhex, utf8 } from "./sha256.js";

export const BIT_RATE = 2400;
export const MAX_TEXT = 220;
export const PREKEY_CHARS = 16;

export function crc16(bytes) {
  let c = 0;
  for (const b of bytes) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0x8408 : c >>> 1;
  }
  return c;
}

const odd = (c) => {
  let n = 0;
  for (let b = c & 0x7f; b; b &= b - 1) n++;
  return n % 2 ? c & 0x7f : (c & 0x7f) | 0x80;
};

/** Build the bytes of one block, from start-of-header to the final DEL. */
export function encode({ reg = "SIM-01", label = "H1", block = "A", text }) {
  if (text.length > MAX_TEXT) throw new RangeError(`An ACARS block holds ${MAX_TEXT} characters`);
  const body = `2${reg.padStart(7, ".").slice(-7)}\x15${label}${block}\x02${text}\x03`;
  const bytes = Uint8Array.from([1, ...utf8(body)], odd);
  const crc = crc16(bytes.subarray(1));
  return Uint8Array.from([...bytes, crc & 0xff, crc >> 8, 0x7f]);
}

export function decode(bytes) {
  const crc = crc16(bytes.subarray(1, bytes.length - 3));
  const ok = crc === (bytes[bytes.length - 3] | (bytes[bytes.length - 2] << 8));
  // Fixed places: a checksum byte can look like the end-of-text character.
  const chars = String.fromCharCode(...Array.from(bytes, (b) => b & 0x7f));
  return { ok, reg: chars.slice(2, 9).replace(/^\.+/, ""), label: chars.slice(10, 12), text: chars.slice(14, -4) };
}

export const airTimeUs = (bytes) => ((bytes + PREKEY_CHARS) * 8 * 1e6) / BIT_RATE;

const count8 = (n) => n.toString(16).toUpperCase().padStart(8, "0");

function keystream(key, counter, length) {
  const out = new Uint8Array(length);
  for (let i = 0; i < length; i += 32) out.set(hmac(key, utf8(`E${counter}.${i}`)).subarray(0, Math.min(32, length - i)), i);
  return out;
}

/** Secure text. "S" = signed, "X" = encrypted and signed. */
export function protect(text, { key, counter, encrypt }) {
  let body = text;
  if (encrypt) {
    const plain = utf8(text);
    const ks = keystream(key, counter, plain.length);
    body = hex(plain.map((b, i) => b ^ ks[i])).toUpperCase();
  }
  const head = (encrypt ? "X" : "S") + count8(counter);
  return head + body + hex(hmac(key, utf8(head + body)).subarray(0, 8)).toUpperCase();
}

/** Returns {text, counter} or null when the tag is wrong or missing. */
export function unprotect(wire, key) {
  if (!/^[SX][0-9A-F]{8}/.test(wire) || wire.length < 25) return null;
  const signed = wire.slice(0, -16);
  if (hex(hmac(key, utf8(signed)).subarray(0, 8)).toUpperCase() !== wire.slice(-16)) return null;
  const counter = parseInt(wire.slice(1, 9), 16);
  const body = signed.slice(9);
  if (wire[0] === "S") return { text: body, counter };
  const data = unhex(body);
  const ks = keystream(key, counter, data.length);
  return { text: new TextDecoder().decode(data.map((b, i) => b ^ ks[i])), counter };
}

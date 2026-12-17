// ADS-B: an aircraft broadcasts who and where it is, for anyone to receive.
// 112 bits, with a 24-bit check that finds damage but not lies.
const CHARS = "#ABCDEFGHIJKLMNOPQRSTUVWXYZ##### ###############0123456789######";
const CPR = 131072;
const mod = (a, b) => a - b * Math.floor(a / b);

export const fromHex = (h) => Uint8Array.from(h.match(/../g), (p) => parseInt(p, 16));
export const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();

// Bit positions count from 1, as in the standard.
export function getBits(bytes, from, to) {
  let v = 0;
  for (let i = from - 1; i < to; i++) v = v * 2 + ((bytes[i >> 3] >> (7 - (i & 7))) & 1);
  return v;
}
function setBits(bytes, from, to, value) {
  for (let i = to - 1; i >= from - 1; i--) {
    if (value % 2 >= 1) bytes[i >> 3] |= 1 << (7 - (i & 7));
    value = Math.floor(value / 2);
  }
}

export function crc24(bytes) {
  let c = 0;
  for (const b of bytes) {
    c ^= b << 16;
    for (let k = 0; k < 8; k++) c = c & 0x800000 ? ((c << 1) ^ 0xfff409) & 0xffffff : (c << 1) & 0xffffff;
  }
  return c;
}

export function longitudeZones(lat) {
  const a = Math.abs(lat);
  if (a === 0) return 59;
  if (a === 87) return 2;
  if (a > 87) return 1;
  const x = 1 - (1 - Math.cos(Math.PI / 30)) / Math.cos((Math.PI / 180) * a) ** 2;
  return Math.floor((2 * Math.PI) / Math.acos(x));
}

function message(icao, fill) {
  const bytes = new Uint8Array(14);
  setBits(bytes, 1, 5, 17);
  setBits(bytes, 6, 8, 5);
  setBits(bytes, 9, 32, parseInt(icao, 16));
  fill((from, to, v) => setBits(bytes, from + 32, to + 32, v));
  setBits(bytes, 89, 112, crc24(bytes.subarray(0, 11)));
  return bytes;
}

export const encodeIdent = (icao, callsign) => message(icao, (set) => {
  set(1, 5, 4);
  [...callsign.toUpperCase().padEnd(8).slice(0, 8)].forEach((ch, i) => set(9 + i * 6, 14 + i * 6, Math.max(0, CHARS.indexOf(ch))));
});

export const encodePosition = (icao, { lat, lon, alt }, odd) => message(icao, (set) => {
  const dLat = 360 / (odd ? 59 : 60);
  const yz = Math.floor((CPR * mod(lat, dLat)) / dLat + 0.5);
  const rLat = dLat * (yz / CPR + Math.floor(lat / dLat));
  const dLon = 360 / Math.max(1, longitudeZones(rLat) - (odd ? 1 : 0));
  const xz = Math.floor((CPR * mod(lon, dLon)) / dLon + 0.5);
  const n = Math.round((alt + 1000) / 25);
  set(1, 5, 11);
  set(9, 20, ((n >> 4) << 5) | 0x10 | (n & 0xf));
  set(22, 22, odd ? 1 : 0);
  set(23, 39, mod(yz, CPR));
  set(40, 56, mod(xz, CPR));
});

export const encodeVelocity = (icao, { vx, vy, climb = 0 }) => message(icao, (set) => {
  set(1, 5, 19);
  set(6, 8, 1);
  set(14, 14, vx < 0 ? 1 : 0);
  set(15, 24, Math.round(Math.abs(vx)) + 1);
  set(25, 25, vy < 0 ? 1 : 0);
  set(26, 35, Math.round(Math.abs(vy)) + 1);
  set(37, 37, climb < 0 ? 1 : 0);
  set(38, 46, Math.round(Math.abs(climb) / 64) + 1);
});

export function decode(bytes) {
  const out = { icao: toHex(bytes.subarray(1, 4)), ok: crc24(bytes.subarray(0, 11)) === getBits(bytes, 89, 112), type: getBits(bytes, 33, 37), kind: "other" };
  const me = (a, b) => getBits(bytes, a + 32, b + 32);
  if (out.type >= 1 && out.type <= 4) {
    out.kind = "ident";
    out.callsign = Array.from({ length: 8 }, (_, i) => CHARS[me(9 + i * 6, 14 + i * 6)]).join("").trim();
  } else if (out.type >= 9 && out.type <= 18) {
    const raw = me(9, 20);
    out.kind = "position";
    out.odd = me(22, 22) === 1;
    out.alt = raw & 0x10 ? (((raw >> 5) << 4) | (raw & 0xf)) * 25 - 1000 : null;
    out.y = me(23, 39) / CPR;
    out.x = me(40, 56) / CPR;
  } else if (out.type === 19 && (me(6, 8) === 1)) {
    const vx = (me(15, 24) - 1) * (me(14, 14) ? -1 : 1);
    const vy = (me(26, 35) - 1) * (me(25, 25) ? -1 : 1);
    out.kind = "velocity";
    out.speed = Math.hypot(vx, vy);
    out.track = mod((Math.atan2(vx, vy) * 180) / Math.PI, 360);
    out.climb = (me(38, 46) - 1) * 64 * (me(37, 37) ? -1 : 1);
  }
  return out;
}

/** Position from one even and one odd message. `latest` says which came last. */
export function resolvePosition(even, odd, latest) {
  const j = Math.floor(59 * even.y - 60 * odd.y + 0.5);
  let latE = 6 * (mod(j, 60) + even.y);
  let latO = (360 / 59) * (mod(j, 59) + odd.y);
  if (latE >= 270) latE -= 360;
  if (latO >= 270) latO -= 360;
  const nl = longitudeZones(latE);
  if (nl !== longitudeZones(latO)) return null;
  const lat = latest === "odd" ? latO : latE;
  const ni = Math.max(1, nl - (latest === "odd" ? 1 : 0));
  const m = Math.floor(even.x * (nl - 1) - odd.x * nl + 0.5);
  let lon = (360 / ni) * (mod(m, ni) + (latest === "odd" ? odd.x : even.x));
  if (lon >= 180) lon -= 360;
  return { lat, lon };
}

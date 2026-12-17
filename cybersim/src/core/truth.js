// What is really happening in the sky. Devices never read this directly;
// the simulation compares their screens with it.
export const HOME = { lat: 50, lon: 8 };
export const LIGHT = 299.792458; // metres per microsecond
const M_LAT = 111320, M_LON = 111320 * Math.cos((HOME.lat * Math.PI) / 180);
export const toLatLon = (p) => ({ lat: HOME.lat + p.y / M_LAT, lon: HOME.lon + p.x / M_LON });
export const toMetres = (p) => ({ x: (p.lon - HOME.lon) * M_LON, y: (p.lat - HOME.lat) * M_LAT });

export const TRUTH = {
  altitude: (t) => 12000 + (t / 1e6) * 40,
  airspeed: (t) => 250 + 5 * Math.sin(t / 5e6),
  heading: (t) => 80 + (t / 1e6) * 0.5,
  radioHeight: (t) => 2500 - (t / 1e6) * 12,
};
export const aircraftAt = (i, t) => ({ x: -24e3 + i * 9e3 + (t / 1e6) * 130, y: 8e3 - i * 13e3 + (t / 1e6) * 45, z: TRUTH.altitude(t) * 0.3048 });

// Four ground receivers that time each ADS-B message, in metres from HOME.
export const RECEIVERS = [[-30e3, -22e3], [32e3, -18e3], [4e3, 34e3], [0, 0]].map(([x, y]) => ({ x, y, z: 30 }));
export const ATTACKER_AT = { x: 9000, y: -14000, z: 15 };
export const GHOST = {
  icao: "ABCDE1", callsign: "GHOST1", velocity: { vx: -369, vy: 78 },
  claim: (t) => ({ x: 16e3 - (t / 1e6) * 190, y: -2e3 + (t / 1e6) * 40, z: 3700 }),
};

export const MESSAGES = ["WIND FL350 270 AT 45 KT", "GATE B12 ON ARRIVAL", "EXPECT RUNWAY 25R", "FUEL FIGURES RECEIVED", "WEATHER DEST CAVOK 18C", "CONNECTING PAX 14"];

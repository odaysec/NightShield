import type { Threat, ThreatClass, AlertLogEntry, BasePosition } from "./types";

const DRONE_CALLSIGNS = ["TGT-01", "TGT-02", "TGT-03", "TGT-04", "TGT-05"];
const BIRD_CALLSIGNS = ["BIO-A", "BIO-B", "BIO-C"];
const HUMAN_CALLSIGNS = ["PER-01", "PER-02", "PER-03"];

let idCounter = 1000;
const nextId = () => `NS-${(++idCounter).toString(16).toUpperCase()}`;

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

const BASE: BasePosition = {
  lat: -6.2088,
  lon: 106.8456,
  label: "BASE-ALPHA",
};

export const getBase = () => BASE;

export function setBase(lat: number, lon: number) {
  BASE.lat = lat;
  BASE.lon = lon;
}

// Convert bearing + range from base to lat/lon
export function offsetToLatLon(bearingDeg: number, rangeM: number) {
  const R = 6371000;
  const brng = (bearingDeg * Math.PI) / 180;
  const lat1 = (BASE.lat * Math.PI) / 180;
  const lon1 = (BASE.lon * Math.PI) / 180;
  const dr = rangeM / R;
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(dr) + Math.cos(lat1) * Math.sin(dr) * Math.cos(brng)
  );
  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(brng) * Math.sin(dr) * Math.cos(lat1),
      Math.cos(dr) - Math.sin(lat1) * Math.sin(lat2)
    );
  return { lat: (lat2 * 180) / Math.PI, lon: (lon2 * 180) / Math.PI };
}

function bearingFromBase(lat: number, lon: number) {
  const lat1 = (BASE.lat * Math.PI) / 180;
  const lat2 = (lat * Math.PI) / 180;
  const dLon = ((lon - BASE.lon) * Math.PI) / 180;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function rangeFromBase(lat: number, lon: number) {
  const R = 6371000;
  const lat1 = (BASE.lat * Math.PI) / 180;
  const lat2 = (lat * Math.PI) / 180;
  const dLat = lat2 - lat1;
  const dLon = ((lon - BASE.lon) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function makeThreat(cls: ThreatClass, now: number): Threat {
  const bearing = rand(0, 360);
  const range = cls === "DRONE" ? rand(400, 3200) : cls === "BIRD" ? rand(100, 800) : rand(50, 300);
  const pos = offsetToLatLon(bearing, range);
  const callsign =
    cls === "DRONE"
      ? pick(DRONE_CALLSIGNS)
      : cls === "BIRD"
      ? pick(BIRD_CALLSIGNS)
      : pick(HUMAN_CALLSIGNS);
  const pixels =
    cls === "DRONE" ? Math.round(rand(8, 48)) : cls === "BIRD" ? Math.round(rand(12, 40)) : Math.round(rand(30, 120));
  const isThreat = cls !== "BIRD";
  return {
    id: nextId(),
    callsign,
    classification: cls,
    status: cls === "BIRD" ? "TRACKING" : "CONFIRMED",
    confidence: rand(0.72, 0.97),
    cx: rand(0.12, 0.88),
    cy: rand(0.12, 0.88),
    size: pixels,
    lat: pos.lat,
    lon: pos.lon,
    bearing,
    range,
    altitude: cls === "DRONE" ? rand(40, 320) : cls === "BIRD" ? rand(15, 80) : 0,
    velocity: cls === "DRONE" ? rand(8, 22) : cls === "BIRD" ? rand(3, 9) : rand(0.8, 2.2),
    heading: rand(0, 360),
    firstSeen: now,
    lastSeen: now,
    trail: [{ lat: pos.lat, lon: pos.lon, t: now }],
    isThreat,
    spectrum: cls === "BIRD" ? "RGB" : cls === "HUMAN" ? "THERMAL" : Math.random() > 0.5 ? "THERMAL" : "FUSION",
    pixels,
  };
}

export function initialThreats(now: number): Threat[] {
  return [
    makeThreat("DRONE", now),
    makeThreat("DRONE", now),
    makeThreat("BIRD", now),
    makeThreat("HUMAN", now),
  ];
}

export function updateThreats(prev: Threat[], now: number): Threat[] {
  const updated = prev
    .map((t) => {
      // move along heading
      const move = t.velocity * 0.5; // per tick
      const brng = (t.heading * Math.PI) / 180;
      const R = 6371000;
      const lat1 = (t.lat * Math.PI) / 180;
      const lon1 = (t.lon * Math.PI) / 180;
      const dr = move / R;
      const lat2 = Math.asin(
        Math.sin(lat1) * Math.cos(dr) + Math.cos(lat1) * Math.sin(dr) * Math.cos(brng)
      );
      const lon2 =
        lon1 +
        Math.atan2(
          Math.sin(brng) * Math.sin(dr) * Math.cos(lat1),
          Math.cos(dr) - Math.sin(lat1) * Math.sin(lat2)
        );
      const newLat = (lat2 * 180) / Math.PI;
      const newLon = (lon2 * 180) / Math.PI;
      const trail = [...t.trail, { lat: newLat, lon: newLon, t: now }].slice(-40);
      // drift canvas position slightly
      const dcx = Math.cos(brng) * 0.004;
      const dcy = Math.sin(brng) * 0.004;
      let ncx = t.cx + dcx;
      let ncy = t.cy + dcy;
      // wrap
      if (ncx < 0 || ncx > 1) ncx = Math.random();
      if (ncy < 0 || ncy > 1) ncy = Math.random();
      return {
        ...t,
        lat: newLat,
        lon: newLon,
        bearing: bearingFromBase(newLat, newLon),
        range: rangeFromBase(newLat, newLon),
        cx: ncx,
        cy: ncy,
        lastSeen: now,
        trail,
        confidence: Math.min(0.99, t.confidence + rand(-0.02, 0.025)),
      };
    })
    .filter((t) => now - t.lastSeen < 60000);

  // occasionally spawn
  if (updated.length < 7 && Math.random() < 0.06) {
    const cls: ThreatClass = Math.random() < 0.5 ? "DRONE" : Math.random() < 0.6 ? "BIRD" : "HUMAN";
    updated.push(makeThreat(cls, now));
  }
  return updated;
}

export function makeAlert(
  level: AlertLogEntry["level"],
  source: string,
  message: string,
  now: number
): AlertLogEntry {
  return { id: nextId(), time: now, level, source, message };
}

export function formatGrid(lat: number, lon: number): string {
  const ns = lat >= 0 ? "N" : "S";
  const ew = lon >= 0 ? "E" : "W";
  const la = Math.abs(lat);
  const lo = Math.abs(lon);
  const latD = Math.floor(la);
  const latM = (la - latD) * 60;
  const lonD = Math.floor(lo);
  const lonM = (lo - lonD) * 60;
  return `${latD.toString().padStart(2, "0")}${latM.toFixed(3).padStart(6, "0")}${ns} ${lonD.toString().padStart(3, "0")}${lonM.toFixed(3).padStart(6, "0")}${ew}`;
}

export function formatTime(ts: number): string {
  const d = new Date(ts);
  const h = d.getHours().toString().padStart(2, "0");
  const m = d.getMinutes().toString().padStart(2, "0");
  const s = d.getSeconds().toString().padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export function formatClock(ts: number): string {
  const d = new Date(ts);
  const h = d.getHours().toString().padStart(2, "0");
  const m = d.getMinutes().toString().padStart(2, "0");
  const s = d.getSeconds().toString().padStart(2, "0");
  const ms = d.getMilliseconds().toString().padStart(3, "0");
  return `${h}:${m}:${s}.${ms}`;
}

export function formatDuration(ms: number): string {
  const s = Math.floor(ms / 1000);
  const hh = Math.floor(s / 3600).toString().padStart(2, "0");
  const mm = Math.floor((s % 3600) / 60).toString().padStart(2, "0");
  const ss = (s % 60).toString().padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

export type CameraMode = "RGB" | "THERMAL" | "FUSION";
export type SystemMode = "ACTIVE" | "SILENT" | "STANDBY";
export type ThreatClass = "DRONE" | "BIRD" | "HUMAN" | "VEHICLE" | "UNKNOWN";
export type ThreatStatus = "TRACKING" | "CONFIRMED" | "INTERCEPT" | "LOST";

export interface Threat {
  id: string;
  callsign: string;
  classification: ThreatClass;
  status: ThreatStatus;
  confidence: number;
  // position on camera canvas (0-1 normalized)
  cx: number;
  cy: number;
  size: number; // bounding box size in px
  // real-world geo
  lat: number;
  lon: number;
  bearing: number; // degrees from base
  range: number; // meters
  altitude: number; // meters
  velocity: number; // m/s
  heading: number; // degrees
  // tracking
  firstSeen: number;
  lastSeen: number;
  trail: { lat: number; lon: number; t: number }[];
  isThreat: boolean;
  spectrum: "RGB" | "THERMAL" | "FUSION";
  pixels: number; // apparent pixel size
}

export interface AlertLogEntry {
  id: string;
  time: number;
  level: "INFO" | "WARN" | "CRITICAL";
  source: string;
  message: string;
}

export interface BasePosition {
  lat: number;
  lon: number;
  label: string;
}

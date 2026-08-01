import { useState, useEffect, useRef, useCallback } from "react";
import TopBar from "./components/TopBar";
import SensorPanel from "./components/SensorPanel";
import CameraFeed from "./components/CameraFeed";
import TacticalMap from "./components/TacticalMap";
import ThreatList from "./components/ThreatList";
import AlertLog from "./components/AlertLog";
import TelemetryBar from "./components/TelemetryBar";
import LoginPage from "./components/LoginPage";
import AgentChat from "./components/AgentChat";
import type { CameraMode, SystemMode, Threat, AlertLogEntry, BasePosition } from "./types";
import {
  initialThreats,
  updateThreats,
  makeAlert,
  getBase,
  setBase as setBaseSim,
  formatGrid,
} from "./sim";
import { useAuth } from "./lib/auth";

export default function App() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#090b0d]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-6 h-6 border-2 border-[#8a9a6b]/30 border-t-[#8a9a6b] rounded-full animate-spin" />
          <span className="label-faint">INITIALIZING SECURE CHANNEL...</span>
        </div>
      </div>
    );
  }

  if (!session) {
    return <LoginPage />;
  }

  return <NightShieldOps />;
}

function NightShieldOps() {
  const [now, setNow] = useState(Date.now());
  const [systemMode, setSystemMode] = useState<SystemMode>("ACTIVE");
  const [cameraMode, setCameraMode] = useState<CameraMode>("FUSION");
  const [audioOn, setAudioOn] = useState(true);

  // Processing toggles
  const [thermalSR, setThermalSR] = useState(true);
  const [polarimetric, setPolarimetric] = useState(false);
  const [fusionEnabled, setFusionEnabled] = useState(true);
  const [birdDiscrim, setBirdDiscrim] = useState(true);
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.5);

  // Data
  const [threats, setThreats] = useState<Threat[]>(() => initialThreats(Date.now()));
  const [alerts, setAlerts] = useState<AlertLogEntry[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [base, setBase] = useState<BasePosition>(getBase());

  // System telemetry (simulated)
  const [fps, setFps] = useState(62);
  const [modelLatency, setModelLatency] = useState(14);
  const [cpuLoad, setCpuLoad] = useState(38);
  const [gpuLoad, setGpuLoad] = useState(61);
  const [tempC, setTempC] = useState(54);

  const startTime = useRef(Date.now());
  const birdsRejected = useRef(0);
  const totalDetected = useRef(threats.length);

  // Boot alert
  useEffect(() => {
    const t = Date.now();
    setAlerts([
      makeAlert("INFO", "SYSTEM", "NightShield boot sequence complete. All sensors nominal.", t),
      makeAlert("INFO", "SENSOR", `Camera feed initialized: ${cameraMode}. YOLOv8n model loaded (INT8).`, t + 1),
      makeAlert("INFO", "GEO", `Base position set: ${formatGrid(base.lat, base.lon)}`, t + 2),
      makeAlert("WARN", "DETECT", `${threats.length} initial contacts acquired. Tracking engaged.`, t + 3),
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Main tick - update clock + threats
  useEffect(() => {
    const tick = () => {
      const t = Date.now();
      setNow(t);
      setThreats((prev) => {
        const updated = updateThreats(prev, t);
        // count birds rejected
        const lost = prev.filter((p) => !updated.find((u) => u.id === p.id) && p.classification === "BIRD");
        if (lost.length > 0) birdsRejected.current += lost.length;
        totalDetected.current = Math.max(totalDetected.current, updated.length);
        return updated;
      });
    };
    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
  }, []);

  // Telemetry jitter
  useEffect(() => {
    const tmr = setInterval(() => {
      setFps((v) => clamp(v + rand(-3, 3), 52, 68));
      setModelLatency((v) => clamp(v + rand(-2, 2), 9, 22));
      setCpuLoad((v) => clamp(v + rand(-4, 4), 28, 72));
      setGpuLoad((v) => clamp(v + rand(-5, 5), 45, 88));
      setTempC((v) => clamp(v + rand(-1, 1), 48, 72));
    }, 1500);
    return () => clearInterval(tmr);
  }, []);

  // Generate alerts for new threats
  const knownIds = useRef<Set<string>>(new Set(threats.map((t) => t.id)));
  useEffect(() => {
    threats.forEach((t) => {
      if (!knownIds.current.has(t.id)) {
        knownIds.current.add(t.id);
        const level = t.isThreat ? "CRITICAL" : "INFO";
        const msg = t.isThreat
          ? `${t.classification} detected. Callsign ${t.callsign}. Range ${t.range.toFixed(0)}m bearing ${t.bearing.toFixed(0)}°. Engaging track.`
          : `Biological contact ${t.callsign} classified as ${t.classification}. No threat. Monitoring.`;
        setAlerts((a) => [...a, makeAlert(level, "DETECT", msg, Date.now())].slice(-80));
      }
    });
    // clean known ids for lost tracks
    const currentIds = new Set(threats.map((t) => t.id));
    knownIds.current = new Set([...knownIds.current].filter((id) => currentIds.has(id)));
  }, [threats]);

  // Audio beep on critical alert (simulated via state only)
  const lastAlertCount = useRef(0);
  useEffect(() => {
    const criticalCount = alerts.filter((a) => a.level === "CRITICAL").length;
    if (criticalCount > lastAlertCount.current && audioOn && systemMode === "ACTIVE") {
      // visual alert only - no audio API in this sandbox
    }
    lastAlertCount.current = criticalCount;
  }, [alerts, audioOn, systemMode]);

  const handleBaseMove = useCallback((lat: number, lon: number) => {
    setBaseSim(lat, lon);
    setBase({ lat, lon, label: getBase().label });
  }, []);

  const selected = threats.find((t) => t.id === selectedId) || null;
  const threatsActive = threats.filter((t) => t.isThreat).length;

  const isSilent = systemMode === "SILENT";

  return (
    <div className={`flex flex-col h-screen overflow-hidden ${isSilent ? "opacity-40" : ""} transition-opacity`}>
      <TopBar
        now={now}
        systemMode={systemMode}
        cameraMode={cameraMode}
        onModeChange={setSystemMode}
        onCameraChange={setCameraMode}
        alertCount={alerts.filter((a) => a.level === "CRITICAL").length}
        trackingCount={threatsActive}
        audioOn={audioOn}
        onToggleAudio={() => setAudioOn((v) => !v)}
      />

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        <SensorPanel
          cameraMode={cameraMode}
          onCameraChange={setCameraMode}
          thermalSR={thermalSR}
          onToggleThermalSR={() => setThermalSR((v) => !v)}
          polarimetric={polarimetric}
          onTogglePolarimetric={() => setPolarimetric((v) => !v)}
          fusionEnabled={fusionEnabled}
          onToggleFusion={() => setFusionEnabled((v) => !v)}
          birdDiscrim={birdDiscrim}
          onToggleBirdDiscrim={() => setBirdDiscrim((v) => !v)}
          confidenceThreshold={confidenceThreshold}
          onConfidenceChange={setConfidenceThreshold}
          fps={fps}
          modelLatency={modelLatency}
          cpuLoad={cpuLoad}
          gpuLoad={gpuLoad}
          tempC={tempC}
        />

        {/* Center: camera + map */}
        <main className="flex-1 flex flex-col gap-px p-px bg-[#2a3239] min-w-0">
          <div className="flex gap-px flex-1 min-h-0 bg-[#2a3239]">
            <CameraFeed
              threats={threats}
              cameraMode={cameraMode}
              thermalSR={thermalSR}
              now={now}
              fps={fps}
            />
            <TacticalMap
              threats={threats}
              selectedId={selectedId}
              onSelect={setSelectedId}
              base={base}
              onBaseMove={handleBaseMove}
            />
          </div>
        </main>

        {/* Right sidebar: threat list + alert log + agent chat */}
        <aside className="w-80 flex-shrink-0 flex flex-col gap-px bg-[#2a3239] p-px min-h-0">
          <ThreatList
            threats={threats}
            selectedId={selectedId}
            onSelect={setSelectedId}
            now={now}
          />
          <AlertLog entries={alerts} />
          <div className="flex-1 min-h-[200px]">
            <AgentChat />
          </div>
        </aside>
      </div>

      <TelemetryBar
        selected={selected}
        now={now}
        totalDetected={totalDetected.current}
        threatsActive={threatsActive}
        birdsRejected={birdsRejected.current}
        uptime={now - startTime.current}
      />
    </div>
  );
}

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}
function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

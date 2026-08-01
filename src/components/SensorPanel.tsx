import { useState } from "react";
import {
  Cpu,
  Thermometer,
  Eye,
  Zap,
  Gauge,
  Crosshair,
  Layers,
  Waves,
  Settings,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import type { CameraMode } from "../types";

interface SensorPanelProps {
  cameraMode: CameraMode;
  onCameraChange: (m: CameraMode) => void;
  thermalSR: boolean;
  onToggleThermalSR: () => void;
  polarimetric: boolean;
  onTogglePolarimetric: () => void;
  fusionEnabled: boolean;
  onToggleFusion: () => void;
  birdDiscrim: boolean;
  onToggleBirdDiscrim: () => void;
  confidenceThreshold: number;
  onConfidenceChange: (v: number) => void;
  fps: number;
  modelLatency: number;
  cpuLoad: number;
  gpuLoad: number;
  tempC: number;
}

function Section({
  title,
  icon: Icon,
  children,
  defaultOpen = true,
}: {
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-[#2a3239]">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-3 py-2 hover:bg-[#161b1f] transition-colors"
      >
        <div className="flex items-center gap-2">
          <Icon size={13} className="text-[#8a9a6b]" strokeWidth={1.5} />
          <span className="label">{title}</span>
        </div>
        {open ? <ChevronDown size={13} className="text-[#7d8790]" /> : <ChevronRight size={13} className="text-[#7d8790]" />}
      </button>
      {open && <div className="px-3 pb-3 pt-1 space-y-3 fade-in">{children}</div>}
    </div>
  );
}

function Toggle({
  label,
  desc,
  on,
  onToggle,
  icon: Icon,
}: {
  label: string;
  desc?: string;
  on: boolean;
  onToggle: () => void;
  icon: React.ElementType;
}) {
  return (
    <button
      onClick={onToggle}
      className={`w-full flex items-center gap-3 px-2.5 py-2 border transition-colors text-left ${
        on
          ? "border-[#8a9a6b]/50 bg-[#8a9a6b]/10"
          : "border-[#2a3239] bg-[#0d1013] hover:border-[#3d4750]"
      }`}
    >
      <Icon size={14} className={on ? "text-[#8a9a6b]" : "text-[#525c64]"} strokeWidth={1.5} />
      <div className="flex-1 min-w-0">
        <div className={`text-[11px] tracking-[0.04em] ${on ? "text-[#c7ced4]" : "text-[#7d8790]"}`}>{label}</div>
        {desc && <div className="label-faint mt-0.5 normal-case tracking-normal">{desc}</div>}
      </div>
      <div className={`w-7 h-3.5 rounded-full relative transition-colors ${on ? "bg-[#8a9a6b]/60" : "bg-[#2a3239]"}`}>
        <div
          className={`absolute top-0.5 w-2.5 h-2.5 rounded-full bg-[#c7ced4] transition-all ${
            on ? "left-3.5" : "left-0.5"
          }`}
        />
      </div>
    </button>
  );
}

function Meter({ label, value, unit, color }: { label: string; value: number; unit: string; color: string }) {
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="label-faint">{label}</span>
        <span className="mono text-[10px] text-[#c7ced4]">
          {value.toFixed(0)}
          <span className="text-[#525c64]">{unit}</span>
        </span>
      </div>
      <div className="h-1 bg-[#0d1013] border border-[#2a3239]">
        <div className="h-full" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

export default function SensorPanel(props: SensorPanelProps) {
  const {
    cameraMode,
    onCameraChange,
    thermalSR,
    onToggleThermalSR,
    polarimetric,
    onTogglePolarimetric,
    fusionEnabled,
    onToggleFusion,
    birdDiscrim,
    onToggleBirdDiscrim,
    confidenceThreshold,
    onConfidenceChange,
    fps,
    modelLatency,
    cpuLoad,
    gpuLoad,
    tempC,
  } = props;

  return (
    <aside className="w-64 flex-shrink-0 panel overflow-y-auto no-select">
      {/* Sensor selection */}
      <Section title="SENSOR ARRAY" icon={Eye}>
        <div className="grid grid-cols-3 gap-1">
          {(["RGB", "THERMAL", "FUSION"] as CameraMode[]).map((m) => (
            <button
              key={m}
              onClick={() => onCameraChange(m)}
              className={`flex flex-col items-center gap-1 py-2.5 border transition-colors ${
                cameraMode === m
                  ? "border-[#8a9a6b]/60 bg-[#8a9a6b]/15"
                  : "border-[#2a3239] bg-[#0d1013] hover:border-[#3d4750]"
              }`}
            >
              {m === "RGB" && <Eye size={16} className={cameraMode === m ? "text-[#8a9a6b]" : "text-[#7d8790]"} strokeWidth={1.5} />}
              {m === "THERMAL" && <Thermometer size={16} className={cameraMode === m ? "text-[#c79a3a]" : "text-[#7d8790]"} strokeWidth={1.5} />}
              {m === "FUSION" && <Layers size={16} className={cameraMode === m ? "text-[#4a9a9a]" : "text-[#7d8790]"} strokeWidth={1.5} />}
              <span className={`text-[9px] tracking-[0.08em] ${cameraMode === m ? "text-[#c7ced4]" : "text-[#7d8790]"}`}>{m}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between px-1 pt-1">
          <span className="label-faint">ACTIVE FEED</span>
          <span className="mono text-[10px] text-[#8a9a6b]">{cameraMode}</span>
        </div>
      </Section>

      {/* Detection config */}
      <Section title="DETECTION CONFIG" icon={Crosshair}>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="label-faint">CONFIDENCE THRESHOLD</span>
            <span className="mono text-[10px] text-[#c7ced4]">{(confidenceThreshold * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            min={0.3}
            max={0.95}
            step={0.05}
            value={confidenceThreshold}
            onChange={(e) => onConfidenceChange(parseFloat(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between mt-0.5">
            <span className="label-faint">30%</span>
            <span className="label-faint">95%</span>
          </div>
        </div>
        <Toggle
          label="Bird Discrimination"
          desc="Motion analysis to reject biological targets"
          on={birdDiscrim}
          onToggle={onToggleBirdDiscrim}
          icon={Waves}
        />
      </Section>

      {/* Advanced processing */}
      <Section title="ADVANCED PROCESSING" icon={Zap}>
        <Toggle
          label="Thermal Super-Resolution"
          desc="IMDN model // 4x upscale // real-time"
          on={thermalSR}
          onToggle={onToggleThermalSR}
          icon={Layers}
        />
        <Toggle
          label="Sensor Fusion"
          desc="RGB + Thermal cross-confirmation"
          on={fusionEnabled}
          onToggle={onToggleFusion}
          icon={Layers}
        />
        <Toggle
          label="Polarimetric Detection"
          desc="Material classification // anti-spy"
          on={polarimetric}
          onToggle={onTogglePolarimetric}
          icon={Waves}
        />
      </Section>

      {/* System telemetry */}
      <Section title="SYSTEM TELEMETRY" icon={Cpu}>
        <div className="flex items-center justify-between px-1 py-1 border border-[#2a3239] bg-[#0d1013]">
          <div className="flex items-center gap-2">
            <Gauge size={13} className="text-[#5a8a4a]" />
            <span className="label">INFER FPS</span>
          </div>
          <span className="mono text-[14px] text-[#5a8a4a] font-bold">{fps}</span>
        </div>
        <Meter label="MODEL LATENCY" value={modelLatency} unit="ms" color="#5a8a4a" />
        <Meter label="CPU LOAD" value={cpuLoad} unit="%" color="#c79a3a" />
        <Meter label="GPU LOAD" value={gpuLoad} unit="%" color="#8a9a6b" />
        <Meter label="CORE TEMP" value={tempC} unit="C" color={tempC > 80 ? "#c8392f" : "#4a9a9a"} />
        <div className="flex items-center gap-2 px-1 pt-1">
          <Settings size={11} className="text-[#525c64]" />
          <span className="label-faint">YOLOv8n // INT8 QUANTIZED // ONNX RUNTIME</span>
        </div>
      </Section>
    </aside>
  );
}

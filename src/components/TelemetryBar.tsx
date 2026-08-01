import { Activity, Wind, Thermometer, Gauge, Navigation, Clock } from "lucide-react";
import type { Threat } from "../types";
import { formatGrid, formatDuration } from "../sim";

interface TelemetryBarProps {
  selected: Threat | null;
  now: number;
  totalDetected: number;
  threatsActive: number;
  birdsRejected: number;
  uptime: number;
}

export default function TelemetryBar({
  selected,
  now,
  totalDetected,
  threatsActive,
  birdsRejected,
  uptime,
}: TelemetryBarProps) {
  return (
    <footer className="flex items-stretch h-14 border-t border-[#2a3239] bg-[#0d1013] no-select">
      {/* Selected threat detail */}
      <div className="flex-1 flex items-center gap-4 px-4 min-w-0 overflow-hidden">
        {selected ? (
          <>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-[#c8392f] rounded-full blink" />
              <span className="label">SELECTED TRACK</span>
              <span className="text-[12px] text-[#c7ced4] font-bold tracking-[0.06em]">{selected.callsign}</span>
              <span className="text-[9px] tracking-[0.1em] text-[#c8392f] border border-[#c8392f]/40 px-1 py-0.5">
                {selected.classification}
              </span>
            </div>
            <div className="flex items-center gap-4 text-[10px]">
              <Stat icon={Navigation} label="RNG" value={`${selected.range.toFixed(0)}m`} />
              <Stat icon={Navigation} label="BRG" value={`${selected.bearing.toFixed(0)}°`} />
              <Stat icon={Activity} label="ALT" value={`${selected.altitude.toFixed(0)}m`} />
              <Stat icon={Wind} label="VEL" value={`${selected.velocity.toFixed(1)}m/s`} />
              <Stat icon={Gauge} label="HDG" value={`${selected.heading.toFixed(0)}°`} />
              <Stat icon={Clock} label="T+" value={formatDuration(now - selected.firstSeen)} />
              <Stat icon={Thermometer} label="SPEC" value={selected.spectrum} />
              <Stat icon={Gauge} label="CONF" value={`${(selected.confidence * 100).toFixed(0)}%`} />
            </div>
            <span className="mono text-[9px] text-[#525c64] truncate">{formatGrid(selected.lat, selected.lon)}</span>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <span className="label">NO TRACK SELECTED</span>
            <span className="label-faint">// CLICK A TARGET ON MAP OR TRACK LIST</span>
          </div>
        )}
      </div>

      {/* System stats */}
      <div className="flex items-center gap-4 px-4 border-l border-[#2a3239]">
        <Stat icon={Activity} label="DETECTED" value={totalDetected.toString()} color="#c7ced4" />
        <Stat icon={Activity} label="ACTIVE" value={threatsActive.toString()} color="#c8392f" />
        <Stat icon={Wind} label="REJECTED" value={birdsRejected.toString()} color="#4a9a9a" />
        <div className="w-px h-6 bg-[#2a3239]" />
        <Stat icon={Clock} label="UPTIME" value={formatDuration(uptime)} color="#5a8a4a" />
      </div>
    </footer>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  color = "#c7ced4",
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  color?: string;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <Icon size={11} className="text-[#525c64]" strokeWidth={1.5} />
      <span className="label-faint">{label}</span>
      <span className="mono text-[11px] font-bold" style={{ color }}>
        {value}
      </span>
    </div>
  );
}

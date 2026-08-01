import { Crosshair, Plane, Bird, User, Car, HelpCircle, X } from "lucide-react";
import type { Threat, ThreatClass } from "../types";
import { formatGrid, formatDuration } from "../sim";

interface ThreatListProps {
  threats: Threat[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  now: number;
}

const CLASS_ICON: Record<ThreatClass, React.ElementType> = {
  DRONE: Plane,
  BIRD: Bird,
  HUMAN: User,
  VEHICLE: Car,
  UNKNOWN: HelpCircle,
};

const CLASS_COLOR: Record<string, string> = {
  DRONE: "#c8392f",
  BIRD: "#4a9a9a",
  HUMAN: "#c79a3a",
  VEHICLE: "#8a9a6b",
  UNKNOWN: "#7d8790",
};

export default function ThreatList({ threats, selectedId, onSelect, now }: ThreatListProps) {
  const sorted = [...threats].sort((a, b) => {
    if (a.isThreat !== b.isThreat) return a.isThreat ? -1 : 1;
    return b.confidence - a.confidence;
  });

  return (
    <div className="flex flex-col panel">
      <div className="panel-header">
        <div className="flex items-center gap-2">
          <Crosshair size={13} className="text-[#c8392f]" strokeWidth={1.5} />
          <span className="label">TRACK LIST // {threats.length}</span>
        </div>
        {selectedId && (
          <button onClick={() => onSelect(null)} className="text-[#7d8790] hover:text-[#c7ced4]">
            <X size={12} />
          </button>
        )}
      </div>
      <div className="overflow-y-auto max-h-[280px]">
        {sorted.length === 0 && (
          <div className="px-3 py-6 text-center">
            <span className="label-faint">NO TRACKS DETECTED</span>
          </div>
        )}
        {sorted.map((t) => {
          const Icon = CLASS_ICON[t.classification];
          const color = CLASS_COLOR[t.classification];
          const isSelected = selectedId === t.id;
          return (
            <button
              key={t.id}
              onClick={() => onSelect(isSelected ? null : t.id)}
              className={`w-full flex items-stretch gap-0 border-b border-[#2a3239] transition-colors text-left ${
                isSelected ? "bg-[#1c2227]" : "hover:bg-[#161b1f]"
              }`}
            >
              <div className="w-0.5" style={{ background: color }} />
              <div className="flex-1 px-2.5 py-2 min-w-0">
                <div className="flex items-center gap-2">
                  <Icon size={13} style={{ color }} strokeWidth={1.5} />
                  <span className="text-[11px] text-[#c7ced4] font-bold tracking-[0.04em]">{t.callsign}</span>
                  <span
                    className="text-[8px] tracking-[0.1em] px-1 py-0.5 border"
                    style={{ color, borderColor: `${color}50` }}
                  >
                    {t.classification}
                  </span>
                  <span className="flex-1" />
                  {t.isThreat && (
                    <span className="text-[8px] tracking-[0.1em] text-[#c8392f] border border-[#c8392f]/40 px-1 py-0.5">
                      THREAT
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 mt-1.5">
                  <span className="mono text-[9px] text-[#7d8790]">
                    RNG <span className="text-[#c7ced4]">{t.range.toFixed(0)}m</span>
                  </span>
                  <span className="mono text-[9px] text-[#7d8790]">
                    BRG <span className="text-[#c7ced4]">{t.bearing.toFixed(0)}°</span>
                  </span>
                  <span className="mono text-[9px] text-[#7d8790]">
                    ALT <span className="text-[#c7ced4]">{t.altitude.toFixed(0)}m</span>
                  </span>
                  <span className="mono text-[9px] text-[#7d8790]">
                    VEL <span className="text-[#c7ced4]">{t.velocity.toFixed(1)}m/s</span>
                  </span>
                </div>
                <div className="flex items-center justify-between mt-1">
                  <span className="mono text-[8px] text-[#525c64]">{formatGrid(t.lat, t.lon)}</span>
                  <span className="mono text-[8px] text-[#525c64]">
                    T+{formatDuration(now - t.firstSeen)}
                  </span>
                </div>
                {/* Confidence bar */}
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="label-faint">CONF</span>
                  <div className="flex-1 h-1 bg-[#0d1013] border border-[#2a3239]">
                    <div className="h-full" style={{ width: `${t.confidence * 100}%`, background: color }} />
                  </div>
                  <span className="mono text-[8px] text-[#c7ced4]">{(t.confidence * 100).toFixed(0)}%</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

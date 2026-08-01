import { useEffect, useRef } from "react";
import { ScrollText, AlertTriangle, Info, ShieldAlert } from "lucide-react";
import type { AlertLogEntry } from "../types";
import { formatTime } from "../sim";

interface AlertLogProps {
  entries: AlertLogEntry[];
}

const LEVEL_CONFIG = {
  INFO: { color: "#7d8790", icon: Info, bg: "bg-[#0d1013]" },
  WARN: { color: "#c79a3a", icon: AlertTriangle, bg: "bg-[#c79a3a]/5" },
  CRITICAL: { color: "#c8392f", icon: ShieldAlert, bg: "bg-[#c8392f]/8" },
};

export default function AlertLog({ entries }: AlertLogProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries]);

  return (
    <div className="flex-1 flex flex-col panel min-h-0">
      <div className="panel-header">
        <div className="flex items-center gap-2">
          <ScrollText size={13} className="text-[#c79a3a]" strokeWidth={1.5} />
          <span className="label">ALERT LOG // {entries.length} ENTRIES</span>
        </div>
        <span className="label-faint">AUTO-SCROLL</span>
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        {entries.length === 0 && (
          <div className="px-3 py-4 text-center">
            <span className="label-faint">NO EVENTS LOGGED</span>
          </div>
        )}
        {entries.map((e) => {
          const cfg = LEVEL_CONFIG[e.level];
          const Icon = cfg.icon;
          return (
            <div
              key={e.id}
              className={`flex items-start gap-2 px-2.5 py-1.5 border-b border-[#2a3239]/50 ${cfg.bg} fade-in`}
            >
              <Icon size={11} style={{ color: cfg.color }} strokeWidth={1.5} className="mt-0.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="mono text-[9px] text-[#525c64]">{formatTime(e.time)}</span>
                  <span
                    className="text-[8px] tracking-[0.1em] font-bold"
                    style={{ color: cfg.color }}
                  >
                    {e.level}
                  </span>
                  <span className="text-[9px] text-[#7d8790]">[{e.source}]</span>
                </div>
                <div className="text-[10px] text-[#c7ced4] mt-0.5 leading-tight">{e.message}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

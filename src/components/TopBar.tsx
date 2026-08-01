import { Shield, Radio, Power, Volume2, VolumeX, Activity, LogOut, UserCircle } from "lucide-react";
import type { SystemMode, CameraMode } from "../types";
import { formatClock } from "../sim";
import { useAuth } from "../lib/auth";

interface TopBarProps {
  now: number;
  systemMode: SystemMode;
  cameraMode: CameraMode;
  onModeChange: (m: SystemMode) => void;
  onCameraChange: (m: CameraMode) => void;
  alertCount: number;
  trackingCount: number;
  audioOn: boolean;
  onToggleAudio: () => void;
}

export default function TopBar({
  now,
  systemMode,
  cameraMode,
  onModeChange,
  onCameraChange,
  alertCount,
  trackingCount,
  audioOn,
  onToggleAudio,
}: TopBarProps) {
  const { agentId, signOut } = useAuth();
  const modeColor =
    systemMode === "ACTIVE" ? "text-[#5a8a4a]" : systemMode === "SILENT" ? "text-[#c79a3a]" : "text-[#7d8790]";
  const modeBg =
    systemMode === "ACTIVE" ? "border-[#5a8a4a]/40 bg-[#5a8a4a]/10" : systemMode === "SILENT" ? "border-[#c79a3a]/40 bg-[#c79a3a]/10" : "border-[#2a3239] bg-[#161b1f]";

  return (
    <header className="flex items-stretch h-12 border-b border-[#2a3239] bg-[#0d1013] no-select">
      {/* Identity */}
      <div className="flex items-center gap-3 px-4 border-r border-[#2a3239]">
        <div className="relative">
          <Shield size={22} className="text-[#8a9a6b]" strokeWidth={1.5} />
          <div className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-[#5a8a4a] rounded-full blink" />
        </div>
        <div className="flex flex-col leading-none">
          <span className="text-[15px] font-bold tracking-[0.22em] text-[#c7ced4]">NIGHTSHIELD</span>
          <span className="label-faint mt-0.5">MULTI-SPECTRAL THREAT DETECTION // v3.1.0</span>
        </div>
      </div>

      {/* Classification banner */}
      <div className="hidden md:flex items-center px-3 border-r border-[#2a3239]">
        <span className="text-[9px] tracking-[0.2em] text-[#c79a3a] font-bold border border-[#c79a3a]/50 px-2 py-0.5">
          RESTRICTED // OPS USE
        </span>
      </div>

      {/* Camera mode */}
      <div className="flex items-center gap-1 px-3 border-r border-[#2a3239]">
        <span className="label mr-1">SENSOR</span>
        {(["RGB", "THERMAL", "FUSION"] as CameraMode[]).map((m) => (
          <button
            key={m}
            onClick={() => onCameraChange(m)}
            className={`text-[10px] tracking-[0.1em] px-2.5 py-1 border transition-colors ${
              cameraMode === m
                ? "border-[#8a9a6b]/60 bg-[#8a9a6b]/15 text-[#c7ced4]"
                : "border-[#2a3239] text-[#7d8790] hover:border-[#3d4750] hover:text-[#c7ced4]"
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {/* System mode */}
      <div className="flex items-center gap-1 px-3 border-r border-[#2a3239]">
        <span className="label mr-1">MODE</span>
        {(["ACTIVE", "SILENT", "STANDBY"] as SystemMode[]).map((m) => (
          <button
            key={m}
            onClick={() => onModeChange(m)}
            className={`text-[10px] tracking-[0.1em] px-2.5 py-1 border transition-colors ${modeBg} ${modeColor} ${
              systemMode === m ? "font-bold" : "text-[#7d8790] border-[#2a3239] bg-transparent hover:text-[#c7ced4]"
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Status indicators */}
      <div className="flex items-center gap-4 px-4 border-l border-[#2a3239]">
        <div className="flex items-center gap-1.5">
          <Activity size={13} className="text-[#5a8a4a]" />
          <span className="label">TRACKING</span>
          <span className="mono text-[12px] text-[#c7ced4] font-bold">{trackingCount.toString().padStart(2, "0")}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Radio size={13} className={alertCount > 0 ? "text-[#c8392f] blink" : "text-[#7d8790]"} />
          <span className="label">ALERTS</span>
          <span className={`mono text-[12px] font-bold ${alertCount > 0 ? "text-[#c8392f]" : "text-[#7d8790]"}`}>
            {alertCount.toString().padStart(2, "0")}
          </span>
        </div>
        <button
          onClick={onToggleAudio}
          className="flex items-center gap-1.5 px-2 py-1 border border-[#2a3239] hover:border-[#3d4750] transition-colors"
          title={audioOn ? "Audio enabled" : "Audio muted"}
        >
          {audioOn ? <Volume2 size={13} className="text-[#8a9a6b]" /> : <VolumeX size={13} className="text-[#7d8790]" />}
        </button>
      </div>

      {/* Operator badge */}
      <div className="flex items-center gap-2 px-3 border-l border-[#2a3239]">
        <UserCircle size={15} className="text-[#8a9a6b]" strokeWidth={1.5} />
        <div className="flex flex-col leading-none">
          <span className="text-[11px] text-[#c7ced4] font-bold tracking-[0.05em]">{agentId}</span>
          <span className="label-faint mt-0.5">OPERATOR</span>
        </div>
      </div>

      {/* Clock */}
      <div className="flex items-center gap-3 px-4 border-l border-[#2a3239]">
        <Power size={13} className="text-[#5a8a4a]" />
        <div className="flex flex-col items-end leading-none">
          <span className="mono text-[13px] text-[#c7ced4] font-bold">{formatClock(now)}</span>
          <span className="label-faint mt-0.5">LOCAL // OPS-READY</span>
        </div>
      </div>

      {/* Logout */}
      <button
        onClick={() => signOut()}
        className="flex items-center px-3 border-l border-[#2a3239] text-[#7d8790] hover:text-[#c8392f] hover:bg-[#c8392f]/5 transition-colors"
        title="Secure logout"
      >
        <LogOut size={14} strokeWidth={1.5} />
      </button>
    </header>
  );
}

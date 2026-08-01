import { useRef, useEffect, useMemo } from "react";
import { Crosshair, Maximize2, Camera, Video, Aperture } from "lucide-react";
import type { Threat, CameraMode } from "../types";
import { formatGrid } from "../sim";

interface CameraFeedProps {
  threats: Threat[];
  cameraMode: CameraMode;
  thermalSR: boolean;
  now: number;
  fps: number;
}

const CLASS_COLORS: Record<string, string> = {
  DRONE: "#c8392f",
  BIRD: "#4a9a9a",
  HUMAN: "#c79a3a",
  VEHICLE: "#8a9a6b",
  UNKNOWN: "#7d8790",
};

export default function CameraFeed({ threats, cameraMode, thermalSR, now, fps }: CameraFeedProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Draw the camera scene
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    // Background depending on mode
    if (cameraMode === "THERMAL") {
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, w * 0.7);
      grad.addColorStop(0, "#1a1208");
      grad.addColorStop(0.5, "#0d0a06");
      grad.addColorStop(1, "#050403");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      // thermal noise speckle
      ctx.globalAlpha = 0.06;
      for (let i = 0; i < 300; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const r = Math.random() * 2;
        const hue = Math.random() > 0.5 ? "199,154,58" : "200,57,47";
        ctx.fillStyle = `rgba(${hue},0.4)`;
        ctx.fillRect(x, y, r, r);
      }
      ctx.globalAlpha = 1;
    } else if (cameraMode === "FUSION") {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "#0a0d10");
      grad.addColorStop(0.5, "#0d1014");
      grad.addColorStop(1, "#0a0c0f");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 0.04;
      for (let i = 0; i < 200; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        ctx.fillStyle = "rgba(74,154,154,0.5)";
        ctx.fillRect(x, y, 1, 1);
      }
      ctx.globalAlpha = 1;
    } else {
      // RGB - sky gradient (day)
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#3a4550");
      grad.addColorStop(0.6, "#4a5560");
      grad.addColorStop(1, "#2a3038");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      // horizon haze
      ctx.globalAlpha = 0.15;
      ctx.fillStyle = "#8a9a6b";
      ctx.fillRect(0, h * 0.7, w, h * 0.3);
      ctx.globalAlpha = 1;
    }

    // Grid overlay
    ctx.strokeStyle = "rgba(74,154,154,0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Center reticle
    const cx = w / 2;
    const cy = h / 2;
    ctx.strokeStyle = "rgba(138,154,107,0.3)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy);
    ctx.lineTo(cx - 6, cy);
    ctx.moveTo(cx + 6, cy);
    ctx.lineTo(cx + 20, cy);
    ctx.moveTo(cx, cy - 20);
    ctx.lineTo(cx, cy - 6);
    ctx.moveTo(cx, cy + 6);
    ctx.lineTo(cx, cy + 20);
    ctx.stroke();
    ctx.strokeRect(cx - 4, cy - 4, 8, 8);

    // Draw threats
    threats.forEach((t) => {
      const tx = t.cx * w;
      const ty = t.cy * h;
      const boxSize = thermalSR && cameraMode === "THERMAL" ? t.size * 1.4 : t.size;
      const color = CLASS_COLORS[t.classification] || "#7d8790";
      const isThreat = t.isThreat;

      // Thermal heat blob
      if (cameraMode === "THERMAL" || cameraMode === "FUSION") {
        const heatGrad = ctx.createRadialGradient(tx, ty, 0, tx, ty, boxSize * 1.5);
        if (t.classification === "DRONE" || t.classification === "HUMAN") {
          heatGrad.addColorStop(0, "rgba(255,180,60,0.7)");
          heatGrad.addColorStop(0.4, "rgba(200,57,47,0.4)");
          heatGrad.addColorStop(1, "rgba(200,57,47,0)");
        } else {
          heatGrad.addColorStop(0, "rgba(74,154,154,0.4)");
          heatGrad.addColorStop(1, "rgba(74,154,154,0)");
        }
        ctx.fillStyle = heatGrad;
        ctx.beginPath();
        ctx.arc(tx, ty, boxSize * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // RGB silhouette
      if (cameraMode === "RGB" || cameraMode === "FUSION") {
        ctx.fillStyle = t.classification === "DRONE" ? "rgba(40,40,45,0.8)" : "rgba(30,30,30,0.6)";
        if (t.classification === "DRONE") {
          // drone shape - cross
          ctx.fillRect(tx - boxSize / 2, ty - 2, boxSize, 4);
          ctx.fillRect(tx - 2, ty - boxSize / 2, 4, boxSize);
        } else if (t.classification === "BIRD") {
          ctx.beginPath();
          ctx.ellipse(tx, ty, boxSize / 2, boxSize / 4, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (t.classification === "HUMAN") {
          ctx.fillRect(tx - 3, ty - boxSize / 2, 6, boxSize);
        }
      }

      // Bounding box
      ctx.strokeStyle = color;
      ctx.lineWidth = isThreat ? 1.5 : 1;
      if (!isThreat) ctx.setLineDash([3, 3]);
      ctx.strokeRect(tx - boxSize / 2 - 2, ty - boxSize / 2 - 2, boxSize + 4, boxSize + 4);
      ctx.setLineDash([]);

      // Corner brackets for threats
      if (isThreat) {
        const bs = boxSize + 8;
        const cl = 6;
        ctx.lineWidth = 2;
        ctx.beginPath();
        // top-left
        ctx.moveTo(tx - bs / 2, ty - bs / 2 + cl);
        ctx.lineTo(tx - bs / 2, ty - bs / 2);
        ctx.lineTo(tx - bs / 2 + cl, ty - bs / 2);
        // top-right
        ctx.moveTo(tx + bs / 2 - cl, ty - bs / 2);
        ctx.lineTo(tx + bs / 2, ty - bs / 2);
        ctx.lineTo(tx + bs / 2, ty - bs / 2 + cl);
        // bottom-left
        ctx.moveTo(tx - bs / 2, ty + bs / 2 - cl);
        ctx.lineTo(tx - bs / 2, ty + bs / 2);
        ctx.lineTo(tx - bs / 2 + cl, ty + bs / 2);
        // bottom-right
        ctx.moveTo(tx + bs / 2 - cl, ty + bs / 2);
        ctx.lineTo(tx + bs / 2, ty + bs / 2);
        ctx.lineTo(tx + bs / 2, ty + bs / 2 - cl);
        ctx.stroke();
      }

      // Label
      ctx.fillStyle = color;
      ctx.font = "10px ui-monospace, monospace";
      ctx.fillText(`${t.callsign} ${(t.confidence * 100).toFixed(0)}%`, tx - boxSize / 2, ty - boxSize / 2 - 6);
      ctx.fillStyle = "rgba(199,206,212,0.7)";
      ctx.font = "9px ui-monospace, monospace";
      ctx.fillText(`${t.classification} ${t.pixels}px`, tx - boxSize / 2, ty + boxSize / 2 + 12);
    });

    // Scan line
    if (cameraMode === "THERMAL") {
      const scanY = ((now / 30) % h);
      const scanGrad = ctx.createLinearGradient(0, scanY - 30, 0, scanY + 30);
      scanGrad.addColorStop(0, "rgba(199,154,58,0)");
      scanGrad.addColorStop(0.5, "rgba(199,154,58,0.08)");
      scanGrad.addColorStop(1, "rgba(199,154,58,0)");
      ctx.fillStyle = scanGrad;
      ctx.fillRect(0, scanY - 30, w, 60);
    }
  }, [threats, cameraMode, thermalSR, now]);

  const visibleThreats = useMemo(() => threats.filter((t) => t.isThreat).length, [threats]);

  return (
    <div className="flex-1 flex flex-col panel min-w-0">
      {/* Feed header */}
      <div className="panel-header">
        <div className="flex items-center gap-2">
          <Aperture size={13} className="text-[#8a9a6b]" strokeWidth={1.5} />
          <span className="label">LIVE FEED // {cameraMode}</span>
          {thermalSR && cameraMode === "THERMAL" && (
            <span className="text-[9px] tracking-[0.1em] text-[#c79a3a] border border-[#c79a3a]/40 px-1.5 py-0.5">SR x4</span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="label-faint">REC</span>
          <div className="w-2 h-2 bg-[#c8392f] rounded-full blink" />
          <span className="mono text-[10px] text-[#7d8790]">{fps} FPS</span>
          <button className="text-[#7d8790] hover:text-[#c7ced4]"><Maximize2 size={13} /></button>
        </div>
      </div>

      {/* Canvas */}
      <div ref={containerRef} className="relative flex-1 overflow-hidden bg-black">
        <canvas
          ref={canvasRef}
          width={800}
          height={500}
          className="absolute inset-0 w-full h-full"
          style={{ imageRendering: cameraMode === "THERMAL" && !thermalSR ? "pixelated" : "auto" }}
        />

        {/* HUD overlay */}
        <div className="absolute inset-0 pointer-events-none">
          {/* Corner brackets */}
          <div className="absolute top-3 left-3 w-6 h-6 border-l-2 border-t-2 border-[#8a9a6b]/50" />
          <div className="absolute top-3 right-3 w-6 h-6 border-r-2 border-t-2 border-[#8a9a6b]/50" />
          <div className="absolute bottom-3 left-3 w-6 h-6 border-l-2 border-b-2 border-[#8a9a6b]/50" />
          <div className="absolute bottom-3 right-3 w-6 h-6 border-r-2 border-b-2 border-[#8a9a6b]/50" />

          {/* Top HUD bar */}
          <div className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-3 text-[10px] text-[#8a9a6b] tracking-[0.1em]">
            <span>FOV 78°</span>
            <span className="text-[#3d4750]">|</span>
            <span>ZOOM 1.0x</span>
            <span className="text-[#3d4750]">|</span>
            <span>FOCUS AUTO</span>
          </div>

          {/* Bottom HUD */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 text-[9px] text-[#7d8790] tracking-[0.08em]">
            <Crosshair size={10} className="text-[#8a9a6b]" />
            <span>TARGETS DETECTED: {visibleThreats}</span>
            <span className="text-[#3d4750]">|</span>
            <span>YOLOV8N // INT8</span>
            <span className="text-[#3d4750]">|</span>
            <span>{cameraMode === "THERMAL" ? "LWIR 8-14UM" : cameraMode === "FUSION" ? "MULTI-SPECTRAL" : "VISIBLE 400-700NM"}</span>
          </div>

          {/* Left side compass */}
          <div className="absolute left-3 top-1/2 -translate-y-1/2 flex flex-col items-center gap-1">
            <span className="text-[9px] text-[#8a9a6b] font-bold">N</span>
            <div className="w-px h-16 bg-gradient-to-b from-[#8a9a6b]/40 to-transparent" />
          </div>

          {/* Right side elevation */}
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex flex-col items-end gap-1">
            <span className="text-[9px] text-[#7d8790]">EL 0°</span>
            <div className="w-16 h-px bg-gradient-to-l from-[#8a9a6b]/40 to-transparent" />
            <span className="text-[9px] text-[#525c64]">-15°</span>
          </div>
        </div>

        {/* Thermal palette indicator */}
        {cameraMode === "THERMAL" && (
          <div className="absolute bottom-3 right-3 flex flex-col items-end gap-1 pointer-events-none">
            <span className="label-faint">PALETTE</span>
            <div className="w-20 h-2 bg-gradient-to-r from-[#050403] via-[#c8392f] to-[#c79a3a]" />
            <div className="flex justify-between w-20">
              <span className="text-[8px] text-[#525c64]">COLD</span>
              <span className="text-[8px] text-[#525c64]">HOT</span>
            </div>
          </div>
        )}
      </div>

      {/* Feed footer */}
      <div className="flex items-center justify-between px-3 py-1.5 border-t border-[#2a3239] bg-[#0d1013]">
        <div className="flex items-center gap-3">
          <Camera size={11} className="text-[#7d8790]" />
          <span className="label-faint">CAM-01 // {cameraMode}</span>
        </div>
        <div className="flex items-center gap-3">
          <Video size={11} className="text-[#7d8790]" />
          <span className="label-faint">BUFFER 87%</span>
        </div>
      </div>
    </div>
  );
}

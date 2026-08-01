import { useRef, useState, useCallback, useMemo } from "react";
import { MapPin, Crosshair, Radar, Layers, Home, Plus, Minus, Locate } from "lucide-react";
import type { Threat, BasePosition } from "../types";
import { offsetToLatLon, formatGrid, getBase, setBase } from "../sim";

interface TacticalMapProps {
  threats: Threat[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  base: BasePosition;
  onBaseMove: (lat: number, lon: number) => void;
}

// Project lat/lon to canvas coordinates relative to base
function project(lat: number, lon: number, base: BasePosition, scale: number, w: number, h: number) {
  const dLat = lat - base.lat;
  const dLon = (lon - base.lon) * Math.cos((base.lat * Math.PI) / 180);
  const x = w / 2 + dLon * scale * 1000;
  const y = h / 2 - dLat * scale * 1000;
  return { x, y };
}

function unproject(x: number, y: number, base: BasePosition, scale: number, w: number, h: number) {
  const dLon = (x - w / 2) / (scale * 1000);
  const dLat = (y - h / 2) / (scale * 1000) * -1;
  return { lat: base.lat + dLat, lon: base.lon + dLon / Math.cos((base.lat * Math.PI) / 180) };
}

const CLASS_COLORS: Record<string, string> = {
  DRONE: "#c8392f",
  BIRD: "#4a9a9a",
  HUMAN: "#c79a3a",
  VEHICLE: "#8a9a6b",
  UNKNOWN: "#7d8790",
};

export default function TacticalMap({ threats, selectedId, onSelect, base, onBaseMove }: TacticalMapProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [scale, setScale] = useState(800);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [draggingBase, setDraggingBase] = useState(false);
  const [showTraj, setShowTraj] = useState(true);
  const [showRings, setShowRings] = useState(true);
  const [showGrid, setShowGrid] = useState(true);

  const W = 600;
  const H = 500;

  const projectCur = useCallback(
    (lat: number, lon: number) => project(lat, lon, base, scale, W, H),
    [base, scale]
  );

  const handleMouseDown = (e: React.MouseEvent) => {
    if (draggingBase) return;
    setDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
    setPanStart(pan);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (draggingBase) {
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = e.clientX - rect.left - pan.x;
      const y = e.clientY - rect.top - pan.y;
      const { lat, lon } = unproject(x, y, base, scale, W, H);
      onBaseMove(lat, lon);
      return;
    }
    if (dragging) {
      setPan({
        x: panStart.x + (e.clientX - dragStart.x),
        y: panStart.y + (e.clientY - dragStart.y),
      });
    }
  };

  const handleMouseUp = () => {
    setDragging(false);
    setDraggingBase(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    const delta = e.deltaY > 0 ? 0.85 : 1.18;
    setScale((s) => Math.max(100, Math.min(5000, s * delta)));
  };

  // Range rings (in meters)
  const rings = useMemo(() => [500, 1000, 2000, 3000], []);
  const ringRadius = (m: number) => (m / 1000) * scale * (1000 / (111320 * Math.cos((base.lat * Math.PI) / 180))) * 0.001 * scale;

  const baseProj = projectCur(base.lat, base.lon);

  return (
    <div className="flex-1 flex flex-col panel min-w-0">
      {/* Header */}
      <div className="panel-header">
        <div className="flex items-center gap-2">
          <Radar size={13} className="text-[#4a9a9a]" strokeWidth={1.5} />
          <span className="label">TACTICAL MAP // MGRS GRID</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowRings(!showRings)}
            className={`px-1.5 py-0.5 border text-[9px] tracking-[0.08em] transition-colors ${
              showRings ? "border-[#4a9a9a]/50 text-[#4a9a9a]" : "border-[#2a3239] text-[#7d8790]"
            }`}
          >
            RINGS
          </button>
          <button
            onClick={() => setShowTraj(!showTraj)}
            className={`px-1.5 py-0.5 border text-[9px] tracking-[0.08em] transition-colors ${
              showTraj ? "border-[#4a9a9a]/50 text-[#4a9a9a]" : "border-[#2a3239] text-[#7d8790]"
            }`}
          >
            TRAJ
          </button>
          <button
            onClick={() => setShowGrid(!showGrid)}
            className={`px-1.5 py-0.5 border text-[9px] tracking-[0.08em] transition-colors ${
              showGrid ? "border-[#4a9a9a]/50 text-[#4a9a9a]" : "border-[#2a3239] text-[#7d8790]"
            }`}
          >
            GRID
          </button>
          <div className="w-px h-4 bg-[#2a3239] mx-1" />
          <button onClick={() => setScale((s) => Math.min(5000, s * 1.3))} className="text-[#7d8790] hover:text-[#c7ced4] p-0.5">
            <Plus size={13} />
          </button>
          <button onClick={() => setScale((s) => Math.max(100, s / 1.3))} className="text-[#7d8790] hover:text-[#c7ced4] p-0.5">
            <Minus size={13} />
          </button>
          <button
            onClick={() => { setPan({ x: 0, y: 0 }); setScale(800); }}
            className="text-[#7d8790] hover:text-[#c7ced4] p-0.5"
            title="Reset view"
          >
            <Locate size={13} />
          </button>
        </div>
      </div>

      {/* Map */}
      <div
        className="relative flex-1 overflow-hidden bg-[#080a0c] no-select"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        style={{ cursor: dragging ? "grabbing" : draggingBase ? "move" : "grab" }}
      >
        <svg
          ref={svgRef}
          width="100%"
          height="100%"
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0"
        >
          <defs>
            <pattern id="tacgrid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(74,154,154,0.07)" strokeWidth="0.5" />
            </pattern>
            <pattern id="tacgrid2" width="200" height="200" patternUnits="userSpaceOnUse">
              <path d="M 200 0 L 0 0 0 200" fill="none" stroke="rgba(74,154,154,0.14)" strokeWidth="0.5" />
            </pattern>
            <radialGradient id="baseGlow">
              <stop offset="0%" stopColor="rgba(138,154,107,0.3)" />
              <stop offset="100%" stopColor="rgba(138,154,107,0)" />
            </radialGradient>
          </defs>

          <g transform={`translate(${pan.x} ${pan.y})`}>
            {/* Background */}
            <rect x={-W} y={-H} width={W * 3} height={H * 3} fill="#080a0c" />
            {showGrid && (
              <>
                <rect x={-W} y={-H} width={W * 3} height={H * 3} fill="url(#tacgrid)" />
                <rect x={-W} y={-H} width={W * 3} height={H * 3} fill="url(#tacgrid2)" />
              </>
            )}

            {/* Range rings */}
            {showRings && (
              <g>
                {rings.map((r) => {
                  const rad = (r / 1000) * scale * 0.8;
                  return (
                    <g key={r}>
                      <circle
                        cx={baseProj.x}
                        cy={baseProj.y}
                        r={rad}
                        fill="none"
                        stroke="rgba(74,154,154,0.15)"
                        strokeWidth="1"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={baseProj.x + rad + 4}
                        y={baseProj.y - 2}
                        fill="rgba(74,154,154,0.5)"
                        fontSize="9"
                        fontFamily="ui-monospace, monospace"
                      >
                        {r}m
                      </text>
                    </g>
                  );
                })}
              </g>
            )}

            {/* Radar sweep */}
            <g style={{ transformOrigin: `${baseProj.x}px ${baseProj.y}px` }} className="radar-sweep">
              <line x1={baseProj.x} y1={baseProj.y} x2={baseProj.x} y2={baseProj.y - 200} stroke="rgba(74,154,154,0.25)" strokeWidth="1" />
              <path
                d={`M ${baseProj.x} ${baseProj.y} L ${baseProj.x} ${baseProj.y - 200} A 200 200 0 0 1 ${baseProj.x + 35} ${baseProj.y - 197} Z`}
                fill="rgba(74,154,154,0.06)"
              />
            </g>

            {/* Bearing lines */}
            {[0, 90, 180, 270].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const len = 250;
              return (
                <line
                  key={deg}
                  x1={baseProj.x}
                  y1={baseProj.y}
                  x2={baseProj.x + Math.sin(rad) * len}
                  y2={baseProj.y - Math.cos(rad) * len}
                  stroke="rgba(74,154,154,0.1)"
                  strokeWidth="0.5"
                />
              );
            })}

            {/* Trajectories */}
            {showTraj &&
              threats.map((t) => {
                if (t.trail.length < 2) return null;
                const pts = t.trail.map((p) => projectCur(p.lat, p.lon));
                const color = CLASS_COLORS[t.classification] || "#7d8790";
                const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
                return (
                  <path
                    key={`trail-${t.id}`}
                    d={d}
                    fill="none"
                    stroke={color}
                    strokeWidth="1"
                    strokeOpacity={0.4}
                    strokeDasharray="3 2"
                  />
                );
              })}

            {/* Threat markers */}
            {threats.map((t) => {
              const p = projectCur(t.lat, t.lon);
              const color = CLASS_COLORS[t.classification] || "#7d8790";
              const isSelected = selectedId === t.id;
              const isThreat = t.isThreat;
              return (
                <g
                  key={t.id}
                  transform={`translate(${p.x} ${p.y})`}
                  style={{ cursor: "pointer" }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(isSelected ? null : t.id);
                  }}
                >
                  {/* Pulse for threats */}
                  {isThreat && (
                    <circle r="4" fill="none" stroke={color} strokeWidth="1.5" className="pulse-ring" style={{ transformOrigin: "0 0" }} />
                  )}
                  {/* Marker */}
                  {t.classification === "DRONE" ? (
                    <g>
                      <rect x="-5" y="-1" width="10" height="2" fill={color} />
                      <rect x="-1" y="-5" width="2" height="10" fill={color} />
                    </g>
                  ) : t.classification === "HUMAN" ? (
                    <g>
                      <circle r="2.5" fill={color} />
                      <rect x="-1.5" y="2" width="3" height="5" fill={color} />
                    </g>
                  ) : (
                    <circle r="3" fill={color} opacity={0.6} />
                  )}
                  {isSelected && (
                    <rect x="-10" y="-10" width="20" height="20" fill="none" stroke={color} strokeWidth="1" strokeDasharray="2 2" />
                  )}
                  {/* Label */}
                  <text
                    x="8"
                    y="3"
                    fill={isThreat ? color : "rgba(125,135,144,0.8)"}
                    fontSize="9"
                    fontFamily="ui-monospace, monospace"
                  >
                    {t.callsign}
                  </text>
                </g>
              );
            })}

            {/* Base position */}
            <g
              transform={`translate(${baseProj.x} ${baseProj.y})`}
              style={{ cursor: "move" }}
              onMouseDown={(e) => {
                e.stopPropagation();
                setDraggingBase(true);
              }}
            >
              <circle r="20" fill="url(#baseGlow)" />
              <circle r="6" fill="none" stroke="#8a9a6b" strokeWidth="1.5" />
              <circle r="2" fill="#8a9a6b" />
              <rect x="-8" y="-8" width="16" height="16" fill="none" stroke="#8a9a6b" strokeWidth="0.5" strokeDasharray="2 2" />
              <text x="12" y="-6" fill="#8a9a6b" fontSize="10" fontWeight="bold" fontFamily="ui-monospace, monospace">
                {base.label}
              </text>
              <text x="12" y="5" fill="rgba(138,154,107,0.6)" fontSize="8" fontFamily="ui-monospace, monospace">
                {formatGrid(base.lat, base.lon)}
              </text>
            </g>
          </g>
        </svg>

        {/* Map overlay info */}
        <div className="absolute top-3 left-3 flex flex-col gap-1 pointer-events-none">
          <div className="flex items-center gap-1.5 px-2 py-1 bg-[#0d1013]/80 border border-[#2a3239]">
            <MapPin size={10} className="text-[#8a9a6b]" />
            <span className="mono text-[9px] text-[#7d8790]">{formatGrid(base.lat, base.lon)}</span>
          </div>
          <div className="flex items-center gap-1.5 px-2 py-1 bg-[#0d1013]/80 border border-[#2a3239]">
            <Crosshair size={10} className="text-[#4a9a9a]" />
            <span className="mono text-[9px] text-[#7d8790]">SCALE 1:{Math.round(1000000 / scale)}</span>
          </div>
        </div>

        {/* Compass */}
        <div className="absolute top-3 right-3 pointer-events-none">
          <div className="relative w-14 h-14 flex items-center justify-center">
            <div className="absolute inset-0 border border-[#2a3239] rounded-full bg-[#0d1013]/80" />
            <span className="absolute top-1 text-[9px] text-[#8a9a6b] font-bold">N</span>
            <span className="absolute bottom-1 text-[9px] text-[#525c64]">S</span>
            <span className="absolute left-1 text-[9px] text-[#525c64]">W</span>
            <span className="absolute right-1 text-[9px] text-[#525c64]">E</span>
            <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-b-[10px] border-b-[#c8392f]" />
          </div>
        </div>

        {/* Drag hint */}
        <div className="absolute bottom-3 left-3 pointer-events-none">
          <div className="flex items-center gap-1.5 px-2 py-1 bg-[#0d1013]/80 border border-[#2a3239]">
            <Home size={10} className="text-[#8a9a6b]" />
            <span className="text-[9px] text-[#7d8790] tracking-[0.06em]">DRAG BASE TO REPOSITION</span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between px-3 py-1.5 border-t border-[#2a3239] bg-[#0d1013]">
        <div className="flex items-center gap-2">
          <Layers size={11} className="text-[#7d8790]" />
          <span className="label-faint">OFFLINE TILES // WGS84</span>
        </div>
        <span className="label-faint">{threats.length} TRACKS PLOTTED</span>
      </div>
    </div>
  );
}

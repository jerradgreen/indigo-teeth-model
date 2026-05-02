/**
 * ToothChart — Reference chart showing all 32 teeth in UNS layout
 * Indigo Institute brand: navy bg, colored type badges, Unbounded font
 */

import { TOOTH_DATA, TYPE_COLORS, TYPE_LABELS, type ToothInfo } from "@/lib/toothData";

interface ToothChartProps {
  highlightedTooth?: number | null;
  onToothClick?: (toothNumber: number) => void;
}

export default function ToothChart({ highlightedTooth, onToothClick }: ToothChartProps) {
  const upperTeeth = TOOTH_DATA.filter((t) => t.arch === "upper").sort((a, b) => a.number - b.number);
  const lowerTeeth = TOOTH_DATA.filter((t) => t.arch === "lower").sort((a, b) => a.number - b.number);

  const renderTooth = (tooth: ToothInfo) => {
    const isHighlighted = highlightedTooth === tooth.number;
    const typeColor = TYPE_COLORS[tooth.type];
    return (
      <button
        key={tooth.number}
        onClick={() => onToothClick?.(tooth.number)}
        title={tooth.name}
        style={{
          width: 28,
          height: 28,
          borderRadius: 5,
          fontSize: "0.65rem",
          fontFamily: "'Unbounded', sans-serif",
          fontWeight: 700,
          border: isHighlighted ? "2px solid #EA5E86" : `1px solid ${typeColor}44`,
          background: isHighlighted ? "#EA5E86" : `${typeColor}18`,
          color: isHighlighted ? "white" : typeColor,
          transform: isHighlighted ? "scale(1.15)" : "scale(1)",
          boxShadow: isHighlighted ? `0 0 10px ${typeColor}66` : "none",
          transition: "all 0.15s ease",
          cursor: "pointer",
          zIndex: isHighlighted ? 10 : 1,
          position: "relative",
        }}
      >
        {tooth.number}
      </button>
    );
  };

  return (
    <div className="p-3">
      <p style={{ color: "rgba(255,255,255,0.35)", fontSize: "0.6rem", fontFamily: "'Unbounded', sans-serif", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.5rem" }}>
        Tooth Chart (UNS)
      </p>

      {/* Upper arch */}
      <div className="flex items-center gap-1.5 mb-1">
        <span style={{ color: "rgba(255,255,255,0.3)", fontSize: "0.6rem", width: 52, flexShrink: 0 }}>Upper</span>
        <div className="flex gap-0.5 flex-wrap">
          {upperTeeth.map(renderTooth)}
        </div>
      </div>

      {/* Midline */}
      <div style={{ borderTop: "1px dashed rgba(255,215,71,0.3)", margin: "6px 0" }} />

      {/* Lower arch */}
      <div className="flex items-center gap-1.5">
        <span style={{ color: "rgba(255,255,255,0.3)", fontSize: "0.6rem", width: 52, flexShrink: 0 }}>Lower</span>
        <div className="flex gap-0.5 flex-wrap">
          {lowerTeeth.map(renderTooth)}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-2.5 mt-3 pt-2" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
        {(["molar", "premolar", "canine", "incisor"] as ToothInfo["type"][]).map((type) => (
          <div key={type} className="flex items-center gap-1">
            <div style={{ width: 8, height: 8, borderRadius: 2, background: TYPE_COLORS[type] }} />
            <span style={{ fontSize: "0.6rem", color: TYPE_COLORS[type], fontFamily: "'DM Sans', sans-serif" }}>
              {TYPE_LABELS[type]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

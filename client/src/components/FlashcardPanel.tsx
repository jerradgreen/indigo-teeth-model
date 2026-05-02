/**
 * FlashcardPanel — Click-to-identify practice mode
 * Indigo Institute brand: navy bg, fuchsia accents, Unbounded font
 */

import { useState, useEffect } from "react";
import { TOOTH_DATA, TYPE_COLORS, TYPE_LABELS, type ToothInfo } from "@/lib/toothData";

interface FlashcardPanelProps {
  selectedTooth: { number: number; name: string } | null;
  onClear: () => void;
  toothInfo?: ToothInfo;
  compact?: boolean; // mobile peek mode — show minimal single-row info only
}

export default function FlashcardPanel({ selectedTooth, onClear, toothInfo: propToothInfo, compact = false }: FlashcardPanelProps) {
  const [internalInfo, setInternalInfo] = useState<ToothInfo | null>(null);
  const [revealed, setRevealed] = useState(false);
  const toothInfo = propToothInfo || internalInfo;

  useEffect(() => {
    if (selectedTooth) {
      const info = TOOTH_DATA.find((t) => t.number === selectedTooth.number) || null;
      setInternalInfo(info);
      setRevealed(false);
      const timer = setTimeout(() => setRevealed(true), 150);
      return () => clearTimeout(timer);
    } else {
      setInternalInfo(null);
      setRevealed(false);
    }
  }, [selectedTooth]);

  if (!selectedTooth || !toothInfo) {
    // In compact mode with no selection, show a minimal hint
    if (compact) {
      return (
        <div className="px-4 py-3 flex items-center gap-2">
          <span style={{ fontSize: "1.2rem" }}>🦷</span>
          <p style={{ fontFamily: "'Unbounded', sans-serif", fontSize: "0.6rem", color: "rgba(255,255,255,0.4)", letterSpacing: "0.05em" }}>
            TAP A TOOTH TO IDENTIFY IT
          </p>
        </div>
      );
    }
    return (
      <div className="p-4 flex flex-col items-center justify-center gap-5" style={{ minHeight: 240 }}>
        {/* Pulsing tooth icon */}
        <div
          className="w-20 h-20 rounded-full flex items-center justify-center"
          style={{
            background: "rgba(234,94,134,0.12)",
            border: "2px dashed rgba(234,94,134,0.55)",
            fontSize: "2.2rem",
            animation: "pulse 2.2s ease-in-out infinite",
          }}
        >
          🦷
        </div>
        {/* Big CTA text */}
        <div className="text-center space-y-1.5 px-2">
          <p
            style={{
              fontFamily: "'Unbounded', sans-serif",
              fontSize: "1.05rem",
              fontWeight: 800,
              color: "#EA5E86",
              lineHeight: 1.25,
              letterSpacing: "-0.01em",
            }}
          >
            Click Any Tooth
          </p>
          <p
            style={{
              fontFamily: "'Unbounded', sans-serif",
              fontSize: "0.6rem",
              fontWeight: 600,
              color: "rgba(255,255,255,0.4)",
              letterSpacing: "0.07em",
              textTransform: "uppercase",
            }}
          >
            in the 3D model to identify it
          </p>
        </div>
        {/* Subtle hint pill */}
        <div
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full"
          style={{ background: "rgba(94,105,255,0.1)", border: "1px solid rgba(94,105,255,0.25)" }}
        >
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#5E69FF", display: "inline-block", flexShrink: 0 }} />
          <span style={{ fontSize: "0.6rem", color: "rgba(255,255,255,0.4)", fontFamily: "'DM Sans', sans-serif" }}>
            Hover to preview &middot; Click to reveal
          </span>
        </div>
      </div>
    );
  }

  const typeColor = TYPE_COLORS[toothInfo.type];
  const typeLabel = TYPE_LABELS[toothInfo.type];

  // ── Compact (peek) mode: single-row summary, no clinical note ──
  if (compact) {
    return (
      <div
        className="px-4 py-3 flex items-center gap-3 transition-all duration-300"
        style={{ opacity: revealed ? 1 : 0, transform: revealed ? "translateY(0)" : "translateY(4px)" }}
      >
        {/* Tooth number pill */}
        <div
          className="shrink-0 rounded-lg flex items-center justify-center"
          style={{ width: 44, height: 44, background: "rgba(94,105,255,0.2)", border: "1.5px solid #5E69FF" }}
        >
          <span style={{ fontFamily: "'Unbounded', sans-serif", fontSize: "0.9rem", fontWeight: 800, color: "white" }}>#{toothInfo.number}</span>
        </div>
        {/* Name + type + arch */}
        <div className="flex-1 min-w-0">
          <p className="font-semibold truncate" style={{ color: "white", fontSize: "0.85rem", lineHeight: 1.3 }}>{toothInfo.name}</p>
          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
            <span
              className="px-1.5 py-0.5 rounded text-xs font-bold uppercase"
              style={{ background: `${typeColor}22`, color: typeColor, fontFamily: "'Unbounded', sans-serif", fontSize: "0.5rem", border: `1px solid ${typeColor}44` }}
            >
              {typeLabel}
            </span>
            <span style={{ fontSize: "0.6rem", color: "rgba(255,255,255,0.4)" }}>
              {toothInfo.arch} · {toothInfo.side} · {toothInfo.roots} root{toothInfo.roots !== 1 ? "s" : ""}
            </span>
          </div>
        </div>
        {/* Expand hint */}
        <p style={{ fontSize: "0.48rem", color: "rgba(255,255,255,0.22)", fontFamily: "'Unbounded', sans-serif", textAlign: "right", lineHeight: 1.5, flexShrink: 0 }}>
          TAP ▲<br/>FOR MORE
        </p>
      </div>
    );
  }

  // ── Full mode: all details ──
  return (
    <div
      className="p-4 space-y-3 transition-all duration-300"
      style={{ opacity: revealed ? 1 : 0, transform: revealed ? "translateY(0)" : "translateY(8px)" }}
    >
      {/* Compact tooth number header — horizontal on mobile to save vertical space */}
      <div
        className="rounded-xl px-4 py-3 flex items-center gap-4 relative overflow-hidden"
        style={{ background: "rgba(94,105,255,0.15)", border: "2px solid #5E69FF" }}
      >
        <div>
          <p className="text-xs uppercase tracking-widest mb-0.5" style={{ color: "#5E69FF", fontFamily: "'Unbounded', sans-serif", fontSize: "0.55rem" }}>
            Tooth Number
          </p>
          <p
            className="font-black leading-none"
            style={{ fontSize: "2.4rem", fontFamily: "'Unbounded', sans-serif", color: "white" }}
          >
            #{toothInfo.number}
          </p>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-white truncate" style={{ fontSize: "0.85rem" }}>{toothInfo.name}</p>
          <div className="flex flex-wrap gap-1 mt-1">
            <span
              className="px-2 py-0.5 rounded-full text-xs font-bold uppercase"
              style={{ background: `${typeColor}22`, color: typeColor, border: `1px solid ${typeColor}55`, fontFamily: "'Unbounded', sans-serif", fontSize: "0.55rem" }}
            >
              {typeLabel}
            </span>
            <span className="px-2 py-0.5 rounded-full text-xs" style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.55)", fontSize: "0.6rem" }}>
              {toothInfo.quadrant}
            </span>
          </div>
        </div>
      </div>

      {/* Meta badges row */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="px-2.5 py-1 rounded-full text-xs font-semibold capitalize" style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.55)" }}>
          {toothInfo.arch} arch
        </span>
        <span className="px-2.5 py-1 rounded-full text-xs font-semibold capitalize" style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.55)" }}>
          {toothInfo.side} side
        </span>
        <span className="px-2.5 py-1 rounded-full text-xs font-semibold" style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.55)" }}>
          {toothInfo.roots} root{toothInfo.roots !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Clinical note */}
      <div className="rounded-lg p-3" style={{ background: "rgba(71,181,168,0.08)", border: "1px solid rgba(71,181,168,0.25)" }}>
        <p className="text-xs mb-1" style={{ color: "#47B5A8", fontFamily: "'Unbounded', sans-serif", letterSpacing: "0.06em", fontSize: "0.65rem" }}>
          CLINICAL NOTE
        </p>
        <p className="text-xs leading-relaxed" style={{ color: "rgba(255,255,255,0.65)" }}>
          {toothInfo.clinicalNote}
        </p>
      </div>

      {/* Clear */}
      <button
        onClick={onClear}
        className="w-full py-2 rounded-lg text-xs font-bold uppercase tracking-wide transition-all"
        style={{ fontFamily: "'Unbounded', sans-serif", background: "transparent", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.35)", letterSpacing: "0.08em", fontSize: "0.6rem" }}
        onMouseEnter={(e) => { const t = e.currentTarget; t.style.borderColor = "#EA5E86"; t.style.color = "#EA5E86"; }}
        onMouseLeave={(e) => { const t = e.currentTarget; t.style.borderColor = "rgba(255,255,255,0.1)"; t.style.color = "rgba(255,255,255,0.35)"; }}
      >
        Clear Selection
      </button>
    </div>
  );
}

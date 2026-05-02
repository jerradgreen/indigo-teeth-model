/**
 * Home — Dental Tooth Numbering Interactive Module
 *
 * Design: Indigo Institute brand
 * - Background: #1A1F3C navy / #10142A deep navy
 * - Accents: Fuchsia #EA5E86, Teal #47B5A8, Daffodil #FFD747, Cobalt #5E69FF
 * - Font: Unbounded (headings), DM Sans (body)
 * - Layout: Full-height split — 3D canvas center, side panels left/right
 * - Mobile: Full-screen canvas + swipeable bottom sheet
 */
import { useState, useRef, useCallback, useEffect } from "react";
import DentalCanvas, { type DentalCanvasRef, type InteractionMode } from "@/components/DentalCanvas";
import FlashcardPanel from "@/components/FlashcardPanel";
import QuizPanel from "@/components/QuizPanel";
import ToothChart from "@/components/ToothChart";
import { TOOTH_DATA, getToothByNumber } from "@/lib/toothData";

type ActivePanel = "info" | "chart";
type MobileTab = "details" | "reference";

export default function Home() {
  const canvasRef = useRef<DentalCanvasRef>(null);
  const headerRef = useRef<HTMLElement>(null);
  // Track window height + header height to compute exact canvas height on mobile
  const [windowHeight, setWindowHeight] = useState(() => typeof window !== "undefined" ? window.innerHeight : 800);
  const [windowWidth, setWindowWidth] = useState(() => typeof window !== "undefined" ? window.innerWidth : 1024);
  const [headerHeight, setHeaderHeight] = useState(56);
  useEffect(() => {
    const update = () => {
      setWindowHeight(window.innerHeight);
      setWindowWidth(window.innerWidth);
      if (headerRef.current) setHeaderHeight(headerRef.current.offsetHeight);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  const [mode, setMode] = useState<InteractionMode>("explore");
  const [showLabels, setShowLabels] = useState(true);
  const [selectedTooth, setSelectedTooth] = useState<{ number: number; name: string } | null>(null);
  const [quizHighlight, setQuizHighlight] = useState<number | null>(null);
  const [activePanel, setActivePanel] = useState<ActivePanel>("info");
  // Mobile bottom sheet state
  // collapsed = just tab bar (52px), peek = compact info (~38vh), full = scrollable (~60vh)
  const [sheetState, setSheetState] = useState<"collapsed" | "peek" | "full">("collapsed");
  const [mobileTab, setMobileTab] = useState<MobileTab>("details");
  // Derived: is sheet open at all
  const sheetOpen = sheetState !== "collapsed";

  const handleToothClick = useCallback((toothNumber: number, toothName: string) => {
    setSelectedTooth({ number: toothNumber, name: toothName });
    // Auto-expand to peek height on mobile when a tooth is clicked
    setSheetState("peek");
    setMobileTab("details");
  }, []);

  const handleClearSelection = useCallback(() => {
    setSelectedTooth(null);
    canvasRef.current?.resetHighlights();
  }, []);

  const handleModeChange = useCallback((newMode: InteractionMode) => {
    setMode(newMode);
    setSelectedTooth(null);
    canvasRef.current?.resetHighlights();
    if (newMode === "quiz") setActivePanel("info");
  }, []);

  const handleToggleLabels = useCallback(() => {
    const next = !showLabels;
    setShowLabels(next);
    canvasRef.current?.toggleLabels(next);
  }, [showLabels]);

  // Ensure explore mode is active on initial load
  useEffect(() => {
    const t = setTimeout(() => {
      if (canvasRef.current) handleModeChange("explore");
    }, 100);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleQuizHighlight = useCallback((n: number) => {
    setQuizHighlight(n);
    canvasRef.current?.highlightToothForQuiz(n);
    setSheetState("peek");
  }, []);

  const handleQuizCorrect = useCallback((n: number) => {
    canvasRef.current?.showCorrect(n);
  }, []);

  const handleQuizIncorrect = useCallback((n: number) => {
    canvasRef.current?.showIncorrect(n);
  }, []);

  const handleQuizReset = useCallback(() => {
    setQuizHighlight(null);
    canvasRef.current?.resetHighlights();
  }, []);

  const selectedToothInfo = selectedTooth ? getToothByNumber(selectedTooth.number) : undefined;

  // Mobile: compute exact pixel heights so canvas + drawer = full available height
  const availableHeight = windowHeight - headerHeight;
  const isMobileLayout = windowWidth < 768;
  const drawerPx = sheetState === "full" ? Math.round(availableHeight * 0.50)
                 : sheetState === "peek" ? Math.round(availableHeight * 0.26)
                 : 52;
  const canvasPx = availableHeight - drawerPx;

  const MODE_CONFIG = [
    { id: "explore" as InteractionMode, label: "Explore", icon: "🔍" },
    { id: "quiz" as InteractionMode, label: "Quiz", icon: "📝" },
  ];

  return (
    <div
      className="flex flex-col"
      style={{ height: "100vh", overflow: "hidden", background: "#10142A", fontFamily: "'DM Sans', sans-serif" }}
    >
      {/* ── Header ── */}
      <header
        ref={headerRef}
        className="flex items-center justify-between shrink-0"
        style={{
          background: "rgba(26,31,60,0.95)",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          backdropFilter: "blur(12px)",
          padding: "8px 12px",
          gap: 8,
        }}
      >
        {/* Logo + title */}
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="shrink-0 rounded-lg flex items-center justify-center text-xs font-bold"
            style={{ width: 30, height: 30, background: "linear-gradient(135deg, #EA5E86, #5E69FF)", fontFamily: "'Unbounded', sans-serif" }}
          >
            II
          </div>
          <div className="min-w-0">
            <h1
              className="truncate"
              style={{ fontFamily: "'Unbounded', sans-serif", fontSize: "clamp(0.55rem, 2vw, 0.75rem)", fontWeight: 800, color: "white", letterSpacing: "0.04em", lineHeight: 1.2 }}
            >
              TOOTH NUMBERING
            </h1>
            <p
              className="hidden sm:block truncate"
              style={{ fontSize: "0.55rem", color: "rgba(255,255,255,0.4)", letterSpacing: "0.06em" }}
            >
              INDIGO INSTITUTE · DENTAL ASSISTANT TRAINING
            </p>
          </div>
        </div>

        {/* Mode selector */}
        <div className="flex items-center gap-2 shrink-0">
          {MODE_CONFIG.map(({ id, label, icon }) => {
            const isActive = mode === id;
            const accentColor = id === "explore" ? "#5E69FF" : "#EA5E86";
            const accentBg = id === "explore" ? "rgba(94,105,255,0.18)" : "rgba(234,94,134,0.18)";
            const accentBorder = id === "explore" ? "rgba(94,105,255,0.55)" : "rgba(234,94,134,0.55)";
            const activeBg = id === "explore" ? "linear-gradient(135deg, rgba(94,105,255,0.35), rgba(94,105,255,0.15))" : "linear-gradient(135deg, rgba(234,94,134,0.35), rgba(234,94,134,0.15))";
            return (
              <button
                key={id}
                onClick={() => handleModeChange(id)}
                className="flex items-center gap-2 rounded-xl transition-all"
                style={{
                  padding: "9px 18px",
                  fontFamily: "'Unbounded', sans-serif",
                  fontSize: "clamp(0.65rem, 2vw, 0.8rem)",
                  fontWeight: 800,
                  letterSpacing: "0.06em",
                  background: isActive ? activeBg : "rgba(255,255,255,0.06)",
                  color: isActive ? accentColor : "rgba(255,255,255,0.5)",
                  border: `1.5px solid ${isActive ? accentBorder : "rgba(255,255,255,0.1)"}`,
                  boxShadow: isActive ? `0 0 16px ${accentColor}33, 0 2px 8px rgba(0,0,0,0.3)` : "none",
                  transform: isActive ? "scale(1.04)" : "scale(1)",
                  textShadow: isActive ? `0 0 12px ${accentColor}88` : "none",
                  whiteSpace: "nowrap",
                }}
              >
                <span style={{ fontSize: "1em" }}>{icon}</span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={handleToggleLabels}
            className="rounded-lg transition-all"
            style={{
              padding: "6px 8px",
              fontFamily: "'Unbounded', sans-serif",
              fontSize: "0.55rem",
              fontWeight: 700,
              letterSpacing: "0.06em",
              background: showLabels ? "rgba(255,215,71,0.12)" : "rgba(255,255,255,0.06)",
              color: showLabels ? "#FFD747" : "rgba(255,255,255,0.4)",
              border: `1px solid ${showLabels ? "rgba(255,215,71,0.3)" : "rgba(255,255,255,0.1)"}`,
              whiteSpace: "nowrap",
            }}
          >
            <span className="hidden sm:inline">{showLabels ? "🔢 Hide" : "🔢 Show"} Numbers</span>
            <span className="sm:hidden">🔢</span>
          </button>
          {/* Mobile: open bottom sheet button */}
          <button
            className="md:hidden rounded-lg transition-all"
            onClick={() => setSheetState(sheetState === "collapsed" ? "peek" : "collapsed")}
            style={{
              padding: "6px 8px",
              background: sheetOpen ? "rgba(234,94,134,0.15)" : "rgba(255,255,255,0.06)",
              color: sheetOpen ? "#EA5E86" : "rgba(255,255,255,0.5)",
              border: `1px solid ${sheetOpen ? "rgba(234,94,134,0.3)" : "rgba(255,255,255,0.1)"}`,
              fontSize: "0.9rem",
            }}
            title="Toggle details panel"
          >
            ☰
          </button>
        </div>
      </header>

      {/* ── Main content ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── Desktop Left panel ── */}
        <aside
          className="hidden md:flex flex-col shrink-0 overflow-hidden"
          style={{ width: 260, background: "rgba(26,31,60,0.7)", borderRight: "1px solid rgba(255,255,255,0.06)" }}
        >
          {/* Panel tabs */}
          <div className="flex border-b shrink-0" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
            {(["info", "chart"] as ActivePanel[]).map((p) => (
              <button
                key={p}
                onClick={() => setActivePanel(p)}
                className="flex-1 py-2.5 text-xs font-bold uppercase tracking-wide transition-all"
                style={{
                  fontFamily: "'Unbounded', sans-serif",
                  fontSize: "0.6rem",
                  letterSpacing: "0.08em",
                  color: activePanel === p ? "#EA5E86" : "rgba(255,255,255,0.3)",
                  borderBottom: activePanel === p ? "2px solid #EA5E86" : "2px solid transparent",
                  background: "transparent",
                }}
              >
                {p === "info" ? "Details" : "Chart"}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto">
            {activePanel === "info" && mode === "explore" && (
              <FlashcardPanel
                selectedTooth={selectedTooth}
                onClear={handleClearSelection}
                toothInfo={selectedToothInfo}
              />
            )}
            {activePanel === "info" && mode === "quiz" && (
              <QuizPanel
                onHighlightTooth={handleQuizHighlight}
                onShowCorrect={handleQuizCorrect}
                onShowIncorrect={handleQuizIncorrect}
                onReset={handleQuizReset}
                isActive={mode === "quiz"}
              />
            )}
            {activePanel === "chart" && (
              <ToothChart highlightedTooth={quizHighlight ?? selectedTooth?.number} />
            )}
          </div>
        </aside>

        {/* ── Center column: canvas + mobile drawer stacked vertically ── */}
        <div className="flex-1 flex flex-col overflow-hidden" style={{ minWidth: 0 }}>

          {/* 3D Canvas — explicit height on mobile, flex-1 on desktop */}
          <main
            className="relative"
            style={{
              minHeight: 0,
              minWidth: 0,
              transition: "height 0.32s cubic-bezier(0.4, 0, 0.2, 1)",
              // Mobile: explicit pixel height so canvas shrinks when drawer expands
              // Desktop: flex-1 (height auto, grows to fill)
              ...(isMobileLayout
                ? { height: canvasPx, flex: "none" }
                : { flex: 1, height: "auto" }),
            }}
          >
            <DentalCanvas
              ref={canvasRef}
              mode={mode}
              onToothClick={handleToothClick}
              showLabels={showLabels}
              canvasHeight={canvasPx}
            />

            {/* Mode overlay badge */}
            <div
              className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full pointer-events-none"
              style={{
                fontFamily: "'Unbounded', sans-serif",
                fontSize: "clamp(0.45rem, 1.5vw, 0.6rem)",
                fontWeight: 700,
                letterSpacing: "0.06em",
                background: "rgba(16,20,42,0.85)",
                border: "1px solid rgba(255,255,255,0.1)",
                color: "rgba(255,255,255,0.5)",
                backdropFilter: "blur(8px)",
                whiteSpace: "nowrap",
              }}
            >
              {mode === "explore" && "🔍 EXPLORE — Tap a tooth to identify it"}
              {mode === "quiz" && "📝 QUIZ — Identify the highlighted tooth"}
            </div>

            {/* Mobile: tap hint when no tooth selected */}
            {!selectedTooth && mode === "explore" && (
              <div
                className="md:hidden absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 rounded-full pointer-events-none"
                style={{
                  background: "rgba(234,94,134,0.15)",
                  border: "1px solid rgba(234,94,134,0.4)",
                  backdropFilter: "blur(8px)",
                }}
              >
                <span style={{ fontSize: "0.75rem" }}>👆</span>
                <span style={{ fontFamily: "'Unbounded', sans-serif", fontSize: "0.55rem", fontWeight: 700, color: "#EA5E86", letterSpacing: "0.05em" }}>
                  TAP ANY TOOTH
                </span>
              </div>
            )}
          </main>

          {/* ── Mobile Bottom Sheet — explicit px height so canvas above always fits ── */}
          <div
            className="md:hidden flex flex-col shrink-0"
            style={{
              height: drawerPx,
              transition: "height 0.32s cubic-bezier(0.4, 0, 0.2, 1)",
              background: "rgba(16,20,42,0.97)",
              borderTop: "1px solid rgba(255,255,255,0.1)",
              backdropFilter: "blur(16px)",
            }}
          >
          {/* Drag handle / tab bar */}
          <div
            className="flex items-center justify-between shrink-0 cursor-pointer select-none"
            style={{ padding: "0 12px", height: 52, borderBottom: sheetOpen ? "1px solid rgba(255,255,255,0.06)" : "none", flexShrink: 0 }}
            onClick={() => {
              // Cycle: collapsed → peek → full → collapsed
              if (sheetState === "collapsed") setSheetState("peek");
              else if (sheetState === "peek") setSheetState("full");
              else setSheetState("collapsed");
            }}
          >
            {/* Tabs */}
            <div className="flex items-center gap-1">
              {(["details", "reference"] as MobileTab[]).map((tab) => (
                <button
                  key={tab}
                  onClick={(e) => {
                    e.stopPropagation();
                    setMobileTab(tab);
                    if (sheetState === "collapsed") setSheetState("peek");
                  }}
                  className="px-3 py-1 rounded-md transition-all"
                  style={{
                    fontFamily: "'Unbounded', sans-serif",
                    fontSize: "0.55rem",
                    fontWeight: 700,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    background: mobileTab === tab && sheetOpen ? "rgba(234,94,134,0.15)" : "transparent",
                    color: mobileTab === tab && sheetOpen ? "#EA5E86" : "rgba(255,255,255,0.35)",
                    border: mobileTab === tab && sheetOpen ? "1px solid rgba(234,94,134,0.3)" : "1px solid transparent",
                  }}
                >
                  {tab === "details" ? "Details" : "UNS List"}
                </button>
              ))}
            </div>
            {/* Right side: tooth badge + chevron */}
            <div className="flex items-center gap-2">
              {selectedTooth && mode === "explore" && (
                <span
                  className="px-2 py-0.5 rounded-full font-bold"
                  style={{ background: "rgba(234,94,134,0.2)", color: "#EA5E86", fontFamily: "'Unbounded', sans-serif", fontSize: "0.55rem" }}
                >
                  #{selectedTooth.number}
                </span>
              )}
              {/* Drag handle dots */}
              <div className="flex flex-col gap-0.5 items-center" style={{ opacity: 0.3 }}>
                <div style={{ width: 20, height: 2, borderRadius: 2, background: "white" }} />
                <div style={{ width: 14, height: 2, borderRadius: 2, background: "white" }} />
              </div>
              <span
                style={{
                  color: "rgba(255,255,255,0.3)",
                  fontSize: "0.75rem",
                  transform: sheetState === "full" ? "rotate(180deg)" : sheetState === "peek" ? "rotate(90deg)" : "none",
                  transition: "transform 0.3s",
                  display: "inline-block",
                }}
              >
                ▲
              </span>
            </div>
          </div>

          {/* Sheet content — only rendered when open */}
          {sheetOpen && (
            <div className="flex-1 overflow-y-auto">
              {mobileTab === "details" && mode === "explore" && (
                <FlashcardPanel
                  selectedTooth={selectedTooth}
                  onClear={handleClearSelection}
                  toothInfo={selectedToothInfo}
                  compact={sheetState === "peek"}
                />
              )}
              {mobileTab === "details" && mode === "quiz" && (
                <QuizPanel
                  onHighlightTooth={handleQuizHighlight}
                  onShowCorrect={handleQuizCorrect}
                  onShowIncorrect={handleQuizIncorrect}
                  onReset={handleQuizReset}
                  isActive={mode === "quiz"}
                />
              )}
              {mobileTab === "reference" && (
                <div>
                  <UNSReferenceList
                    selectedTooth={selectedTooth}
                    quizHighlight={quizHighlight}
                    mode={mode}
                    onSelectTooth={(t) => { setSelectedTooth(t); setMobileTab("details"); setSheetState("peek"); }}
                  />
                </div>
              )}
            </div>
          )}
          </div>
          {/* End mobile bottom sheet */}

        </div>
        {/* End center column */}

        {/* ── Desktop Right panel — UNS reference ── */}
        <aside
          className="hidden lg:flex flex-col shrink-0"
          style={{ width: 240, background: "rgba(26,31,60,0.7)", borderLeft: "1px solid rgba(255,255,255,0.06)" }}
        >
          <div className="p-3 border-b shrink-0" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
            <p style={{ fontFamily: "'Unbounded', sans-serif", fontSize: "0.6rem", letterSpacing: "0.08em", color: "rgba(255,255,255,0.35)", textTransform: "uppercase" }}>
              UNS Reference
            </p>
          </div>
          <div className="overflow-y-auto flex-1">
            <UNSReferenceList
              selectedTooth={selectedTooth}
              quizHighlight={quizHighlight}
              mode={mode}
              onSelectTooth={(t) => setSelectedTooth(t)}
            />
          </div>
        </aside>

      </div>
      {/* End main content */}
    </div>
  );
}

/* ── UNS Reference List (shared between desktop sidebar and mobile sheet) ── */
interface UNSListProps {
  selectedTooth: { number: number; name: string } | null;
  quizHighlight: number | null;
  mode: InteractionMode;
  onSelectTooth: (t: { number: number; name: string }) => void;
}

function UNSReferenceList({ selectedTooth, quizHighlight, mode, onSelectTooth }: UNSListProps) {
  return (
    <>
      {TOOTH_DATA.map((tooth) => (
        <div
          key={tooth.number}
          className="flex items-center gap-2 px-3 py-2 transition-all cursor-pointer relative group"
          style={{
            borderBottom: "1px solid rgba(255,255,255,0.03)",
            background:
              selectedTooth?.number === tooth.number || quizHighlight === tooth.number
                ? "rgba(234,94,134,0.1)"
                : "transparent",
            opacity: tooth.notInModel ? 0.6 : 1,
          }}
          onClick={() => {
            if (mode === "explore" && !tooth.notInModel) {
              onSelectTooth({ number: tooth.number, name: tooth.name });
            }
          }}
        >
          <div
            className="rounded flex items-center justify-center shrink-0"
            style={{
              width: 26,
              height: 26,
              background:
                selectedTooth?.number === tooth.number
                  ? "#EA5E86"
                  : tooth.notInModel
                  ? "rgba(255,255,255,0.04)"
                  : "rgba(255,255,255,0.06)",
              fontFamily: "'Unbounded', sans-serif",
              fontSize: "0.6rem",
              fontWeight: 700,
              color:
                selectedTooth?.number === tooth.number
                  ? "white"
                  : tooth.notInModel
                  ? "rgba(255,255,255,0.3)"
                  : "rgba(255,255,255,0.6)",
              border: tooth.notInModel ? "1px dashed rgba(234,94,134,0.4)" : "none",
            }}
          >
            {tooth.number}
          </div>
          <div className="min-w-0 flex-1">
            <p
              className="text-xs truncate"
              style={{
                color: tooth.notInModel ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.7)",
                fontSize: "0.65rem",
              }}
            >
              {tooth.name}
            </p>
            <p style={{ fontSize: "0.55rem", color: "rgba(255,255,255,0.3)" }}>
              {tooth.arch} · {tooth.type}
              {tooth.notInModel && (
                <span style={{ color: "#EA5E86", marginLeft: 4 }}>· not in model</span>
              )}
            </p>
          </div>
          {/* Tooltip for wisdom teeth not in model */}
          {tooth.notInModel && (
            <div
              className="absolute left-full top-1/2 ml-2 z-50 pointer-events-none"
              style={{ transform: "translateY(-50%)", opacity: 0, transition: "opacity 0.15s" }}
              ref={(el) => {
                if (el) {
                  const parent = el.parentElement;
                  if (parent) {
                    parent.addEventListener("mouseenter", () => { el.style.opacity = "1"; });
                    parent.addEventListener("mouseleave", () => { el.style.opacity = "0"; });
                  }
                }
              }}
            >
              <div
                className="rounded-lg px-3 py-2 text-xs"
                style={{
                  background: "rgba(26,31,60,0.98)",
                  border: "1px solid rgba(234,94,134,0.4)",
                  color: "rgba(255,255,255,0.8)",
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: "0.7rem",
                  maxWidth: 220,
                  whiteSpace: "normal",
                  boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
                }}
              >
                <p
                  className="font-bold mb-0.5"
                  style={{ color: "#EA5E86", fontFamily: "'Unbounded', sans-serif", fontSize: "0.6rem" }}
                >
                  Third Molar — Not in Model
                </p>
                <p style={{ color: "rgba(255,255,255,0.6)", lineHeight: 1.4 }}>
                  This training mannequin does not include wisdom teeth. Third molars are frequently absent in clinical practice due to extraction or impaction.
                </p>
              </div>
            </div>
          )}
        </div>
      ))}
    </>
  );
}

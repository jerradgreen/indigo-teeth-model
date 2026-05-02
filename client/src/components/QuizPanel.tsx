/**
 * QuizPanel — Quiz mode for dental tooth numbering
 * Indigo Institute brand: navy bg, fuchsia/teal accents, Unbounded font
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { TOOTH_DATA, TYPE_COLORS } from "@/lib/toothData";
import type { ToothInfo } from "@/lib/toothData";

// Only quiz on teeth present in the model
const QUIZ_TEETH = TOOTH_DATA.filter((t) => !t.notInModel);
const QUIZ_COUNT = QUIZ_TEETH.length;

interface QuizPanelProps {
  onHighlightTooth: (toothNumber: number) => void;
  onShowCorrect: (toothNumber: number) => void;
  onShowIncorrect: (toothNumber: number) => void;
  onReset: () => void;
  isActive: boolean;
}

interface QuizState {
  currentTooth: number | null;
  score: number;
  total: number;
  streak: number;
  answered: boolean;
  lastCorrect: boolean | null;
  usedTeeth: Set<number>;
  missedTeeth: number[];
  inputValue: string;
  showHint: boolean;
  showSummary: boolean;
}

export default function QuizPanel({
  onHighlightTooth,
  onShowCorrect,
  onShowIncorrect,
  onReset,
  isActive,
}: QuizPanelProps) {
  const [state, setState] = useState<QuizState>({
    currentTooth: null,
    score: 0,
    total: 0,
    streak: 0,
    answered: false,
    lastCorrect: null,
    usedTeeth: new Set(),
    missedTeeth: [],
    inputValue: "",
    showHint: false,
    showSummary: false,
  });
  const inputRef = useRef<HTMLInputElement>(null);

  const pickNewTooth = useCallback(
    (usedTeeth: Set<number>) => {
      const available = QUIZ_TEETH.filter((t) => !usedTeeth.has(t.number));
      if (available.length === 0) {
        // All teeth answered — show summary
        setState((prev) => ({ ...prev, showSummary: true, currentTooth: null }));
        onReset();
        return;
      }
      const randomTooth = available[Math.floor(Math.random() * available.length)];
      onHighlightTooth(randomTooth.number);
      setState((prev) => ({
        ...prev,
        currentTooth: randomTooth.number,
        answered: false,
        lastCorrect: null,
        inputValue: "",
        showHint: false,
        usedTeeth: new Set(Array.from(usedTeeth).concat(randomTooth.number)),
      }));
      setTimeout(() => inputRef.current?.focus(), 100);
    },
    [onHighlightTooth, onReset]
  );

  const startQuiz = useCallback(() => {
    onReset();
    setState({
      currentTooth: null,
      score: 0,
      total: 0,
      streak: 0,
      answered: false,
      lastCorrect: null,
      usedTeeth: new Set(),
      missedTeeth: [],
      inputValue: "",
      showHint: false,
      showSummary: false,
    });
    setTimeout(() => pickNewTooth(new Set()), 100);
  }, [onReset, pickNewTooth]);

  useEffect(() => {
    if (isActive && state.currentTooth === null) startQuiz();
    if (!isActive) {
      onReset();
      setState((prev) => ({ ...prev, currentTooth: null }));
    }
  }, [isActive]); // eslint-disable-line react-hooks/exhaustive-deps

  const submitAnswer = useCallback(() => {
    if (!state.currentTooth || state.answered) return;
    const answer = parseInt(state.inputValue.trim(), 10);
    if (isNaN(answer) || answer < 1 || answer > 32) return;
    const correct = answer === state.currentTooth;
    if (correct) onShowCorrect(state.currentTooth);
    else onShowIncorrect(state.currentTooth);
    setState((prev) => ({
      ...prev,
      answered: true,
      lastCorrect: correct,
      score: correct ? prev.score + 1 : prev.score,
      total: prev.total + 1,
      streak: correct ? prev.streak + 1 : 0,
      missedTeeth: correct ? prev.missedTeeth : [...prev.missedTeeth, prev.currentTooth!],
    }));
  }, [state.currentTooth, state.answered, state.inputValue, onShowCorrect, onShowIncorrect]);

  const nextQuestion = useCallback(() => pickNewTooth(state.usedTeeth), [pickNewTooth, state.usedTeeth]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") state.answered ? nextQuestion() : submitAnswer();
  };

  const currentToothInfo: ToothInfo | undefined = state.currentTooth
    ? TOOTH_DATA.find((t) => t.number === state.currentTooth)
    : undefined;

  const accuracy = state.total > 0 ? Math.round((state.score / state.total) * 100) : 0;

  if (!isActive) return null;

  const accuracyColor = accuracy >= 80 ? "#47B5A8" : accuracy >= 60 ? "#FFD747" : "#EA5E86";

  // ── Summary Screen ────────────────────────────────────────────────────────
  if (state.showSummary) {
    const finalAccuracy = state.total > 0 ? Math.round((state.score / state.total) * 100) : 0;
    const grade =
      finalAccuracy >= 90 ? { label: "Excellent", color: "#47B5A8", emoji: "🏆" } :
      finalAccuracy >= 75 ? { label: "Good", color: "#FFD747", emoji: "⭐" } :
      finalAccuracy >= 60 ? { label: "Keep Practicing", color: "#5E69FF", emoji: "📚" } :
      { label: "Needs Review", color: "#EA5E86", emoji: "🔄" };
    const missedInfo = state.missedTeeth
      .map((n) => TOOTH_DATA.find((t) => t.number === n))
      .filter(Boolean) as ToothInfo[];
    return (
      <div className="p-4 space-y-4">
        {/* Header */}
        <div className="rounded-xl p-4 text-center" style={{ background: "rgba(94,105,255,0.12)", border: "1px solid rgba(94,105,255,0.3)" }}>
          <div className="text-3xl mb-1">{grade.emoji}</div>
          <p className="text-xs uppercase tracking-widest mb-1" style={{ color: "rgba(255,255,255,0.4)", fontFamily: "'Unbounded', sans-serif", fontSize: "0.6rem" }}>Quiz Complete</p>
          <p className="font-black" style={{ fontSize: "2rem", fontFamily: "'Unbounded', sans-serif", color: grade.color }}>{finalAccuracy}%</p>
          <p className="text-sm font-bold" style={{ color: grade.color, fontFamily: "'Unbounded', sans-serif", fontSize: "0.7rem" }}>{grade.label}</p>
        </div>
        {/* Score breakdown */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "Correct", value: state.score, color: "#47B5A8" },
            { label: "Incorrect", value: state.total - state.score, color: "#EA5E86" },
            { label: "Total", value: state.total, color: "white" },
          ].map(({ label, value, color }) => (
            <div key={label} className="rounded-lg p-2.5 text-center" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
              <p className="text-xs mb-0.5" style={{ color: "rgba(255,255,255,0.35)", fontSize: "0.6rem" }}>{label}</p>
              <p className="font-bold text-lg" style={{ color, fontFamily: "'Unbounded', sans-serif" }}>{value}</p>
            </div>
          ))}
        </div>
        {/* Missed teeth */}
        {missedInfo.length > 0 ? (
          <div>
            <p className="text-xs uppercase tracking-widest mb-2" style={{ color: "#EA5E86", fontFamily: "'Unbounded', sans-serif", fontSize: "0.6rem" }}>Missed Teeth ({missedInfo.length})</p>
            <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
              {missedInfo.map((t) => (
                <div key={t.number} className="flex items-center gap-2.5 rounded-lg px-3 py-2" style={{ background: "rgba(234,94,134,0.08)", border: "1px solid rgba(234,94,134,0.2)" }}>
                  <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0" style={{ background: "#EA5E86", color: "white", fontFamily: "'Unbounded', sans-serif", fontSize: "0.6rem" }}>{t.number}</span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white leading-tight truncate">{t.name}</p>
                    <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.65rem" }}>{t.arch} · {t.side} · {t.type}</p>
                  </div>
                  <span className="ml-auto text-xs px-1.5 py-0.5 rounded shrink-0" style={{ background: `${TYPE_COLORS[t.type]}22`, color: TYPE_COLORS[t.type], fontSize: "0.6rem", fontFamily: "'Unbounded', sans-serif" }}>{t.type}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-lg p-3 text-center" style={{ background: "rgba(71,181,168,0.08)", border: "1px solid rgba(71,181,168,0.25)" }}>
            <p className="text-sm font-bold" style={{ color: "#47B5A8" }}>🎉 Perfect Score!</p>
            <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.5)" }}>You identified all {QUIZ_COUNT} teeth correctly.</p>
          </div>
        )}
        {/* Retry */}
        <button onClick={startQuiz} className="w-full py-2.5 rounded-lg font-bold text-sm transition-all" style={{ fontFamily: "'Unbounded', sans-serif", fontSize: "0.65rem", letterSpacing: "0.06em", background: "#EA5E86", color: "white", border: "none" }} onMouseEnter={(e) => { e.currentTarget.style.background = "#d44e74"; }} onMouseLeave={(e) => { e.currentTarget.style.background = "#EA5E86"; }}>Try Again</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 p-4">
      {/* Score bar */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "Score", value: `${state.score}/${state.total}`, color: "white" },
          { label: "Accuracy", value: `${accuracy}%`, color: accuracyColor },
          { label: "Streak", value: state.streak > 0 ? `🔥 ${state.streak}` : `${state.streak}`, color: "#FFD747" },
        ].map(({ label, value, color }) => (
          <div key={label} className="rounded-lg p-2.5 text-center" style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.6rem", fontFamily: "'Unbounded', sans-serif", letterSpacing: "0.06em", textTransform: "uppercase" }}>{label}</p>
            <p className="font-bold text-base mt-0.5" style={{ color, fontFamily: "'Unbounded', sans-serif" }}>{value}</p>
          </div>
        ))}
      </div>

      {/* Question prompt */}
      {state.currentTooth && (
        <div className="rounded-xl p-3.5" style={{ background: "rgba(234,94,134,0.1)", border: "1px solid rgba(234,94,134,0.3)" }}>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: "#EA5E86" }} />
            <p style={{ color: "#EA5E86", fontSize: "0.6rem", fontFamily: "'Unbounded', sans-serif", letterSpacing: "0.08em" }}>
              HIGHLIGHTED TOOTH
            </p>
          </div>
          <p className="text-sm" style={{ color: "rgba(255,255,255,0.8)" }}>
            The glowing tooth in the 3D model — what is its Universal Numbering System number?
          </p>
        </div>
      )}

      {/* Answer input */}
      {!state.answered && state.currentTooth && (
        <div className="flex flex-col gap-2">
          <label style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.65rem", fontFamily: "'Unbounded', sans-serif", letterSpacing: "0.06em", textTransform: "uppercase" }}>
            Enter Tooth Number (1–32)
          </label>
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="number"
              min={1}
              max={32}
              value={state.inputValue}
              onChange={(e) => setState((prev) => ({ ...prev, inputValue: e.target.value }))}
              onKeyDown={handleKeyDown}
              placeholder="e.g. 14"
              className="flex-1 rounded-lg px-3 py-2.5 text-white text-base focus:outline-none transition-colors"
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.15)",
              }}
              onFocus={(e) => { e.target.style.borderColor = "#5E69FF"; e.target.style.boxShadow = "0 0 0 2px rgba(94,105,255,0.2)"; }}
              onBlur={(e) => { e.target.style.borderColor = "rgba(255,255,255,0.15)"; e.target.style.boxShadow = "none"; }}
            />
            <button
              onClick={submitAnswer}
              disabled={!state.inputValue.trim()}
              className="px-4 py-2.5 rounded-lg font-bold text-sm transition-all"
              style={{
                fontFamily: "'Unbounded', sans-serif",
                fontSize: "0.65rem",
                letterSpacing: "0.06em",
                background: state.inputValue.trim() ? "#EA5E86" : "rgba(255,255,255,0.06)",
                color: state.inputValue.trim() ? "white" : "rgba(255,255,255,0.25)",
                border: "none",
              }}
            >
              Submit
            </button>
          </div>
          <button
            onClick={() => setState((prev) => ({ ...prev, showHint: !prev.showHint }))}
            className="text-xs transition-colors text-left"
            style={{ color: "rgba(255,255,255,0.3)", fontFamily: "'DM Sans', sans-serif" }}
          >
            {state.showHint ? "Hide hint ↑" : "Need a hint? ↓"}
          </button>
          {state.showHint && currentToothInfo && (
            <div className="rounded-lg p-3" style={{ background: "rgba(255,215,71,0.08)", border: "1px solid rgba(255,215,71,0.25)" }}>
              <p className="text-xs" style={{ color: "#FFD747" }}>
                💡 This tooth is in the <strong>{currentToothInfo.arch === "upper" ? "upper (maxillary)" : "lower (mandibular)"}</strong> arch,{" "}
                <strong>{currentToothInfo.side}</strong> side. It is a <strong>{currentToothInfo.type}</strong>.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Result feedback */}
      {state.answered && state.currentTooth && currentToothInfo && (
        <div
          className="rounded-xl p-4"
          style={{
            background: state.lastCorrect ? "rgba(71,181,168,0.12)" : "rgba(234,94,134,0.12)",
            border: `1px solid ${state.lastCorrect ? "rgba(71,181,168,0.4)" : "rgba(234,94,134,0.4)"}`,
          }}
        >
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xl">{state.lastCorrect ? "✓" : "✗"}</span>
            <p className="font-bold text-sm" style={{ color: state.lastCorrect ? "#47B5A8" : "#EA5E86", fontFamily: "'Unbounded', sans-serif" }}>
              {state.lastCorrect ? "Correct!" : `Incorrect — Tooth #${state.currentTooth}`}
            </p>
          </div>
          <p className="text-sm text-white">{currentToothInfo.name}</p>
          <p className="text-xs mt-1" style={{ color: "rgba(255,255,255,0.5)" }}>
            {currentToothInfo.arch === "upper" ? "Maxillary" : "Mandibular"} · {currentToothInfo.side} side · {currentToothInfo.type}
          </p>
        </div>
      )}

      {/* Next / Restart */}
      <div className="flex gap-2">
        {state.answered && (
          <button
            onClick={nextQuestion}
            className="flex-1 py-2.5 rounded-lg font-bold text-sm transition-all"
            style={{ fontFamily: "'Unbounded', sans-serif", fontSize: "0.65rem", letterSpacing: "0.06em", background: "#5E69FF", color: "white", border: "none" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "#4a55e8"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "#5E69FF"; }}
          >
            Next Tooth →
          </button>
        )}
        <button
          onClick={startQuiz}
          className={`py-2.5 px-4 rounded-lg text-sm transition-all ${state.answered ? "" : "flex-1"}`}
          style={{ fontFamily: "'Unbounded', sans-serif", fontSize: "0.65rem", letterSpacing: "0.06em", background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.5)", border: "1px solid rgba(255,255,255,0.1)" }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.1)"; e.currentTarget.style.color = "white"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.06)"; e.currentTarget.style.color = "rgba(255,255,255,0.5)"; }}
        >
          Restart
        </button>
      </div>

      {/* Progress bar */}
      {state.total > 0 && (
        <div>
          <div className="flex justify-between text-xs mb-1" style={{ color: "rgba(255,255,255,0.35)" }}>
            <span>Progress through {QUIZ_COUNT} teeth</span>
            <span>{state.usedTeeth.size}/{QUIZ_COUNT}</span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.08)" }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${(state.usedTeeth.size / QUIZ_COUNT) * 100}%`, background: "linear-gradient(90deg, #EA5E86, #5E69FF)" }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

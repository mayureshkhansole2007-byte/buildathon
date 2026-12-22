"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertOctagon, RotateCcw, ShieldCheck, Undo2 } from "lucide-react";
import { Background3D } from "@/components/Background3D";
import { BrandLogo } from "@/components/BrandLogo";
import { DisruptionInput } from "@/components/DisruptionInput";
import { ResolutionPanel } from "@/components/ResolutionPanel";
import { SplashScreen } from "@/components/SplashScreen";
import { StudentNotice } from "@/components/StudentNotice";
import { TimetableGrid } from "@/components/TimetableGrid";
import {
  INITIAL_TIMETABLE,
  ROOM_FREE_PERIODS,
  ROOMS,
  TEACHER_FREE_PERIODS,
  TEACHERS,
  cloneTimetable,
  formatRoom,
  formatSlot,
} from "@/lib/data";
import { findClashes, planDisruption } from "@/lib/engine";
import {
  AppSnapshot,
  DisruptionPlan,
  ParseResult,
  TimetableEntry,
  UnavailabilityRecord,
} from "@/lib/types";

const STORAGE_KEY = "classrescue_state_v1";

interface PersistedState {
  currentTimetable: TimetableEntry[];
  unavailability: UnavailabilityRecord[];
  history: AppSnapshot[];
  historyLog: string[];
  lastNotice: string;
  lastNoticeItems: { entryId: string; text: string; wordCount: number }[];
}

export default function HomePage() {
  const [hydrated, setHydrated] = useState(false);
  const [currentTimetable, setCurrentTimetable] = useState<TimetableEntry[]>(
    () => cloneTimetable(INITIAL_TIMETABLE)
  );
  const [unavailability, setUnavailability] = useState<UnavailabilityRecord[]>(
    []
  );
  const [history, setHistory] = useState<AppSnapshot[]>([]);
  const [historyLog, setHistoryLog] = useState<string[]>([]);
  const [lastNotice, setLastNotice] = useState("");
  const [lastNoticeItems, setLastNoticeItems] = useState<
    { entryId: string; text: string; wordCount: number }[]
  >([]);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [clarifyQuestion, setClarifyQuestion] = useState<string | null>(null);
  const [parserSource, setParserSource] = useState<
    "gemini" | "openai" | "regex" | null
  >(null);
  const [pendingPlan, setPendingPlan] = useState<DisruptionPlan | null>(null);
  const [pendingMessage, setPendingMessage] = useState<string>("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<PersistedState>;
        if (Array.isArray(parsed.currentTimetable)) {
          setCurrentTimetable(parsed.currentTimetable);
        }
        if (Array.isArray(parsed.unavailability)) {
          setUnavailability(parsed.unavailability);
        }
        if (Array.isArray(parsed.history)) {
          setHistory(parsed.history);
        }
        if (Array.isArray(parsed.historyLog)) {
          setHistoryLog(parsed.historyLog);
        }
        if (typeof parsed.lastNotice === "string") {
          setLastNotice(parsed.lastNotice);
        }
        if (Array.isArray(parsed.lastNoticeItems)) {
          setLastNoticeItems(parsed.lastNoticeItems);
        }
      }
    } catch {
      // Ignore corrupt localStorage and start fresh
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const payload: PersistedState = {
      currentTimetable,
      unavailability,
      history,
      historyLog,
      lastNotice,
      lastNoticeItems,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [
    hydrated,
    currentTimetable,
    unavailability,
    history,
    historyLog,
    lastNotice,
    lastNoticeItems,
  ]);

  const liveClashes = useMemo(
    () => findClashes(currentTimetable),
    [currentTimetable]
  );

  async function handleAnalyze(rawText: string) {
    const text = rawText.trim();
    if (!text) return;

    setLoading(true);
    setClarifyQuestion(null);

    try {
      const res = await fetch("/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const parsed = (await res.json()) as ParseResult;
      setParserSource(parsed.source ?? null);

      if (parsed.status === "clarify") {
        setPendingPlan(null);
        setPendingMessage("");
        setClarifyQuestion(parsed.question);
        return;
      }

      const plan = planDisruption(
        currentTimetable,
        unavailability,
        parsed.unavailable,
        INITIAL_TIMETABLE
      );
      setPendingPlan(plan);
      setPendingMessage(text);
    } catch {
      setClarifyQuestion(
        "Something went wrong while reading that message. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleApply() {
    if (!pendingPlan || pendingPlan.clashes.length > 0) return;

    const snapshot: AppSnapshot = {
      currentTimetable: cloneTimetable(currentTimetable),
      unavailability: unavailability.map((u) => ({
        ...u,
        slots: [...u.slots],
      })),
      historyLog: [...historyLog],
      lastNotice,
      lastNoticeItems: [...lastNoticeItems],
    };

    setHistory((prev) => [...prev, snapshot]);
    setCurrentTimetable(cloneTimetable(pendingPlan.proposedTimetable));
    setUnavailability(pendingPlan.updatedUnavailability);
    setHistoryLog((prev) => [...prev, pendingMessage || "Disruption applied"]);
    setLastNotice(pendingPlan.notice);
    setLastNoticeItems(pendingPlan.noticeItems);
    setPendingPlan(null);
    setPendingMessage("");
    setMessage("");
    setClarifyQuestion(null);
  }

  function handleUndo() {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setCurrentTimetable(cloneTimetable(prev.currentTimetable));
    setUnavailability(prev.unavailability);
    setHistoryLog(prev.historyLog);
    setLastNotice(prev.lastNotice);
    setLastNoticeItems(prev.lastNoticeItems);
    setPendingPlan(null);
    setClarifyQuestion(null);
  }

  function handleReset() {
    setCurrentTimetable(cloneTimetable(INITIAL_TIMETABLE));
    setUnavailability([]);
    setHistory([]);
    setHistoryLog([]);
    setLastNotice("");
    setLastNoticeItems([]);
    setPendingPlan(null);
    setPendingMessage("");
    setClarifyQuestion(null);
    setMessage("");
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }

  const displayedTimetable = pendingPlan
    ? pendingPlan.proposedTimetable
    : currentTimetable;
  const displayedUnavailability = pendingPlan
    ? pendingPlan.updatedUnavailability
    : unavailability;

  return (
    <div className="relative min-h-screen pb-14">
      <SplashScreen />
      <Background3D />

      <header className="sticky top-0 z-20 border-b border-amber-200/80 bg-[#fffdf0]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="transition-transform duration-300 hover:scale-105 hover:-rotate-3">
              <BrandLogo size={42} className="drop-shadow-sm" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#27200f] sm:text-xl">
                Class<span className="text-amber-600">Rescue</span>
              </h1>
              <p className="hidden text-xs font-medium text-[#6b5a2e] sm:block">
                AI-assisted, clash-verified timetable recovery
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {liveClashes.length === 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 shadow-sm">
                <ShieldCheck className="h-3.5 w-3.5" />0 clashes
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-200 shadow-sm">
                <AlertOctagon className="h-3.5 w-3.5" />
                {liveClashes.length} clash{liveClashes.length > 1 ? "es" : ""}
              </span>
            )}

            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#3d3219] shadow-sm transition hover:-translate-y-0.5 hover:border-amber-300 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 sm:text-sm"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Undo
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#3d3219] shadow-sm transition hover:-translate-y-0.5 hover:border-amber-300 hover:bg-amber-50 sm:text-sm"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset day
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-5xl space-y-5 px-4 pt-6 sm:px-6">
        <div className="animate-fade-up" style={{ animationDelay: "80ms" }}>
          <TimetableGrid
            timetable={displayedTimetable}
            originalTimetable={INITIAL_TIMETABLE}
            unavailability={displayedUnavailability}
            previewLabel={pendingPlan ? "Previewing proposed fix" : undefined}
          />
        </div>

        <div className="animate-fade-up" style={{ animationDelay: "160ms" }}>
          <DisruptionInput
            message={message}
            onChange={setMessage}
            onSubmit={handleAnalyze}
            loading={loading}
            clarifyQuestion={clarifyQuestion}
            parserSource={parserSource}
          />
        </div>

        {pendingPlan && (
          <div className="animate-fade-up">
            <ResolutionPanel
              plan={pendingPlan}
              onApply={handleApply}
              onDismiss={() => setPendingPlan(null)}
            />
          </div>
        )}

        <div className="animate-fade-up" style={{ animationDelay: "220ms" }}>
          <StudentNotice notice={lastNotice} noticeItems={lastNoticeItems} />
        </div>

        {/* Reference availability card for coordinator & demo transparency */}
        <section
          className="animate-fade-up rounded-2xl border border-amber-200/80 bg-white/90 p-5 shadow-[0_8px_30px_rgba(146,110,20,0.06)] backdrop-blur-sm"
          style={{ animationDelay: "280ms" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#27200f]">
              Listed Free Periods (Only Allowed Extra Availability)
            </h2>
            {historyLog.length > 0 && (
              <span className="rounded-full bg-amber-100/80 px-2.5 py-0.5 text-xs font-medium text-[#6b5a2e]">
                Applied today: {historyLog.length}
              </span>
            )}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[#8c773d]">
                Faculty
              </p>
              <div className="flex flex-wrap gap-2">
                {TEACHERS.filter((t) => TEACHER_FREE_PERIODS[t].length > 0).map(
                  (t) => (
                    <span
                      key={t}
                      className="rounded-lg bg-[#fffbeb] px-2.5 py-1 text-xs text-[#4a3c1b] ring-1 ring-inset ring-amber-200/80"
                    >
                      <span className="font-semibold text-[#27200f]">{t}:</span>{" "}
                      {TEACHER_FREE_PERIODS[t]
                        .map((s) => formatSlot(s))
                        .join(", ")}
                    </span>
                  )
                )}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[#8c773d]">
                Rooms &amp; Labs
              </p>
              <div className="flex flex-wrap gap-2">
                {ROOMS.filter((r) => ROOM_FREE_PERIODS[r].length > 0).map(
                  (r) => (
                    <span
                      key={r}
                      className="rounded-lg bg-[#fffbeb] px-2.5 py-1 text-xs text-[#4a3c1b] ring-1 ring-inset ring-amber-200/80"
                    >
                      <span className="font-semibold text-[#27200f]">
                        {formatRoom(r)}:
                      </span>{" "}
                      {ROOM_FREE_PERIODS[r]
                        .map((s) => formatSlot(s))
                        .join(", ")}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

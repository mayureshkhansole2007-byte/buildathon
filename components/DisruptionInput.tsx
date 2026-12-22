"use client";

import { HelpCircle, Loader2, Send } from "lucide-react";
import { EXAMPLE_MESSAGES } from "@/lib/data";

interface DisruptionInputProps {
  message: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  loading: boolean;
  clarifyQuestion: string | null;
  parserSource: "gemini" | "openai" | "regex" | null;
}

export function DisruptionInput({
  message,
  onChange,
  onSubmit,
  loading,
  clarifyQuestion,
  parserSource,
}: DisruptionInputProps) {
  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!loading) {
      onSubmit(message);
    }
  }

  return (
    <section className="rounded-2xl border border-amber-200/80 bg-white/92 p-5 shadow-[0_10px_34px_rgba(146,110,20,0.07)] backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[#27200f] sm:text-lg">
            What went wrong today?
          </h2>
          <p className="text-xs text-[#6b5a2e] sm:text-sm">
            Type in plain language. The engine checks clashes itself and never
            guesses if a message is unclear.
          </p>
        </div>
        {parserSource && (
          <span className="inline-flex items-center rounded-full bg-amber-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#5b4b22] ring-1 ring-inset ring-amber-200">
            Parser:{" "}
            {parserSource === "gemini"
              ? "Gemini AI"
              : parserSource === "openai"
                ? "OpenAI"
                : "Rule-based fallback"}
          </span>
        )}
      </div>

      <form onSubmit={handleFormSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={message}
          onChange={(e) => onChange(e.target.value)}
          placeholder='e.g. "Patil sir is on leave after 11" or "Lab 2 PCs are down today"'
          aria-label="Describe the timetable disruption"
          className="flex-1 rounded-xl border border-amber-300/80 bg-[#fffef5] px-4 py-3 text-sm text-[#27200f] placeholder:text-[#a28e54] focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/30 sm:text-base"
        />
        <button
          type="submit"
          disabled={loading || !message.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-amber-500 to-amber-600 px-5 py-3 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(217,119,6,0.28)] transition hover:-translate-y-0.5 hover:from-amber-600 hover:to-amber-700 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 sm:text-base"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Checking…
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              Analyze
            </>
          )}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-[#8c773d]">Try:</span>
        {EXAMPLE_MESSAGES.map((chip) => (
          <button
            key={chip.text}
            type="button"
            disabled={loading}
            onClick={() => {
              onChange(chip.text);
              onSubmit(chip.text);
            }}
            className="rounded-full border border-amber-200 bg-[#fffbeb] px-3 py-1 text-xs font-medium text-[#4a3c1b] transition hover:-translate-y-0.5 hover:border-amber-400 hover:bg-amber-100/80 hover:text-[#27200f] active:translate-y-0 disabled:opacity-50"
          >
            {chip.label}
          </button>
        ))}
      </div>

      {clarifyQuestion && (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-950">
          <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">Clarification needed — no changes made</p>
            <p className="mt-0.5 text-amber-900">{clarifyQuestion}</p>
          </div>
        </div>
      )}
    </section>
  );
}

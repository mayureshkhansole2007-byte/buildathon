"use client";

import { useEffect, useState } from "react";
import { BrandLogo } from "./BrandLogo";

interface SplashScreenProps {
  onDone?: () => void;
}

export function SplashScreen({ onDone }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, 1700);
    const hideTimer = window.setTimeout(() => {
      setVisible(false);
      onDone?.();
    }, 2250);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(hideTimer);
    };
  }, [onDone]);

  if (!visible) return null;

  function handleSkip() {
    setExiting(true);
    window.setTimeout(() => {
      setVisible(false);
      onDone?.();
    }, 350);
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#fefbe8] transition-all duration-500 ${
        exiting ? "pointer-events-none scale-105 opacity-0" : "opacity-100"
      }`}
      role="status"
      aria-label="Loading ClassRescue"
    >
      {/* Warm sunlit radial glows */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-amber-200/45 blur-3xl animate-pulse-soft" />
      <div className="pointer-events-none absolute -right-24 -bottom-24 h-96 w-96 rounded-full bg-yellow-200/55 blur-3xl animate-pulse-soft" />

      {/* Rotating 3D rings behind logo */}
      <div className="relative flex items-center justify-center [perspective:900px]">
        <div className="pointer-events-none absolute h-44 w-44 rounded-full border-2 border-amber-400/40 animate-orbit-slow" />
        <div className="pointer-events-none absolute h-56 w-56 rounded-full border border-dashed border-amber-500/35 animate-orbit-reverse" />

        <div className="animate-splash-logo relative drop-shadow-[0_18px_35px_rgba(184,115,6,0.28)]">
          <BrandLogo size={92} />
        </div>
      </div>

      {/* Wordmark & tagline */}
      <div className="mt-7 text-center animate-fade-up">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#27200f] sm:text-4xl">
          Class<span className="text-amber-600">Rescue</span>
        </h1>
        <p className="mt-2 text-sm font-medium text-[#6b5a2e] sm:text-base">
          Smart, clash-free timetable recovery
        </p>
      </div>

      {/* Sleek progress bar */}
      <div className="mt-7 h-1.5 w-48 overflow-hidden rounded-full bg-amber-200/70">
        <div className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-500 animate-splash-progress" />
      </div>

      <button
        type="button"
        onClick={handleSkip}
        className="mt-6 rounded-full border border-amber-300/80 bg-white/70 px-4 py-1.5 text-xs font-semibold text-[#5b4b22] backdrop-blur transition hover:bg-white"
      >
        Skip
      </button>
    </div>
  );
}

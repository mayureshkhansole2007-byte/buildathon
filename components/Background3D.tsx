"use client";

import { useEffect, useState } from "react";

/**
 * Pure-CSS 3D interactive background element:
 * - Translucent golden frosted 3D cube (top-right) representing schedule slots
 * - Floating tilted timetable glass slab (bottom-left)
 * - Orbiting ring & soft ambient sunlit yellow glows
 * - Subtle mouse parallax tilt (zero WebGL overhead, pointer-events-none)
 */
export function Background3D() {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    function handleMove(e: MouseEvent) {
      const nx = (e.clientX / window.innerWidth - 0.5) * 14;
      const ny = (e.clientY / window.innerHeight - 0.5) * -14;
      setTilt({ x: nx, y: ny });
    }
    window.addEventListener("mousemove", handleMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMove);
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-gradient-to-br from-[#fefce8] via-[#fffdf2] to-[#fef08a]/35"
      aria-hidden="true"
    >
      {/* Subtle warm dot-grid texture */}
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(rgba(180, 125, 10, 0.28) 1.15px, transparent 1.15px)",
          backgroundSize: "26px 26px",
        }}
      />

      {/* Ambient sunlit orbs */}
      <div className="absolute -top-32 left-1/4 h-[420px] w-[420px] rounded-full bg-yellow-300/35 blur-3xl animate-pulse-soft" />
      <div className="absolute bottom-[-120px] right-[-80px] h-[380px] w-[380px] rounded-full bg-amber-300/35 blur-3xl animate-pulse-soft" />

      {/* Top-right 3D Rotating Isometric Schedule Cube (framed in right gutter) */}
      <div
        className="absolute top-24 right-2 hidden sm:block lg:right-5 xl:right-10"
        style={{
          perspective: "1100px",
          transform: `translate3d(${tilt.x * 0.9}px, ${-tilt.y * 0.9}px, 0)`,
          transition: "transform 280ms ease-out",
        }}
      >
        <div className="relative h-28 w-28 [transform-style:preserve-3d] animate-cube-3d">
          {/* Front */}
          <div className="cr-cube-face [transform:translateZ(56px)]">
            <div className="grid h-full w-full grid-cols-2 gap-1.5 p-2.5">
              <span className="rounded bg-amber-500/35" />
              <span className="rounded bg-yellow-400/45" />
              <span className="rounded bg-amber-400/30" />
              <span className="rounded bg-emerald-500/35" />
            </div>
          </div>
          {/* Back */}
          <div className="cr-cube-face [transform:rotateY(180deg)_translateZ(56px)]">
            <div className="grid h-full w-full grid-cols-2 gap-1.5 p-2.5">
              <span className="rounded bg-yellow-400/40" />
              <span className="rounded bg-amber-500/30" />
              <span className="rounded bg-emerald-500/30" />
              <span className="rounded bg-amber-400/35" />
            </div>
          </div>
          {/* Right */}
          <div className="cr-cube-face [transform:rotateY(90deg)_translateZ(56px)]" />
          {/* Left */}
          <div className="cr-cube-face [transform:rotateY(-90deg)_translateZ(56px)]" />
          {/* Top */}
          <div className="cr-cube-face [transform:rotateX(90deg)_translateZ(56px)]" />
          {/* Bottom */}
          <div className="cr-cube-face [transform:rotateX(-90deg)_translateZ(56px)]" />
        </div>

        {/* Orbiting golden ring around cube */}
        <div className="absolute -inset-6 rounded-full border-2 border-amber-500/45 animate-orbit-slow" />
      </div>

      {/* Mid-left Floating 3D Golden Tile */}
      <div
        className="absolute top-36 left-4 hidden sm:block xl:left-10"
        style={{
          perspective: "800px",
          transform: `translate3d(${tilt.x * 1.1}px, ${tilt.y * 1.1}px, 0)`,
          transition: "transform 240ms ease-out",
        }}
      >
        <div className="h-14 w-14 rounded-2xl border-2 border-amber-500/45 bg-gradient-to-br from-yellow-300/65 via-amber-300/45 to-amber-500/30 shadow-[0_12px_28px_rgba(180,125,10,0.2)] animate-spin-tilt" />
      </div>

      {/* Bottom-left Floating 3D Stacked Timetable Glass Cards */}
      <div
        className="absolute bottom-14 left-1 hidden md:block xl:left-6"
        style={{
          perspective: "1000px",
          transform: `translate3d(${-tilt.x * 0.7}px, ${tilt.y * 0.7}px, 0)`,
          transition: "transform 320ms ease-out",
        }}
      >
        <div className="relative h-32 w-36 [transform-style:preserve-3d] animate-float-3d">
          <div className="absolute inset-0 rounded-2xl border border-amber-500/45 bg-amber-200/40 shadow-lg backdrop-blur-[2px] [transform:rotateX(52deg)_rotateZ(-24deg)_translateZ(-16px)]" />
          <div className="absolute inset-0 rounded-2xl border-2 border-amber-500/50 bg-yellow-200/50 shadow-xl backdrop-blur-[2px] [transform:rotateX(52deg)_rotateZ(-24deg)_translateZ(10px)]">
            <div className="grid h-full grid-cols-2 gap-1.5 p-3">
              <div className="rounded-md bg-amber-500/35" />
              <div className="rounded-md bg-emerald-500/30" />
              <div className="rounded-md bg-yellow-400/50" />
              <div className="rounded-md bg-amber-400/40" />
            </div>
          </div>
          <div className="absolute inset-x-3 top-5 h-9 rounded-xl border border-white/80 bg-white/55 shadow-md [transform:rotateX(52deg)_rotateZ(-24deg)_translateZ(32px)]" />
        </div>
      </div>

      {/* Bottom-right Floating 3D Accent Ring + Cubelet */}
      <div
        className="absolute right-4 bottom-20 hidden lg:block xl:right-10"
        style={{
          perspective: "900px",
          transform: `translate3d(${tilt.x * 0.8}px, ${-tilt.y * 0.8}px, 0)`,
          transition: "transform 280ms ease-out",
        }}
      >
        <div className="relative flex h-20 w-20 items-center justify-center">
          <div className="absolute inset-0 rounded-full border-2 border-dashed border-amber-500/45 animate-orbit-reverse" />
          <div className="h-9 w-9 rounded-xl border-2 border-emerald-500/45 bg-gradient-to-br from-emerald-200/60 to-amber-200/50 shadow-md animate-spin-tilt" />
        </div>
      </div>
    </div>
  );
}

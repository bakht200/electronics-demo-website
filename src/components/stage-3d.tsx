"use client";

import { Rotate3d } from "lucide-react";
import { useState } from "react";

/**
 * Interactive 3D showcase stage on a clean white background.
 * Tilts smoothly in 3D as the pointer moves, and gently orbits when idle.
 */
export function Stage3D({
  children,
  badge,
  className = "",
  interactive = true,
  showHint = false,
}: {
  children: React.ReactNode;
  badge?: React.ReactNode;
  className?: string;
  interactive?: boolean;
  showHint?: boolean;
}) {
  const [tilt, setTilt] = useState<{ rx: number; ry: number } | null>(null);
  const [autoSpin, setAutoSpin] = useState(true);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ rx: -y * 18, ry: x * 24 });
  };

  return (
    <div
      onPointerMove={onMove}
      onPointerLeave={() => setTilt(null)}
      className={`stage-3d relative select-none ${className}`}
    >
      <div
        className={`relative flex h-full w-full items-center justify-center transition-transform duration-300 ease-out [transform-style:preserve-3d] ${!tilt && autoSpin ? "float-3d" : ""}`}
        style={tilt ? { transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)` } : undefined}
      >
        <div className="pedestal-3d pointer-events-none absolute bottom-4 h-7 w-44 rounded-full bg-ink/10 blur-md" aria-hidden />
        <div className="relative flex h-full w-full items-end justify-center [transform:translateZ(20px)]">
          {children}
        </div>
        {badge && (
          <div className="pointer-events-none absolute inset-0 [transform:translateZ(56px)]">
            {badge}
          </div>
        )}
      </div>
      {showHint && (
        <div className="absolute right-3 bottom-3 flex items-center gap-2">
          <span className="hidden rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium text-mute shadow-xs ring-1 ring-line sm:inline">
            Move cursor to tilt in 3D
          </span>
          <button
            type="button"
            onClick={() => setAutoSpin((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink shadow-xs ring-1 ring-line hover:bg-mint"
          >
            <Rotate3d className="size-3.5 text-teal" />
            {autoSpin ? "3D Motion: On" : "3D Motion: Off"}
          </button>
        </div>
      )}
    </div>
  );
}

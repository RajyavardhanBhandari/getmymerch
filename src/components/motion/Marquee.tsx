"use client";

import { Pause, Play } from "lucide-react";
import { useState, type ReactNode } from "react";

/**
 * Rows that drift sideways and speed up with the scroll. Each row is drawn twice so it can
 * loop; the copy is hidden from screen readers and the keyboard. Anything that moves for
 * more than five seconds needs a way to stop it, hence the button.
 */
export function Marquee({ rows, seconds = 60, name, className = "" }: { rows: ReactNode[]; seconds?: number; name: string; className?: string }) {
  const [paused, setPaused] = useState(false);
  return (
    <div className={`marquee relative ${paused ? "is-paused" : ""} ${className}`}>
      {rows.map((row, i) => (
        <div key={i} data-near className="marquee-window">
          <div data-marquee="off" className="marquee-track" style={{ animationDuration: `${seconds + i * 9}s`, animationDirection: i % 2 ? "reverse" : "normal" }}>
            <ul className="marquee-set">{row}</ul>
            <ul className="marquee-set" aria-hidden inert>{row}</ul>
          </div>
        </div>
      ))}
      <div className="wrap mt-4 flex justify-end motion-reduce:hidden">
        <button type="button" onClick={() => setPaused(!paused)} className="inline-flex min-h-11 items-center gap-2 rounded-control px-2 font-medium hover:underline hover:underline-offset-4">
          {paused ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}
          {paused ? "Play" : "Pause"}<span className="sr-only"> {name}</span>
        </button>
      </div>
    </div>
  );
}

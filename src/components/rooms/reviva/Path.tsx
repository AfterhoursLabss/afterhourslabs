"use client";

import { m } from "framer-motion";
import { useState } from "react";

const STEPS = [
  { x: 12, y: 82, name: "Loose lines" },
  { x: 40, y: 88, name: "Circles and boxes" },
  { x: 74, y: 74, name: "The cup on your desk" },
  { x: 56, y: 50, name: "Light and shadow" },
  { x: 24, y: 38, name: "Your own hand" },
  { x: 46, y: 14, name: "The street outside" },
];
// The stretch of path that leads to each step after the first.
const LINES = ["M12 82C20 92 30 92 40 88", "M40 88C50 84 72 90 74 74", "M74 74C76 58 66 54 56 50", "M56 50C46 46 24 54 24 38", "M24 38C24 22 34 16 46 14"];

export function Path() {
  const [done, setDone] = useState(2);
  const over = done === STEPS.length;
  const next = STEPS[done];
  return (
    <div className="path">
      <p className="path-title">
        <b>Learn to sketch</b>
        <span>
          {done} of {STEPS.length} steps
        </span>
      </p>
      <div className="trail">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {LINES.map((d) => (
            <path key={d} d={d} stroke="#ecdcb8" />
          ))}
          {LINES.map((d, i) => (
            <path key={d} d={d} stroke="#ffb51f" style={{ opacity: i + 1 < done ? 1 : 0 }} />
          ))}
        </svg>
        {STEPS.map((s, i) => (
          <button
            key={s.name}
            style={{ left: `${s.x}%`, top: `${s.y}%` }}
            data-state={i < done ? "done" : i === done ? "next" : "later"}
            disabled={i !== done}
            onClick={() => setDone(done + 1)}
            aria-label={`Step ${i + 1}, ${s.name}${i < done ? ", done" : ""}`}
          >
            {i < done ? "✓" : i + 1}
          </button>
        ))}
        {over ? (
          <m.svg className="cup" viewBox="0 0 60 50" aria-hidden>
            <m.path
              d="M10 12h30l-3 28q-12 5-24 0zM39 18q14-2 12 8t-14 8M10 12q15 6 30 0M20 7q-3-3 0-6M29 7q-3-3 0-6"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.6, delay: 0.5 }}
            />
          </m.svg>
        ) : null}
      </div>
      <p className="path-next" aria-live="polite">
        {over ? (
          <>
            <span>Look, you can draw a cup.</span>
            <button className="ink-button" onClick={() => setDone(0)}>
              Start again
            </button>
          </>
        ) : (
          <>
            <span>
              <b>{next.name}</b> 10 minutes
            </span>
            <button className="ink-button" onClick={() => setDone(done + 1)}>
              Finish step
            </button>
          </>
        )}
      </p>
    </div>
  );
}

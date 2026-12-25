"use client";

import { AnimatePresence, m } from "framer-motion";
import { useRef, useState, type MouseEvent } from "react";
import { QUESTS, StampArt } from "./art";

const MOST = 9;

type Mark = { id: number; x: number; y: number; r: number; quest: number };
const FIRST: Mark[] = [
  { id: 0, x: 27, y: 30, r: -9, quest: 4 },
  { id: 1, x: 70, y: 66, r: 7, quest: 0 },
];

export function Passport() {
  const [marks, setMarks] = useState(FIRST);
  const count = useRef(FIRST.length);
  const latest = QUESTS[marks[marks.length - 1].quest];

  function stamp(e: MouseEvent<HTMLButtonElement>) {
    const b = e.currentTarget.getBoundingClientRect();
    const n = count.current++;
    // A key press has no position, so put the stamp somewhere sensible.
    const keyed = e.detail === 0;
    const x = keyed ? 18 + ((n * 37) % 64) : ((e.clientX - b.left) / b.width) * 100;
    const y = keyed ? 20 + ((n * 29) % 60) : ((e.clientY - b.top) / b.height) * 100;
    setMarks((all) => [...all, { id: n, x, y, r: ((n * 47) % 34) - 17, quest: (n * 2 + 2) % QUESTS.length }].slice(-MOST));
  }

  return (
    <div className="stamping">
      <button className="passport" onClick={stamp} aria-label="Stamp the passport">
        <AnimatePresence>
          {marks.map((k) => (
            <m.svg
              key={k.id}
              viewBox="10 9 44 46"
              aria-hidden
              style={{ left: `${k.x}%`, top: `${k.y}%`, x: "-50%", y: "-50%" }}
              initial={k.id < FIRST.length ? false : { scale: 2.1, opacity: 0, rotate: k.r + 14 }}
              animate={{ scale: 1, opacity: 1, rotate: k.r }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 620, damping: 26 }}
            >
              <StampArt quest={k.quest} />
            </m.svg>
          ))}
        </AnimatePresence>
      </button>
      <p className="hint" aria-live="polite">
        {latest.name}. Tap to stamp another.
      </p>
    </div>
  );
}

"use client";

import { AnimatePresence, m } from "framer-motion";
import { useRef, useState, type MouseEvent } from "react";
import { RoomShell } from "./RoomShell";

/** The outline of Reviva's own stamp mark. */
const EDGE =
  "M13 12L14.75 12A3 3 0 0 0 20.75 12L24.25 12A3 3 0 0 0 30.25 12L33.75 12A3 3 0 0 0 39.75 12L43.25 12A3 3 0 0 0 49.25 12L51 12L51 14A3 3 0 0 0 51 20L51 24A3 3 0 0 0 51 30L51 34A3 3 0 0 0 51 40L51 44A3 3 0 0 0 51 50L51 52L49.25 52A3 3 0 0 0 43.25 52L39.75 52A3 3 0 0 0 33.75 52L30.25 52A3 3 0 0 0 24.25 52L20.75 52A3 3 0 0 0 14.75 52L13 52L13 50A3 3 0 0 0 13 44L13 40A3 3 0 0 0 13 34L13 30A3 3 0 0 0 13 24L13 20A3 3 0 0 0 13 14Z";

const QUESTS = [
  { name: "Learn to swim", bg: "#bfe3f5", art: "M20 28q4-4 8 0t8 0 8 0M20 36q4-4 8 0t8 0 8 0" },
  { name: "Run your first 5K", bg: "#cfeec0", art: "M25 43V21h16l-4 5.500 4 5.500H25" },
  { name: "Sketch every day for a week", bg: "#d9cbff", art: "M22 41l2-7.500 13-13 5.500 5.500-13 13zM34 23.500l5.500 5.500" },
  { name: "Finally try pottery", bg: "#ffc9b3", art: "M27 21h10M28 21q1 4-3 8-4 8 3 13h8q7-5 3-13-4-4-3-8" },
  { name: "Catch a sunrise ride", bg: "#ffe58f", art: "M23 37a9 9 0 0 1 18 0M19 42h26M32 20v4M21.500 24l2.500 3M42.500 24l-2.500 3" },
];
const MOST = 9;

type Mark = { id: number; x: number; y: number; r: number; quest: number };
const FIRST: Mark[] = [
  { id: 0, x: 27, y: 30, r: -9, quest: 4 },
  { id: 1, x: 70, y: 66, r: 7, quest: 0 },
];

export function RevivaRoom() {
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
    <RoomShell app="reviva">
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
                <path d={EDGE} fill="#fff" />
                <rect x="17" y="16" width="30" height="32" rx="1" fill={QUESTS[k.quest].bg} />
                <path d={QUESTS[k.quest].art} fill="none" stroke="#141217" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              </m.svg>
            ))}
          </AnimatePresence>
        </button>
        <p className="hint" aria-live="polite">
          {latest.name}. Tap the page for another.
        </p>
      </div>
    </RoomShell>
  );
}

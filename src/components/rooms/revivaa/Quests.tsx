"use client";

import { AnimatePresence, m } from "framer-motion";
import { useState } from "react";
import { QUESTS, StampArt } from "./art";

export function Quests() {
  const [at, setAt] = useState(3);
  const [done, setDone] = useState<number[]>([]);
  const isDone = done.includes(at);

  return (
    <div className="quests">
      <div className="quest" aria-live="polite">
        <p className="small">Today’s quest</p>
        <p className="quest-name">{QUESTS[at].today}</p>
        <div className="quest-art" style={{ background: QUESTS[at].bg }}>
          <AnimatePresence mode="wait" initial={false}>
            <m.svg
              key={`${at}${isDone}`}
              viewBox={isDone ? "10 9 44 46" : "17 16 30 32"}
              aria-hidden
              initial={isDone ? { scale: 1.9, opacity: 0, rotate: 12 } : { y: 24, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1, rotate: isDone ? -7 : 0 }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              transition={{ type: "spring", stiffness: 480, damping: 26 }}
            >
              <StampArt quest={at} bare={!isDone} />
            </m.svg>
          </AnimatePresence>
        </div>
        <button className="ink-button" onClick={() => setDone(isDone ? done.filter((d) => d !== at) : [...done, at])}>
          {isDone ? "Done. Stamp earned" : "I did it"}
        </button>
      </div>
      <div className="chips" role="group" aria-label="Pick an activity">
        {QUESTS.map((q, i) => (
          <button key={q.tag} aria-pressed={i === at} onClick={() => setAt(i)}>
            {q.tag}
          </button>
        ))}
      </div>
    </div>
  );
}

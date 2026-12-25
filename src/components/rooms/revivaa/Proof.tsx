"use client";

import { AnimatePresence, m } from "framer-motion";
import { useState } from "react";
import { Face, Fist } from "./art";

const pop = { type: "spring", stiffness: 520, damping: 15 } as const;

/** A post from the feed. As in the app, tap the fist or double tap the photo to give Respect. */
export function Proof() {
  const [respected, setRespected] = useState(false);
  const [burst, setBurst] = useState(0);

  function give() {
    setRespected(true);
    setBurst(burst + 1);
  }

  return (
    <article className="post">
      <header>
        <Face skin="#d79a6c" hair="#141217" />
        <p>
          <b>Meera</b> finished a quest
          <span>Catch a sunrise ride</span>
        </p>
      </header>
      <div className="photo" onDoubleClick={give}>
        <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Drawing of a bicycle by the sea at sunrise">
          <path fill="#ffcf9e" d="M0 0h400v250H0z" />
          <path fill="#ffb98f" d="M0 88h400v80H0z" />
          <circle cx="262" cy="150" r="58" fill="#fff0c2" />
          <path fill="#5b8fb0" d="M0 150h400v100H0z" />
          <path stroke="#fff0c2" strokeWidth="5" strokeLinecap="round" d="M226 164h74M238 178h48M248 192h28" />
          <path fill="#2f3047" d="M0 206h400v44H0z" />
          <g fill="none" stroke="#141217" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="92" cy="190" r="29" />
            <circle cx="180" cy="190" r="29" />
            <path d="M92 190l24-44h48l-32 44zM132 190l-20-52M102 138h20M180 190l-20-60h16" />
          </g>
        </svg>
        <AnimatePresence>
          {burst > 0 && respected ? (
            <m.div
              key={burst}
              className="big-fist"
              aria-hidden
              initial={{ scale: 0.3, opacity: 0, rotate: -14 }}
              animate={{ scale: [0.3, 1.15, 1, 1, 1.1], opacity: [0, 1, 1, 1, 0], rotate: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.05, times: [0, 0.2, 0.32, 0.75, 1] }}
            >
              <Fist filled />
            </m.div>
          ) : null}
        </AnimatePresence>
      </div>
      <footer>
        <button
          className="respect"
          aria-pressed={respected}
          aria-label={respected ? "Remove Respect" : "Give Respect"}
          onClick={() => (respected ? setRespected(false) : give())}
        >
          <m.span key={String(respected)} initial={{ scale: respected ? 0.4 : 0.85 }} animate={{ scale: 1 }} transition={pop}>
            <Fist filled={respected} />
          </m.span>
          {respected ? 12 : 11}
        </button>
        <p aria-live="polite">
          {respected ? (
            <>
              Respect from <b>you</b> and 11 others
            </>
          ) : (
            <>
              Respect from <b>Dev</b> and 10 others
            </>
          )}
          <span>{respected ? "Meera will know it was you." : "Tap the fist, or double tap the photo."}</span>
        </p>
      </footer>
    </article>
  );
}

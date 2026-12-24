"use client";

import { AnimatePresence, m } from "framer-motion";
import { useState } from "react";
import { Face } from "./art";

const REPLIES = [
  { who: "Dev", says: "That sky! Worth the 5 am alarm.", skin: "#c98f62", hair: "#2b1d1a" },
  { who: "Nila", says: "Taking me next time, right?", skin: "#e3ad80", hair: "#5a2f22" },
  { who: "Sam", says: "Okay, now I have to do mine.", skin: "#f0c7a0", hair: "#141217" },
];

export function Proof() {
  const [cheers, setCheers] = useState(0);
  const reply = REPLIES[Math.max(0, cheers - 1) % REPLIES.length];

  return (
    <article className="post">
      <header>
        <Face skin="#d79a6c" hair="#141217" />
        <p>
          <b>Meera</b> finished a quest
          <span>Catch a sunrise ride</span>
        </p>
      </header>
      <div className="photo">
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
          {cheers > 0 ? (
            <m.div key={cheers} className="burst" aria-hidden initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.5, delay: 0.55 }}>
              {[...Array(7)].map((_, i) => (
                <m.i
                  key={i}
                  initial={{ x: 0, y: 0, scale: 0.3 }}
                  animate={{ x: (i - 3) * 30, y: -70 - ((i * 53) % 90), scale: 1 }}
                  transition={{ duration: 0.95, ease: [0.1, 0.7, 0.3, 1] }}
                />
              ))}
            </m.div>
          ) : null}
        </AnimatePresence>
      </div>
      <footer>
        <button className="ink-button" onClick={() => setCheers(cheers + 1)}>
          Cheer {cheers > 0 ? 11 + cheers : 11}
        </button>
        <p aria-live="polite">
          {cheers > 0 ? (
            <m.span key={cheers} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Face skin={reply.skin} hair={reply.hair} />
              <span>
                <b>{reply.who}</b> {reply.says}
              </span>
            </m.span>
          ) : (
            "Go on, cheer for Meera."
          )}
        </p>
      </footer>
    </article>
  );
}

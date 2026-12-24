"use client";

import { m } from "framer-motion";
import { useState } from "react";
import { Face } from "./art";

const PEOPLE = [
  { x: 50, y: 13, skin: "#e3ad80", hair: "#5a2f22" },
  { x: 85, y: 38, skin: "#c98f62", hair: "#141217" },
  { x: 72, y: 80, skin: "#f0c7a0", hair: "#8a4b2a" },
  { x: 15, y: 38, skin: "#a86f48", hair: "#141217" },
];

export function Meetup() {
  const [going, setGoing] = useState(false);
  return (
    <div className="meetup">
      <div className="table">
        <svg className="cloth" viewBox="0 0 200 200" aria-hidden>
          <circle cx="100" cy="100" r="62" fill="#bfe3f5" />
          <path d="M62 84q13-13 25 0t25 0 25 0M62 104q13-13 25 0t25 0 25 0M62 124q13-13 25 0t25 0 25 0" fill="none" stroke="#141217" strokeWidth="5" strokeLinecap="round" />
        </svg>
        {PEOPLE.map((p, i) => (
          <m.span
            key={p.x + p.y}
            className="seat"
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
            animate={{ y: going ? [0, -16, 0] : 0 }}
            transition={{ duration: 0.45, delay: 0.12 + i * 0.07 }}
          >
            <Face skin={p.skin} hair={p.hair} />
          </m.span>
        ))}
        <button className="seat empty" style={{ left: "28%", top: "80%" }} onClick={() => setGoing(!going)} aria-label={going ? "Leave the meetup" : "Take the empty spot"}>
          {going ? (
            <m.span initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 420, damping: 16 }}>
              <Face skin="#ffd27a" hair="#141217" />
            </m.span>
          ) : (
            "You?"
          )}
        </button>
      </div>
      <div className="meetup-info">
        <p aria-live="polite">
          <b>Sunday morning swim</b>
          <span>{going ? "You’re in. See you at 7 am." : "7 am, one spot left"}</span>
        </p>
        <button className="ink-button" onClick={() => setGoing(!going)}>
          {going ? "Can’t make it" : "I’m in"}
        </button>
      </div>
    </div>
  );
}

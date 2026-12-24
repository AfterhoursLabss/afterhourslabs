"use client";

import { m } from "framer-motion";
import { useState } from "react";

const KINDS = ["Food", "Groceries", "Travel", "Bills"];
const spring = { type: "spring", stiffness: 320, damping: 28 } as const;

export function Learning() {
  const [kind, setKind] = useState<string | null>(null);
  return (
    <div className="savvo learning">
      <div className="ask">
        <p className="small">New payment</p>
        <p className="ask-name">
          <span>Lakshmi Stores</span>
          <span>₹240</span>
        </p>
        <p>What was this for?</p>
        <div className="chips" role="group" aria-label="Pick a category">
          {KINDS.map((k) => (
            <button key={k} aria-pressed={k === kind} onClick={() => setKind(k)}>
              {k}
            </button>
          ))}
        </div>
      </div>
      <div className="ledger later" aria-live="polite">
        <p className="small">Next time</p>
        {kind ? (
          <ul key={kind}>
            {[
              { day: "Thursday", amount: 85 },
              { day: "Saturday", amount: 410 },
            ].map((x, i) => (
              <li key={x.day}>
                <m.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ ...spring, delay: 0.25 + i * 0.35 }}>
                  <span>Lakshmi Stores</span>
                  <i>{kind}</i>
                  <span>₹{x.amount}</span>
                </m.div>
              </li>
            ))}
          </ul>
        ) : (
          <ul>
            <li />
            <li />
          </ul>
        )}
        <p>{kind ? "Filed for you. No taps." : "Pick one and watch."}</p>
      </div>
    </div>
  );
}

"use client";

import { m } from "framer-motion";
import { useState } from "react";

// A made-up month.
const MONTHS = [
  { name: "October", spent: { Food: 6200, Travel: 2100, Bills: 4300, Shopping: 3900, Fun: 1500 } },
  { name: "November", spent: { Food: 5400, Travel: 3600, Bills: 4100, Shopping: 7200, Fun: 2300 } },
  { name: "December", spent: { Food: 4800, Travel: 1700, Bills: 4200, Shopping: 2600, Fun: 3100 } },
];
const MOST = 7200;

export function Month() {
  const [at, setAt] = useState(2);
  const month = MONTHS[at];
  const rows = Object.entries(month.spent);
  const total = rows.reduce((n, [, v]) => n + v, 0);
  return (
    <div className="savvo month">
      <div className="chips" role="group" aria-label="Pick a month">
        {MONTHS.map((x, i) => (
          <button key={x.name} aria-pressed={i === at} onClick={() => setAt(i)}>
            {x.name}
          </button>
        ))}
      </div>
      <div className="ledger" aria-live="polite">
        <p className="spent">
          <span>Spent in {month.name}</span>
          <strong>₹{total.toLocaleString("en-IN")}</strong>
        </p>
        <ul>
          {rows.map(([name, v]) => (
            <li key={name}>
              <span>{name}</span>
              <span className="bar">
                <m.i initial={false} animate={{ scaleX: v / MOST }} transition={{ type: "spring", stiffness: 170, damping: 24 }} />
              </span>
              <span>₹{v.toLocaleString("en-IN")}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

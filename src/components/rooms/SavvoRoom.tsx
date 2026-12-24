"use client";

import { AnimatePresence, m } from "framer-motion";
import { useState } from "react";
import { RoomShell } from "./RoomShell";

// Made up, in the style of real bank messages.
const MESSAGES = [
  { sms: "Rs.180.00 debited by UPI to Corner Tea Stall", name: "Tea stall", kind: "Food", amount: 180 },
  { sms: "Rs.42.00 paid from a/c XX1234 to Auto", name: "Auto ride", kind: "Travel", amount: 42 },
  { sms: "Rs.649.00 spent on card XX5678 at City Cinema", name: "Cinema", kind: "Fun", amount: 649 },
  { sms: "Rs.299.00 debited for mobile recharge", name: "Recharge", kind: "Bills", amount: 299 },
];
const spring = { type: "spring", stiffness: 320, damping: 30 } as const;

export function SavvoRoom() {
  const [filed, setFiled] = useState(0);
  const total = MESSAGES.slice(0, filed).reduce((n, x) => n + x.amount, 0);
  const next = MESSAGES[filed];

  return (
    <RoomShell app="savvo">
      <div className="savvo">
        <div className="sms-pile">
          <AnimatePresence mode="popLayout" initial={false}>
            <m.button
              key={filed}
              className="sms"
              onClick={() => setFiled(next ? filed + 1 : 0)}
              initial={{ y: -30, opacity: 0, rotate: 3 }}
              animate={{ y: 0, opacity: 1, rotate: next ? (filed % 2 ? 1.2 : -1.2) : 0 }}
              exit={{ y: 120, opacity: 0, scale: 0.86, rotate: 0 }}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.97 }}
              transition={spring}
            >
              <span>{next ? next.sms : "All filed. In the app, you wouldn’t have tapped at all."}</span>
              <b>{next ? "Tap to file it" : "Start again"}</b>
            </m.button>
          </AnimatePresence>
        </div>
        <div className="ledger" aria-live="polite">
          <p className="spent">
            <span>Spent today</span>
            <strong>₹{total.toLocaleString("en-IN")}</strong>
          </p>
          <ul>
            {MESSAGES.map((x, i) => (
              <li key={x.name}>
                {i < filed ? (
                  <m.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={spring}>
                    <span>{x.name}</span>
                    <i>{x.kind}</i>
                    <span>₹{x.amount}</span>
                  </m.div>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </RoomShell>
  );
}

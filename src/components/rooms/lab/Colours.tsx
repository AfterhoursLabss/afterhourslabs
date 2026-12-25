"use client";

import { useState } from "react";
import { Out } from "../../Out";

const COLOURS = [
  { name: "Ink", hex: "#15142B", dark: true, wide: 2.4 },
  { name: "Dusk", hex: "#22204A", dark: true, wide: 1.9 },
  { name: "Liquid", hex: "#3B3585", dark: true, wide: 1.5 },
  { name: "Glow", hex: "#7D74D8", dark: false, wide: 1.5 },
  { name: "Moon", hex: "#FFD27A", dark: false, wide: 1.5 },
  { name: "Paper", hex: "#F6F1E7", dark: false, wide: 1.9 },
];

export function Colours() {
  const [copied, setCopied] = useState("");
  async function copy(hex: string) {
    try {
      await navigator.clipboard.writeText(hex);
      setCopied(hex);
    } catch {
      setCopied("");
    }
  }
  return (
    <div className="colours">
      <div className="swatches">
        {COLOURS.map((c) => (
          <button key={c.hex} onClick={() => copy(c.hex)} style={{ background: c.hex, color: c.dark ? "#f6f1e7" : "#15142b", flexGrow: c.wide }}>
            <span>{c.name}</span>
            <span>{copied === c.hex ? "Copied" : c.hex}</span>
          </button>
        ))}
      </div>
      <div className="faces">
        <p>
          <Out className="face-display" href="https://fonts.google.com/specimen/Tenor+Sans">
            Tenor Sans
          </Out>
          <span>Headlines and the clock</span>
        </p>
        <p>
          <Out className="face-text" href="https://fonts.google.com/specimen/Figtree">
            Figtree
          </Out>
          <span>Everything else</span>
        </p>
      </div>
    </div>
  );
}

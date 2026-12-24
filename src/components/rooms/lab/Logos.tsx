"use client";

import Image from "next/image";
import { useState } from "react";

const DIR = "/brand/logo/afterhours-labs-";
type Kind = { name: string; w: number; h: number; files: string[]; dark: string; light: string; share?: number };
const KINDS: Kind[] = [
  { name: "Wordmark", w: 1627, h: 480, dark: "lockup-dark-transparent.svg", light: "lockup-light-transparent.svg", files: ["svg", "png"], share: 96 },
  { name: "Icon", w: 64, h: 64, dark: "icon-rounded.svg", light: "icon-rounded.svg", files: ["svg", "png"], share: 42 },
  { name: "Moving", w: 480, h: 480, dark: "icon-animated.gif", light: "icon-animated.gif", files: ["gif"], share: 46 },
];
const saveAs = (k: Kind, type: string, paper: boolean) => {
  if (k.name === "Wordmark") return type === "svg" ? (paper ? k.light : k.dark) : `lockup-${paper ? "light" : "dark"}.png`;
  return k.name === "Icon" && type === "png" ? "icon-rounded-1024.png" : k.dark;
};

export function Logos() {
  const [at, setAt] = useState(0);
  const [onPaper, setPaper] = useState(false);
  const k = KINDS[at];
  // The moving logo has dark corners built in, so it only goes on night.
  const nightOnly = k.name === "Moving";
  const paper = onPaper && !nightOnly;
  return (
    <div className="logos">
      <div className="logo-view" data-paper={paper}>
        <Image
          key={k.name}
          src={DIR + (paper ? k.light : k.dark)}
          alt={`AfterHours Labs, ${k.name.toLowerCase()} logo`}
          width={k.w}
          height={k.h}
          unoptimized
          style={{ width: `${k.share}%` }}
        />
        {nightOnly ? null : (
          <button className="ground" onClick={() => setPaper(!paper)}>
            {paper ? "On night" : "On paper"}
          </button>
        )}
      </div>
      <div className="logo-tools">
        <div className="chips" role="group" aria-label="Pick a logo">
          {KINDS.map((x, i) => (
            <button key={x.name} aria-pressed={i === at} onClick={() => setAt(i)}>
              {x.name}
            </button>
          ))}
        </div>
        <p className="saves">
          {k.files.map((t) => (
            <a key={t} href={DIR + saveAs(k, t, paper)} download>
              {t.toUpperCase()}
            </a>
          ))}
        </p>
      </div>
    </div>
  );
}

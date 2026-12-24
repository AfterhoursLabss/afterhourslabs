"use client";

import Image from "next/image";
import { useState } from "react";

const POSTERS = [
  { file: "ends-at-six", name: "The day job ends at six" },
  { file: "after-dark", name: "Shake well after dark" },
  { file: "three-lights", name: "Three lights stay on" },
];
const BANNERS = [
  { name: "X", file: "x-3000x1000" },
  { name: "LinkedIn", file: "linkedin-2256x382" },
  { name: "YouTube", file: "youtube-2560x1440" },
  { name: "GitHub", file: "github-1280x640" },
  { name: "Link preview", file: "link-preview-1200x630" },
];

export function Posters() {
  const [at, setAt] = useState(0);
  const n = POSTERS.length;
  return (
    <div className="posters">
      <div className="wall">
        {POSTERS.map((p, i) => (
          <button key={p.file} data-place={(i - at + n) % n} onClick={() => setAt(i === at ? (at + 1) % n : i)} aria-label={`Poster: ${p.name}`} aria-pressed={i === at}>
            <Image src={`/brand/posters/${p.file}.png`} alt="" width={2382} height={3368} sizes="360px" />
          </button>
        ))}
      </div>
      <dl className="files">
        <div>
          <dt>This poster</dt>
          <dd className="saves">
            <a href={`/brand/posters/${POSTERS[at].file}.pdf`} download>
              A3 PDF
            </a>
            <a href={`/brand/posters/${POSTERS[at].file}.png`} download>
              PNG
            </a>
          </dd>
        </div>
        <div>
          <dt>Banners</dt>
          <dd className="saves">
            {BANNERS.map((b) => (
              <a key={b.name} href={`/brand/banners/${b.file}.png`} download>
                {b.name}
              </a>
            ))}
          </dd>
        </div>
      </dl>
    </div>
  );
}

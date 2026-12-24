"use client";

import { useContext, type ReactNode } from "react";
import { apps } from "@/content/studio";
import { stopAt } from "@/lib/night";
import { Place } from "../place";

/** An app's room: chapters you scroll through, each with words and something to play with. */
export function RoomShell({ app, play }: { app: keyof typeof apps; play: ReactNode[] }) {
  const { chapters } = useContext(Place);
  const a = apps[app];
  const at = chapters?.[app] ?? 0;
  const last = a.chapters.length - 1;

  return (
    <div className="room-in">
      <nav className="tabs" aria-label={`About ${a.name}`}>
        {a.chapters.map((c, i) => (
          <button key={c.tab} data-goto={stopAt(app, i)} data-seconds="0.9" aria-current={i === at ? "step" : undefined}>
            {c.tab}
          </button>
        ))}
      </nav>
      {a.chapters.map((c, i) => (
        <div
          key={c.tab}
          className="room-grid chapter"
          data-at={i === at ? "now" : i < at ? "before" : "after"}
          inert={chapters !== null && i !== at}
        >
          <div className="room-copy">
            {i === 0 ? <h2>{c.title}</h2> : <h3>{c.title}</h3>}
            <p className="lede">{c.text}</p>
            {i === 0 ? <p className="platform">{a.platform}</p> : null}
            {i === 0 || i === last ? (
              <p className="links">
                <a className="go" href={a.site}>
                  Visit {a.name}
                </a>
                <a href={a.code}>See the code</a>
              </p>
            ) : null}
          </div>
          <div className="room-play">{play[i]}</div>
        </div>
      ))}
    </div>
  );
}

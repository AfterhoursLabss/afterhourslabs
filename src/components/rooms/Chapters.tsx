"use client";

import { useContext, type ReactNode } from "react";
import type { Chapter, RoomId } from "@/content/studio";
import { stopAt } from "@/lib/night";
import { Place } from "../place";

type Props = { room: RoomId; about: string; chapters: Chapter[]; play: ReactNode[]; extras?: ReactNode[] };

/** A room: chapters you scroll through, each with words and something to play with. */
export function Chapters({ room, about, chapters, play, extras }: Props) {
  const at = useContext(Place).chapters?.[room] ?? null;
  return (
    <div className="room-in">
      <nav className="tabs" aria-label={about}>
        {chapters.map((c, i) => (
          <button key={c.tab} data-goto={stopAt(room, i)} data-seconds="0.9" aria-current={i === (at ?? 0) ? "step" : undefined}>
            {c.tab}
          </button>
        ))}
      </nav>
      {chapters.map((c, i) => (
        <div
          key={c.tab}
          id={c.id}
          className="room-grid chapter"
          data-at={i === (at ?? 0) ? "now" : i < (at ?? 0) ? "before" : "after"}
          inert={at !== null && i !== at}
        >
          <div className="room-copy">
            {i === 0 ? <h2>{c.title}</h2> : <h3>{c.title}</h3>}
            <p className="lede">{c.text}</p>
            {extras?.[i]}
          </div>
          <div className="room-play">{play[i]}</div>
        </div>
      ))}
    </div>
  );
}

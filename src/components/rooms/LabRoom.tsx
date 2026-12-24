"use client";

import dynamic from "next/dynamic";
import { useContext } from "react";
import { studio } from "@/content/studio";
import { Place } from "../place";

const Flask = dynamic(() => import("../Flask"), { ssr: false });

/** The flask only downloads once you're on your way up to the lab. */
export function LabRoom() {
  const { inside, labNear } = useContext(Place);
  return (
    <div className="room-grid lab">
      <div className="room-copy">
        <h2>Shake well after dark</h2>
        <p className="lede">This is where the next one starts. Give it a stir, or pick something up and throw it.</p>
        <p className="links">
          <a className="go" href={studio.github}>
            Follow us on GitHub
          </a>
        </p>
      </div>
      <div className="room-play">{labNear ? <Flask active={inside === "lab"} /> : null}</div>
    </div>
  );
}

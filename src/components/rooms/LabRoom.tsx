"use client";

import dynamic from "next/dynamic";
import { useContext } from "react";
import { brandKit, lab, studio } from "@/content/studio";
import { Out } from "../Out";
import { Place } from "../place";
import { Chapters } from "./Chapters";
import { Colours } from "./lab/Colours";
import { Logos } from "./lab/Logos";
import { Posters } from "./lab/Posters";

const Flask = dynamic(() => import("../Flask"), { ssr: false });

/** The lab: the flask, then everything about the brand. The flask only downloads once you're on your way up. */
export function LabRoom() {
  const { inside, labNear, chapters } = useContext(Place);
  const stirring = inside === "lab" && chapters?.lab === 0;
  return (
    <Chapters
      room="lab"
      about="In the lab"
      chapters={lab}
      play={[labNear ? <Flask key="flask" active={stirring} /> : null, <Logos key="logo" />, <Colours key="colours" />, <Posters key="posters" />]}
      extras={lab.map((c, i) =>
        i === 0 ? (
          <p key={c.tab} className="links">
            <Out className="go" href={studio.github}>
              Follow us on GitHub
            </Out>
          </p>
        ) : (
          <p key={c.tab} className="links">
            <a className="go" href={brandKit} download>
              Download the brand kit
            </a>
            <span className="small">ZIP, 3 MB</span>
          </p>
        ),
      )}
    />
  );
}

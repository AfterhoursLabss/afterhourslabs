import type { ReactNode } from "react";
import { apps } from "@/content/studio";
import { Out } from "../Out";
import { Chapters } from "./Chapters";

/** An app's room, with links to the app on its first and last chapters. */
export function RoomShell({ app, play }: { app: keyof typeof apps; play: ReactNode[] }) {
  const a = apps[app];
  const links = (
    <p className="links">
      <Out className="go" href={a.site}>
        Visit {a.name}
      </Out>
      {a.code ? <Out href={a.code}>See the code</Out> : null}
    </p>
  );
  const extras = a.chapters.map((c, i) => (
    <div key={c.tab}>
      {i === 0 ? <p className="platform">{a.platform}</p> : null}
      {i === 0 || i === a.chapters.length - 1 ? links : null}
    </div>
  ));
  return <Chapters room={app} about={`About ${a.name}`} chapters={a.chapters} play={play} extras={extras} />;
}

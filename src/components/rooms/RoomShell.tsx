import type { ReactNode } from "react";
import { apps } from "@/content/studio";

/** The words on one side, something to play with on the other. */
export function RoomShell({ app, children }: { app: keyof typeof apps; children: ReactNode }) {
  const a = apps[app];
  return (
    <div className="room-grid">
      <div className="room-copy">
        <h2>{a.name}</h2>
        <p className="lede">{a.line}</p>
        <p className="platform">{a.platform}</p>
        <p className="links">
          <a className="go" href={a.site}>
            Visit {a.name}
          </a>
          <a href={a.code}>See the code</a>
        </p>
      </div>
      <div className="room-play">{children}</div>
    </div>
  );
}

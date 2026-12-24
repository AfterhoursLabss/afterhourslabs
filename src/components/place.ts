import { createContext } from "react";
import type { RoomId } from "@/content/studio";

/** Which room you're in, the chapter each room is on (null on the plain page), and whether to fetch the flask. */
export type Place = { inside: RoomId | null; labNear: boolean; chapters: Record<RoomId, number> | null };
export const Place = createContext<Place>({ inside: null, labNear: false, chapters: null });

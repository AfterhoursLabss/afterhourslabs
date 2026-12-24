import { createContext } from "react";
import type { RoomId } from "@/content/studio";

/** Which room you're in, and whether it's time to fetch the lab's flask. */
export type Place = { inside: RoomId | null; labNear: boolean };
export const Place = createContext<Place>({ inside: null, labNear: false });

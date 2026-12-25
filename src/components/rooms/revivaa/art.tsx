import { STAMP } from "@/lib/stamp";

export const QUESTS = [
  { name: "Learn to swim", tag: "Swimming", today: "Swim one length without stopping", bg: "#bfe3f5", art: "M20 28q4-4 8 0t8 0 8 0M20 36q4-4 8 0t8 0 8 0" },
  { name: "Run your first 5K", tag: "Running", today: "Run for ten minutes, at any pace", bg: "#cfeec0", art: "M25 43V21h16l-4 5.500 4 5.500H25" },
  { name: "Sketch every day for a week", tag: "Sketching", today: "Draw the cup nearest to you", bg: "#d9cbff", art: "M22 41l2-7.500 13-13 5.500 5.500-13 13zM34 23.500l5.500 5.500" },
  { name: "Finally try pottery", tag: "Pottery", today: "Pinch a small bowl out of clay", bg: "#ffc9b3", art: "M27 21h10M28 21q1 4-3 8-4 8 3 13h8q7-5 3-13-4-4-3-8" },
  { name: "Catch a sunrise ride", tag: "Cycling", today: "Ride down a street you’ve never been on", bg: "#ffe58f", art: "M23 37a9 9 0 0 1 18 0M19 42h26M32 20v4M21.500 24l2.500 3M42.500 24l-2.500 3" },
];

export function StampArt({ quest, bare = false }: { quest: number; bare?: boolean }) {
  return (
    <>
      {bare ? null : (
        <>
          <path d={STAMP} fill="#fff" />
          <rect x="17" y="16" width="30" height="32" rx="1" fill={QUESTS[quest].bg} />
        </>
      )}
      <path d={QUESTS[quest].art} fill="none" stroke="#141217" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

/** A friendly face for the people on a quest. */
export function Face({ skin, hair }: { skin: string; hair: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden>
      <circle cx="20" cy="20" r="20" fill={skin} />
      <path d="M0 20a20 20 0 0 1 40 0q-9-1-14-9-8 9-26 9z" fill={hair} />
      <path d="M14 23v2M26 23v2M15 30q5 4 10 0" fill="none" stroke="#141217" strokeWidth="2.200" strokeLinecap="round" />
    </svg>
  );
}

/** Revivaa's Respect: the "hand fist" from Phosphor Icons (MIT), as the app uses it. */
const FIST = "M200,80H184V64a32,32,0,0,0-56-21.13A32,32,0,0,0,72.21,60.42,32,32,0,0,0,24,88v40a104,104,0,0,0,208,0V112A32,32,0,0,0,200,80Z";
const FINGERS = "M152,48a16,16,0,0,1,16,16V80H136V64A16,16,0,0,1,152,48ZM88,64a16,16,0,0,1,32,0v40a16,16,0,0,1-32,0ZM40,88a16,16,0,0,1,32,0v16a16,16,0,0,1-32,0Zm176,40a88,88,0,0,1-175.92,3.75A31.93,31.93,0,0,0,80,125.13a31.93,31.93,0,0,0,44.58,3.35,32.21,32.21,0,0,0,11.8,11.44A47.88,47.88,0,0,0,120,176a8,8,0,0,0,16,0,32,32,0,0,1,32-32,8,8,0,0,0,0-16H152a16,16,0,0,1-16-16V96h64a16,16,0,0,1,16,16Z";

export function Fist({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 256 256" aria-hidden>
      {filled ? <path d={FIST} fill="#ffb51f" /> : null}
      <path d={FIST + FINGERS} fill="#141217" />
    </svg>
  );
}

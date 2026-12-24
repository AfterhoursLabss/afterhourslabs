const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const url = process.env.NEXT_PUBLIC_SITE_URL ?? (vercel ? `https://${vercel}` : "http://localhost:3000");

export const studio = {
  name: "AfterHours Labs",
  url,
  description:
    "AfterHours Labs is an indie studio. We make useful apps in the hours after the day job: Savvo, Reviva and Kinplay.",
  github: "https://github.com/AfterhoursLabss",
};

export type RoomId = "savvo" | "reviva" | "kinplay" | "lab";

export const apps = {
  savvo: {
    name: "Savvo",
    line: "An expense tracker that fills itself in. Bank messages go in, your month comes out.",
    site: "https://savvo.oxvishall.xyz",
    code: "https://github.com/AfterhoursLabss/savvo.app",
    platform: "Android, coming soon to Google Play",
  },
  reviva: {
    name: "Reviva",
    line: "A small quest every day, for the things you keep meaning to do. Go and do it, then collect the stamp.",
    site: "https://revivaa.itsmani.xyz",
    code: "https://github.com/manicdon7/reviva",
    platform: "Android, in closed beta",
  },
  kinplay: {
    name: "Kinplay",
    line: "Party games for the people in the room with you. Open it, pick a game, play.",
    site: "https://kinplayy.vercel.app",
    code: "https://github.com/AfterhoursLabss/kinplay.web",
    platform: "Free, in your browser",
  },
} as const;

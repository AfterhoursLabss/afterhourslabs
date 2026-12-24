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

/** Each app's room is a few chapters. The first one is titled with the app's name. */
export type Chapter = { tab: string; title: string; text: string };
type App = { name: string; site: string; code: string; platform: string; chapters: Chapter[] };

export const apps: Record<Exclude<RoomId, "lab">, App> = {
  savvo: {
    name: "Savvo",
    site: "https://savvo.oxvishall.xyz",
    code: "https://github.com/AfterhoursLabss/savvo.app",
    platform: "Android, coming soon to Google Play",
    chapters: [
      {
        tab: "Messages",
        title: "Savvo",
        text: "An expense tracker that fills itself in. Your bank texts you after every payment. Savvo reads the text and writes it down, so you never have to.",
      },
      {
        tab: "Learning",
        title: "It asks once, then remembers",
        text: "Somewhere new? Tap what it was, and Savvo files the next one by itself. It also catches small Google Pay and PhonePe payments that banks often don’t text about.",
      },
      {
        tab: "Your month",
        title: "See where it all went",
        text: "Spending by category, a budget that can start on your payday, and exports to PDF or Excel. No ads and no account. Your messages and payments stay on your phone.",
      },
    ],
  },
  reviva: {
    name: "Reviva",
    site: "https://revivaa.itsmani.xyz",
    code: "https://github.com/manicdon7/reviva",
    platform: "Android, in closed beta",
    chapters: [
      {
        tab: "Quests",
        title: "Reviva",
        text: "The social network for side quests: all the things you keep meaning to do. Pick from about 90 activities and get one small quest every day, plus two bigger ones every week.",
      },
      {
        tab: "Proof",
        title: "Go do it, then show it",
        text: "Post a photo as proof and your friends give you Respect. The feed is real things people did today, with glimpses in between: quick updates that are gone in 24 hours.",
      },
      {
        tab: "Stamps",
        title: "A passport of things you did",
        text: "Every finished quest earns a stamp. Your profile fills up with what you’ve done, not just what you’ve posted, and keeping at it turns bronze into silver, then gold.",
      },
      {
        tab: "Meetups",
        title: "Side quests need sidekicks",
        text: "Join or host a meetup with people nearby who are on the same quest. Make a group chat, call a friend, or put a team goal behind one number.",
      },
      {
        tab: "Paths",
        title: "Ten minutes at a time",
        text: "Learning paths take you from nothing to something you can show, in ten-minute steps. Miss a day and your streak forgives you. Every month, your whole city works on a goal together.",
      },
    ],
  },
  kinplay: {
    name: "Kinplay",
    site: "https://kinplayy.vercel.app",
    code: "https://github.com/AfterhoursLabss/kinplay.web",
    platform: "Free, in your browser",
    chapters: [
      {
        tab: "Play",
        title: "Kinplay",
        text: "Games for cousins, friends and long evenings. Nothing to install and no account to make: open it, pick a game, play. Start with this one.",
      },
      {
        tab: "The shelf",
        title: "How many of you are there?",
        text: "Find the imposter around one phone, play UNO or poker online with friends, or take on the computer when nobody’s free.",
      },
    ],
  },
};

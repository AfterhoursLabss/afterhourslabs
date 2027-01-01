// The site's own address. Link previews, the sitemap and llms.txt all read it from here.
const url = process.env.NEXT_PUBLIC_SITE_URL ?? "https://afterhourslabs.space";

export const studio = {
  name: "AfterHours Labs",
  url,
  description:
    "AfterHours Labs is an indie studio. We make useful apps in the hours after the day job: Savvo, Revivaa and Kinplay.",
  github: "https://github.com/AfterhoursLabss",
  email: "hello@afterhourslabs.space",
};

export type RoomId = "savvo" | "revivaa" | "kinplay" | "lab";

/** Every room is a few chapters. An app's first one is titled with its name. `id` makes a link to it. */
export type Chapter = { tab: string; title: string; text: string; id?: string };
/** `code` is left out while an app's repo is private. */
type App = { name: string; site: string; code?: string; platform: string; chapters: Chapter[] };

export const apps: Record<Exclude<RoomId, "lab">, App> = {
  savvo: {
    name: "Savvo",
    site: "https://savvo.afterhourslabs.space",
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
  revivaa: {
    name: "Revivaa",
    site: "https://revivaa.afterhourslabs.space",
    platform: "Android, or your browser. In closed beta",
    chapters: [
      {
        tab: "Quests",
        title: "Revivaa",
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
    site: "https://kinplay.afterhourslabs.space",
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

export const lab: Chapter[] = [
  {
    tab: "The flask",
    title: "Shake well after dark",
    text: "This is where the next one starts. Give it a stir, or pick something up and throw it.",
  },
  {
    tab: "Your idea",
    id: "build",
    title: "Got an app idea?",
    text: "Build it with us, all the way to the Play Store. You don’t need a plan yet: one line is enough to start.",
  },
  {
    tab: "Logo",
    id: "brand",
    title: "A flask with the night in it",
    text: "Our logo is a lab flask holding a crescent moon: things we make after hours. Give it some room, and please don’t recolour it, stretch it or redraw it.",
  },
  {
    tab: "Colours",
    title: "Ink, dusk and one moon",
    text: "Mostly night, with moon yellow saved for the thing you should look at. Tap a colour to copy it.",
  },
  {
    tab: "Posters",
    title: "For walls and profiles",
    text: "Three posters that print sharp at A3, and banners already cut to size. Writing about us? Use anything here.",
  },
];

export const brandKit = "/brand/afterhours-labs-brand.zip";

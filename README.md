# AfterHours Labs

The studio's website. The whole site is one night: scrolling moves a clock from 18:00 to 06:00, the city's lights go out, and you fly in through the three windows that stay lit.

## Run it

```sh
npm install
npm run dev
```

To try it on a phone, join the same Wi-Fi and open the Network address it prints.

## How it works

| Where | What |
| --- | --- |
| `src/content/studio.ts` | Names, links and every chapter's words. Start here to change what the site says. |
| `src/lib/night.ts` | The timeline. The time, the camera and the open room all come from one number, `p`. |
| `src/lib/city.ts` | The skyline, sky, clock and windows, drawn on one canvas. |
| `src/lib/birds.ts` | The flock at sunrise. Every flight is different, and they scatter if you get close. |
| `src/components/Night.tsx` | Ties scrolling (Lenis and GSAP) to the timeline and flies through the windows. |
| `src/components/rooms/` | One room per app, split into chapters you scroll through. Each chapter has its own thing to play with (Framer Motion). |
| `brand/` | Draws the posters, banners and link preview from the same city. `node brand/render.mjs` rebuilds them into `public/brand` (needs Chrome). |
| `brand/film/` | The launch film: one chain of dominoes, built in Blender with code and scored with real recordings. [How to make it](brand/film/README.md), and [who to thank](brand/film/CREDITS.md). |
| `src/app/not-found.tsx` | The page for addresses that don't exist: the city at 04:04. |
| `src/components/Flask.tsx` | The liquid in the lab. It only downloads when you get close. |

Every room has its own link: `/#savvo`, `/#revivaa`, `/#kinplay`, `/#lab`, `/#build` (the invitation) and `/#brand`. The address updates as you scroll, so you can copy it from any room.

With reduced motion turned on, or without JavaScript, the site reads as a normal page.

The site's address is set once, at the top of `src/content/studio.ts`. Link previews, the sitemap, `robots.txt`, `llms.txt` and structured data all use it. The old address, `afterhourslabs.vercel.app`, forwards to it from `next.config.ts`.

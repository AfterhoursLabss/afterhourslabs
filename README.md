# AfterHours Labs

The studio's website. The whole site is one night: scrolling moves a clock from 18:00 to 06:00, the city's lights go out, and you fly in through the three windows that stay lit.

## Run it

```sh
npm install
npm run dev
```

## How it works

| Where | What |
| --- | --- |
| `src/content/studio.ts` | Names, links and descriptions. Start here to change words or add an app. |
| `src/lib/night.ts` | The timeline. The time, the camera and the open room all come from one number, `p`. |
| `src/lib/city.ts` | The skyline, sky, clock and windows, drawn on one canvas. |
| `src/components/Night.tsx` | Ties scrolling (Lenis and GSAP) to the timeline and flies through the windows. |
| `src/components/rooms/` | One room per app, each with something to play with (Framer Motion). |
| `src/components/Flask.tsx` | The liquid in the lab. It only downloads when you get close. |

With reduced motion turned on, or without JavaScript, the site reads as a normal page.

Set `NEXT_PUBLIC_SITE_URL` to the site's address if it isn't on Vercel's production domain.

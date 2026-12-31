# The launch film

One minute, one chain of dominoes. The office clock strikes six and knocks over the first domino, and the run goes
through Savvo, Revivaa and Kinplay until it stops at a gap marked **YOUR IDEA GOES HERE**.

Everything on the desk is modelled in code and rendered in [Blender](https://www.blender.org). Every sound is a
recording: a real orchestra and real objects, all free to use. [Credits](CREDITS.md).

```sh
npm run build                    # once: the film uses the website's font
./brand/film/render.sh           # 4K, about four hours on an M4
./brand/film/render.sh 1920 14   # full HD, a bit over an hour
./brand/film/render.sh 480 6     # small and rough, a few minutes
```

It saves to `brand/film/out/`, which git ignores. You can stop it whenever you like: run it again and it carries on
where it stopped. It needs macOS with Blender 5.3, Google Chrome, ffmpeg and Node.

| File | What's in it |
| --- | --- |
| `blender/film.py` | The shot list, in seconds, and the renderer |
| `blender/opening.py` | The clock and the first three lines of dominoes |
| `blender/apps.py` | Savvo, Revivaa and Kinplay |
| `blender/night.py` | The race, the city, the near misses and the ending |
| `blender/kit.py` | Materials, lights, cameras, and how dominoes fall |
| `blender/props.py`, `animals.py` | Everything on the desk, and the cat |
| `blender/beats.json` | When the orchestra plays each beat; the dominoes fall to it |
| `blender/contacts.py` | Writes down every moment two things touch, so each one gets its own sound |
| `sound/mix.py` | The music edit and every sound effect |
| `sound/recordings.json` | Which recordings are used, and for what |
| `art.mjs` | The game cards, the passport, the stamp and the wordmark |
| `phone.sh`, `phone/` | Films Savvo's screen for the phone, `savvo-screen.mp4` |
| `finish.sh` | Colour, grain and loudness |

To look at a few frames without rendering the film:

```sh
blender -b --factory-startup --python brand/film/blender/still.py -- 960 24 End:gap@48.9,50.4
```

The phone shows Savvo itself, filmed from the app's own code as it was on 31 December 2026. When Savvo's look changes,
`./brand/film/phone.sh` films its newest version (this one also needs Flutter); then render again. The names, payments and
amounts are made up.

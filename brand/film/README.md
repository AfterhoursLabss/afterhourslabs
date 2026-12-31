# The launch film

One night at AfterHours Labs in 52 seconds, drawn entirely in code from the same city as the website.

```sh
node brand/film/render.mjs                    # the whole film
node brand/film/render.mjs --from 20 --to 36  # only these beats
node brand/film/render.mjs --still 106        # one frame as a PNG
```

It needs Google Chrome and ffmpeg, takes a couple of minutes, and saves to `brand/film/out/`, which git ignores.

| File | What's in it |
| --- | --- |
| `timing.js` | Every cue, in beats. The picture and the music both read it, so moving a cue moves both |
| `film.js` | The edit: camera moves, the words on screen, the end card |
| `world.js`, `birds.js` | The city, with real depth |
| `savvo.js`, `revivaa.js`, `kinplay.js`, `lab.js` | The rooms |
| `logo.js` | The real logo files, one letter at a time |
| `score.js` | The music and every sound |
| `lens.js` | Motion blur, glow and grain |

The names, payments and amounts are made up. The music was written for this film and is made from plain waves and
noise, so there is nothing to license or credit. Revivaa's Respect fist is from
[Phosphor Icons](https://phosphoricons.com) (MIT), and the game covers are Kinplay's own.

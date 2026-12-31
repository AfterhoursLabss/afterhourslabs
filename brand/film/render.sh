#!/bin/bash
# Makes the whole film. Stop it whenever you like: run it again and it carries on where it stopped.
#
#   ./render.sh            4K, about four hours on an M4
#   ./render.sh 1920 14    full HD, a bit over an hour
#   ./render.sh 480 6      small and rough, a few minutes
set -euo pipefail
cd "$(dirname "$0")"
width=${1:-3840}
samples=${2:-6}
height=$((width * 9 / 16))
blender=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
python=${PYTHON:-$(ls /Applications/Blender.app/Contents/Resources/*/python/bin/python3.* | head -1)} # it has numpy
frames=$PWD/work/frames-$width

python3 sound/fetch.py
[ -f work/tex/wordmark.json ] || node $(node -p 'globalThis.WebSocket ? "" : "--experimental-websocket"') art.mjs
if [ ! -f work/tex/phone/120.jpg ]; then
  mkdir -p work/tex/phone
  # full colour detail (4:4:4): the usual half-size colour makes the icons blocky up close
  ffmpeg -loglevel error -y -i savvo-screen.mp4 -q:v 2 -vf "scale=flags=lanczos+accurate_rnd+full_chroma_int:in_color_matrix=bt709:out_color_matrix=bt601:out_range=pc,format=yuvj444p" work/tex/phone/%03d.jpg
fi
[ -f work/contacts.json ] || "$blender" -b --factory-startup --python blender/contacts.py | grep EVENTS

# One scene at a time: two at once are no faster, and need twice the graphics memory.
for scene in Opening Savvo Revivaa Kinplay Race Race2 Mural Watch Stop1 Stop2 Stop3 End; do
  for try in 1 2 3 4 5; do
    "$blender" -b --factory-startup --python blender/film.py -- "$frames" "$width" "$samples" 1 "$scene" > work/render.log 2>&1 && break
    echo "$scene stopped early, try $try"
  done
  grep DONE work/render.log || true
done

"$python" check.py "$frames"
"$python" sound/mix.py work/sound.wav
./finish.sh "$frames" work/sound-mix.wav "out/afterhours-labs-launch-film-${height}p.mp4" $height
if [ $height -gt 1080 ]; then # a smaller copy, for places that don't take 4K
  ./finish.sh "$frames" work/sound-mix.wav out/afterhours-labs-launch-film-1080p.mp4 1080
fi

#!/bin/bash
# Films Savvo's Home screen while a bank text arrives, using Savvo's newest code, and saves savvo-screen.mp4.
# Run it whenever Savvo's look changes, then render the film again. Needs Flutter, Google Chrome, ffmpeg and Node.
set -euo pipefail
cd "$(dirname "$0")"
work=$PWD/work/phone
rm -rf "$work" work/tex/phone
mkdir -p "$work"

git clone -q --depth 1 https://github.com/AfterhoursLabss/savvo.app.git "$work/savvo.app"
mkdir "$work/savvo.app/test/film"
cp phone/savvo_test.dart "$work/savvo.app/test/film/"
(
  cd "$work/savvo.app"
  flutter pub get > /dev/null
  flutter test --no-pub test/film/savvo_test.dart --dart-define=OUT="$work/frames"
)
node $(node -p 'globalThis.WebSocket ? "" : "--experimental-websocket"') phone/overlay.mjs "$work"

# The text slides in at 0.12 s, Savvo writes the payment down at 0.9 s, and the text leaves at 1.55 s.
slide='if(lt(t,0.12),-534,if(lt(t,0.40),-534+734*(1-pow(1-(t-0.12)/0.28,3)),if(lt(t,1.55),200,200-734*pow(min(1,(t-1.55)/0.25),2))))'
ffmpeg -loglevel error -y -framerate 24 -start_number 1 -i "$work/frames/%03d.png" \
  -loop 1 -framerate 24 -i "$work/bar.png" -loop 1 -framerate 24 -i "$work/text.png" \
  -filter_complex "[0][1]overlay=format=gbrp[screen];[screen][2]overlay=format=gbrp:x=80:y='$slide',scale=flags=lanczos+accurate_rnd+full_chroma_int:out_color_matrix=bt709:out_range=tv,format=yuv420p" \
  -frames:v 120 -r 24 -c:v libx264 -preset medium -crf 12 -movflags +faststart \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv savvo-screen.mp4
echo "saved $PWD/savvo-screen.mp4"

#!/bin/bash
# Grades the frames, masters the sound and joins them.
#
#   ./finish.sh <frames dir> <sound.wav> <film.mp4> [height]
set -euo pipefail
frames=$1
sound=$2
film=$3
height=${4:-1080}
width=$((height * 16 / 9))
rate=$((height > 1080 ? 60 : 24)) # megabits a second at most: feeds refuse or squash anything heavier
temp=$(mktemp -d)
mkdir -p "$(dirname "$film")"

loudness() { ffmpeg -hide_banner -nostats -i "$1" -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | sed -n '/Summary/,$p'; }

# -14 LUFS is what phones and social feeds expect; the limiter only ever touches the hardest hits
gain=$(loudness "$sound" | awk '/ I:/ { print -14 - $2 + 0.6; exit }')
ffmpeg -loglevel error -y -i "$sound" \
  -af "volume=${gain}dB,aresample=192000,alimiter=limit=0.84:attack=2:release=60:level=false,aresample=48000" \
  -c:a pcm_s24le "$temp/sound.wav" &

# a little glow around the lights, slightly darker corners, a breath of grain so dark skies don't band
ffmpeg -loglevel error -y -framerate 24 -start_number 0 -i "$frames/f%05d.png" -filter_complex "
  [0]scale=$width:$height:flags=lanczos,format=gbrp10le,split[a][b];
  [b]lutrgb=r='max(0,val-620)*1.6':g='max(0,val-620)*1.6':b='max(0,val-620)*1.6',scale=iw/4:-1,
     gblur=sigma=$((height / 90)),scale=$width:$height:flags=bicubic,format=gbrp10le[glow];
  [a][glow]blend=all_mode=screen:all_opacity=.42,vignette=angle=PI/9:eval=init,
     scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,
     format=yuv420p10le,noise=c0s=3:c0f=t+u,format=yuv420p" \
  -c:v libx264 -preset "${PRESET:-slow}" -crf "${CRF:-16}" -maxrate ${rate}M -bufsize $((rate * 2))M -profile:v high \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv "$temp/picture.mp4" &
wait

ffmpeg -loglevel error -y -i "$temp/picture.mp4" -i "$temp/sound.wav" \
  -c:v copy -c:a aac -b:a 320k -movflags +faststart -shortest "$film"
rm -r "$temp"
loudness "$film" | grep -E ' I:|Peak:' | tr -d '\n'
echo
echo "$film"

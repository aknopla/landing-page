#!/usr/bin/env bash
# Makes the home page hero video files from a 4K master exported from Resolve.
#
#   tools/encode-hero.sh ~/Movies/hero-master.mov
#
# Writes into media/:
#   hero-landscape-1440-av1.mp4   2560x1440 AV1    wide screens whose browser plays AV1
#   hero-landscape-1080.mp4       1920x1080 H.264  wide screens, every other browser
#   hero-portrait-1080-av1.mp4    1080x1920 AV1    upright screens whose browser plays AV1
#   hero-portrait-720.mp4          720x1280 H.264  upright screens, every other browser
#   hero-landscape.jpg, hero-portrait.jpg          first frame, shown while the video loads
#
# The upright versions are a 9:16 strip cut from the frame, so the master must be
# 3840x2160 for them to stay sharp. Audio, timecode and camera metadata are left out.
#
# Frame rate: the footage was shot at 59.94 fps with a 1/8 s shutter, so the camera
# recorded each image 8 times in a row. 59.94 / 8 = 7.49 fps keeps each image once,
# with no repeats. Where a cut in the edit splits a run of 8, the shorter part can be
# skipped (it is on screen for under 1/7.5 s). Footage shot another way needs its own
# rate: FPS=30000/1001 tools/encode-hero.sh ...
#
# Needs ffmpeg with libx264 and libsvtav1 (brew install ffmpeg).
set -euo pipefail

src=${1:?usage: tools/encode-hero.sh <4K master file>}
fps=${FPS:-60000/8008}
out=${OUT:-"$(cd "$(dirname "$0")/.." && pwd)/media"}
mkdir -p "$out"

# Where the upright strip sits across the frame: 0 is the left edge, 0.5 the centre,
# 1 the right edge. Centred, except for shots whose action is off to one side.
# Times are seconds into the master, at its cuts; recheck them after recutting the edit.
#   5.39 s to 9.84 s: food stall shot, framed on the customers at the Kimbap counter.
portrait_x=${PORTRAIT_X:-'if(between(t,5.39,9.84),0.96,0.5)'}

land='scale=%s:%s:flags=lanczos'
port="crop=w=ih*9/16:h=ih:y=0:x='(iw-ow)*($portrait_x)',scale=%s:%s:flags=lanczos"
tags=(-color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv)

encode() {  # encode <filter> <output> <codec options...>
  local filter=$1 file=$2; shift 2
  echo "  $file"
  ffmpeg -hide_banner -loglevel error -y -i "$src" -map 0:v:0 -an -dn -sn \
    -map_metadata -1 -write_tmcd 0 \
    -vf "fps=$fps:round=up,$filter:out_range=tv,format=yuv420p" "${tags[@]}" \
    "$@" -movflags +faststart "$out/$file"
}
h264=(-c:v libx264 -preset slow -profile:v high)
av1=(-c:v libsvtav1 -preset 4 -crf 44)

echo "Encoding $src at $fps fps into $out"
encode "$(printf "$land" 2560 1440)" hero-landscape-1440-av1.mp4 "${av1[@]}"
encode "$(printf "$land" 1920 1080)" hero-landscape-1080.mp4     "${h264[@]}" -crf 30
encode "$(printf "$port" 1080 1920)" hero-portrait-1080-av1.mp4  "${av1[@]}"
encode "$(printf "$port" 720 1280)"  hero-portrait-720.mp4       "${h264[@]}" -crf 30

poster() {  # poster <video> <image>
  echo "  $2"
  ffmpeg -hide_banner -loglevel error -y -i "$out/$1" -frames:v 1 -q:v 10 "$out/$2"
}
poster hero-landscape-1080.mp4 hero-landscape.jpg
poster hero-portrait-720.mp4   hero-portrait.jpg

echo
for f in hero-landscape-1440-av1.mp4 hero-landscape-1080.mp4 hero-portrait-1080-av1.mp4 \
         hero-portrait-720.mp4 hero-landscape.jpg hero-portrait.jpg; do
  printf '%6s KB  %s\n' $(( $(stat -f%z "$out/$f" 2>/dev/null || stat -c%s "$out/$f") / 1024 )) "$f"
done

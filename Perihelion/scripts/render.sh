#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

case "${1:-}" in
    720p) player=build/perihelion; size=1280x720 ;;
    4k)   player=build/perihelion-4k; size=3840x2160 ;;
    *) echo "Usage: $0 {720p|4k}" >&2; exit 2 ;;
esac

mkdir -p dist
audio=$(mktemp build/score.XXXXXX)
trap 'rm -- "$audio"' EXIT
"$player" audio > "$audio"
inputs=(-f rawvideo -pixel_format bgra -video_size "$size" -framerate 60 -i -
        -f f32le -ar 48000 -ac 2 -i "$audio")
common=(-c:v libx264 -pix_fmt yuv420p -movflags +faststart -c:a aac -ar 48000 -metadata title=PERIHELION)

if [[ $size == 1280x720 ]]; then
    "$player" video | ffmpeg -y -v error "${inputs[@]}" "${common[@]}" \
        -preset veryfast -crf 14 -b:a 192k dist/perihelion-720p60.mp4
else
    # Both encodes share a single native UHD render.
    common+=(-profile:v high -bf 2 -g 30 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv)
    "$player" video | ffmpeg -y -v error -stats -stats_period 4 "${inputs[@]}" \
        -filter_complex_threads 3 \
        -filter_complex '[0:v]split=2[a][b];[a]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[uhd];[b]fps=30,scale=1920:1080:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p[hd]' \
        -map '[uhd]' -map 1:a "${common[@]}" -threads:v 8 -preset fast -b:v 65M -b:a 384k dist/perihelion-4k60.mp4 \
        -map '[hd]' -map 1:a "${common[@]}" -threads:v 3 -preset medium -b:v 15M -maxrate 17M -bufsize 6M -b:a 256k dist/perihelion-1080p30.mp4
fi

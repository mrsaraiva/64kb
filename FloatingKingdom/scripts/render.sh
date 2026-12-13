#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
out=${OUT:-dist}
mkdir -p "$out"
audio=$(mktemp build/score.XXXXXX)
trap 'rm -- "$audio"' EXIT
build/floatingkingdom audio >"$audio"
codec=(-c:v libx264 -threads 16 -preset veryfast -crf 15)
if [[ ${NVENC:-0} == 1 ]]; then
    codec=(-c:v h264_nvenc -preset p5 -tune hq -rc vbr -cq 15 -b:v 0)
fi
encode() {
    local size=$1 name=$2
    shift 2
    build/floatingkingdom video "$@" | ffmpeg -nostdin -y -v error -stats -stats_period 5 \
        -f rawvideo -pix_fmt bgra -s "$size" -r 60 -i - -f f32le -ar 48000 -ac 2 -i "$audio" \
        -vf scale=out_color_matrix=bt709:out_range=tv -filter_threads 6 \
        "${codec[@]}" -maxrate 85M -bufsize 150M -pix_fmt yuv420p -profile:v high -g 120 -bf 2 \
        -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
        -c:a aac -b:a 320k -movflags +faststart -metadata title="The Floating Kingdom" "$out/$name.mp4"
}
case "${1:-}" in
4k)
    encode 3840x2160 THE-FLOATING-KINGDOM-Pixel-Perfect-4K60 4k
    encode 3840x2160 THE-FLOATING-KINGDOM-CRT-4K60 crt
    ;;
720p) encode 1280x720 THE-FLOATING-KINGDOM-720p60 ;;
*) echo "Usage: $0 {720p|4k}" >&2; exit 2 ;;
esac

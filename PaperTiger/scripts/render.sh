#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
out=${OUT:-dist}
mkdir -p "$out"
audio=$(mktemp build/score.XXXXXX)
trap 'rm -- "$audio"' EXIT
build/papertiger audio >"$audio"
common=(-c:v libx264 -pix_fmt yuv420p -profile:v high -g 120 -bf 2
        -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv
        -c:a aac -b:a 320k -movflags +faststart -metadata title="PAPER TIGER")
inputs=(-f f32le -ar 48000 -ac 2 -i "$audio")
case "${1:-}" in
4k)
    build/papertiger video 4k | ffmpeg -y -v error -stats -stats_period 5 \
        -f rawvideo -pix_fmt bgra -s 3840x2160 -r 60 -i - "${inputs[@]}" \
        -filter_complex_threads 4 \
        -filter_complex '[0:v]split[a][b];[a]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[uhd];[b]scale=1920:1080:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p[hd]' \
        -map '[uhd]' -map 1:a "${common[@]}" -threads 12 -preset fast -crf 15 -maxrate 75M -bufsize 120M "$out/PAPERTIGER-4K60.mp4" \
        -map '[hd]' -map 1:a "${common[@]}" -threads 5 -preset fast -crf 15 -maxrate 22M -bufsize 40M "$out/PAPERTIGER-1080p60.mp4"
    ;;
720p)
    build/papertiger video | ffmpeg -y -v error -f rawvideo -pix_fmt bgra -s 1280x720 -r 60 -i - \
        "${inputs[@]}" -vf scale=out_color_matrix=bt709:out_range=tv \
        "${common[@]}" -crf 15 -preset fast "$out/PAPERTIGER-720p60.mp4"
    ;;
*) echo "Usage: $0 {720p|4k}" >&2; exit 2 ;;
esac

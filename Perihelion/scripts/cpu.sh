#!/usr/bin/env bash
set -eu
for flag in avx512f avx512dq avx2 fma; do
    if ! grep -qw "$flag" /proc/cpuinfo; then
        echo "CPU feature unavailable: $flag. PERIHELION requires AVX-512F/DQ, AVX2 and FMA." >&2
        exit 1
    fi
done

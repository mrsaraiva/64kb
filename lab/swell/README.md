# Swell · Thermocline ocean experiment

Run from the repository root on Linux x86-64 with Thermocline's native dependencies, Python 3 and GNU patch.

```sh
python3 lab/swell/build.py
tmp/swell/spectral-flight/build/thermocline
make -C tmp/swell/spectral-flight test
```

The build copies Thermocline sources into an ignored experiment directory and applies the rendering changes there. The published demo, soundtrack and web port stay untouched. Each build checks the final ELF against 65,536 bytes.

## Reproduce a shot

Choose `--water original` or `--water spectral` and `--shot original`, `--shot fixed` or `--shot flight`. Outputs go to `tmp/swell/<water>-<shot>/build/thermocline`. Flight starts just above the water, turns toward the cloud wall and rejoins the original camera at 16 seconds. Fixed keeps the same backlit camera for both surfaces. Use the first 12 seconds for that comparison.

```sh
for water in original spectral; do
    python3 lab/swell/build.py --water "$water" --shot fixed
    "tmp/swell/$water-fixed/build/thermocline" 270 4k |
        ffmpeg -v error -f rawvideo -pix_fmt rgba -s 3840x2160 -i - -frames:v 1 "/tmp/$water.png"
done
python3 lab/swell/measure.py
```

The measurement runs both fixed shots in both orders. Each run skips the first 120 frames and measures the next 300 at 1280×720. It includes EGL rendering, GPU readback, pipe transfer and Python reads. Live playback follows a different path.

## What changed

- The [Zero Ocean study](https://github.com/vercel-labs/zerolang/tree/ec9dfa9f698c5bf0b099d892fd079638403fa9a0/examples/ocean) inspired this independent GLSL implementation. It uses a directional spectrum with a low-frequency cutoff and peak, deep-water dispersion and three periodic fields of different scales. It does not reproduce Ocean's exact spectrum or ten-second loop.
- Two compute dispatches perform row and column inverse FFTs. Every 256×256 layer packs height and two horizontal displacements into two complex transforms. The RGBA16F texture array uses 1.5 MiB. Two scales shape the surface. The shortest waves perturb shading only.
- The ray search may encounter a crest before the mean sea surface or above the geometric horizon. It uses approximate steps and six bisections. Very narrow crests can be missed. The geometry fades out between 3 and 9 scene units.
- The fixed shot compares the complete water and lighting treatments. These include Smith-GGX glints, crest transmission, a solar disk, atmospheric haze and foam driven by local compression. Foam has no temporal history. Watch for distant shimmer and foam that vanishes too quickly.
- The cloud pass uses the mean ocean intersection. Reflections use the atmospheric sky and an approximation of the storm wall. No web implementation is included.

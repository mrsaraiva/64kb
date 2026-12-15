// Oscilloscope XY Synth — standalone WASM port of Oscilloscope/src/score.asm.
#include "data.h"

static float mn(float x, float y) { return x < y ? x : y; }

static float audio[2 * N], wave[4096];
extern double sin(double);

float *render(void) {
  unsigned seed = 314159u;
  for (int i = 0; i < 4096; i++)
    wave[i] = (float)sin((float)((float)i * 6.2831853f / 4096.0f));

  for (int j = 0; song[j] != 255 || song[j + 1] != 255; j += 5) {
    int k = song[j + 2];
    int n = song[j + 4] * 6000;
    unsigned d = increments[song[j + 3]];
    int passes = (k == 2 || k == 6) ? 2 : 1;

    for (int echo = 0; echo < passes; echo++) {
      int pos = (song[j] + 256 * song[j + 1]) * 6000 + echo * DELAY;
      if (pos >= N)
        break;
      float l = echo ? right[k] * wet : left[k];
      float r = echo ? left[k] * wet : right[k];
      float a = 0.0f, b = 1.0f;
      unsigned ph = 0u;

      for (int i = 0; i < n && pos < N; i++, pos++) {
        ph += d;
        float fL = wave[ph >> 20];
        float fR = fL;
        if (k == 0) {
          unsigned rph = (ph >> 1) + ph;
          fR = wave[((rph >> 20) + 1024u) & 4095u];
        } else if (k == 3) {
          d = (unsigned)__builtin_nearbyintf((float)(int)d * kickDrop);
        } else if (k == 4 || k == 5) {
          seed = seed * 1664525u + 1013904223u;
          fL = (k == 4 ? fL * tone : 0.0f) + (float)(int)seed * noiseScale;
          fR = fL;
        } else if (k == 7) {
          float t = ((float)(int)(ph >> 20) / 4096.0f) * 4.0f - 2.0f;
          float at = t < 0.0f ? -t : t;
          fL = at - 1.0f;
          fR = fL;
        } else {
          unsigned mult = (k == 6) ? 5u : 2u;
          float mod = wave[(ph * mult) >> 20] * indexDepth[k] * b * b;
          fL = wave[((ph >> 20) + (int)__builtin_nearbyintf(mod)) & 4095u];
          fR = fL;
          if (k == 8)
            d = (unsigned)__builtin_nearbyintf((float)(int)d * sweepUp);
        }
        a = mn(1.0f, a + rise[k]);
        float env = mn(a, (float)(n - i) * release) * b;
        b *= decay[k];
        audio[2 * pos] += fL * env * l;
        audio[2 * pos + 1] += fR * env * r;
      }
    }
  }

  for (int i = 0; i < N; i++) {
    int rem = N - (i & ~1);
    float fade = rem < 24000 ? (float)rem / fadeLen : 1.0f;
    for (int ch = 0; ch < 2; ch++) {
      float v = audio[2 * i + ch] * gain;
      v = v / __builtin_sqrtf(1.0f + v * v);
      if (rem < 24000)
        v *= fade;
      audio[2 * i + ch] = v;
    }
  }
  return audio;
}

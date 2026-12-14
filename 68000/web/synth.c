// Blast Bus 68K — standalone WASM port of 68000/src/score.asm (YM2612 FM + SN76489 PSG).
#include "data.h"

static float mn(float x, float y) { return x < y ? x : y; }

static float audio[2 * N], wave[4096];
extern double sin(double);

float *render(void) {
  unsigned seed = 68000u;
  for (int i = 0; i < 4096; i++)
    wave[i] = (float)sin((float)(i * 6.2831853f / 4096.0f));

  for (int j = 0; song[j] != 255 || song[j + 1] != 255; j += 5) {
    int k = song[j + 2];
    int n = song[j + 4] * 6000;
    unsigned d = increments[song[j + 3]];
    int passes = (k == 0 || k == 2) ? 2 : 1;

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
        float f = wave[ph >> 20];
        if (k == 3) {
          d = (unsigned)__builtin_nearbyintf((float)(int)d * kickDrop);
        } else if (k == 4 || k == 5) {
          seed = seed * 1664525u + 1013904223u;
          f = (k == 4 ? f * tone : 0.0f) + (float)(int)seed * noiseScale;
        } else if (k == 6) {
          f = ((int)ph >= 0) ? 1.0f : -1.0f;
        } else {
          unsigned mult = (k == 0) ? 2u : (k == 7) ? 5u : 3u;
          float mod = wave[(ph * mult) >> 20] * indexDepth[k] * b * b;
          if (k == 1)
            mod = mod * b * b * b * b;
          f = wave[((ph >> 20) + (int)__builtin_nearbyintf(mod)) & 4095u];
          if (k == 8)
            d = (unsigned)__builtin_nearbyintf((float)(int)d * busSweep);
        }
        a = mn(1.0f, a + rise[k]);
        f *= mn(a, (float)(n - i) * release);
        f *= b;
        b *= decay[k];
        audio[2 * pos] += f * l;
        audio[2 * pos + 1] += f * r;
      }
    }
  }

  for (int i = 0; i < 2 * N; i++) {
    float a = audio[i] * gain;
    audio[i] = a / __builtin_sqrtf(1.0f + a * a);
  }
  return audio;
}

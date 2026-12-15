// Shibuya 1994 — standalone WASM port of Shibuya1994/src/score.asm (NEC PC-9801 OPNA YM2608).
#include "data.h"

static float mn(float x, float y) { return x < y ? x : y; }

static float audio[2 * N], wave[4096];
extern double sin(double);

float *render(void) {
  unsigned seed = 19949801u;
  float lpState = 0.0f;
  for (int i = 0; i < 4096; i++)
    wave[i] = (float)sin((float)(i * 6.2831853f / 4096.0f));

  for (int j = 0; song[j] != 255 || song[j + 1] != 255; j += 5) {
    int k = song[j + 2];
    int n = song[j + 4] * 6000;
    unsigned d = increments[song[j + 3]];
    int passes = (k == 0 || k == 6 || k == 7) ? 2 : 1;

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
          f = (k == 4 ? f * brushTone : 0.0f) + (float)(int)seed * noiseScale;
        } else if (k == 8) {
          seed = seed * 1664525u + 1013904223u;
          float lp = (float)(int)seed * noiseScale * rainLP + lpState * rainKeep;
          lpState = lp;
          f = f * trainMix + lp;
        } else {
          unsigned mult = (k == 6) ? 3u : (k == 7) ? 4u : 2u;
          float mod = wave[(ph * mult) >> 20] * indexDepth[k] * b * b;
          if (k == 0)
            mod = mod * b * b * b;
          f = wave[((ph >> 20) + (int)__builtin_nearbyintf(mod)) & 4095u];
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

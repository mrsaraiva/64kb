// Copperlist — standalone WASM port of Copperlist/src/score.asm (Amiga 500 Paula 4-channel).
#include "data.h"

static float mn(float x, float y) { return x < y ? x : y; }

static float audio[2 * N], wave[4096];
extern double sin(double);

float *render(void) {
  unsigned seed = 50087u;
  for (int i = 0; i < 4096; i++)
    wave[i] = (float)sin((float)(i * 6.2831853f / 4096.0f));

  for (int j = 0; song[j] != 255 || song[j + 1] != 255; j += 5) {
    int k = song[j + 2];
    int n = song[j + 4] * 6000;
    unsigned d = increments[song[j + 3]];
    int passes = (k == 2 || k == 3) ? 2 : 1;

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
        if (k == 4) {
          d = (unsigned)__builtin_nearbyintf((float)(int)d * kickDrop);
        } else if (k == 5 || k == 6) {
          seed = seed * 1664525u + 1013904223u;
          f = (k == 5 ? f * tone : 0.0f) + (float)(int)seed * noiseScale;
        } else {
          unsigned mult = (k == 1) ? 2u : (k == 3) ? 4u : 3u;
          float mod = wave[(ph * mult) >> 20] * indexDepth[k] * b * b;
          if (k == 0)
            mod = mod * b * b * b;
          f = wave[((ph >> 20) + (int)__builtin_nearbyintf(mod)) & 4095u];
          if (k == 7)
            d = (unsigned)__builtin_nearbyintf((float)(int)d * copperSweep);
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

  float lpfL = 0.0f, lpfR = 0.0f;
  for (int i = 0; i < N; i++) {
    lpfL += (audio[2 * i] - lpfL) * ledAlpha;
    float aL = lpfL * gain;
    audio[2 * i] = aL / __builtin_sqrtf(1.0f + aL * aL);

    lpfR += (audio[2 * i + 1] - lpfR) * ledAlpha;
    float aR = lpfR * gain;
    audio[2 * i + 1] = aR / __builtin_sqrtf(1.0f + aR * aR);
  }
  return audio;
}

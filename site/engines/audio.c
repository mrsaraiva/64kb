#include "data.h"
static float mn(float x, float y) { return x < y ? x : y; }

static float audio[2 * N], wave[4096];
extern double sin(double);
float *render(void) {
  unsigned seed = 137;
  for (int i = 0; i < 4096; i++)
    wave[i] = sin(i * 6.2831853f / 4096);
  for (int j = 0; song[j] != 255 || song[j + 1] != 255; j += 5) {
    int k = song[j + 2], n = song[j + 4] * 6000;
    unsigned d = increments[song[j + 3]];
    for (int echo = 0; echo < 1 + (LOOP || k < 3); echo++) {
      int pos = (song[j] + 256 * song[j + 1]) * 6000 + echo * DELAY;
      float l = echo ? right[k] * wet : left[k],
            r = echo ? left[k] * wet : right[k];
      float a = 0, b = 1;
      unsigned ph = 0;
      if (LOOP)
        pos %= N;
      else
        d = increments[song[j + 3]];
      for (int i = 0; i < n && pos < N; i++, pos++) {
        ph += d;
        float f = wave[ph >> 20];
#if LOOP
        // Pocket Universe wraps the echo and carries the water glide into it.
        if (k == 1) {
          int t = ph >> 27;
          f = ((t < 16 ? t : 31 - t) * 2 - 15) * tri;
        } else if (k == 4)
          f = ((int)(ph >> 31) * 2 - 1) * pulse;
        else {
          f += wave[(ph * 3) >> 20] * modulation[k] * b;
          if (k == 6)
            d = __builtin_nearbyintf(d * glide);
        }
#else
        if (k == 3)
          d = __builtin_nearbyintf(d * .99976f);
        else if (k == 4 || k == 5) {
          seed = seed * 1664525 + 1013904223;
          f = (k == 4 ? f * .48f : 0) + (int)seed * .00000000046566f;
        } else {
          float mod =
              wave[(ph * (k == 1 ? BASS : 3)) >> 20] * indexDepth[k] * b * b;
          if (k == 1)
            mod = mod * b * b * b;
          f = wave[((ph >> 20) + (int)__builtin_nearbyintf(mod)) & 4095];
          if (k == 8)
            d = __builtin_nearbyintf(d * rev);
        }
#endif
        a = mn(1, a + rise[k]);
        f *= mn(a, (n - i) * release);
        f *= b;
        b *= decay[k];
        audio[2 * pos] += f * l;
        audio[2 * pos + 1] += f * r;
        if (LOOP && pos == N - 1)
          pos = -1;
      }
    }
  }
  for (int i = 0; i < 2 * N; i++) {
    float a = audio[i] * gain;
    audio[i] = a / __builtin_sqrtf(1 + a * a);
  }
  return audio;
}

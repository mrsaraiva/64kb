// Soundings. Four 32-bit phase accumulators, one 6000-sample row per eighth
// second.
#include "data.h"

static float music[N][2];

float *render(void) {
  unsigned phase[4] = {0}, delta[4] = {0}, seed = 197;
  float level[4] = {0}, env[4] = {0}, filter[4] = {0};
  float thunder = 0, wind = 0, bass = 0;
  for (int row = 0; row < N / 6000; row++) {
    for (int k = 0; k < 4; k++) {
      int pitch = song[4 * row + k];
      if (!pitch)
        continue;
      if (pitch == 255) {
        level[k] = 0;
        continue;
      }
      level[k] = k == 3 ? pitch : levels[k];
      delta[k] = increments[pitch];
    }
    // Delay thunder by two rows relative to the five lightning flashes.
    if (row == 26 || row == 98 || row == 194 || row == 290 || row == 306)
      thunder = 1.24f;
    for (int i = row * 6000; i < (row + 1) * 6000; i++) {
      float l = 0, r = 0;
      for (int k = 0; k < 4; k++) {
        phase[k] += delta[k];
        float sample;
        if (k < 2) {
          sample = ((phase[k] < (0x40000000u >> k) ? 8 : 0) - 2 + k) * pulse;
        } else if (k == 2) {
          int ramp = phase[k] >> 27;
          if (ramp >= 16)
            ramp ^= 31;
          sample = (2 * ramp - 15) * tri;
        } else {
          seed = seed * 1664525u + 1013904223u;
          sample = (int)seed * storm;
          wind += (sample - wind) * air;
          bass += (wind - bass) * boom;
          float weather = wind * rain[row] + bass * thunder;
          l += weather;
          r += weather;
          thunder *= tail;
        }
        env[k] += (level[k] - env[k]) * attack[k];
        level[k] *= fall[k];
        filter[k] += (sample * env[k] - filter[k]) * tame[k];
        l += filter[k] * panL[k];
        r += filter[k] * panR[k];
      }
      if (i >= 9000) {
        l += music[i - 9000][1] * echo;
        r += music[i - 9000][0] * echo;
      }
      float f = (N - i) * fade;
      if (f > 1)
        f = 1;
      music[i][0] = l * f * gain;
      music[i][1] = r * f * gain;
    }
  }
  return music[0];
}

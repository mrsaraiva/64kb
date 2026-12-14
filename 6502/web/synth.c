// Fugue in 6502 — Ricoh 2A03 APU synthesizer (WebAssembly port of score.asm).
// Five channels at 48 kHz stereo: 2 dynamic-duty pulses, 4-bit triangle bass,
// 15-bit LFSR noise percussion, and 7-bit quantized DPCM kick/bass accents.
#include "data.h"

static float music[N][2];

float *render(void) {
  unsigned phase[4] = {0}, delta[4] = {0};
  float level[4] = {0}, env[4] = {0}, filter[4] = {0};
  unsigned lfsr = 1u, noiseShort = 0u;
  float curNoiseFall = 0.0f;
  unsigned dpcmPhase = 0u;
  float dpcmDelta = 0.0f, dpcmEnv = 0.0f;

  for (int row = 0; row < N / 6000; row++) {
    for (int k = 0; k < 4; k++) {
      int a = song[4 * row + k];
      if (!a)
        continue;
      if (a == 255) {
        level[k] = 0.0f;
        continue;
      }
      if (k == 3) {
        delta[3] = noiseRate[a];
        level[3] = noiseLvl[a];
        curNoiseFall = noiseFall[a];
        noiseShort = (a == 1) ? 1u : 0u;
      } else {
        level[k] = levels[k];
        delta[k] = increments[a];
      }
    }

    if (row >= 64 && row < 496 && (row & 7) == 0) {
      dpcmPhase = 0u;
      dpcmDelta = 14500000.0f;
      dpcmEnv = 1.0f;
    }

    unsigned d1 = dutyP1[row >> 4];
    unsigned d2 = dutyP2[row >> 4];

    for (int i = row * 6000; i < (row + 1) * 6000; i++) {
      float l = 0.0f, r = 0.0f;
      for (int k = 0; k < 4; k++) {
        unsigned prev = phase[k];
        unsigned p = prev + delta[k];
        phase[k] = p;
        float sample;
        if (k < 2) {
          unsigned duty = (k == 0) ? d1 : d2;
          unsigned thresh = 0x20000000u << duty;
          int v = (p < thresh ? 8 : 0) - (int)(1u << duty);
          sample = (float)v * pulse;
        } else if (k == 2) {
          int ramp = (int)(p >> 27);
          if (ramp >= 16)
            ramp ^= 31;
          sample = (float)(ramp * 2 - 15) * tri;
        } else {
          if (p < prev) {
            unsigned tap = noiseShort ? (lfsr >> 6) : (lfsr >> 1);
            unsigned bit = (tap ^ lfsr) & 1u;
            lfsr = (lfsr >> 1) | (bit << 14);
          }
          sample = (float)((int)(lfsr & 1u) * 2 - 1);
        }

        float lvl = level[k];
        float e = env[k] + (lvl - env[k]) * attack[k];
        env[k] = e;
        level[k] = lvl * (k == 3 ? curNoiseFall : fall[k]);

        float flt = filter[k] + (sample * e - filter[k]) * tame[k];
        filter[k] = flt;
        l += flt * panL[k];
        r += flt * panR[k];
      }

      // Channel 4: 7-bit quantized DPCM kick/bass accent
      dpcmPhase += (unsigned)(int)dpcmDelta;
      dpcmDelta *= dpcmPitchDecay;
      if (dpcmDelta < dpcmMinDelta)
        dpcmDelta = dpcmMinDelta;
      int dr = (int)(dpcmPhase >> 27);
      if (dr >= 16)
        dr ^= 31;
      float ds = (float)(dr * 2 - 15) * tri * dpcmEnv;
      ds = (float)(int)(ds * dpcmQuant) * dpcmInvQuant * dpcmGain;
      l += ds;
      r += ds;
      dpcmEnv *= dpcmDecay;

      if (i >= 9000) {
        l += music[i - 9000][1] * echo;
        r += music[i - 9000][0] * echo;
      }

      float f = (float)(N - i) * fade;
      if (f > one)
        f = one;
      l = l * f * gain;
      r = r * f * gain;
      if (l > one)
        l = one;
      if (l < negOne)
        l = negOne;
      if (r > one)
        r = one;
      if (r < negOne)
        r = negOne;

      music[i][0] = l;
      music[i][1] = r;
    }
  }
  return music[0];
}

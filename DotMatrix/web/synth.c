// Nocturne on the Pocket Line — DMG-01 4-Channel APU synthesizer (WebAssembly port of score.asm).
// Four authentic Game Boy DMG-01 channels at 48 kHz stereo:
//   CH1 Pulse 1 (12.5% / 25% / 50% duty + NR10 pitch-sweep accents)
//   CH2 Pulse 2 (12.5% / 25% / 50% duty, opposite NR51 stereo pan)
//   CH3 4-bit 32-step custom Wave RAM (warm bass / Act III storm grit)
//   CH4 15-bit / 7-bit LFSR noise percussion
//   + atmospheric filtered stereo LFSR rainbed, rhythmic rail-clack & Act III storm thunder.
#include "data.h"

static float music[N][2];

float *render(void) {
  unsigned phase[4] = {0}, delta[4] = {0};
  float level[4] = {0}, env[4] = {0}, filter[4] = {0};
  unsigned lfsr = 0x4A31u, noiseShort = 0u, sweepOn = 0u;
  float curNoiseFall = 0.0f;
  unsigned rainLfsr = 0x7F1Du;
  float rainFiltL = 0.0f, rainFiltR = 0.0f;
  float clackEnv = 0.0f, thunderEnv = 0.0f, thunderFilt = 0.0f;

  for (int row = 0; row < N / 6000; row++) {
    sweepOn = 0u;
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
        if (k == 0 && (row & 63) == 0)
          sweepOn = 1u;
      }
    }

    // Rail-clack in Acts II & III (rows 128..383)
    if (row >= 128 && row < 384) {
      int m = row & 7;
      if (m == 0 || m == 2)
        clackEnv = 1.0f;
    }
    // Distant storm thunder rumble in Act III (rows 256..383, every 32 rows)
    if (row >= 256 && row < 384 && (row & 31) == 0) {
      thunderEnv = 1.0f;
    }

    unsigned d1 = dutyP1[row >> 4];
    unsigned d2 = dutyP2[row >> 4];
    float rainGain = rainGainAct[row >> 7];

    for (int i = row * 6000; i < (row + 1) * 6000; i++) {
      float l = 0.0f, r = 0.0f;
      for (int k = 0; k < 4; k++) {
        if (k == 0 && sweepOn) {
          delta[0] = (unsigned)(int)((float)(int)delta[0] * sweepMul);
        }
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
          unsigned idx = p >> 27;
          unsigned w = (row >= 256 && row < 384) ? waveStorm[idx] : waveSoft[idx];
          sample = (float)((int)w * 2 - 15) * waveScale;
        } else {
          if (p < prev) {
            unsigned bit = ((lfsr >> 1) ^ lfsr) & 1u;
            lfsr = (lfsr >> 1) | (bit << 14);
            if (noiseShort)
              lfsr = (lfsr & ~(1u << 6)) | (bit << 6);
          }
          sample = (float)((int)(lfsr & 1u) * 2 - 1);
        }

        float lvl = level[k];
        float e = (lvl - env[k]) * attack[k] + env[k];
        env[k] = e;
        level[k] = lvl * (k == 3 ? curNoiseFall : fall[k]);

        float flt = (sample * e - filter[k]) * tame[k] + filter[k];
        filter[k] = flt;
        l += flt * panL[k];
        r += flt * panR[k];
      }

      // Dedicated 15-bit LFSR rainbed + rail-clack + thunder rumble
      unsigned rbit = ((rainLfsr >> 1) ^ rainLfsr) & 1u;
      rainLfsr = (rainLfsr >> 1) | (rbit << 14);

      float rawL = (float)((int)(rainLfsr & 1u) * 2 - 1);
      float rl = (rawL - rainFiltL) * rainLP + rainFiltL;
      rainFiltL = rl;

      float rawR = (float)((int)((rainLfsr >> 3) & 1u) * 2 - 1);
      float rr = (rawR - rainFiltR) * rainLP + rainFiltR;
      rainFiltR = rr;

      l += rl * rainGain;
      r += rr * rainGain;

      float cl = rl * clackEnv * clackGain;
      l += cl;
      r += cl;
      clackEnv *= clackDecay;

      float tf = (rawL - thunderFilt) * thunderLP + thunderFilt;
      thunderFilt = tf;
      float th = tf * thunderEnv * thunderGain;
      l += th;
      r += th;
      thunderEnv *= thunderDecay;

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

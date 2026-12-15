// SID & Raster — MOS 6581 SID synthesizer (WebAssembly port of score.asm).
// Sweeping PWM pulse lead, 50 Hz 3-note chord arpeggio + ring modulation,
// resonant 6581 state-variable filtered sawtooth bass, 23-bit LFSR noise,
// and pitch-swept SID triangle kick accents at 48 kHz stereo.
#include "data.h"

static float music[N][2];

float *render(void) {
  unsigned phase[4] = {0}, delta[4] = {0};
  float level[4] = {0}, env[4] = {0};
  float curNoiseFall = 0.0f;
  unsigned lfsr = 0x7ffff8u;
  unsigned v2Root = 0u, arpCount = 0u, arpStep = 0u;
  unsigned pwmPhase = 0u, fltPhase = 0u;
  float svfLP = 0.0f, svfBP = 0.0f;
  unsigned kickPhase = 0u;
  float kickDelta = 0.0f, kickEnv = 0.0f;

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
      } else {
        level[k] = levels[k];
        if (k == 1) {
          v2Root = (unsigned)a;
          arpStep = 0u;
          arpCount = 0u;
        }
        delta[k] = increments[a];
      }
    }

    if (row >= 64 && row < 496 && (row & 7) == 0) {
      kickPhase = 0u;
      kickDelta = 16500000.0f;
      kickEnv = 1.0f;
    }

    unsigned bar = (unsigned)(row >> 4);

    for (int i = row * 6000; i < (row + 1) * 6000; i++) {
      arpCount++;
      if (arpCount >= 960u) {
        arpCount = 0u;
        arpStep++;
        if (arpStep >= 3u)
          arpStep = 0u;
        if (v2Root != 0u) {
          unsigned n = v2Root;
          if (arpStep == 1u)
            n += arpInt1[bar];
          else if (arpStep == 2u)
            n += arpInt2[bar];
          if (n > 108u)
            n = 108u;
          delta[1] = increments[n];
        }
      }

      pwmPhase += 37500u;
      fltPhase += 18750u;

      float l = 0.0f, r = 0.0f;
      for (int k = 0; k < 4; k++) {
        unsigned prev = phase[k];
        unsigned p = prev + delta[k];
        phase[k] = p;
        float sample;
        if (k == 0) {
          unsigned d = pwmPhase >> 16;
          if (d & 0x8000u)
            d ^= 0xffffu;
          float duty = (float)(int)d * inv32k * pwmDepth + pwmBase;
          float ph = (float)(int)(p >> 17) * inv32k;
          sample = -duty;
          if (ph < duty)
            sample += one;
        } else if (k == 1) {
          int ramp = (int)(p >> 27);
          if (ramp >= 16)
            ramp ^= 31;
          sample = (float)(ramp * 2 - 15) * triScale;
          if (ringMode[bar] && (phase[2] & 0x80000000u))
            sample *= negOne;
        } else if (k == 2) {
          float in = (float)(int)p * inv2G;
          unsigned fd = fltPhase >> 16;
          if (fd & 0x8000u)
            fd ^= 0xffffu;
          float cut = (float)(int)fd * inv32k * fltDepth + fltBase;
          float hp = in - svfLP - svfBP * svfQ;
          svfBP += hp * cut;
          svfLP += svfBP * cut;
          sample = svfLP * lpMix + svfBP * bpMix;
        } else {
          if (p < prev) {
            unsigned bit = ((lfsr >> 22) ^ (lfsr >> 17)) & 1u;
            lfsr = ((lfsr << 1) | bit) & 0x7fffffu;
          }
          sample = (float)((int)(lfsr & 1u) * 2 - 1);
        }

        float lvl = level[k];
        float e = (lvl - env[k]) * attack[k] + env[k];
        env[k] = e;
        level[k] = lvl * (k == 3 ? curNoiseFall : fall[k]);
        float out = sample * e;
        l += out * panL[k];
        r += out * panR[k];
      }

      // SID pitch-swept triangle kick accent
      kickPhase += (unsigned)(int)kickDelta;
      kickDelta *= kickPitchDecay;
      if (kickDelta < kickMinDelta)
        kickDelta = kickMinDelta;
      int kr = (int)(kickPhase >> 27);
      if (kr >= 16)
        kr ^= 31;
      float ks = (float)(kr * 2 - 15) * triScale * kickEnv * kickGain;
      l += ks;
      r += ks;
      kickEnv *= kickDecay;

      if (i >= 12000) {
        l += music[i - 12000][1] * echo;
        r += music[i - 12000][0] * echo;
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

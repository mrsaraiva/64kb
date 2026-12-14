// Standalone WebAssembly port of Z80/src/score.asm (SN76489 PSG 4-channel + SFX).
// Matches native x86-64 SSE float32 PCM output without libc.
#include "data.h"

static float music[N][2];

float *render(void) {
  unsigned pol = 0;
  for (unsigned p = 0;; p += 5) {
    unsigned row = (unsigned)song[p] | ((unsigned)song[p + 1] << 8);
    if (row == 65535u)
      break;
    unsigned start = row * 6000u;
    unsigned voice = song[p + 2];
    unsigned pitch = song[p + 3];
    unsigned delta0 = increments[pitch];
    unsigned dur = (unsigned)song[p + 4] * 6000u;
    float gL = left[voice];
    float gR = right[voice];
    int passes = (voice == 2u || voice == 3u) ? 1 : 2;
    pol ^= 0x80000000u;
    unsigned phase = pol;
    float att = 0.0f;
    float env = 1.0f;
    unsigned lfsr = 0x5A35u;
    for (int pass = 0; pass < passes; pass++) {
      unsigned idx = start;
      unsigned rem = dur;
      unsigned delta = delta0;
      while (rem > 0u) {
        float s;
        if (voice == 3u) {
          if (pitch < 52u) {
            phase += delta;
            s = (float)((int)(phase >> 31) * 2 - 1);
            delta = (unsigned)(int)__builtin_rintf((float)(int)delta * sweepDown);
          } else {
            unsigned prev = phase;
            phase += delta;
            if (phase < prev) {
              unsigned bit = ((lfsr >> 3) ^ lfsr) & 1u;
              lfsr = (lfsr >> 1) | (bit << 15);
            }
            s = (float)((int)(lfsr & 1u) * 2 - 1);
          }
        } else {
          phase += delta;
          s = (float)((int)(phase >> 31) * 2 - 1);
          if (voice == 4u && pitch >= 72u)
            delta = (unsigned)(int)__builtin_rintf((float)(int)delta * sweepUp);
        }
        att += rise[voice];
        if (att > 1.0f)
          att = 1.0f;
        float rel = (float)(int)rem * release;
        float a = rel < att ? rel : att;
        s = s * a * env;
        env *= decay[voice];
        if (idx < N) {
          music[idx][0] += s * gL;
          music[idx][1] += s * gR;
        }
        idx++;
        rem--;
      }
      if (pass == 0 && passes == 2) {
        start += 9000u;
        if (start >= N)
          break;
        phase = pol ^ 0x80000000u;
        att = 0.0f;
        env = 1.0f;
        lfsr = 0x25CAu;
        gL = right[voice] * wet;
        gR = left[voice] * wet;
      }
    }
  }
  for (unsigned i = 0; i < N; i += 2) {
    float f = 1.0f;
    if (i < 2400u)
      f = (float)(int)i / fadeInLen;
    else if (N - i < 48000u)
      f = (float)(int)(N - i) / fadeOutLen;
    for (unsigned k = 0; k < 2; k++) {
      for (unsigned c = 0; c < 2; c++) {
        float v = music[i + k][c] * gain;
        v = (v / __builtin_sqrtf(v * v + 1.0f)) * f;
        music[i + k][c] = v;
      }
    }
  }
  return music[0];
}

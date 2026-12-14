// Stereo renderer for the modal instruments and location sounds in score.asm.
#include "data.h"
extern double sin(double), cos(double);
static float music[N][2], sines[4096], line[2048];
static int gate;
static float level, tail;
static float min(float a, float b) { return a < b ? a : b; }
static int end(int t, int len) { return t + len < N ? t + len : N; }
#ifdef CARILLON
#define left panL
#define right panR
#endif
static void mix(int i, int pan, float x) {
  music[i][0] += x * left[pan];
  music[i][1] += x * right[pan];
}
#ifndef CARILLON
static void note(int t, const float *spec, int pitch, int pan) {
  if (!pitch)
    return;
  float hz = frequency;
  while (pitch--)
    hz *= ratio;
#ifdef SERTAO
  if (spec == skin)
    hz *= headPitch;
#endif
  int stop = end(t, min(gate, spec[1]));
  float attack = 1.f / spec[0];
  for (const float *p = spec + 2; *p; p += 3) {
    float w = hz * p[0], loss = p[2], a = 0, b = p[1] * level;
    float c = (float)cos(w) * loss, s = (float)sin(w) * loss;
#ifdef ENSEMBLE
    float step = w * phaseScale;
    unsigned phase = 0, lfo = (p - spec) * 4 * 8439191,
             inc = __builtin_nearbyintf(step);
#ifdef SERTAO
    float approach = step * scoop;
    lfo += t * 31373u;
    unsigned rate = (t * 31373u & 65535) + 429000;
#else
    unsigned rate = 478293;
#endif
#endif
    for (int i = t; i < stop; i++) {
      float env = min(1, min((i - t) * attack, (stop - i) * tail));
#ifdef ENSEMBLE
      if (spec == strings || spec == flute) {
        phase += inc + (int)__builtin_nearbyintf(sines[lfo >> 20] *
                                                 vibratoDepth * env * step);
#ifdef SERTAO
        if (spec != strings) {
          phase -= (int)__builtin_nearbyintf(approach);
          approach *= glide;
        }
#endif
        lfo += rate;
        mix(i, pan, env * (sines[phase >> 20] * b));
        b *= loss;
      } else
#endif
      {
        mix(i, pan, env * a);
        float old = a;
        a = a * c + b * s;
        b = b * c - old * s;
#ifdef ENSEMBLE
#ifdef SERTAO
        if (spec == skin && i - t < 1870) {
          s *= drumDrop;
          c = __builtin_sqrtf(1 - s * s) * loss;
        }
#endif
        if (spec == bird) {
          s *= sweep;
          c = __builtin_sqrtf(1 - s * s) * loss;
        }
#endif
      }
    }
  }
}
static void noise(int t, const float *p) {
  unsigned seed = t;
  for (int ch = 0; ch < 2; ch++) {
    float filter = 0, env = 0, amp = p[3] * level, attack = 1.f / p[1];
    int stop = end(t, (int)p[0]);
    for (int i = t; i < stop; i++) {
      seed = seed * 1664525 + 1013904223;
      filter += ((int)seed * amp - filter) * p[2];
      env = min(1, env + attack);
      music[i][ch] += min((stop - i) * tail, env) * filter;
      amp *= p[4];
    }
  }
}
#endif
#ifdef ENSEMBLE
#ifdef SERTAO
#include "terra.h"
static int bassString;
#endif
// Two detuned strings with a fractional delay and a damped feedback loop.
static void pluck(int t, int pitch, int pan) {
  float period = tau / frequency;
  while (pitch--)
    period /= ratio;
  float damping = damp, amplitude = level;
#ifdef SERTAO
  unsigned seed = t;
  if (bassString) {
    damping = bassDamp;
    amplitude *= bassPick;
  }
  period = period * detune[pan] - .5f;
#else
  // Paper Tiger pans its final pluck to slot 2, occupied by sweep in NASM.
  period = period * (pan == 2 ? sweep : detune[pan]) - .5f;
#endif
  int len = period;
  float f = period - len, delta = tau / len;
  for (int j = 0; j < len; j++) {
    double x = j * delta;
    double excitation =
        sin(x) * mainvol + sin(x * 2) * second + sin(x * 5) * third;
#ifdef SERTAO
    seed = seed * 1664525 + 1013904223;
    excitation += (double)(int)seed * nail;
#endif
    line[j] = excitation;
  }
  float prev = 0, last = 0;
  for (int i = t, j = 0, stop = end(t, gate); i < stop; i++) {
    float x = line[j], y = x * (1 - f) + prev * f;
    line[j] = (y + last) * damping;
    last = y;
    prev = x;
    x *= min(1, (stop - i) * release);
    x *= amplitude;
#ifdef SERTAO
    wood[i] += x;
#endif
    mix(i, pan, x);
    if (++j == len)
      j = 0;
  }
}
#endif
#ifdef CARILLON
static void bells(void) {
  unsigned seed = 1234567;
  int next = 38400, interval = 8200;
  float rail = 0, filter = 0, energy = 0;
  for (int i = 38400; i < 144000; i++) {
    seed = seed * 1664525 + 1013904223;
    float x = (int)seed * roughness;
    if (i == next) {
      rail = 1;
      interval = interval * 93 / 128 + 470;
      next += interval;
    }
    rail *= damping;
    filter += (x - filter) * lowpass;
    energy += friction;
    music[i][0] = (x * rail + filter) * energy * min(1, (144000 - i) * release);
    music[i][1] = music[i][0] * slow;
  }
  for (int i = 0; i < 384; i++) {
    int pitch = __builtin_abs(song[i]);
    if (!pitch)
      continue;
    float hz = baseHz;
    while (pitch--)
      hz *= twelfth;
    int pan = i % 4, t = i / 4 * 24000 + (pan == 1 ? 12000 : 0);
    seed = 124231;
    float amp = contact;
    for (int j = t; j < t + 1600; j++) {
      seed = seed * 1664525 + 1013904223;
      mix(j, pan, (int)seed * amp);
      amp *= damping;
    }
    for (int k = 0; k < 27; k += 3) {
      float w = hz * partials[k], a = 0, b = partials[k + 1],
            loss = partials[k + 2];
      if (pan >= 2)
        loss = 1 + (loss - 1) * slow;
      float c = (float)cos(w) * loss, s = (float)sin(w) * loss;
      for (int j = t, stop = end(t, 288000); j < stop; j++) {
        mix(j, pan, a * min(1, (stop - j) * release));
        float prev = a;
        a = a * c + b * s;
        b = b * c - prev * s;
      }
    }
  }
}
#endif
#ifdef PALIMPSEST
static void printmaking(void) {
  gate = N;
  level = 1;
  tail = release;
  noise(9000, scrape);
  noise(48000 * 39, storm);
  noise(48000 * 39 + 7200, rain);
  note(48000 * 6, bell, 76, 1);
  note(48000 * 12, bell, 71, 0);
  note(48000 * 34, whistle, 71, 0);
  note(48000 * 34 + 86000, whistle, 76, 1);
  note(48000 * 49, bell, 71, 0);
  note(48000 * 60, bell, 76, 1);
  for (int t = 192000, i = 0; t < N; t += 96000, i += 8) {
    if (t < 40 * 48000) {
      note(t, thud, 35, 2);
      noise(t, strike);
      noise(t + 15600, peel);
      if (t >= 16 * 48000) {
        note(t + 48000, thud, 42, 3);
        noise(t + 48000, strike);
      }
      if (t >= 28 * 48000)
        for (int j = 0; j < 8; j++)
          noise(t + j * 12000, piston);
    }
    note(t, bass, song[i], 2);
    for (int j = 1; j < 4; j++)
      note(t, string, song[i + j], j - 1);
    for (int j = 0; j < 4; j++) {
      int first = t + j * 24000;
      note(first, pluck, song[i + 4 + j], j);
      if (t >= 20 * 48000 && t < 40 * 48000)
        note(first + 12000, pluck, song[i + j] + 12, j ^ 1);
    }
  }
}
#endif
float *render(void) {
#ifdef CARILLON
  bells();
#elif defined(PALIMPSEST)
  printmaking();
#else
  for (int i = 0; i < 4096; i++)
    sines[i] = sin(i * tau / 4096);
  int t;
  for (int i = 0; i + 6 < sizeof song; i += 7) {
    const unsigned char *p = song + i;

    int v = p[5];
    level = p[4] * velocityScale;
#ifdef SERTAO
    const int tick = 10000;
#else
    const int tick = 6000;
#endif
    gate = p[3] * tick;
    t = (p[0] + 256 * p[1]) * tick + (i * 719 & 511);
#ifdef SERTAO
    if (p[0] & 1)
      t += 496;
    bassString = v == 1;
    if (bassString)
      t = t > 328 ? t - 328 : 0;
    if (v == 7) {
      bowed(t, p[2], p[6]);
      continue;
    }
#endif
    tail = v == 2 ? slowOut : v >= 4 && v != 7 ? fastOut : release;
#ifdef SERTAO
    if (!v)
      noise(t, fret);
    if (bassString) {
      pluck(t, p[2], p[6]);
      level *= bassGain;
    }
    if (v == 4 || v == 5)
      noise(t, tip);
#endif
    if (!v) {
      pluck(t, p[2], p[6]);
      pluck(t + 293, p[2], 1);
    } else if (v == 6)
      noise(t, shaker);
    else {
      if (v == 3)
        noise(t, breath);
      note(t, voices[v], p[2], p[6]);
    }
  }
  gate = N;
  level = outsideLevel;
  tail = release;
#ifdef SERTAO
  outside();
#else
#include "cues.h"
#endif
#endif
  static float echoes[4][6917];
  int delay[] = {3217, 4241, 5501, 6917};
  for (int i = 0; i < N; i++) {
#ifdef SERTAO
    music[i][0] += wood[i];
    music[i][1] += wood[i] * woodPan;
    music[i][0] += solo[i];
    music[i][1] += solo[i] * bowPan;
#endif
    float sum = music[i][0] + music[i][1];
    for (int k = 0; k < 4; k++) {
      float *slot = &echoes[k][i % delay[k]], old = *slot;
      *slot = old * feedback[k] + sum;
      music[i][k & 1] += old * wet;
    }
    for (int k = 0; k < 2; k++) {
      float x = music[i][k] * gain;
      music[i][k] = x / __builtin_sqrtf(1 + x * x) * min(1, (N - i) * fadeRate);
    }
  }
  return music[0];
}

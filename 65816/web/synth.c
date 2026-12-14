// Standalone WASM port of 65816/src/score.asm (SPC700-inspired 8-voice synth).
#include "data.h"

extern double sin(double), cos(double);

static float music[N][2], sines[4096], line[1024];
static float echoes[4][13411], echoLp[4];
static int gate;
static float level, tail;

static float fmin1(float a, float b) { return a < b ? a : b; }
static int clampEnd(int t, int len) { return t + len < N ? t + len : N; }

static void mix(int i, int pan, float x) {
  music[i][0] += x * left[pan];
  music[i][1] += x * right[pan];
}

static void note(int t, const float *spec, int pitch, int pan) {
  if (!pitch)
    return;
  float hz = frequency;
  while (pitch--)
    hz *= ratio;
  int maxLen = (int)spec[1];
  int stop = clampEnd(t, gate < maxLen ? gate : maxLen);
  float attack = 1.f / spec[0];
  int isVib = (spec == strings || spec == flute || spec == choir);
  for (const float *p = spec + 2; *p; p += 3) {
    float w = hz * p[0], loss = p[2], a = 0.f, b = p[1] * level;
    float c = (float)cos(w) * loss, s = (float)sin(w) * loss;
    float step = w * phaseScale;
    unsigned phase = 0u, lfo = (unsigned)((p - spec) * 4) * 8439191u;
    int inc = (int)__builtin_nearbyintf(step);
    for (int i = t; i < stop; i++) {
      float env = fmin1(1.f, fmin1((i - t) * attack, (stop - i) * tail));
      if (isVib) {
        phase += (unsigned)(inc + (int)__builtin_nearbyintf(
                                      sines[lfo >> 20] * vibratoDepth * env *
                                      step));
        lfo += 452107u;
        mix(i, pan, env * (sines[phase >> 20] * b));
        b *= loss;
      } else {
        mix(i, pan, env * a);
        float old = a;
        a = a * c + b * s;
        b = b * c - old * s;
      }
    }
  }
}

static void noise(int t, const float *p) {
  unsigned seed = (unsigned)t;
  int stop = clampEnd(t, (int)p[0]);
  float attack = 1.f / p[1];
  for (int ch = 0; ch < 2; ch++) {
    float filter = 0.f, env = 0.f, amp = p[3] * level;
    for (int i = t; i < stop; i++) {
      seed = seed * 1664525u + 1013904223u;
      filter += ((int)seed * amp - filter) * p[2];
      env = fmin1(1.f, env + attack);
      music[i][ch] += fmin1((stop - i) * tail, env) * filter;
      amp *= p[4];
    }
  }
}

static void pluck(int t, int pitch, int pan) {
  float period = tau / frequency;
  while (pitch--)
    period /= ratio;
  period = period * detune[pan] - 0.5f;
  int len = (int)period;
  float f = period - (float)len, delta = tau / (float)len;
  for (int j = 0; j < len; j++) {
    double x = j * delta;
    line[j] =
        (float)(sin(x) * mainvol + sin(x * 2.0) * second + sin(x * 5.0) * third);
  }
  float prev = 0.f, last = 0.f;
  int stop = clampEnd(t, gate);
  for (int i = t, j = 0; i < stop; i++) {
    float x = line[j];
    float y = x * (1.f - f) + prev * f;
    line[j] = (y + last) * damp;
    last = y;
    prev = x;
    float out = x * fmin1(1.f, (stop - i) * release) * level;
    mix(i, pan, out);
    if (++j == len)
      j = 0;
  }
}

float *render(void) {
  for (int i = 0; i < 4096; i++)
    sines[i] = (float)sin((double)i * (double)tau / 4096.0);

  for (int i = 0; i + 6 < (int)sizeof(song); i += 7) {
    const unsigned char *p = song + i;
    int t = ((int)p[0] + 256 * (int)p[1]) * 6000 + ((i * 719) & 255);
    level = (float)p[4] * velocityScale;
    gate = (int)p[3] * 6000;
    int v = p[5], pan = p[6];
    tail = (v == 6) ? fastOut : (v == 2 || v == 4) ? slowOut : release;
    if (v == 0) {
      pluck(t, p[2], pan);
      pluck(t + 211, p[2], pan ^ 1);
    } else {
      if (v == 3)
        noise(t, breath);
      note(t, voices[v], p[2], pan);
    }
  }

  // Ambient cues matching .ambient in score.asm.
  gate = N;
  level = ambientLevel;
  tail = release;
  noise(48000 * 2, wind);
  note(48000 * 13, chime, 86, 0);
  note(48000 * 13 + 11000, chime, 90, 1);
  note(48000 * 13 + 22000, chime, 93, 2);
  noise(48000 * 37, water);
  noise(48000 * 46, water);
  note(48000 * 46, chime, 81, 1);
  note(48000 * 46 + 16000, chime, 88, 0);
  noise(48000 * 59, wind);

  // 4-tap warm SPC700-style low-pass filtered stereo echo & soft saturation.
  static const int delay[4] = {6733, 8629, 10937, 13411};
  for (int i = 0; i < N; i++) {
    float sum = music[i][0] + music[i][1];
    for (int k = 0; k < 4; k++) {
      float *slot = &echoes[k][i % delay[k]];
      float old = *slot;
      float lp = echoLp[k] + (old - echoLp[k]) * echoLpCoef;
      echoLp[k] = lp;
      *slot = lp * feedback[k] + sum;
      music[i][k & 1] += lp * wet;
    }
    float fade = fmin1(1.f, (float)(N - i) * fadeRate);
    for (int k = 0; k < 2; k++) {
      float x = music[i][k] * gain;
      music[i][k] = x / __builtin_sqrtf(1.f + x * x) * fade;
    }
  }
  return music[0];
}

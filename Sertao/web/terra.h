// Terra de Dentro. The finger and bridge return waves to the bow.
static float solo[N], wood[N];
static void bowed(int t, int pitch, int pan) {
  float period = tau / frequency;
  while (pitch--)
    period /= ratio;
  int shortEnd = __builtin_nearbyintf(period * contact);
  period = period - shortEnd - .5f;
  float bridge[512], neck[512];
  for (int j = 0; j < 512; j++)
    bridge[j] = neck[j] = 0;
  unsigned phase = t * 132721u, rate = (phase & 65535) + 451000, seed = t;
  float previous = 0, gliss = (pan & 1) ? -slide : slide, dc = 0, tone = 0,
        inv = 1.f / gate;
  for (int i = t, stop = end(t, gate); i < stop; i++) {
    float age = i - t, u = age * inv, curve = u * (1 - u) * span;
    float weight = curve * swelling + soft, attack = min(1, age * grow);
    float env = min(min(1, age * rise), (stop - i) * fall) * weight;
    float length =
        (attack * attack * weight * sines[phase >> 20] * vib + gliss + 1) *
        period;
    phase += rate;
    gliss *= settle;
    int delay = length, j = (i - delay) & 511;
    float a =
        (neck[j] + (neck[(j - 1) & 511] - neck[j]) * (length - delay)) * finger;
    float x = bridge[(i - shortEnd) & 511], b = (x + previous) * .5f * loss;
    previous = x;
    seed = seed * 1664525 + 1013904223;
    float v = level * speed + (int)seed * rosin - a - b;
    float drag = __builtin_fabsf(v) * (curve * pressure + friction) + stick;
    drag *= drag;
    drag *= drag;
    v /= drag > 1 ? drag : 1;
    bridge[i & 511] = a += v;
    neck[i & 511] = b + v;
    a -= dc;
    dc += a * dcRate;
    tone += (a - tone) * toneRate;
    solo[i] += env * tone * bowLevel;
  }
}

// Eight parallel resonators, summed in the same order as the SSE banks.
static void resonate(float *bus, const float *m, float dry) {
  float last[8] = {0}, older[8] = {0}, x1 = 0, x2 = 0;
  for (int i = 0; i < N; i++) {
    float diff = bus[i] - x2;
    x2 = x1;
    x1 = bus[i];
    for (int k = 0; k < 8; k++) {
      int j = k + (k >= 4 ? 8 : 0);
      float y = last[k] * m[j] - older[k] * m[j + 4] + diff * m[j + 8];
      older[k] = last[k];
      last[k] = y;
    }
    float even = (last[0] + last[4]) + (last[2] + last[6]);
    float odd = (last[1] + last[5]) + (last[3] + last[7]);
    bus[i] = x1 * dry + (even + odd);
  }
}

static void outside(void) {
  note(81000, bell, 76, 1);
  note(99650, bell, 76, 1);
  note(249100, bell, 73, 2);
  note(305000, bell, 76, 1);
  note(371000, bell, 76, 1);
  for (int t = 1; t < N - 461000; t += 187033) {
    noise(t, wind);
    noise(t + 12619, grass);
  }
  noise(N - 450000, wind);
  unsigned seed = 124526;
  for (int t = 48000 * 21; t < 48000 * 68; t += (seed & 32767) + 10576) {
    seed = seed * 1664525 + 1013904223;
    int pitch = 104 + ((seed >> 8) & 3), pan = seed & 3;
    note(t, insect, pitch, pan);
    note(t + 3040, insect, pitch, pan);
    note(t + 5620, insect, pitch, pan);
  }
  for (int t = 48000 * 57; t < 48000 * 65; t += 2356) {
    note(t, wing, 39, 0);
    noise(t, flutter);
  }
  for (int t = 48000 * 65 + 9100; t < 48000 * 78; t += 207970) {
    note(t, bird, 91, 1);
    note(t + 9960, bird, 96, 1);
    note(t + 18600, bird, 94, 1);
    note(t + 59380, bird, 88, 0);
    note(t + 69800, bird, 93, 0);
  }
  resonate(solo, modes, dryBow);
  resonate(wood, woodModes, 0);
}

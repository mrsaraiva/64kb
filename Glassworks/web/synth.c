#include <stdint.h>

#define GW_SAMPLE_RATE 48000
#define GW_DURATION_SEC 72
#define GW_TOTAL_FRAMES (GW_SAMPLE_RATE * GW_DURATION_SEC)
#define GW_TOTAL_SAMPLES (GW_TOTAL_FRAMES * 2)
#define TAU 6.28318530717958647692

extern double sin(double x);
extern double cos(double x);

static inline float sinf_w(float x) { return (float)sin((double)x); }
static inline float sqrtf_w(float x) { return __builtin_sqrtf(x); }
static inline double sqrt_w(double x) { return __builtin_sqrt(x); }

static inline float expf_w(float x) {
    if (x < -88.0f) return 0.0f;
    if (x > 88.0f) x = 88.0f;
    float kf = x * 1.4426950408889634f;
    int k = (int)(kf + (kf >= 0.0f ? 0.5f : -0.5f));
    float f = (float)k;
    /* Cody-Waite high-precision reduction mod ln(2) */
    float r = (x - f * 0.693359375f) + f * 2.12194440e-4f;
    float p = 1.0f + r * (1.0f + r * (0.5f + r * (0.16666667f +
              r * (0.041666668f + r * (0.008333334f + r * (0.001388889f + r * 0.0001984127f))))));
    union { uint32_t u; float f; } sc;
    sc.u = (uint32_t)(k + 127) << 23;
    return p * sc.f;
}

static inline float tanhf_w(float x) {
    if (x > 10.0f) return 1.0f;
    if (x < -10.0f) return -1.0f;
    float e = expf_w(2.0f * x);
    return (e - 1.0f) / (e + 1.0f);
}

static void zero_floats(float *dst, uint32_t count) {
    volatile float *p = dst;
    for (uint32_t i = 0; i < count; i++) p[i] = 0.0f;
}

static void zero_ints(int *dst, uint32_t count) {
    volatile int *p = dst;
    for (uint32_t i = 0; i < count; i++) p[i] = 0;
}

typedef struct {
    float t0;
    float dur;
    float freq;
    float amp;
    float pan;
    float kind;
} NoteEvent;

static float smoothstepf(float a, float b, float x) {
    float t = (x - a) / (b - a);
    if (t < 0.0f) t = 0.0f;
    if (t > 1.0f) t = 1.0f;
    return t * t * (3.0f - 2.0f * t);
}

static uint32_t xorshift32(uint32_t *state) {
    uint32_t x = *state;
    x ^= x << 13;
    x ^= x >> 17;
    x ^= x << 5;
    *state = x;
    return x;
}

static float randf_signed(uint32_t *state) {
    return (float)(int32_t)xorshift32(state) * (1.0f / 2147483648.0f);
}

static void add_note(float *lr, const NoteEvent *ev) {
    float tail = (ev->kind < 0.5f) ? 2.8f : 3.6f;
    int s0 = (int)(ev->t0 * GW_SAMPLE_RATE);
    int s1 = (int)((ev->t0 + ev->dur + tail) * GW_SAMPLE_RATE);
    if (s0 < 0) s0 = 0;
    if (s1 > GW_TOTAL_FRAMES) s1 = GW_TOTAL_FRAMES;
    if (s1 <= s0) return;

    float panL = sqrtf_w(0.5f * (1.0f - ev->pan));
    float panR = sqrtf_w(0.5f * (1.0f + ev->pan));

    const float ratios[4] = {1.0f, 2.0f, 3.0f, 2.756f};
    const float pamps[4]  = {1.0f, 0.22f, 0.08f, 0.12f};

    double c[4], s[4], re[4], im[4];
    for (int k = 0; k < 4; k++) {
        double w = TAU * (double)(ev->freq * ratios[k]) / (double)GW_SAMPLE_RATE;
        c[k] = cos(w);
        s[k] = sin(w);
        re[k] = 1.0;
        im[k] = 0.0;
    }

    double vibW = TAU * 4.35 / (double)GW_SAMPLE_RATE;
    double vibC = cos(vibW), vibS = sin(vibW);
    double vRe = 1.0, vIm = 0.0;

    for (int i = s0; i < s1; i++) {
        float dt = (float)(i - s0) / (float)GW_SAMPLE_RATE;
        float env;
        if (ev->kind < 0.5f) {
            float atk = 1.0f - expf_w(-dt * 4.8f);
            float rel = (dt > ev->dur) ? expf_w(-(dt - ev->dur) * 1.35f) : 1.0f;
            float vib = 1.0f + 0.06f * (float)vIm * smoothstepf(0.25f, 0.9f, dt);
            env = atk * rel * vib;
        } else {
            float atk = 1.0f - expf_w(-dt * 260.0f);
            env = atk * expf_w(-dt * 1.15f);
        }

        float sig = 0.0f;
        for (int k = 0; k < 4; k++) {
            double nr = re[k] * c[k] - im[k] * s[k];
            double ni = re[k] * s[k] + im[k] * c[k];
            re[k] = nr;
            im[k] = ni;
            float modeDecay = (ev->kind < 0.5f)
                ? ((k == 3) ? expf_w(-dt * 2.5f) : 1.0f)
                : expf_w(-dt * (0.4f * (float)k * (float)k));
            sig += (float)ni * pamps[k] * modeDecay;
        }

        if ((i & 1023) == 0) {
            for (int k = 0; k < 4; k++) {
                double m = 1.0 / sqrt_w(re[k] * re[k] + im[k] * im[k]);
                re[k] *= m;
                im[k] *= m;
            }
            double vm = 1.0 / sqrt_w(vRe * vRe + vIm * vIm);
            vRe *= vm;
            vIm *= vm;
        }

        double nvr = vRe * vibC - vIm * vibS;
        double nvi = vRe * vibS + vIm * vibC;
        vRe = nvr;
        vIm = nvi;

        float val = sig * env * ev->amp;
        lr[i * 2]     += val * panL;
        lr[i * 2 + 1] += val * panR;
    }
}

static void add_pad_bed(float *lr) {
    const float freqs[6] = {73.416f, 110.000f, 146.832f, 174.614f, 329.628f, 369.994f};
    const float pans[6]  = {-0.15f,   0.18f,   -0.28f,    0.32f,   -0.40f,    0.38f};

    double c[6], s[6], re[6], im[6];
    double c2[6], s2[6], re2[6], im2[6];
    for (int k = 0; k < 6; k++) {
        double w = TAU * (double)freqs[k] / (double)GW_SAMPLE_RATE;
        c[k] = cos(w); s[k] = sin(w); re[k] = 1.0; im[k] = 0.0;
        double w2 = TAU * (double)(freqs[k] * 2.002f) / (double)GW_SAMPLE_RATE;
        c2[k] = cos(w2); s2[k] = sin(w2); re2[k] = 0.0; im2[k] = 1.0;
    }

    for (int i = 0; i < GW_TOTAL_FRAMES; i++) {
        float t = (float)i / (float)GW_SAMPLE_RATE;
        float masterFade = smoothstepf(0.2f, 3.0f, t) * (1.0f - smoothstepf(64.0f, 69.5f, t));
        if (masterFade <= 0.0001f) continue;

        float actIII = smoothstepf(33.0f, 39.0f, t);
        float weights[6];
        weights[0] = 0.11f * (1.0f - 0.35f * actIII);
        weights[1] = 0.09f;
        weights[2] = 0.08f * smoothstepf(4.0f, 12.0f, t);
        weights[3] = 0.06f * smoothstepf(6.0f, 14.0f, t) * (1.0f - smoothstepf(31.0f, 36.5f, t));
        weights[4] = 0.055f * smoothstepf(22.0f, 34.0f, t);
        weights[5] = 0.065f * actIII;

        float l = 0.0f, r = 0.0f;
        for (int k = 0; k < 6; k++) {
            double nr = re[k] * c[k] - im[k] * s[k];
            double ni = re[k] * s[k] + im[k] * c[k];
            re[k] = nr; im[k] = ni;

            double nr2 = re2[k] * c2[k] - im2[k] * s2[k];
            double ni2 = re2[k] * s2[k] + im2[k] * c2[k];
            re2[k] = nr2; im2[k] = ni2;

            float sig = ((float)ni + 0.25f * (float)ni2) * weights[k] * masterFade;
            float pL = sqrtf_w(0.5f * (1.0f - pans[k]));
            float pR = sqrtf_w(0.5f * (1.0f + pans[k]));
            l += sig * pL;
            r += sig * pR;
        }
        lr[i * 2]     += l;
        lr[i * 2 + 1] += r;

        if ((i & 1023) == 0) {
            for (int k = 0; k < 6; k++) {
                double m1 = 1.0 / sqrt_w(re[k]*re[k] + im[k]*im[k]);
                re[k] *= m1; im[k] *= m1;
                double m2 = 1.0 / sqrt_w(re2[k]*re2[k] + im2[k]*im2[k]);
                re2[k] *= m2; im2[k] *= m2;
            }
        }
    }
}

static void add_workshop_ambience(float *lr) {
    uint32_t rng = 0x64B1A55u;
    float lpL1 = 0.0f, lpL2 = 0.0f;
    float lpR1 = 0.0f, lpR2 = 0.0f;
    float bpBreath1 = 0.0f, bpBreath2 = 0.0f;
    float crackleEnv = 0.0f, crackleTone = 0.0f;

    for (int i = 0; i < GW_TOTAL_FRAMES; i++) {
        float t = (float)i / (float)GW_SAMPLE_RATE;
        float nL = randf_signed(&rng);
        float nR = randf_signed(&rng);

        float furnLevel = (1.0f - 0.72f * smoothstepf(26.0f, 40.0f, t))
                        * smoothstepf(0.3f, 2.5f, t)
                        * (1.0f - smoothstepf(66.5f, 70.5f, t));
        float turb = 0.75f + 0.25f * sinf_w(t * 1.45f) * (float)cos((double)(t * 0.62f));

        lpL1 = lpL1 * 0.985f + nL * 0.015f;
        lpL2 = lpL2 * 0.992f + lpL1 * 0.008f;
        lpR1 = lpR1 * 0.985f + nR * 0.015f;
        lpR2 = lpR2 * 0.992f + lpR1 * 0.008f;

        float roarL = (lpL2 * 3.8f + lpL1 * 0.8f) * furnLevel * turb * 0.95f;
        float roarR = (lpR2 * 3.8f + lpR1 * 0.8f) * furnLevel * turb * 0.72f;

        float breathEnv = smoothstepf(18.5f, 20.5f, t) * (1.0f - smoothstepf(27.0f, 30.0f, t));
        float nMid = 0.5f * (nL + nR);
        bpBreath1 = bpBreath1 * 0.88f + nMid * 0.12f;
        bpBreath2 = bpBreath2 * 0.96f + bpBreath1 * 0.04f;
        float breath = (bpBreath1 - bpBreath2) * breathEnv * 0.22f;

        if (t < 34.0f && (xorshift32(&rng) & 8191u) == 0u) {
            crackleEnv = 0.08f * furnLevel;
            crackleTone = 0.0f;
        }
        crackleTone = crackleTone * 0.65f + nL * crackleEnv;
        crackleEnv *= 0.993f;

        lr[i * 2]     += roarL + breath + crackleTone;
        lr[i * 2 + 1] += roarR + breath * 0.95f + crackleTone * 0.6f;
    }

    NoteEvent ping = {35.35f, 0.25f, 1174.66f, 0.085f, 0.08f, 1.0f};
    add_note(lr, &ping);
}

static float dline[6][2840];
static float lp[6];

static void apply_hall_reverb(float *lr) {
    static const int delays[6] = {1559, 1787, 2029, 2281, 2551, 2837};
    int idx[6];
    zero_floats(&dline[0][0], 6u * 2840u);
    zero_floats(lp, 6u);
    zero_ints(idx, 6u);

    const float fb = 0.77f;
    const float wet = 0.36f;

    for (int i = 0; i < GW_TOTAL_FRAMES; i++) {
        float inL = lr[i * 2];
        float inR = lr[i * 2 + 1];
        float inMono = 0.5f * (inL + inR);

        float tap[6];
        float sum = 0.0f;
        for (int k = 0; k < 6; k++) {
            float raw = dline[k][idx[k]];
            lp[k] = lp[k] * 0.62f + raw * 0.38f;
            tap[k] = lp[k];
            sum += tap[k];
        }

        float scale = sum * (2.0f / 6.0f);
        float outL = 0.0f, outR = 0.0f;
        for (int k = 0; k < 6; k++) {
            float next = (tap[k] - scale) * fb + ((k & 1) ? inR : inL) * 0.45f + inMono * 0.15f;
            dline[k][idx[k]] = next;
            if (++idx[k] >= delays[k]) idx[k] = 0;
            if (k & 1) outR += tap[k];
            else       outL += tap[k];
        }

        lr[i * 2]     = inL * 0.84f + outL * (wet * 0.38f);
        lr[i * 2 + 1] = inR * 0.84f + outR * (wet * 0.38f);
    }
}

static float out_lr[GW_TOTAL_SAMPLES];

float *render(void) {
    zero_floats(out_lr, GW_TOTAL_SAMPLES);
    add_pad_bed(out_lr);

    static const NoteEvent score[] = {
        { 2.8f, 3.4f, 293.66f, 0.15f, -0.22f, 0.0f},
        { 5.6f, 3.2f, 440.00f, 0.14f,  0.24f, 0.0f},
        { 9.2f, 3.0f, 349.23f, 0.13f, -0.15f, 0.0f},
        {12.4f, 3.4f, 329.63f, 0.13f,  0.18f, 0.0f},
        {15.4f, 2.8f, 440.00f, 0.13f, -0.10f, 0.0f},

        {18.4f, 1.8f, 293.66f, 0.14f, -0.35f, 0.0f},
        {19.6f, 1.8f, 349.23f, 0.13f,  0.32f, 0.0f},
        {20.8f, 2.0f, 440.00f, 0.14f, -0.25f, 0.0f},
        {22.2f, 2.2f, 523.25f, 0.13f,  0.28f, 0.0f},
        {23.8f, 2.2f, 440.00f, 0.13f, -0.18f, 0.0f},
        {25.4f, 2.6f, 392.00f, 0.12f,  0.22f, 0.0f},
        {27.6f, 2.4f, 329.63f, 0.13f, -0.30f, 0.0f},
        {29.6f, 2.8f, 440.00f, 0.14f,  0.26f, 0.0f},
        {31.8f, 3.2f, 587.33f, 0.14f, -0.12f, 0.0f},
        {33.8f, 3.0f, 659.25f, 0.12f,  0.18f, 0.0f},

        {36.2f, 3.2f, 739.99f, 0.13f, -0.32f, 0.0f},
        {36.4f, 0.4f,1174.66f, 0.11f,  0.42f, 1.0f},
        {37.8f, 0.4f,1479.98f, 0.09f, -0.38f, 1.0f},
        {39.2f, 3.0f, 880.00f, 0.12f,  0.28f, 0.0f},
        {40.6f, 0.4f,1318.51f, 0.10f,  0.34f, 1.0f},
        {42.0f, 3.2f, 659.25f, 0.13f, -0.22f, 0.0f},
        {43.5f, 0.4f,1108.73f, 0.09f, -0.44f, 1.0f},
        {45.0f, 3.4f, 587.33f, 0.14f,  0.14f, 0.0f},
        {46.6f, 0.4f,1479.98f, 0.09f,  0.36f, 1.0f},
        {48.2f, 3.2f, 739.99f, 0.13f, -0.28f, 0.0f},
        {49.8f, 0.4f,1760.00f, 0.075f, 0.25f, 1.0f},
        {51.4f, 3.4f, 880.00f, 0.12f,  0.30f, 0.0f},
        {53.0f, 0.4f,1318.51f, 0.09f, -0.32f, 1.0f},
        {54.4f, 3.6f, 659.25f, 0.12f, -0.10f, 0.0f},

        {56.8f, 4.2f, 587.33f, 0.13f, -0.24f, 0.0f},
        {57.2f, 4.0f, 739.99f, 0.11f,  0.24f, 0.0f},
        {58.8f, 0.4f,1174.66f, 0.08f,  0.38f, 1.0f},
        {61.2f, 4.2f, 440.00f, 0.13f, -0.18f, 0.0f},
        {61.6f, 3.8f, 659.25f, 0.11f,  0.22f, 0.0f},
        {63.4f, 0.4f,1479.98f, 0.065f,-0.25f, 1.0f},
        {64.8f, 2.8f, 293.66f, 0.12f,  0.00f, 0.0f}
    };
    int nNotes = (int)(sizeof(score) / sizeof(score[0]));
    for (int i = 0; i < nNotes; i++) {
        add_note(out_lr, &score[i]);
    }

    add_workshop_ambience(out_lr);
    apply_hall_reverb(out_lr);

    float xPrevL = 0.0f, yPrevL = 0.0f;
    float xPrevR = 0.0f, yPrevR = 0.0f;
    const float R = 0.9993f;

    for (int i = 0; i < GW_TOTAL_FRAMES; i++) {
        float t = (float)i / (float)GW_SAMPLE_RATE;
        float env = smoothstepf(0.0f, 0.45f, t) * (1.0f - smoothstepf(67.8f, 71.4f, t));

        float xL = out_lr[i * 2];
        float xR = out_lr[i * 2 + 1];

        float dcL = xL - xPrevL + R * yPrevL;
        xPrevL = xL; yPrevL = dcL;
        float dcR = xR - xPrevR + R * yPrevR;
        xPrevR = xR; yPrevR = dcR;

        out_lr[i * 2]     = tanhf_w(dcL * 1.45f) * env;
        out_lr[i * 2 + 1] = tanhf_w(dcR * 1.45f) * env;
    }

    return out_lr;
}

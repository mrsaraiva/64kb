#include "audio.h"
#include <math.h>
#include <string.h>

#define TAU 6.28318530717958647692

typedef struct {
    float t0;
    float dur;
    float freq;
    float amp;
    float pan;   /* -1..+1 */
    float kind;  /* 0 = bowed glass harmonica, 1 = struck crystal chime */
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

/* Render a single glass harmonica or crystal chime event using fast coupled phasors */
static void add_note(float *lr, const NoteEvent *ev) {
    float tail = (ev->kind < 0.5f) ? 2.8f : 3.6f;
    int s0 = (int)(ev->t0 * GW_SAMPLE_RATE);
    int s1 = (int)((ev->t0 + ev->dur + tail) * GW_SAMPLE_RATE);
    if (s0 < 0) s0 = 0;
    if (s1 > GW_TOTAL_FRAMES) s1 = GW_TOTAL_FRAMES;
    if (s1 <= s0) return;

    float panL = sqrtf(0.5f * (1.0f - ev->pan));
    float panR = sqrtf(0.5f * (1.0f + ev->pan));

    /* 4 partials: f0, 2*f0, 3*f0, and non-integer crystal rim mode 2.756*f0 */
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
            /* Bowed glass harmonica: smooth wet-finger swell + gentle release */
            float atk = 1.0f - expf(-dt * 4.8f);
            float rel = (dt > ev->dur) ? expf(-(dt - ev->dur) * 1.35f) : 1.0f;
            float vib = 1.0f + 0.06f * (float)vIm * smoothstepf(0.25f, 0.9f, dt);
            env = atk * rel * vib;
        } else {
            /* Struck crystal chime: instantaneous bright transient + long shimmer */
            float atk = 1.0f - expf(-dt * 260.0f);
            env = atk * expf(-dt * 1.15f);
        }

        float sig = 0.0f;
        for (int k = 0; k < 4; k++) {
            double nr = re[k] * c[k] - im[k] * s[k];
            double ni = re[k] * s[k] + im[k] * c[k];
            re[k] = nr;
            im[k] = ni;
            float modeDecay = (ev->kind < 0.5f)
                ? ((k == 3) ? expf(-dt * 2.5f) : 1.0f)
                : expf(-dt * (0.4f * (float)k * (float)k));
            sig += (float)ni * pamps[k] * modeDecay;
        }

        /* Periodic phasor renormalization to prevent floating-point drift */
        if ((i & 1023) == 0) {
            for (int k = 0; k < 4; k++) {
                double m = 1.0 / sqrt(re[k] * re[k] + im[k] * im[k]);
                re[k] *= m;
                im[k] *= m;
            }
            double vm = 1.0 / sqrt(vRe * vRe + vIm * vIm);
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

/* Warm evolving glass/cello pad bed across all 4 acts */
static void add_pad_bed(float *lr) {
    /* Frequencies: D2, A2, D3, F3, E4, F#4 */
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

        /* Act harmonic evolution: D Dorian (Act I-II) -> radiant D Major9 / Lydian (Act III-IV) */
        float actIII = smoothstepf(33.0f, 39.0f, t);
        float weights[6];
        weights[0] = 0.11f * (1.0f - 0.35f * actIII);                  /* D2 deep anchor */
        weights[1] = 0.09f;                                            /* A2 fifth */
        weights[2] = 0.08f * smoothstepf(4.0f, 12.0f, t);              /* D3 */
        weights[3] = 0.06f * smoothstepf(6.0f, 14.0f, t) * (1.0f - smoothstepf(31.0f, 36.5f, t)); /* F3 minor */
        weights[4] = 0.055f * smoothstepf(22.0f, 34.0f, t);            /* E4 ninth */
        weights[5] = 0.065f * actIII;                                  /* F#4 bright major third */

        float l = 0.0f, r = 0.0f;
        for (int k = 0; k < 6; k++) {
            double nr = re[k] * c[k] - im[k] * s[k];
            double ni = re[k] * s[k] + im[k] * c[k];
            re[k] = nr; im[k] = ni;

            double nr2 = re2[k] * c2[k] - im2[k] * s2[k];
            double ni2 = re2[k] * s2[k] + im2[k] * c2[k];
            re2[k] = nr2; im2[k] = ni2;

            float sig = ((float)ni + 0.25f * (float)ni2) * weights[k] * masterFade;
            float pL = sqrtf(0.5f * (1.0f - pans[k]));
            float pR = sqrtf(0.5f * (1.0f + pans[k]));
            l += sig * pL;
            r += sig * pR;
        }
        lr[i * 2]     += l;
        lr[i * 2 + 1] += r;

        if ((i & 1023) == 0) {
            for (int k = 0; k < 6; k++) {
                double m1 = 1.0 / sqrt(re[k]*re[k] + im[k]*im[k]);
                re[k] *= m1; im[k] *= m1;
                double m2 = 1.0 / sqrt(re2[k]*re2[k] + im2[k]*im2[k]);
                re2[k] *= m2; im2[k] *= m2;
            }
        }
    }
}

/* Workshop & furnace soundscape (only in 'audio' mode) */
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

        /* 1. Glory hole furnace combustion draft (strongest Act I, receding to distant hearth in III-IV) */
        float furnLevel = (1.0f - 0.72f * smoothstepf(26.0f, 40.0f, t))
                        * smoothstepf(0.3f, 2.5f, t)
                        * (1.0f - smoothstepf(66.5f, 70.5f, t));
        float turb = 0.75f + 0.25f * sinf(t * 1.45f) * cosf(t * 0.62f);

        lpL1 = lpL1 * 0.985f + nL * 0.015f;
        lpL2 = lpL2 * 0.992f + lpL1 * 0.008f;
        lpR1 = lpR1 * 0.985f + nR * 0.015f;
        lpR2 = lpR2 * 0.992f + lpR1 * 0.008f;

        /* Slight left-biased pan matching furnace on left (-0.55) */
        float roarL = (lpL2 * 3.8f + lpL1 * 0.8f) * furnLevel * turb * 0.95f;
        float roarR = (lpR2 * 3.8f + lpR1 * 0.8f) * furnLevel * turb * 0.72f;

        /* 2. Blowpipe air breath during Act II inflation (18.5..29.5s) */
        float breathEnv = smoothstepf(18.5f, 20.5f, t) * (1.0f - smoothstepf(27.0f, 30.0f, t));
        float nMid = 0.5f * (nL + nR);
        bpBreath1 = bpBreath1 * 0.88f + nMid * 0.12f;
        bpBreath2 = bpBreath2 * 0.96f + bpBreath1 * 0.04f;
        float breath = (bpBreath1 - bpBreath2) * breathEnv * 0.22f;

        /* 3. Subtle incandescent ember micro-crackles in Act I-II */
        if (t < 34.0f && (xorshift32(&rng) & 8191u) == 0u) {
            crackleEnv = 0.08f * furnLevel;
            crackleTone = 0.0f;
        }
        crackleTone = crackleTone * 0.65f + nL * crackleEnv;
        crackleEnv *= 0.993f;

        lr[i * 2]     += roarL + breath + crackleTone;
        lr[i * 2 + 1] += roarR + breath * 0.95f + crackleTone * 0.6f;
    }

    /* Subtle crystalline resonant ping at vessel bench placement / skylight strike (35.4s) */
    NoteEvent ping = {35.35f, 0.25f, 1174.66f, 0.085f, 0.08f, 1.0f};
    add_note(lr, &ping);
}

/* 6-line prime Feedback Delay Network stereo hall reverb */
static void apply_hall_reverb(float *lr) {
    static const int delays[6] = {1559, 1787, 2029, 2281, 2551, 2837};
    static float dline[6][2840];
    static float lp[6];
    int idx[6];

    memset(dline, 0, sizeof(dline));
    memset(lp, 0, sizeof(lp));
    memset(idx, 0, sizeof(idx));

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
            lp[k] = lp[k] * 0.62f + raw * 0.38f; /* air damping */
            tap[k] = lp[k];
            sum += tap[k];
        }

        /* Householder orthogonal feedback matrix */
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

void gw_synth_audio(float *out_lr, int include_ambience) {
    memset(out_lr, 0, (size_t)GW_TOTAL_SAMPLES * sizeof(float));

    /* 1. Harmonic pad bed */
    add_pad_bed(out_lr);

    /* 2. Composed 4-act Glass Harmonica & Crystalline Chimes score */
    static const NoteEvent score[] = {
        /* Act I (0-18s): Contemplative glass harmonica motifs over the furnace */
        { 2.8f, 3.4f, 293.66f, 0.15f, -0.22f, 0.0f}, /* D4 */
        { 5.6f, 3.2f, 440.00f, 0.14f,  0.24f, 0.0f}, /* A4 */
        { 9.2f, 3.0f, 349.23f, 0.13f, -0.15f, 0.0f}, /* F4 */
        {12.4f, 3.4f, 329.63f, 0.13f,  0.18f, 0.0f}, /* E4 */
        {15.4f, 2.8f, 440.00f, 0.13f, -0.10f, 0.0f}, /* A4 */

        /* Act II (18-36s): Spinning 6/8 glass harmonica figure ascending as vessel inflates */
        {18.4f, 1.8f, 293.66f, 0.14f, -0.35f, 0.0f}, /* D4 */
        {19.6f, 1.8f, 349.23f, 0.13f,  0.32f, 0.0f}, /* F4 */
        {20.8f, 2.0f, 440.00f, 0.14f, -0.25f, 0.0f}, /* A4 */
        {22.2f, 2.2f, 523.25f, 0.13f,  0.28f, 0.0f}, /* C5 */
        {23.8f, 2.2f, 440.00f, 0.13f, -0.18f, 0.0f}, /* A4 */
        {25.4f, 2.6f, 392.00f, 0.12f,  0.22f, 0.0f}, /* G4 */
        {27.6f, 2.4f, 329.63f, 0.13f, -0.30f, 0.0f}, /* E4 */
        {29.6f, 2.8f, 440.00f, 0.14f,  0.26f, 0.0f}, /* A4 */
        {31.8f, 3.2f, 587.33f, 0.14f, -0.12f, 0.0f}, /* D5 */
        {33.8f, 3.0f, 659.25f, 0.12f,  0.18f, 0.0f}, /* E5 */

        /* Act III (36-56s): Radiant skylight & spectral caustics - spun-glass chimes + high harmonica */
        {36.2f, 3.2f, 739.99f, 0.13f, -0.32f, 0.0f}, /* F#5 */
        {36.4f, 0.4f,1174.66f, 0.11f,  0.42f, 1.0f}, /* D6 chime */
        {37.8f, 0.4f,1479.98f, 0.09f, -0.38f, 1.0f}, /* F#6 chime */
        {39.2f, 3.0f, 880.00f, 0.12f,  0.28f, 0.0f}, /* A5 */
        {40.6f, 0.4f,1318.51f, 0.10f,  0.34f, 1.0f}, /* E6 chime */
        {42.0f, 3.2f, 659.25f, 0.13f, -0.22f, 0.0f}, /* E5 */
        {43.5f, 0.4f,1108.73f, 0.09f, -0.44f, 1.0f}, /* C#6 chime */
        {45.0f, 3.4f, 587.33f, 0.14f,  0.14f, 0.0f}, /* D5 */
        {46.6f, 0.4f,1479.98f, 0.09f,  0.36f, 1.0f}, /* F#6 chime */
        {48.2f, 3.2f, 739.99f, 0.13f, -0.28f, 0.0f}, /* F#5 */
        {49.8f, 0.4f,1760.00f, 0.075f, 0.25f, 1.0f}, /* A6 chime */
        {51.4f, 3.4f, 880.00f, 0.12f,  0.30f, 0.0f}, /* A5 */
        {53.0f, 0.4f,1318.51f, 0.09f, -0.32f, 1.0f}, /* E6 chime */
        {54.4f, 3.6f, 659.25f, 0.12f, -0.10f, 0.0f}, /* E5 */

        /* Act IV (56-72s): Serene still-life resonant chords decaying into silence */
        {56.8f, 4.2f, 587.33f, 0.13f, -0.24f, 0.0f}, /* D5 */
        {57.2f, 4.0f, 739.99f, 0.11f,  0.24f, 0.0f}, /* F#5 */
        {58.8f, 0.4f,1174.66f, 0.08f,  0.38f, 1.0f}, /* D6 chime */
        {61.2f, 4.2f, 440.00f, 0.13f, -0.18f, 0.0f}, /* A4 */
        {61.6f, 3.8f, 659.25f, 0.11f,  0.22f, 0.0f}, /* E5 */
        {63.4f, 0.4f,1479.98f, 0.065f,-0.25f, 1.0f}, /* F#6 chime */
        {64.8f, 2.8f, 293.66f, 0.12f,  0.00f, 0.0f}  /* D4 final rest */
    };
    int nNotes = (int)(sizeof(score) / sizeof(score[0]));
    for (int i = 0; i < nNotes; i++) {
        add_note(out_lr, &score[i]);
    }

    /* 3. Workshop ambience (furnace breath, blowpipe air, crackles, skylight chime) */
    if (include_ambience) {
        add_workshop_ambience(out_lr);
    }

    /* 4. Stereo hall reverb */
    apply_hall_reverb(out_lr);

    /* 5. DC blocker + smooth fade-in / clean tail < 0.01 + soft limiter [-1, 1] */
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

        out_lr[i * 2]     = tanhf(dcL * 1.45f) * env;
        out_lr[i * 2 + 1] = tanhf(dcR * 1.45f) * env;
    }
}

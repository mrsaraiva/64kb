/* Standalone -nostdlib WebAssembly audio synthesizer for Kintsugi (48 kHz stereo float32) */
#define KINTSUGI_AUDIO_RATE 48000
#define KINTSUGI_SECS 72
#define KINTSUGI_AUDIO_SAMPLES (KINTSUGI_AUDIO_RATE * KINTSUGI_SECS)
#define M_PI 3.14159265358979323846

extern double sin(double x);

static inline float sinf_w(float x) {
    return (float)sin((double)x);
}

static inline float fabsf_w(float x) {
    return x < 0.0f ? -x : x;
}

static inline float fminf_w(float a, float b) {
    return a < b ? a : b;
}

static inline float fmaxf_w(float a, float b) {
    return a > b ? a : b;
}

static inline float expf_w(float x) {
    if (x < -88.0f) return 0.0f;
    if (x > 88.0f) return 3.4e38f;
    const double LN2 = 0.69314718055994530942;
    const double INV_LN2 = 1.44269504088896340736;
    double kd = x * INV_LN2;
    int k = (int)(kd >= 0.0 ? kd + 0.5 : kd - 0.5);
    double r = (double)x - (double)k * LN2;
    double p = 1.0 + r * (1.0 + r * (0.5 + r * (1.0 / 6.0 + r * (1.0 / 24.0
             + r * (1.0 / 120.0 + r * (1.0 / 720.0 + r * (1.0 / 5040.0)))))));
    union { float f; unsigned u; } s;
    s.u = (unsigned)((k + 127) << 23);
    return (float)p * s.f;
}

static inline float tanhf_w(float x) {
    float ax = fabsf_w(x);
    if (ax > 10.0f) return x < 0.0f ? -1.0f : 1.0f;
    float e = expf_w(-2.0f * ax);
    float t = (1.0f - e) / (1.0f + e);
    return x < 0.0f ? -t : t;
}

static void zero_floats(float *dst, int count) {
    for (int i = 0; i < count; i++) dst[i] = 0.0f;
}

static unsigned int a_rng;
static float arand_signed(void) {
    a_rng ^= a_rng << 13;
    a_rng ^= a_rng >> 17;
    a_rng ^= a_rng << 5;
    return ((float)(a_rng & 0xFFFFu) / 32768.0f) - 1.0f;
}

typedef struct {
    float buf[1024];
    int idx;
    int len;
    float frac;
    float prev;
    float damp;
    float decay;
    float pan;
    float amp;
    float bp1, bp2;
    int active;
} KotoVoice;

typedef struct {
    float freq;
    float t0;
    float amp;
    float pan;
    float dur;
} BellEvent;

typedef struct {
    float t;
    float freq;
    float amp;
    float pan;
    float bright;
} KotoNote;

#define N_D2 73.416f
#define N_A2 110.000f
#define N_D3 146.832f
#define N_E3 164.814f
#define N_F3 174.614f
#define N_A3 220.000f
#define N_Bb3 233.082f
#define N_D4 293.665f
#define N_E4 329.628f
#define N_F4 349.228f
#define N_A4 440.000f
#define N_Bb4 466.164f
#define N_D5 587.330f

static const KotoNote g_notes[] = {
    { 1.40f, N_D3,  0.34f, -0.15f, 0.30f},
    { 3.10f, N_A3,  0.28f,  0.22f, 0.32f},
    { 4.80f, N_F4,  0.26f, -0.25f, 0.36f},
    { 6.30f, N_E4,  0.22f,  0.12f, 0.34f},
    { 7.90f, N_D4,  0.25f, -0.08f, 0.32f},
    {10.20f, N_A3,  0.24f,  0.28f, 0.30f},
    {11.40f, N_Bb3, 0.25f, -0.18f, 0.34f},
    {12.60f, N_A3,  0.26f,  0.10f, 0.36f},
    {14.10f, N_E4,  0.24f, -0.22f, 0.42f},
    {15.10f, N_F4,  0.26f,  0.20f, 0.45f},

    {17.80f, N_D5,  0.20f,  0.35f, 0.48f},
    {19.40f, N_Bb4, 0.22f, -0.35f, 0.44f},
    {21.20f, N_A4,  0.21f,  0.25f, 0.40f},
    {23.30f, N_F4,  0.20f, -0.28f, 0.36f},
    {25.50f, N_E4,  0.19f,  0.18f, 0.34f},
    {27.60f, N_D4,  0.22f, -0.15f, 0.32f},
    {29.80f, N_Bb3, 0.23f,  0.30f, 0.35f},
    {31.90f, N_A3,  0.22f, -0.24f, 0.34f},
    {34.20f, N_F4,  0.21f,  0.22f, 0.38f},

    {36.40f, N_D3,  0.30f, -0.20f, 0.35f},
    {37.80f, N_E3,  0.25f,  0.18f, 0.36f},
    {39.00f, N_F3,  0.26f, -0.14f, 0.38f},
    {40.20f, N_A3,  0.28f,  0.22f, 0.40f},
    {41.50f, N_Bb3, 0.26f, -0.26f, 0.40f},
    {42.80f, N_D4,  0.29f,  0.15f, 0.42f},
    {44.00f, N_F4,  0.27f, -0.20f, 0.42f},
    {45.20f, N_A4,  0.28f,  0.28f, 0.44f},
    {46.40f, N_D5,  0.24f, -0.30f, 0.48f},
    {47.80f, N_Bb4, 0.25f,  0.24f, 0.44f},
    {49.10f, N_A4,  0.26f, -0.18f, 0.42f},
    {50.40f, N_F4,  0.27f,  0.14f, 0.40f},
    {51.70f, N_E4,  0.25f, -0.12f, 0.38f},
    {53.00f, N_D4,  0.28f,  0.10f, 0.36f},
    {54.40f, N_A3,  0.30f, -0.08f, 0.35f},

    {57.60f, N_A4,  0.24f,  0.22f, 0.38f},
    {59.40f, N_F4,  0.24f, -0.20f, 0.36f},
    {61.10f, N_E4,  0.23f,  0.14f, 0.34f},
    {62.80f, N_D4,  0.28f, -0.10f, 0.32f},
    {64.90f, N_A3,  0.22f,  0.12f, 0.30f},
    {66.80f, N_D3,  0.24f,  0.00f, 0.28f},
};

static const BellEvent g_bells[] = {
    {146.832f,  0.80f, 0.22f,  0.05f, 11.0f},
    { 73.416f, 16.05f, 0.28f, -0.08f, 14.0f},
    {220.000f, 24.50f, 0.14f,  0.18f, 11.0f},
    {110.000f, 36.20f, 0.24f, -0.12f, 13.0f},
    {146.832f, 55.60f, 0.32f,  0.00f, 15.0f},
    {220.000f, 56.10f, 0.15f,  0.14f, 12.0f},
};

static void koto_trigger(KotoVoice *v, float freq, float amp, float pan, float bright) {
    float exact = (float)KINTSUGI_AUDIO_RATE / freq - 0.5f;
    int len = (int)exact;
    if (len < 16) len = 16;
    if (len > 1000) len = 1000;
    v->len = len;
    v->frac = exact - (float)len;
    v->idx = 0;
    v->prev = 0.0f;
    v->damp = bright;
    v->decay = 0.9965f + 0.0020f * (1.0f - fminf_w(freq / 700.0f, 1.0f));
    v->pan = pan;
    v->amp = amp;
    v->bp1 = 0.0f;
    v->bp2 = 0.0f;
    v->active = 1;

    float mean = 0.0f;
    float lp = 0.0f;
    for (int i = 0; i < len; i++) {
        float w = arand_signed();
        lp = lp * 0.45f + w * 0.55f;
        float env = sinf_w((float)M_PI * (float)i / (float)len);
        v->buf[i] = lp * (0.65f + 0.35f * env);
        mean += v->buf[i];
    }
    mean /= (float)len;
    for (int i = 0; i < len; i++) v->buf[i] -= mean;
}

static float koto_step(KotoVoice *v) {
    if (!v->active) return 0.0f;
    int i0 = v->idx;
    int i1 = (i0 + 1) % v->len;
    float s0 = v->buf[i0];
    float s1 = v->buf[i1];
    float cur = s0 + v->frac * (s1 - s0);
    float filt = ((1.0f - v->damp) * 0.5f * (cur + v->prev) + v->damp * cur) * v->decay;
    v->prev = cur;
    v->buf[i0] = filt;
    v->idx = i1;
    v->bp1 = v->bp1 * 0.94f + filt * 0.06f;
    v->bp2 = v->bp2 * 0.985f + v->bp1 * 0.015f;
    float out = (filt * 0.85f + (v->bp1 - v->bp2) * 0.45f) * v->amp;
    if (fabsf_w(filt) < 1e-6f && fabsf_w(v->bp1) < 1e-6f) v->active = 0;
    return out;
}

static KotoVoice voices[8];
static float rev0[1621], rev1[2089], rev2[2713], rev3[3347];
static float pcm_out[KINTSUGI_AUDIO_SAMPLES * 2];

float *render(void) {
    a_rng = 0x9E3779B9u;
    const float fs = (float)KINTSUGI_AUDIO_RATE;

    for (int v = 0; v < 8; v++) {
        zero_floats(voices[v].buf, 1024);
        voices[v].active = 0;
        voices[v].idx = 0;
        voices[v].prev = 0.0f;
        voices[v].bp1 = 0.0f;
        voices[v].bp2 = 0.0f;
    }
    int nextVoice = 0;
    unsigned int noteIdx = 0;
    unsigned int numNotes = (unsigned int)(sizeof(g_notes) / sizeof(g_notes[0]));

    zero_floats(rev0, 1621);
    zero_floats(rev1, 2089);
    zero_floats(rev2, 2713);
    zero_floats(rev3, 3347);
    int r0 = 0, r1 = 0, r2 = 0, r3 = 0;
    float rLp0 = 0.0f, rLp1 = 0.0f, rLp2 = 0.0f, rLp3 = 0.0f;

    float roomLp = 0.0f;
    float shatterLpL = 0.0f, shatterLpR = 0.0f;
    float dcPrevInL = 0.0f, dcPrevOutL = 0.0f;
    float dcPrevInR = 0.0f, dcPrevOutR = 0.0f;

    float clinkT[18], clinkF[18], clinkPan[18];
    for (int k = 0; k < 18; k++) {
        clinkT[k] = 16.06f + 0.08f * (float)k + 0.06f * (arand_signed() * 0.5f + 0.5f);
        clinkF[k] = 1550.0f + 4200.0f * (arand_signed() * 0.5f + 0.5f);
        clinkPan[k] = arand_signed() * 0.75f;
    }
    float sealT[12], sealF[12], sealPan[12];
    const float sealScale[6] = {N_D4, N_E4, N_F4, N_A4, N_Bb4, N_D5};
    for (int k = 0; k < 12; k++) {
        sealT[k] = 43.5f + 0.92f * (float)k;
        sealF[k] = sealScale[k % 6] * (k >= 6 ? 2.0f : 1.0f);
        sealPan[k] = ((k & 1) ? 0.35f : -0.35f) * (0.4f + 0.6f * ((float)k / 12.0f));
    }

    for (int n = 0; n < KINTSUGI_AUDIO_SAMPLES; n++) {
        float t = (float)n / fs;

        while (noteIdx < numNotes && t >= g_notes[noteIdx].t) {
            const KotoNote *kn = &g_notes[noteIdx];
            koto_trigger(&voices[nextVoice], kn->freq, kn->amp, kn->pan, kn->bright);
            nextVoice = (nextVoice + 1) & 7;
            noteIdx++;
        }

        float dryL = 0.0f, dryR = 0.0f;
        for (int v = 0; v < 8; v++) {
            if (!voices[v].active) continue;
            float s = koto_step(&voices[v]);
            float pan = voices[v].pan;
            dryL += s * (0.707f * (1.0f - pan * 0.55f));
            dryR += s * (0.707f * (1.0f + pan * 0.55f));
        }

        for (unsigned int b = 0; b < (unsigned int)(sizeof(g_bells) / sizeof(g_bells[0])); b++) {
            float dt = t - g_bells[b].t0;
            if (dt < 0.0f || dt > g_bells[b].dur) continue;
            float f0 = g_bells[b].freq;
            float atk = 1.0f - expf_w(-dt * 42.0f);
            float e1 = expf_w(-dt * 0.32f);
            float e2 = expf_w(-dt * 0.65f);
            float e3 = expf_w(-dt * 1.30f);
            float s = 0.52f * e1 * (sinf_w(2.0f * (float)M_PI * f0 * dt) + 0.65f * sinf_w(2.0f * (float)M_PI * (f0 + 0.55f) * dt))
                    + 0.24f * e2 * sinf_w(2.0f * (float)M_PI * f0 * 2.756f * dt)
                    + 0.11f * e3 * sinf_w(2.0f * (float)M_PI * f0 * 5.404f * dt);
            s *= atk * g_bells[b].amp;
            float pan = g_bells[b].pan;
            dryL += s * (0.707f - 0.35f * pan);
            dryR += s * (0.707f + 0.35f * pan);
        }

        float droneEnv = (t < 64.0f) ? (1.0f - expf_w(-t * 0.4f)) * expf_w(-fmaxf_w(0.0f, t - 52.0f) * 0.18f) : 0.0f;
        if (droneEnv > 0.0005f) {
            float mod = 1.0f + 0.18f * sinf_w(2.0f * (float)M_PI * 0.11f * t);
            float dTone = 0.055f * sinf_w(2.0f * (float)M_PI * N_D2 * t)
                        + 0.025f * sinf_w(2.0f * (float)M_PI * N_A2 * t + 0.5f)
                        + 0.014f * sinf_w(2.0f * (float)M_PI * (N_D3 + 0.3f) * t);
            dTone *= droneEnv * mod;
            dryL += dTone;
            dryR += dTone;
        }

        float sfxL = 0.0f, sfxR = 0.0f;
        {
            float wn = arand_signed();
            roomLp = roomLp * 0.96f + wn * 0.04f;
            sfxL += roomLp * 0.012f;
            sfxR -= roomLp * 0.010f;

            if (t >= 13.2f && t <= 15.95f) {
                float p1 = fabsf_w(t - 13.85f);
                float p2 = fabsf_w(t - 14.92f);
                float p3 = fabsf_w(t - 15.65f);
                float ping = (p1 < 0.03f ? expf_w(-p1 * 180.0f) * sinf_w(2.0f * (float)M_PI * 3400.0f * t) : 0.0f)
                           + (p2 < 0.03f ? expf_w(-p2 * 160.0f) * sinf_w(2.0f * (float)M_PI * 4250.0f * t) : 0.0f)
                           + (p3 < 0.04f ? expf_w(-p3 * 140.0f) * sinf_w(2.0f * (float)M_PI * 2950.0f * t) : 0.0f);
                sfxL += ping * 0.14f;
                sfxR += ping * 0.18f;
            }

            if (t >= 16.00f && t <= 24.5f) {
                float dt = t - 16.00f;
                if (dt < 0.45f) {
                    float crackEnv = expf_w(-dt * 48.0f);
                    float crackBody = (sinf_w(2.0f * (float)M_PI * 1420.0f * dt)
                                     + 0.8f * sinf_w(2.0f * (float)M_PI * 2890.0f * dt)
                                     + 0.6f * sinf_w(2.0f * (float)M_PI * 4620.0f * dt)
                                     + 1.3f * wn) * crackEnv * 0.34f;
                    sfxL += crackBody * 1.04f;
                    sfxR += crackBody * 0.96f;
                }
                for (int k = 0; k < 18; k++) {
                    float dc = t - clinkT[k];
                    if (dc >= 0.0f && dc < 0.18f) {
                        float cl = expf_w(-dc * 55.0f) * (sinf_w(2.0f * (float)M_PI * clinkF[k] * dc)
                                 + 0.45f * sinf_w(2.0f * (float)M_PI * clinkF[k] * 1.73f * dc)) * 0.085f;
                        sfxL += cl * (0.7f - 0.5f * clinkPan[k]);
                        sfxR += cl * (0.7f + 0.5f * clinkPan[k]);
                    }
                }
                float airEnv = (1.0f - expf_w(-dt * 5.0f)) * expf_w(-dt * 0.45f);
                shatterLpL = shatterLpL * 0.91f + wn * 0.09f;
                shatterLpR = shatterLpR * 0.92f - wn * 0.08f;
                sfxL += shatterLpL * airEnv * 0.24f;
                sfxR += shatterLpR * airEnv * 0.24f;
            }

            if (t >= 35.8f && t <= 56.2f) {
                float gEnv = sinf_w((float)M_PI * fminf_w(fmaxf_w((t - 35.8f) / 20.0f, 0.0f), 1.0f));
                float shimmer = 0.032f * gEnv * (sinf_w(2.0f * (float)M_PI * 587.33f * t) * 0.5f
                                               + sinf_w(2.0f * (float)M_PI * 880.00f * t + 1.1f) * 0.35f
                                               + sinf_w(2.0f * (float)M_PI * 1174.66f * t + 2.3f) * 0.2f);
                sfxL += shimmer * (0.85f + 0.15f * sinf_w(t * 2.1f));
                sfxR += shimmer * (0.85f - 0.15f * sinf_w(t * 2.1f));

                for (int k = 0; k < 12; k++) {
                    float ds = t - sealT[k];
                    if (ds >= 0.0f && ds < 1.2f) {
                        float seal = expf_w(-ds * 4.5f) * (1.0f - expf_w(-ds * 180.0f))
                                   * (sinf_w(2.0f * (float)M_PI * sealF[k] * ds) * 0.055f);
                        sfxL += seal * (0.7f - 0.4f * sealPan[k]);
                        sfxR += seal * (0.7f + 0.4f * sealPan[k]);
                    }
                }
            }
        }

        float inL = dryL + sfxL;
        float inR = dryR + sfxR;

        float t0 = rev0[r0], t1 = rev1[r1], t2 = rev2[r2], t3 = rev3[r3];
        rLp0 = rLp0 * 0.45f + t0 * 0.55f;
        rLp1 = rLp1 * 0.45f + t1 * 0.55f;
        rLp2 = rLp2 * 0.45f + t2 * 0.55f;
        rLp3 = rLp3 * 0.45f + t3 * 0.55f;
        float sum4 = 0.5f * (rLp0 + rLp1 + rLp2 + rLp3);
        const float fb = 0.58f;
        rev0[r0] = inL * 0.35f + (sum4 - rLp0) * fb;
        rev1[r1] = inR * 0.35f + (sum4 - rLp1) * fb;
        rev2[r2] = inL * 0.35f + (sum4 - rLp2) * fb;
        rev3[r3] = inR * 0.35f + (sum4 - rLp3) * fb;
        r0 = (r0 + 1) % 1621;
        r1 = (r1 + 1) % 2089;
        r2 = (r2 + 1) % 2713;
        r3 = (r3 + 1) % 3347;

        float mixL = inL + 0.34f * (rLp0 + rLp2);
        float mixR = inR + 0.34f * (rLp1 + rLp3);

        mixL = tanhf_w(mixL * 0.95f);
        mixR = tanhf_w(mixR * 0.95f);

        float env = 1.0f;
        if (t < 0.15f) env = t / 0.15f;
        else if (t > 68.5f) {
            float u = (t - 68.5f) / 2.5f;
            env = u >= 1.0f ? 0.0f : (1.0f - u) * (1.0f - u);
        }
        mixL *= env;
        mixR *= env;

        float outL = mixL - dcPrevInL + 0.9995f * dcPrevOutL;
        dcPrevInL = mixL; dcPrevOutL = outL;
        float outR = mixR - dcPrevInR + 0.9995f * dcPrevOutR;
        dcPrevInR = mixR; dcPrevOutR = outR;

        if (t > 71.7f) {
            float tail = fmaxf_w(0.0f, (71.95f - t) / 0.25f);
            outL *= tail;
            outR *= tail;
        }
        if (outL > 1.0f) outL = 1.0f; else if (outL < -1.0f) outL = -1.0f;
        if (outR > 1.0f) outR = 1.0f; else if (outR < -1.0f) outR = -1.0f;

        pcm_out[n * 2 + 0] = outL;
        pcm_out[n * 2 + 1] = outR;
    }
    return pcm_out;
}

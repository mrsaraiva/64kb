#include "kintsugi.h"
#include <math.h>
#include <stdlib.h>
#include <string.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

static uint32_t a_rng = 0x9E3779B9u;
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

/* Hirajoshi scale frequencies (D minor Hirajoshi) */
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
#define N_F5 698.456f

static const KotoNote g_notes[] = {
    /* Act I: Stillness in Raku (0-16s) */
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

    /* Act II: Suspended Ultra-Slow-Motion (16-36s) */
    {17.80f, N_D5,  0.20f,  0.35f, 0.48f},
    {19.40f, N_Bb4, 0.22f, -0.35f, 0.44f},
    {21.20f, N_A4,  0.21f,  0.25f, 0.40f},
    {23.30f, N_F4,  0.20f, -0.28f, 0.36f},
    {25.50f, N_E4,  0.19f,  0.18f, 0.34f},
    {27.60f, N_D4,  0.22f, -0.15f, 0.32f},
    {29.80f, N_Bb3, 0.23f,  0.30f, 0.35f},
    {31.90f, N_A3,  0.22f, -0.24f, 0.34f},
    {34.20f, N_F4,  0.21f,  0.22f, 0.38f},

    /* Act III: Liquid Gold Reassembly (36-56s) */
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

    /* Act IV: Mended Peace (56-72s) */
    {57.60f, N_A4,  0.24f,  0.22f, 0.38f},
    {59.40f, N_F4,  0.24f, -0.20f, 0.36f},
    {61.10f, N_E4,  0.23f,  0.14f, 0.34f},
    {62.80f, N_D4,  0.28f, -0.10f, 0.32f},
    {64.90f, N_A3,  0.22f,  0.12f, 0.30f},
    {66.80f, N_D3,  0.24f,  0.00f, 0.28f},
};

static const BellEvent g_bells[] = {
    {146.832f,  0.80f, 0.22f,  0.05f, 11.0f}, /* Act I opening D3 */
    { 73.416f, 16.05f, 0.28f, -0.08f, 14.0f}, /* Act II deep D2 */
    {220.000f, 24.50f, 0.14f,  0.18f, 11.0f}, /* Act II suspended A3 */
    {110.000f, 36.20f, 0.24f, -0.12f, 13.0f}, /* Act III awakening A2 */
    {146.832f, 55.60f, 0.32f,  0.00f, 15.0f}, /* Act IV resolution D3 */
    {220.000f, 56.10f, 0.15f,  0.14f, 12.0f}, /* Act IV harmonic A3 */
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
    v->decay = 0.9965f + 0.0020f * (1.0f - fminf(freq / 700.0f, 1.0f));
    v->pan = pan;
    v->amp = amp;
    v->bp1 = 0.0f;
    v->bp2 = 0.0f;
    v->active = 1;

    /* Pluck burst with silk-plectrum transient and zero DC */
    float mean = 0.0f;
    float lp = 0.0f;
    for (int i = 0; i < len; i++) {
        float w = arand_signed();
        lp = lp * 0.45f + w * 0.55f;
        /* Add gentle pluck body triangle envelope */
        float env = sinf((float)M_PI * (float)i / (float)len);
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
    int i2 = (i0 + 2) % v->len;
    float s0 = v->buf[i0];
    float s1 = v->buf[i1];
    float s2 = v->buf[i2];
    float cur = s0 + v->frac * (s1 - s0);
    float nxt = s1 + v->frac * (s2 - s1);
    float filt = ((1.0f - v->damp) * 0.5f * (cur + v->prev) + v->damp * cur) * v->decay;
    v->prev = cur;
    v->buf[i0] = filt;
    v->idx = i1;
    (void)nxt;
    /* Subtle paulownia wood soundboard resonance */
    v->bp1 = v->bp1 * 0.94f + filt * 0.06f;
    v->bp2 = v->bp2 * 0.985f + v->bp1 * 0.015f;
    float out = (filt * 0.85f + (v->bp1 - v->bp2) * 0.45f) * v->amp;
    if (fabsf(filt) < 1e-6f && fabsf(v->bp1) < 1e-6f) v->active = 0;
    return out;
}

void kintsugi_audio_render(float *out_stereo, int num_frames, int include_sfx) {
    a_rng = 0x9E3779B9u;
    const float fs = (float)KINTSUGI_AUDIO_RATE;

    /* Polyphonic Koto voices */
    KotoVoice voices[8];
    memset(voices, 0, sizeof(voices));
    int nextVoice = 0;
    size_t noteIdx = 0;
    size_t numNotes = sizeof(g_notes) / sizeof(g_notes[0]);

    /* 4-tap stereo FDN reverb */
    float rev0[1621], rev1[2089], rev2[2713], rev3[3347];
    memset(rev0, 0, sizeof(rev0));
    memset(rev1, 0, sizeof(rev1));
    memset(rev2, 0, sizeof(rev2));
    memset(rev3, 0, sizeof(rev3));
    int r0 = 0, r1 = 0, r2 = 0, r3 = 0;
    float rLp0 = 0.0f, rLp1 = 0.0f, rLp2 = 0.0f, rLp3 = 0.0f;

    /* Foley state */
    float roomLp = 0.0f;
    float shatterLpL = 0.0f, shatterLpR = 0.0f;
    float dcPrevInL = 0.0f, dcPrevOutL = 0.0f;
    float dcPrevInR = 0.0f, dcPrevOutR = 0.0f;

    /* Precompute ceramic shard scatter clink times for Act II foley */
    float clinkT[18], clinkF[18], clinkPan[18];
    for (int k = 0; k < 18; k++) {
        clinkT[k] = 16.06f + 0.08f * (float)k + 0.06f * (arand_signed() * 0.5f + 0.5f);
        clinkF[k] = 1550.0f + 4200.0f * (arand_signed() * 0.5f + 0.5f);
        clinkPan[k] = arand_signed() * 0.75f;
    }
    /* Precompute Act III seam seal chimes */
    float sealT[12], sealF[12], sealPan[12];
    const float sealScale[6] = {N_D4, N_E4, N_F4, N_A4, N_Bb4, N_D5};
    for (int k = 0; k < 12; k++) {
        sealT[k] = 43.5f + 0.92f * (float)k;
        sealF[k] = sealScale[k % 6] * (k >= 6 ? 2.0f : 1.0f);
        sealPan[k] = ((k & 1) ? 0.35f : -0.35f) * (0.4f + 0.6f * ((float)k / 12.0f));
    }

    for (int n = 0; n < num_frames; n++) {
        float t = (float)n / fs;

        /* Trigger Koto notes */
        while (noteIdx < numNotes && t >= g_notes[noteIdx].t) {
            const KotoNote *kn = &g_notes[noteIdx];
            koto_trigger(&voices[nextVoice], kn->freq, kn->amp, kn->pan, kn->bright);
            nextVoice = (nextVoice + 1) & 7;
            noteIdx++;
        }

        float dryL = 0.0f, dryR = 0.0f;

        /* Sum Koto voices */
        for (int v = 0; v < 8; v++) {
            if (!voices[v].active) continue;
            float s = koto_step(&voices[v]);
            float pan = voices[v].pan;
            dryL += s * (0.707f * (1.0f - pan * 0.55f));
            dryR += s * (0.707f * (1.0f + pan * 0.55f));
        }

        /* Sum Bronze Singing Bowl / Orin Bell events */
        for (size_t b = 0; b < sizeof(g_bells) / sizeof(g_bells[0]); b++) {
            float dt = t - g_bells[b].t0;
            if (dt < 0.0f || dt > g_bells[b].dur) continue;
            float f0 = g_bells[b].freq;
            float atk = 1.0f - expf(-dt * 42.0f);
            float e1 = expf(-dt * 0.32f);
            float e2 = expf(-dt * 0.65f);
            float e3 = expf(-dt * 1.30f);
            /* Beating pairs for warm bronze shimmer */
            float s = 0.52f * e1 * (sinf(2.0f * (float)M_PI * f0 * dt) + 0.65f * sinf(2.0f * (float)M_PI * (f0 + 0.55f) * dt))
                    + 0.24f * e2 * sinf(2.0f * (float)M_PI * f0 * 2.756f * dt)
                    + 0.11f * e3 * sinf(2.0f * (float)M_PI * f0 * 5.404f * dt);
            s *= atk * g_bells[b].amp;
            float pan = g_bells[b].pan;
            dryL += s * (0.707f - 0.35f * pan);
            dryR += s * (0.707f + 0.35f * pan);
        }

        /* Subtle warm bamboo/earth drone (Acts I-III) */
        float droneEnv = (t < 64.0f) ? (1.0f - expf(-t * 0.4f)) * expf(-fmaxf(0.0f, t - 52.0f) * 0.18f) : 0.0f;
        if (droneEnv > 0.0005f) {
            float mod = 1.0f + 0.18f * sinf(2.0f * (float)M_PI * 0.11f * t);
            float dTone = 0.055f * sinf(2.0f * (float)M_PI * N_D2 * t)
                        + 0.025f * sinf(2.0f * (float)M_PI * N_A2 * t + 0.5f)
                        + 0.014f * sinf(2.0f * (float)M_PI * (N_D3 + 0.3f) * t);
            dTone *= droneEnv * mod;
            dryL += dTone;
            dryR += dTone;
        }

        /* Optional Foley Layer (audio != music) */
        float sfxL = 0.0f, sfxR = 0.0f;
        if (include_sfx) {
            float wn = arand_signed();
            roomLp = roomLp * 0.96f + wn * 0.04f;
            sfxL += roomLp * 0.012f;
            sfxR -= roomLp * 0.010f;

            /* Pre-crack ceramic tension micro-creaks (13.2s..15.9s) */
            if (t >= 13.2f && t <= 15.95f) {
                float p1 = fabsf(t - 13.85f);
                float p2 = fabsf(t - 14.92f);
                float p3 = fabsf(t - 15.65f);
                float ping = (p1 < 0.03f ? expf(-p1 * 180.0f) * sinf(2.0f * (float)M_PI * 3400.0f * t) : 0.0f)
                           + (p2 < 0.03f ? expf(-p2 * 160.0f) * sinf(2.0f * (float)M_PI * 4250.0f * t) : 0.0f)
                           + (p3 < 0.04f ? expf(-p3 * 140.0f) * sinf(2.0f * (float)M_PI * 2950.0f * t) : 0.0f);
                sfxL += ping * 0.14f;
                sfxR += ping * 0.18f;
            }

            /* Act II: Dramatic Ceramic Shatter Crack at t=16.00s + time-stretched debris air */
            if (t >= 16.00f && t <= 24.5f) {
                float dt = t - 16.00f;
                if (dt < 0.45f) {
                    /* Sharp broadband stoneware fracture transient + modal crack */
                    float crackEnv = expf(-dt * 48.0f);
                    float crackBody = (sinf(2.0f * (float)M_PI * 1420.0f * dt)
                                     + 0.8f * sinf(2.0f * (float)M_PI * 2890.0f * dt)
                                     + 0.6f * sinf(2.0f * (float)M_PI * 4620.0f * dt)
                                     + 1.3f * wn) * crackEnv * 0.34f;
                    sfxL += crackBody * 1.04f;
                    sfxR += crackBody * 0.96f;
                }
                /* Scattered ceramic shard clinks */
                for (int k = 0; k < 18; k++) {
                    float dc = t - clinkT[k];
                    if (dc >= 0.0f && dc < 0.18f) {
                        float cl = expf(-dc * 55.0f) * (sinf(2.0f * (float)M_PI * clinkF[k] * dc)
                                 + 0.45f * sinf(2.0f * (float)M_PI * clinkF[k] * 1.73f * dc)) * 0.085f;
                        sfxL += cl * (0.7f - 0.5f * clinkPan[k]);
                        sfxR += cl * (0.7f + 0.5f * clinkPan[k]);
                    }
                }
                /* Ultra-slow-motion time-dilation crystal air whoosh */
                float airEnv = (1.0f - expf(-dt * 5.0f)) * expf(-dt * 0.45f);
                shatterLpL = shatterLpL * 0.91f + wn * 0.09f;
                shatterLpR = shatterLpR * 0.92f - wn * 0.08f;
                sfxL += shatterLpL * airEnv * 0.24f;
                sfxR += shatterLpR * airEnv * 0.24f;
            }

            /* Act III: Liquid Gold Reverse Shimmer + Seam Seal Chimes (36-56s) */
            if (t >= 35.8f && t <= 56.2f) {
                float gEnv = sinf((float)M_PI * fminf(fmaxf((t - 35.8f) / 20.0f, 0.0f), 1.0f));
                float shimmer = 0.032f * gEnv * (sinf(2.0f * (float)M_PI * 587.33f * t) * 0.5f
                                               + sinf(2.0f * (float)M_PI * 880.00f * t + 1.1f) * 0.35f
                                               + sinf(2.0f * (float)M_PI * 1174.66f * t + 2.3f) * 0.2f);
                sfxL += shimmer * (0.85f + 0.15f * sinf(t * 2.1f));
                sfxR += shimmer * (0.85f - 0.15f * sinf(t * 2.1f));

                for (int k = 0; k < 12; k++) {
                    float ds = t - sealT[k];
                    if (ds >= 0.0f && ds < 1.2f) {
                        float seal = expf(-ds * 4.5f) * (1.0f - expf(-ds * 180.0f))
                                   * (sinf(2.0f * (float)M_PI * sealF[k] * ds) * 0.055f);
                        sfxL += seal * (0.7f - 0.4f * sealPan[k]);
                        sfxR += seal * (0.7f + 0.4f * sealPan[k]);
                    }
                }
            }
        }

        float inL = dryL + sfxL;
        float inR = dryR + sfxR;

        /* 4-tap FDN Stereo Hall Reverb */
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

        /* Soft limiter */
        mixL = tanhf(mixL * 0.95f);
        mixR = tanhf(mixR * 0.95f);

        /* Master fade-in & clean tail fade-out (< 0.01 tail, exact 0 at end) */
        float env = 1.0f;
        if (t < 0.15f) env = t / 0.15f;
        else if (t > 68.5f) {
            float u = (t - 68.5f) / 2.5f;
            env = u >= 1.0f ? 0.0f : (1.0f - u) * (1.0f - u);
        }
        mixL *= env;
        mixR *= env;

        /* 1-pole DC blocker for near-zero DC offset */
        float outL = mixL - dcPrevInL + 0.9995f * dcPrevOutL;
        dcPrevInL = mixL; dcPrevOutL = outL;
        float outR = mixR - dcPrevInR + 0.9995f * dcPrevOutR;
        dcPrevInR = mixR; dcPrevOutR = outR;

        /* Final micro-tail ramp to exact 0.0f without step click */
        if (t > 71.7f) {
            float tail = fmaxf(0.0f, (71.95f - t) / 0.25f);
            outL *= tail;
            outR *= tail;
        }
        if (outL > 1.0f) outL = 1.0f; else if (outL < -1.0f) outL = -1.0f;
        if (outR > 1.0f) outR = 1.0f; else if (outR < -1.0f) outR = -1.0f;

        out_stereo[n * 2 + 0] = outL;
        out_stereo[n * 2 + 1] = outR;
    }
}

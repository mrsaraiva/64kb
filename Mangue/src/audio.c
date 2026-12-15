#include "audio.h"
#include <math.h>
#include <stdlib.h>
#include <string.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

static float midi_hz(float m) {
    return 440.0f * powf(2.0f, (m - 69.0f) * (1.0f / 12.0f));
}

static float hash_u(uint32_t x) {
    x ^= x >> 16;
    x *= 0x7feb352du;
    x ^= x >> 15;
    x *= 0x846ca68bu;
    x ^= x >> 16;
    return (float)(x & 0xFFFFFFu) / (float)0x1000000u;
}

typedef struct {
    float b0, b1, b2, a1, a2;
    float x1, x2, y1, y2;
} Biquad;

static void biquad_bp(Biquad *b, float freq, float q, float sr) {
    float w0 = 2.0f * (float)M_PI * freq / sr;
    float alpha = sinf(w0) / (2.0f * q);
    float c = cosf(w0);
    float a0 = 1.0f + alpha;
    b->b0 = (alpha) / a0;
    b->b1 = 0.0f;
    b->b2 = (-alpha) / a0;
    b->a1 = (-2.0f * c) / a0;
    b->a2 = (1.0f - alpha) / a0;
}

static void biquad_lp(Biquad *b, float freq, float q, float sr) {
    float w0 = 2.0f * (float)M_PI * freq / sr;
    float alpha = sinf(w0) / (2.0f * q);
    float c = cosf(w0);
    float a0 = 1.0f + alpha;
    b->b0 = (1.0f - c) * 0.5f / a0;
    b->b1 = (1.0f - c) / a0;
    b->b2 = b->b0;
    b->a1 = (-2.0f * c) / a0;
    b->a2 = (1.0f - alpha) / a0;
}

static float biquad_tick(Biquad *b, float x) {
    float y = b->b0 * x + b->b1 * b->x1 + b->b2 * b->x2 - b->a1 * b->y1 - b->a2 * b->y2;
    b->x2 = b->x1;
    b->x1 = x;
    b->y2 = b->y1;
    b->y1 = y;
    return y;
}

/* Karplus-Strong plucked nylon violao voice */
#define KS_CAP 1024
typedef struct {
    float buf[KS_CAP];
    int idx;
    float period;
    float prev;
    float damp;
    float pan;
    float gain;
} KSVoice;

static void ks_pluck(KSVoice *v, float freq, float vel, float pan, uint32_t seed) {
    float p = (float)AUDIO_SR / freq - 0.5f;
    if (p < 4.0f) p = 4.0f;
    if (p > (float)(KS_CAP - 4)) p = (float)(KS_CAP - 4);
    v->period = p;
    v->idx = 0;
    v->prev = 0.0f;
    v->damp = 0.9965f;
    v->pan = pan;
    v->gain = vel;
    int n = (int)p + 2;
    float lp = 0.0f;
    for (int i = 0; i < KS_CAP; ++i) v->buf[i] = 0.0f;
    for (int i = 0; i < n; ++i) {
        float w = hash_u(seed + (uint32_t)i * 747796405u) * 2.0f - 1.0f;
        lp = lp * 0.68f + w * 0.32f; /* warm finger-pluck excitation */
        float env = sinf((float)M_PI * (float)i / (float)n);
        v->buf[i] = lp * env * vel;
    }
}

static float ks_tick(KSVoice *v) {
    if (v->gain < 1e-4f) return 0.0f;
    float rp = (float)v->idx - v->period;
    while (rp < 0.0f) rp += (float)KS_CAP;
    int i0 = (int)rp % KS_CAP;
    int i1 = (i0 + 1) % KS_CAP;
    float frac = rp - floorf(rp);
    float s = v->buf[i0] * (1.0f - frac) + v->buf[i1] * frac;
    float filt = 0.52f * s + 0.48f * v->prev;
    v->prev = s;
    float out = filt * v->damp;
    v->buf[v->idx] = out;
    v->idx = (v->idx + 1) % KS_CAP;
    return out;
}

typedef struct {
    float start;
    float dur;
    float midi;
    float vel;
} RabecaNote;

/* Lyrical D-Dorian / Nordestino modal rabeca melody across 72s */
static const RabecaNote RABECA_NOTES[] = {
    /* Act I: tentative warm long breaths entering at 7s */
    {  7.0f, 3.2f, 62.0f, 0.48f }, /* D4 */
    { 10.5f, 2.4f, 65.0f, 0.55f }, /* F4 */
    { 13.0f, 1.5f, 64.0f, 0.50f }, /* E4 */
    { 14.7f, 2.8f, 62.0f, 0.52f }, /* D4 */
    /* Act II: rising tide lyrical phrase */
    { 18.0f, 2.0f, 69.0f, 0.72f }, /* A4 */
    { 20.0f, 1.4f, 67.0f, 0.68f }, /* G4 */
    { 21.5f, 2.2f, 65.0f, 0.70f }, /* F4 */
    { 24.0f, 1.8f, 69.0f, 0.78f }, /* A4 */
    { 25.8f, 1.2f, 72.0f, 0.82f }, /* C5 */
    { 27.1f, 1.8f, 70.0f, 0.78f }, /* Bb4 */
    { 29.0f, 2.4f, 69.0f, 0.75f }, /* A4 */
    { 32.0f, 1.6f, 67.0f, 0.68f }, /* G4 */
    { 33.7f, 2.0f, 64.0f, 0.64f }, /* E4 */
    /* Act III: The White Heron — intimate lament in high register */
    { 37.5f, 2.6f, 69.0f, 0.72f }, /* A4 */
    { 40.3f, 2.0f, 72.0f, 0.76f }, /* C5 */
    { 42.5f, 2.8f, 74.0f, 0.80f }, /* D5 */
    { 45.6f, 2.2f, 70.0f, 0.74f }, /* Bb4 */
    { 48.0f, 2.4f, 69.0f, 0.70f }, /* A4 */
    { 50.6f, 1.8f, 67.0f, 0.62f }, /* G4 */
    { 52.6f, 2.8f, 65.0f, 0.58f }, /* F4 */
    /* Act IV: Blue hour lingering closing notes */
    { 57.0f, 3.5f, 64.0f, 0.50f }, /* E4 */
    { 61.0f, 5.5f, 62.0f, 0.45f }, /* D4 */
};

typedef struct {
    float t0;
    float midi;
    float vel;
    float pan;
} PluckEvt;

/* Bass roots per 2-second measure (36 measures = 72s) */
static const float BASS_ROOTS[36] = {
    38, 38, 36, 36,  34, 34, 33, 38,  38, /* Act I: D2, C2, Bb1, A1, D2 */
    38, 36, 34, 33,  38, 36, 34, 33,  38, /* Act II: D2 C2 Bb1 A1 */
    34, 34, 31, 31,  33, 33, 38, 38,  36, 33, /* Act III: Bb1, G1, A1, D2, C2, A1 */
    38, 38, 34, 33,  38, 38, 38, 38      /* Act IV: D2.. */
};

/* Arpeggio offsets in semitones above root + 12 */
static const int ARP_DEG[6] = { 0, 7, 12, 14, 15, 19 };

struct AudioState {
    int include_ambience;
    uint64_t sample_idx;
    uint32_t rng;

    /* Instruments */
    float bass_phase;
    float bass_freq;

    float rab_phase;
    float rab_freq;
    float rab_vib_phase;
    Biquad rab_body1, rab_body2, rab_lp, rab_rosin_bp;

    KSVoice ks[4];
    int ks_next;
    int last_halfbeat;

    /* Alfaia & Claves triggers */
    float alf_t;
    float alf_vel;
    float alf_phase1, alf_phase2;
    float clv_t;
    float clv_vel;
    float clv_pan;

    /* Ambience state */
    float pink_b0, pink_b1, pink_b2;
    float water_lp1, water_lp2;
    Biquad breeze_bp;
    float frog_t;
    float drop_t;
    float drop_pan;

    /* 4-channel Householder FDN reverb */
    float rev0[1487], rev1[1901], rev2[2371], rev3[2857];
    int r0, r1, r2, r3;
    float rlp0, rlp1, rlp2, rlp3;

    /* DC blocker */
    float dc_x[2], dc_y[2];
};

static float rand_bi(AudioState *st) {
    st->rng = st->rng * 1664525u + 1013904223u;
    return (float)(int32_t)st->rng * (1.0f / 2147483648.0f);
}

static float polyblep(float t, float dt) {
    if (t < dt) {
        t /= dt;
        return t + t - t * t - 1.0f;
    } else if (t > 1.0f - dt) {
        t = (t - 1.0f) / dt;
        return t * t + t + t + 1.0f;
    }
    return 0.0f;
}

AudioState *audio_create(int include_ambience) {
    AudioState *st = (AudioState *)calloc(1, sizeof(AudioState));
    if (!st) return NULL;
    st->include_ambience = include_ambience;
    st->rng = 0x51A9E26u;
    st->bass_freq = midi_hz(38.0f);
    st->rab_freq = midi_hz(62.0f);
    st->last_halfbeat = -1;
    st->alf_t = 10.0f;
    st->clv_t = 10.0f;
    st->frog_t = 10.0f;
    st->drop_t = 10.0f;
    biquad_bp(&st->rab_body1, 330.0f, 2.3f, (float)AUDIO_SR);
    biquad_bp(&st->rab_body2, 910.0f, 2.8f, (float)AUDIO_SR);
    biquad_lp(&st->rab_lp, 3400.0f, 0.707f, (float)AUDIO_SR);
    biquad_bp(&st->rab_rosin_bp, 2100.0f, 1.8f, (float)AUDIO_SR);
    biquad_bp(&st->breeze_bp, 1050.0f, 1.2f, (float)AUDIO_SR);
    return st;
}

void audio_destroy(AudioState *st) {
    free(st);
}

static float smoothstep_01(float x, float a, float b) {
    float t = (x - a) / (b - a);
    if (t <= 0.0f) return 0.0f;
    if (t >= 1.0f) return 1.0f;
    return t * t * (3.0f - 2.0f * t);
}

void audio_render_block(AudioState *st, float *out_interleaved, int num_frames) {
    const float sr = (float)AUDIO_SR;
    const float inv_sr = 1.0f / sr;
    const int n_rab = (int)(sizeof(RABECA_NOTES) / sizeof(RABECA_NOTES[0]));

    for (int i = 0; i < num_frames; ++i) {
        uint64_t sidx = st->sample_idx++;
        if (sidx >= (uint64_t)AUDIO_TOTAL_FRAMES) {
            out_interleaved[i * 2 + 0] = 0.0f;
            out_interleaved[i * 2 + 1] = 0.0f;
            continue;
        }
        float t = (float)sidx * inv_sr;
        int meas = (int)(t * 0.5f); /* 2s per measure */
        if (meas > 35) meas = 35;
        float root_midi = BASS_ROOTS[meas];

        /* Scheduled 0.25s rhythmic grid (288 sixteenth steps across 72s) */
        int step = (int)(t * 4.0f);
        if (step != st->last_halfbeat) {
            st->last_halfbeat = step;
            int local = step & 7; /* 0..7 within 2s measure */

            /* Plucked violao pattern in Acts I, II, early III, and gentle cadence in IV */
            float arp_act = (t < 38.0f) ? 1.0f : (t < 54.0f ? 0.45f : (t < 67.5f ? 0.55f : 0.0f));
            if (arp_act > 0.0f && t > 0.4f && t < 67.5f) {
                int pluck_on = (local == 0 || local == 2 || local == 3 || local == 5 || local == 6);
                if (t > 56.0f) pluck_on = (local == 0 || local == 3);
                if (pluck_on) {
                    int deg_idx = (step + local) % 6;
                    float note = root_midi + 12.0f + (float)ARP_DEG[deg_idx];
                    if (local == 0) note = root_midi + 12.0f;
                    float vel = (0.14f + 0.05f * (local == 0)) * arp_act;
                    float pan = -0.35f + 0.7f * hash_u((uint32_t)step * 193u);
                    ks_pluck(&st->ks[st->ks_next & 3], midi_hz(note), vel, pan, (uint32_t)step * 997u + 17u);
                    st->ks_next++;
                }
            }

            /* Alfaia heartbeat maracatu drum (gentle Act I -> rich Act II -> sparse Act III -> fade Act IV) */
            if (t >= 3.5f && t < 62.5f) {
                float alf_scale = (t < 18.0f) ? 0.48f : (t < 36.0f ? 0.92f : (t < 56.0f ? 0.58f : 0.35f * (1.0f - (t - 56.0f) / 6.5f)));
                int hit = (local == 0) || (t >= 16.0f && t < 40.0f && (local == 3 || local == 6)) || (t >= 40.0f && local == 4);
                if (hit && alf_scale > 0.02f) {
                    st->alf_t = 0.0f;
                    st->alf_vel = alf_scale * (local == 0 ? 1.0f : 0.62f);
                    st->alf_phase1 = 0.0f;
                    st->alf_phase2 = 0.0f;
                }
            }

            /* Wooden claves accents */
            if (t >= 5.0f && t < 60.0f) {
                int clv_hit = (local == 3 && (meas & 1)) || (t >= 18.0f && t < 38.0f && local == 6);
                if (clv_hit) {
                    st->clv_t = 0.0f;
                    st->clv_vel = (t < 36.0f) ? 0.16f : 0.09f;
                    st->clv_pan = (meas & 1) ? 0.32f : -0.28f;
                }
            }

            /* Periodic estuary droplet & frog events */
            if (st->include_ambience) {
                if ((step % 11 == 5) && t > 10.0f && t < 66.0f) {
                    st->drop_t = 0.0f;
                    st->drop_pan = hash_u((uint32_t)step * 313u) * 1.4f - 0.7f;
                }
                if ((step % 19 == 7) && t > 34.0f && t < 69.0f) {
                    st->frog_t = 0.0f;
                }
            }
        }

        /* 1. Deep bass pedal */
        float target_bass = midi_hz(root_midi);
        st->bass_freq += (target_bass - st->bass_freq) * (2.5f * inv_sr);
        st->bass_phase += st->bass_freq * inv_sr;
        if (st->bass_phase >= 1.0f) st->bass_phase -= 1.0f;
        float bp = 2.0f * (float)M_PI * st->bass_phase;
        float bass_env = smoothstep_01(t, 0.5f, 3.0f) * (1.0f - smoothstep_01(t, 65.0f, 70.8f));
        float bass = (sinf(bp) + 0.36f * sinf(2.0f * bp) + 0.14f * sinf(3.0f * bp) + 0.05f * sinf(4.0f * bp)) * 0.22f * bass_env;

        /* 2. Bowed Rabeca */
        float rab_env = 0.0f;
        float rab_target = st->rab_freq;
        float rab_age = 0.0f;
        for (int n = 0; n < n_rab; ++n) {
            float dt = t - RABECA_NOTES[n].start;
            if (dt >= 0.0f && dt < RABECA_NOTES[n].dur) {
                rab_target = midi_hz(RABECA_NOTES[n].midi);
                float a = dt / 0.22f; if (a > 1.0f) a = 1.0f;
                float r = (RABECA_NOTES[n].dur - dt) / 0.32f; if (r > 1.0f) r = 1.0f;
                rab_env = a * r * RABECA_NOTES[n].vel;
                rab_age = dt;
                break;
            }
        }
        st->rab_freq += (rab_target - st->rab_freq) * (22.0f * inv_sr);
        st->rab_vib_phase += 5.25f * inv_sr;
        if (st->rab_vib_phase >= 1.0f) st->rab_vib_phase -= 1.0f;
        float vib_amt = (rab_age > 0.22f) ? 0.0065f * fminf((rab_age - 0.22f) * 2.5f, 1.0f) : 0.0f;
        float f_rab = st->rab_freq * (1.0f + vib_amt * sinf(2.0f * (float)M_PI * st->rab_vib_phase));
        float dt_rab = f_rab * inv_sr;
        st->rab_phase += dt_rab;
        if (st->rab_phase >= 1.0f) st->rab_phase -= 1.0f;
        float saw = 2.0f * st->rab_phase - 1.0f - polyblep(st->rab_phase, dt_rab);
        float rosin = biquad_tick(&st->rab_rosin_bp, rand_bi(st)) * 0.16f;
        float rab_raw = (saw * 0.65f + 0.35f * sinf(2.0f * (float)M_PI * st->rab_phase) + rosin) * rab_env;
        float rab = biquad_tick(&st->rab_body1, rab_raw) * 1.15f
                  + biquad_tick(&st->rab_body2, rab_raw) * 0.85f
                  + biquad_tick(&st->rab_lp, rab_raw) * 0.45f;
        rab *= 0.28f;

        /* 3. Karplus-Strong violao mix */
        float ksL = 0.0f, ksR = 0.0f;
        for (int k = 0; k < 4; ++k) {
            float v = ks_tick(&st->ks[k]);
            float gL = 0.5f * (1.0f - st->ks[k].pan);
            float gR = 0.5f * (1.0f + st->ks[k].pan);
            ksL += v * gL;
            ksR += v * gR;
        }

        /* 4. Alfaia drum */
        float alf = 0.0f;
        if (st->alf_t < 0.7f) {
            float at = st->alf_t;
            float f1 = 47.0f + 56.0f * expf(-at * 32.0f);
            float f2 = 75.0f + 78.0f * expf(-at * 38.0f);
            st->alf_phase1 += f1 * inv_sr;
            st->alf_phase2 += f2 * inv_sr;
            float thud = rand_bi(st) * expf(-at * 95.0f) * 0.25f;
            alf = (sinf(2.0f * (float)M_PI * st->alf_phase1) * expf(-at * 5.2f)
                 + 0.35f * sinf(2.0f * (float)M_PI * st->alf_phase2) * expf(-at * 11.0f)
                 + thud) * 0.38f * st->alf_vel;
            st->alf_t += inv_sr;
        }

        /* 5. Wooden claves */
        float clvL = 0.0f, clvR = 0.0f;
        if (st->clv_t < 0.14f) {
            float ct = st->clv_t;
            float c = (sinf(2.0f * (float)M_PI * 860.0f * ct) * 0.65f
                     + sinf(2.0f * (float)M_PI * 2240.0f * ct) * 0.45f) * expf(-ct * 46.0f) * st->clv_vel;
            clvL = c * (0.5f - 0.5f * st->clv_pan);
            clvR = c * (0.5f + 0.5f * st->clv_pan);
            st->clv_t += inv_sr;
        }

        /* Combine dry musical channels */
        float dryL = bass + rab * 0.56f + ksL * 0.82f + alf + clvL;
        float dryR = bass + rab * 0.44f + ksR * 0.82f + alf + clvR;

        /* 6. Estuarine Natural Ambience (audio mode only) */
        float ambL = 0.0f, ambR = 0.0f;
        if (st->include_ambience) {
            float wn = rand_bi(st);
            st->pink_b0 = 0.997f * st->pink_b0 + wn * 0.029f;
            st->pink_b1 = 0.985f * st->pink_b1 + wn * 0.032f;
            st->pink_b2 = 0.950f * st->pink_b2 + wn * 0.048f;
            float pink = st->pink_b0 + st->pink_b1 + st->pink_b2 + wn * 0.02f;

            /* Lapping brackish water against roots (stronger in rising tide Act II) */
            float tide_sw = 0.45f + 0.65f * expf(-0.012f * (t - 26.0f) * (t - 26.0f));
            float lap1 = 0.5f + 0.5f * sinf(2.0f * (float)M_PI * 0.21f * t + 0.4f * sinf(0.47f * t));
            float lap2 = 0.5f + 0.5f * sinf(2.0f * (float)M_PI * 0.27f * t + 1.9f);
            st->water_lp1 += (pink - st->water_lp1) * (0.012f + 0.035f * lap1);
            st->water_lp2 += (pink - st->water_lp2) * (0.010f + 0.030f * lap2);
            ambL += st->water_lp1 * (0.06f + 0.09f * lap1) * tide_sw;
            ambR += st->water_lp2 * (0.06f + 0.09f * lap2) * tide_sw;

            /* Canopy dusk breeze */
            float br = biquad_tick(&st->breeze_bp, wn) * (0.012f + 0.014f * sinf(0.18f * t));
            if (t > 44.0f) br *= fmaxf(0.0f, 1.0f - (t - 44.0f) / 18.0f);
            ambL += br;
            ambR += br * 0.9f;

            /* Water drop pip */
            if (st->drop_t < 0.035f) {
                float dt = st->drop_t;
                float df = 820.0f + 850.0f * (dt / 0.035f);
                float dv = sinf(2.0f * (float)M_PI * df * dt) * expf(-dt * 120.0f) * 0.045f;
                ambL += dv * (0.5f - 0.5f * st->drop_pan);
                ambR += dv * (0.5f + 0.5f * st->drop_pan);
                st->drop_t += inv_sr;
            }

            /* Dusk crickets (grilos) rising gently from Act II -> IV */
            float crk_env = 0.0f;
            if (t > 20.0f) {
                crk_env = fminf(1.0f, (t - 20.0f) / 14.0f) * (1.0f - fmaxf(0.0f, (t - 66.0f) / 5.0f));
            }
            if (crk_env > 0.0f) {
                float p1 = fmodf(t, 0.92f);
                float g1 = (p1 < 0.16f) ? powf(fmaxf(0.0f, sinf(2.0f * (float)M_PI * 24.0f * p1)), 2.0f) : 0.0f;
                float c1 = sinf(2.0f * (float)M_PI * 4280.0f * t) * g1 * 0.018f * crk_env;

                float p2 = fmodf(t + 0.41f, 1.15f);
                float g2 = (p2 < 0.18f) ? powf(fmaxf(0.0f, sinf(2.0f * (float)M_PI * 21.0f * p2)), 2.0f) : 0.0f;
                float c2 = sinf(2.0f * (float)M_PI * 4840.0f * t) * g2 * 0.015f * crk_env;
                ambL += c1 * 0.8f + c2 * 0.25f;
                ambR += c1 * 0.25f + c2 * 0.8f;
            }

            /* Tree frogs (pererecas) in twilight Acts III & IV */
            if (st->frog_t < 0.18f) {
                float ft = st->frog_t;
                float f_mod = 520.0f + 160.0f * (ft / 0.18f);
                float pulse = 0.5f + 0.5f * sinf(2.0f * (float)M_PI * 34.0f * ft);
                float fg = sinf(2.0f * (float)M_PI * f_mod * ft) * pulse * sinf((float)M_PI * ft / 0.18f) * 0.032f;
                ambL += fg * 0.3f;
                ambR += fg * 0.7f;
                st->frog_t += inv_sr;
            }
        }

        /* 7. 4-channel Householder FDN Stereo Reverb */
        float in0 = dryL * 0.75f + rab * 0.40f + ambL * 0.15f;
        float in1 = dryR * 0.75f + rab * 0.40f + ambR * 0.15f;
        float d0 = st->rev0[st->r0];
        float d1 = st->rev1[st->r1];
        float d2 = st->rev2[st->r2];
        float d3 = st->rev3[st->r3];

        st->rlp0 = st->rlp0 * 0.45f + d0 * 0.55f;
        st->rlp1 = st->rlp1 * 0.45f + d1 * 0.55f;
        st->rlp2 = st->rlp2 * 0.45f + d2 * 0.55f;
        st->rlp3 = st->rlp3 * 0.45f + d3 * 0.55f;

        float sum = 0.5f * (st->rlp0 + st->rlp1 + st->rlp2 + st->rlp3);
        const float fb = 0.72f;
        st->rev0[st->r0] = in0 + (st->rlp0 - sum) * fb;
        st->rev1[st->r1] = in1 + (st->rlp1 - sum) * fb;
        st->rev2[st->r2] = in0 * 0.7f + in1 * 0.3f + (st->rlp2 - sum) * fb;
        st->rev3[st->r3] = in1 * 0.7f + in0 * 0.3f + (st->rlp3 - sum) * fb;

        st->r0 = (st->r0 + 1) % 1487;
        st->r1 = (st->r1 + 1) % 1901;
        st->r2 = (st->r2 + 1) % 2371;
        st->r3 = (st->r3 + 1) % 2857;

        float wetL = (d0 + d2) * 0.24f;
        float wetR = (d1 + d3) * 0.24f;

        float mixL = dryL + wetL + ambL;
        float mixR = dryR + wetR + ambR;

        /* Master fade in (0..0.2s) and clean tail fade out (69.0..71.75s, strict 0 at end) */
        float fade = 1.0f;
        if (t < 0.20f) fade = t / 0.20f;
        if (t > 69.0f) {
            float u = (71.75f - t) / 2.75f;
            if (u <= 0.0f) fade = 0.0f;
            else fade = u * u * (3.0f - 2.0f * u);
        }
        mixL *= fade;
        mixR *= fade;

        /* 1-pole DC blocker */
        float outL = mixL - st->dc_x[0] + 0.9993f * st->dc_y[0];
        st->dc_x[0] = mixL;
        st->dc_y[0] = outL;

        float outR = mixR - st->dc_x[1] + 0.9993f * st->dc_y[1];
        st->dc_x[1] = mixR;
        st->dc_y[1] = outR;

        if (t >= 71.80f) {
            outL = 0.0f;
            outR = 0.0f;
        }

        out_interleaved[i * 2 + 0] = tanhf(outL * 0.90f);
        out_interleaved[i * 2 + 1] = tanhf(outR * 0.90f);
    }
}

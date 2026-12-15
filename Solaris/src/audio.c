#include "audio.h"
#include <math.h>
#include <stdlib.h>
#include <string.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif
#define TAU (2.0 * M_PI)

static float clampf(float x, float lo, float hi) {
    return x < lo ? lo : (x > hi ? hi : x);
}

static float smoothstepf(float e0, float e1, float x) {
    float t = clampf((x - e0) / (e1 - e0), 0.0f, 1.0f);
    return t * t * (3.0f - 2.0f * t);
}

static float frand_sym(uint32_t *s) {
    *s = (*s) * 1664525u + 1013904223u;
    return ((float)((*s >> 8) & 0xFFFFFFu) / 8388608.0f) - 1.0f;
}

/* Solar elevation curve in [0, 1] matching scene.frag visual arc */
static float solar_altitude(float t) {
    float dawn = smoothstepf(3.0f, 18.0f, t);
    float climb = smoothstepf(18.0f, 41.0f, t);
    float set = 1.0f - smoothstepf(42.0f, 58.0f, t);
    return clampf(0.15f * dawn + 0.85f * climb, 0.0f, 1.0f) *
           (t < 42.0f ? 1.0f : set);
}

void solaris_audio_init(SolarisAudio *a) {
    static const int lens[4] = {1987, 2633, 3541, 4493};
    memset(a, 0, sizeof(*a));
    a->rng = 0x5A1A815Du;
    for (int i = 0; i < 4; i++) {
        a->rv_len[i] = lens[i];
        a->rv[i] = (float *)calloc((size_t)lens[i], sizeof(float));
    }
}

void solaris_audio_free(SolarisAudio *a) {
    for (int i = 0; i < 4; i++) {
        free(a->rv[i]);
        a->rv[i] = NULL;
    }
}

void solaris_audio_render(SolarisAudio *a, float *out_stereo, int frames,
                          int start_frame, int music_only) {
    /* D Dorian / open fifth harmonic palette:
       D1(36.71), D2(73.42), A2(110.0), D3(146.83), E3(164.81),
       F#3(185.00), A3(220.00), D4(293.66), E4(329.63), A4(440.00) */
    static const double freqs[10] = {
        36.708, 73.416, 110.000, 146.832, 164.814,
        184.997, 220.000, 293.665, 329.628, 440.000
    };
    static const float chime_times[12] = {
        5.5f, 12.0f, 18.0f, 24.5f, 30.0f, 36.0f,
        39.5f, 41.2f, 45.0f, 50.5f, 56.5f, 62.5f
    };
    static const double chime_freqs[12] = {
        587.33, 440.00, 659.25, 880.00, 739.99, 1174.66,
        880.00, 1318.51, 987.77, 659.25, 440.00, 587.33
    };
    static const float chime_pans[12] = {
        -0.35f, 0.35f, -0.28f, 0.28f, -0.35f, 0.35f,
        -0.28f, 0.28f, -0.35f, 0.35f, -0.28f, 0.28f
    };
    const double inv_sr = 1.0 / (double)SOLARIS_SR;

    for (int i = 0; i < frames; i++) {
        int f = start_frame + i;
        float t = (float)f * (float)inv_sr;
        float alt = solar_altitude(t);

        /* Master fade-in & clean tail decay (zeroed by 71.5s) */
        float env_master = smoothstepf(0.05f, 2.5f, t) *
                           (1.0f - smoothstepf(66.5f, 71.2f, t));
        float hard_tail = 1.0f - smoothstepf(71.2f, 71.8f, t);

        /* 1. Concrete-hall sub-drone + evolving brass/organ fifths */
        float pad_l = 0.0f, pad_r = 0.0f;
        float zenith = smoothstepf(28.0f, 42.0f, t) * (1.0f - smoothstepf(48.0f, 62.0f, t));
        float nocturne = smoothstepf(56.0f, 64.0f, t);

        /* Slow detuned breathing */
        float lfo1 = sinf(t * 0.19f) * 0.0018f;
        float lfo2 = cosf(t * 0.13f) * 0.0022f;

        for (int k = 0; k < 10; k++) {
            double df = freqs[k] * (1.0 + ((k & 1) ? lfo1 : lfo2));
            a->ph[k] += df * inv_sr;
            if (a->ph[k] >= 1.0) a->ph[k] -= 1.0;

            double p = a->ph[k] * TAU;
            /* Warm organ/brass blend: fundamental + subtle 2nd & 3rd harmonics */
            float s = (float)(sin(p) +
                              (0.28 + 0.35 * alt) * sin(2.0 * p) +
                              (0.10 + 0.25 * zenith) * sin(3.0 * p));
            /* Soft brassy wave-shaping at higher solar altitude */
            if (k >= 2 && k <= 7) {
                s = tanhf(s * (0.7f + 0.85f * alt));
            }

            float w = 0.0f;
            if (k == 0) w = 0.30f; /* Deep D1 room resonance */
            else if (k == 1) w = 0.24f; /* D2 */
            else if (k == 2) w = 0.14f + 0.12f * smoothstepf(6.0f, 20.0f, t); /* A2 fifth */
            else if (k == 3) w = 0.10f * smoothstepf(10.0f, 26.0f, t); /* D3 */
            else if (k == 4) w = 0.10f * smoothstepf(16.0f, 34.0f, t) * (1.0f - 0.5f * nocturne); /* E3 ninth */
            else if (k == 5) w = 0.09f * zenith; /* F#3 radiant major third at zenith/golden */
            else if (k == 6) w = 0.11f * (0.3f + 0.7f * alt); /* A3 */
            else if (k == 7) w = 0.08f * (alt + 0.4f * nocturne); /* D4 */
            else if (k == 8) w = 0.06f * (zenith + 0.5f * nocturne); /* E4 */
            else if (k == 9) w = 0.05f * (0.4f * zenith + 0.6f * nocturne); /* A4 starlight */

            float pan = (k < 2) ? 0.0f : 0.22f * sinf(t * 0.23f + (float)k * 1.570796f) * ((k & 1) ? -1.0f : 1.0f);
            pad_l += s * w * (0.5f - 0.5f * pan);
            pad_r += s * w * (0.5f + 0.5f * pan);
        }

        /* Low-pass harmonic brightness tied to solar altitude */
        float lp_cut = 0.045f + 0.18f * alt + 0.08f * zenith;
        a->plp_l += lp_cut * (pad_l - a->plp_l);
        a->plp_r += lp_cut * (pad_r - a->plp_r);

        /* 2. Crystalline stone chimes at solar crossings */
        for (int c = 0; c < 12; c++) {
            if (f == (int)(chime_times[c] * (float)SOLARIS_SR)) {
                int slot = a->ch_idx % 3;
                a->ch_idx++;
                a->ch_ph[slot * 2] = 0.0;
                a->ch_ph[slot * 2 + 1] = 0.0;
                a->ch_env[slot] = 0.32f;
                a->ch_pan[slot] = chime_pans[c];
                /* Store base freq ratio in unused upper phase? Use fixed table lookup instead via slot->time */
            }
        }
        float ch_l = 0.0f, ch_r = 0.0f;
        /* Track active chime voices cleanly */
        for (int s = 0; s < 3; s++) {
            if (a->ch_env[s] > 0.0002f) {
                /* Find most recent trigger matching slot */
                double cf = 587.33;
                for (int c = 11; c >= 0; c--) {
                    if (t >= chime_times[c] && (c % 3) == s) {
                        cf = chime_freqs[c];
                        break;
                    }
                }
                a->ch_ph[s * 2] += cf * inv_sr;
                a->ch_ph[s * 2 + 1] += cf * 2.756 * inv_sr; /* Inharmonic stone bar overtone */
                if (a->ch_ph[s * 2] >= 1.0) a->ch_ph[s * 2] -= 1.0;
                if (a->ch_ph[s * 2 + 1] >= 1.0) a->ch_ph[s * 2 + 1] -= 1.0;
                float tone = (float)(sin(a->ch_ph[s * 2] * TAU) +
                                     0.22 * sin(a->ch_ph[s * 2 + 1] * TAU) * (double)a->ch_env[s]);
                float cv = tone * a->ch_env[s];
                ch_l += cv * (0.5f - 0.5f * a->ch_pan[s]);
                ch_r += cv * (0.5f + 0.5f * a->ch_pan[s]);
                a->ch_env[s] *= 0.999935f; /* ~3.2s crystalline decay */
            }
        }

        /* 3. Desert wind ambience (active only when music_only == 0 -> audio != music) */
        float wind_l = 0.0f, wind_r = 0.0f;
        if (!music_only) {
            float n1 = frand_sym(&a->rng);
            float n2 = frand_sym(&a->rng);
            /* Dual-pole wind formants sweeping slowly with gusts */
            float gust = 0.45f + 0.35f * sinf(t * 0.37f) + 0.20f * cosf(t * 0.71f);
            float ext = 1.0f - 0.62f * smoothstepf(16.0f, 22.0f, t); /* louder outside in Act I */
            float night_air = 0.28f * smoothstepf(54.0f, 62.0f, t);
            float w_amt = (0.14f * ext + 0.05f + night_air * 0.08f) * gust;

            float c1 = 0.025f + 0.035f * (0.5f + 0.5f * sinf(t * 0.29f));
            float c2 = 0.08f + 0.06f * (0.5f + 0.5f * cosf(t * 0.41f));
            a->wlp_l[0] += c1 * (n1 - a->wlp_l[0]);
            a->wlp_l[1] += c1 * (a->wlp_l[0] - a->wlp_l[1]);
            a->wlp_r[0] += c1 * (n2 - a->wlp_r[0]);
            a->wlp_r[1] += c1 * (a->wlp_r[0] - a->wlp_r[1]);

            /* High sand hiss band */
            a->wbp_l[0] += c2 * (n1 - a->wbp_l[0]);
            a->wbp_r[0] += c2 * (n2 - a->wbp_r[0]);
            float hiss_l = (a->wbp_l[0] - a->wlp_l[1]) * 0.42f;
            float hiss_r = (a->wbp_r[0] - a->wlp_r[1]) * 0.42f;

            wind_l = (a->wlp_l[1] * 1.6f + hiss_l) * w_amt;
            wind_r = (a->wlp_r[1] * 1.6f + hiss_r) * w_amt;
        }

        float dry_l = (a->plp_l * 0.55f + ch_l + wind_l) * env_master;
        float dry_r = (a->plp_r * 0.55f + ch_r + wind_r) * env_master;

        /* 4. 4-line Householder/Hadamard FDN Cathedral Stereo Reverb */
        float rd[4];
        float sum = 0.0f;
        for (int k = 0; k < 4; k++) {
            float v = a->rv[k][a->rv_pos[k]];
            /* Damping low-pass inside concrete hall tail */
            a->rv_lp[k] += 0.32f * (v - a->rv_lp[k]);
            rd[k] = a->rv_lp[k];
            sum += rd[k];
        }
        float half_sum = 0.5f * sum;
        float fb = 0.875f * hard_tail; /* ~3.6s RT60, cleanly killed at tail end */
        float in_mix[4] = {dry_l, dry_r, dry_l * 0.7f + dry_r * 0.3f, dry_r * 0.7f + dry_l * 0.3f};
        for (int k = 0; k < 4; k++) {
            float mat = half_sum - rd[k]; /* Orthogonal Householder mixing */
            a->rv[k][a->rv_pos[k]] = mat * fb + in_mix[k] * 0.32f;
            a->rv_pos[k]++;
            if (a->rv_pos[k] >= a->rv_len[k]) a->rv_pos[k] = 0;
        }

        /* Symmetric Mid/Side Hadamard stereo decorrelation with high-passed side (0 dB L/R balance!) */
        float mid = (rd[0] + rd[1] + rd[2] + rd[3]) * 0.25f;
        float side_raw = (rd[0] - rd[1] + rd[2] - rd[3]) * 0.16f;
        a->side_lp += 0.028f * (side_raw - a->side_lp);
        float side = side_raw - a->side_lp;
        float wet_l = (mid + side) * 0.84f;
        float wet_r = (mid - side) * 0.84f;

        float mix_l = (dry_l * 0.72f + wet_l) * hard_tail;
        float mix_r = (dry_r * 0.72f + wet_r) * hard_tail;

        /* 5. DC Blocker + gentle soft saturation into [-1, 1] */
        float dcl = mix_l - a->dc_x[0] + 0.9994f * a->dc_y[0];
        a->dc_x[0] = mix_l;
        a->dc_y[0] = dcl;

        float dcr = mix_r - a->dc_x[1] + 0.9994f * a->dc_y[1];
        a->dc_x[1] = mix_r;
        a->dc_y[1] = dcr;

        out_stereo[i * 2] = tanhf(dcl * 0.85f) * hard_tail;
        out_stereo[i * 2 + 1] = tanhf(dcr * 0.85f) * hard_tail;
    }
}

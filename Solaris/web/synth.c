#include <stdint.h>

#define SOLARIS_SR 48000
#define SOLARIS_DUR_SEC 72
#define SOLARIS_TOTAL_SAMPLES (SOLARIS_SR * SOLARIS_DUR_SEC)
#define TAU 6.28318530717958647692

/* Imported from JS { env: { sin: Math.sin, cos: Math.cos } } */
extern double sin(double x);
extern double cos(double x);

static float out_pcm[SOLARIS_TOTAL_SAMPLES * 2];
static float rv0[1987];
static float rv1[2633];
static float rv2[3541];
static float rv3[4493];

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

static double my_exp(double x) {
    if (x < -80.0) return 0.0;
    if (x > 80.0) x = 80.0;
    const double ln2 = 0.69314718055994530942;
    const double inv_ln2 = 1.44269504088896340736;
    int k = (int)(x * inv_ln2 + (x >= 0.0 ? 0.5 : -0.5));
    double r = x - (double)k * ln2;
    /* Degree-9 Taylor polynomial on |r| <= ln2/2 (< 1e-12 accuracy) */
    double p = 1.0 + r * (1.0 + r * (0.5 + r * (1.0 / 6.0 + r * (1.0 / 24.0 +
               r * (1.0 / 120.0 + r * (1.0 / 720.0 + r * (1.0 / 5040.0 +
               r * (1.0 / 40320.0 + r * (1.0 / 362880.0)))))))));
    while (k > 0) { p *= 2.0; k--; }
    while (k < 0) { p *= 0.5; k++; }
    return p;
}

static float my_tanhf(float x) {
    if (x > 10.0f) return 1.0f;
    if (x < -10.0f) return -1.0f;
    double e2 = my_exp(2.0 * (double)x);
    return (float)((e2 - 1.0) / (e2 + 1.0));
}

static float solar_altitude(float t) {
    float dawn = smoothstepf(3.0f, 18.0f, t);
    float climb = smoothstepf(18.0f, 41.0f, t);
    float set = 1.0f - smoothstepf(42.0f, 58.0f, t);
    return clampf(0.15f * dawn + 0.85f * climb, 0.0f, 1.0f) *
           (t < 42.0f ? 1.0f : set);
}

__attribute__((visibility("default")))
float *render(void) {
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
    static const int rv_len[4] = {1987, 2633, 3541, 4493};
    float *const rv[4] = {rv0, rv1, rv2, rv3};

    double ph[10];
    for (int k = 0; k < 10; k++) ph[k] = 0.0;
    uint32_t rng = 0x5A1A815Du;
    float wlp_l[2] = {0.0f, 0.0f}, wlp_r[2] = {0.0f, 0.0f};
    float wbp_l0 = 0.0f, wbp_r0 = 0.0f;
    float plp_l = 0.0f, plp_r = 0.0f;
    double ch_ph[6];
    for (int k = 0; k < 6; k++) ch_ph[k] = 0.0;
    float ch_env[3] = {0.0f, 0.0f, 0.0f};
    float ch_pan[3] = {0.0f, 0.0f, 0.0f};
    int ch_idx = 0;
    int rv_pos[4] = {0, 0, 0, 0};
    float rv_lp[4] = {0.0f, 0.0f, 0.0f, 0.0f};
    float dc_x[2] = {0.0f, 0.0f}, dc_y[2] = {0.0f, 0.0f};
    float side_lp = 0.0f;

    for (int k = 0; k < 4; k++) {
        for (int j = 0; j < rv_len[k]; j++) rv[k][j] = 0.0f;
    }

    const double inv_sr = 1.0 / (double)SOLARIS_SR;

    for (int f = 0; f < SOLARIS_TOTAL_SAMPLES; f++) {
        float t = (float)f * (float)inv_sr;
        float alt = solar_altitude(t);

        float env_master = smoothstepf(0.05f, 2.5f, t) *
                           (1.0f - smoothstepf(66.5f, 71.2f, t));
        float hard_tail = 1.0f - smoothstepf(71.2f, 71.8f, t);

        float pad_l = 0.0f, pad_r = 0.0f;
        float zenith = smoothstepf(28.0f, 42.0f, t) * (1.0f - smoothstepf(48.0f, 62.0f, t));
        float nocturne = smoothstepf(56.0f, 64.0f, t);

        float lfo1 = (float)sin((double)(t * 0.19f)) * 0.0018f;
        float lfo2 = (float)cos((double)(t * 0.13f)) * 0.0022f;

        for (int k = 0; k < 10; k++) {
            double df = freqs[k] * (1.0 + ((k & 1) ? lfo1 : lfo2));
            ph[k] += df * inv_sr;
            if (ph[k] >= 1.0) ph[k] -= 1.0;

            double p = ph[k] * TAU;
            float s = (float)(sin(p) +
                              (0.28 + 0.35 * alt) * sin(2.0 * p) +
                              (0.10 + 0.25 * zenith) * sin(3.0 * p));
            if (k >= 2 && k <= 7) {
                s = my_tanhf(s * (0.7f + 0.85f * alt));
            }

            float w = 0.0f;
            if (k == 0) w = 0.30f;
            else if (k == 1) w = 0.24f;
            else if (k == 2) w = 0.14f + 0.12f * smoothstepf(6.0f, 20.0f, t);
            else if (k == 3) w = 0.10f * smoothstepf(10.0f, 26.0f, t);
            else if (k == 4) w = 0.10f * smoothstepf(16.0f, 34.0f, t) * (1.0f - 0.5f * nocturne);
            else if (k == 5) w = 0.09f * zenith;
            else if (k == 6) w = 0.11f * (0.3f + 0.7f * alt);
            else if (k == 7) w = 0.08f * (alt + 0.4f * nocturne);
            else if (k == 8) w = 0.06f * (zenith + 0.5f * nocturne);
            else if (k == 9) w = 0.05f * (0.4f * zenith + 0.6f * nocturne);

            float pan = (k < 2) ? 0.0f : 0.22f * (float)sin((double)(t * 0.23f + (float)k * 1.570796f)) * ((k & 1) ? -1.0f : 1.0f);
            pad_l += s * w * (0.5f - 0.5f * pan);
            pad_r += s * w * (0.5f + 0.5f * pan);
        }

        float lp_cut = 0.045f + 0.18f * alt + 0.08f * zenith;
        plp_l += lp_cut * (pad_l - plp_l);
        plp_r += lp_cut * (pad_r - plp_r);

        for (int c = 0; c < 12; c++) {
            if (f == (int)(chime_times[c] * (float)SOLARIS_SR)) {
                int slot = ch_idx % 3;
                ch_idx++;
                ch_ph[slot * 2] = 0.0;
                ch_ph[slot * 2 + 1] = 0.0;
                ch_env[slot] = 0.32f;
                ch_pan[slot] = chime_pans[c];
            }
        }
        float ch_l = 0.0f, ch_r = 0.0f;
        for (int s = 0; s < 3; s++) {
            if (ch_env[s] > 0.0002f) {
                double cf = 587.33;
                for (int c = 11; c >= 0; c--) {
                    if (t >= chime_times[c] && (c % 3) == s) {
                        cf = chime_freqs[c];
                        break;
                    }
                }
                ch_ph[s * 2] += cf * inv_sr;
                ch_ph[s * 2 + 1] += cf * 2.756 * inv_sr;
                if (ch_ph[s * 2] >= 1.0) ch_ph[s * 2] -= 1.0;
                if (ch_ph[s * 2 + 1] >= 1.0) ch_ph[s * 2 + 1] -= 1.0;
                float tone = (float)(sin(ch_ph[s * 2] * TAU) +
                                     0.22 * sin(ch_ph[s * 2 + 1] * TAU) * (double)ch_env[s]);
                float cv = tone * ch_env[s];
                ch_l += cv * (0.5f - 0.5f * ch_pan[s]);
                ch_r += cv * (0.5f + 0.5f * ch_pan[s]);
                ch_env[s] *= 0.999935f;
            }
        }

        float n1 = frand_sym(&rng);
        float n2 = frand_sym(&rng);
        float gust = 0.45f + 0.35f * (float)sin((double)(t * 0.37f)) + 0.20f * (float)cos((double)(t * 0.71f));
        float ext = 1.0f - 0.62f * smoothstepf(16.0f, 22.0f, t);
        float night_air = 0.28f * smoothstepf(54.0f, 62.0f, t);
        float w_amt = (0.14f * ext + 0.05f + night_air * 0.08f) * gust;

        float c1 = 0.025f + 0.035f * (0.5f + 0.5f * (float)sin((double)(t * 0.29f)));
        float c2 = 0.08f + 0.06f * (0.5f + 0.5f * (float)cos((double)(t * 0.41f)));
        wlp_l[0] += c1 * (n1 - wlp_l[0]);
        wlp_l[1] += c1 * (wlp_l[0] - wlp_l[1]);
        wlp_r[0] += c1 * (n2 - wlp_r[0]);
        wlp_r[1] += c1 * (wlp_r[0] - wlp_r[1]);

        wbp_l0 += c2 * (n1 - wbp_l0);
        wbp_r0 += c2 * (n2 - wbp_r0);
        float hiss_l = (wbp_l0 - wlp_l[1]) * 0.42f;
        float hiss_r = (wbp_r0 - wlp_r[1]) * 0.42f;

        float wind_l = (wlp_l[1] * 1.6f + hiss_l) * w_amt;
        float wind_r = (wlp_r[1] * 1.6f + hiss_r) * w_amt;

        float dry_l = (plp_l * 0.55f + ch_l + wind_l) * env_master;
        float dry_r = (plp_r * 0.55f + ch_r + wind_r) * env_master;

        float rd[4];
        float sum = 0.0f;
        for (int k = 0; k < 4; k++) {
            float v = rv[k][rv_pos[k]];
            rv_lp[k] += 0.32f * (v - rv_lp[k]);
            rd[k] = rv_lp[k];
            sum += rd[k];
        }
        float half_sum = 0.5f * sum;
        float fb = 0.875f * hard_tail;
        float in_mix[4] = {dry_l, dry_r, dry_l * 0.7f + dry_r * 0.3f, dry_r * 0.7f + dry_l * 0.3f};
        for (int k = 0; k < 4; k++) {
            float mat = half_sum - rd[k];
            rv[k][rv_pos[k]] = mat * fb + in_mix[k] * 0.32f;
            rv_pos[k]++;
            if (rv_pos[k] >= rv_len[k]) rv_pos[k] = 0;
        }

        float mid = (rd[0] + rd[1] + rd[2] + rd[3]) * 0.25f;
        float side_raw = (rd[0] - rd[1] + rd[2] - rd[3]) * 0.16f;
        side_lp += 0.028f * (side_raw - side_lp);
        float side = side_raw - side_lp;
        float wet_l = (mid + side) * 0.84f;
        float wet_r = (mid - side) * 0.84f;

        float mix_l = (dry_l * 0.72f + wet_l) * hard_tail;
        float mix_r = (dry_r * 0.72f + wet_r) * hard_tail;

        float dcl = mix_l - dc_x[0] + 0.9994f * dc_y[0];
        dc_x[0] = mix_l;
        dc_y[0] = dcl;

        float dcr = mix_r - dc_x[1] + 0.9994f * dc_y[1];
        dc_x[1] = mix_r;
        dc_y[1] = dcr;

        out_pcm[f * 2] = my_tanhf(dcl * 0.85f) * hard_tail;
        out_pcm[f * 2 + 1] = my_tanhf(dcr * 0.85f) * hard_tail;
    }
    return out_pcm;
}

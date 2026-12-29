#include <stdint.h>

#define AUDIO_SAMPLE_RATE 48000
#define AUDIO_DURATION_SEC 70
#define AUDIO_TOTAL_FRAMES (AUDIO_SAMPLE_RATE * AUDIO_DURATION_SEC)

#define EV_GUST   0
#define EV_GROAN  1
#define EV_PLUNGE 2
#define EV_DROP   3
#define EV_AURORA 4
#define NUM_EVENTS 16

typedef struct {
    float time;
    int32_t kind;
    int32_t slot;
    float amp;
} Event;

/* Mirrors src/events.inc; web/web.py injects EVENTS_TABLE directly from src/events.inc at build time. */
#ifndef EVENTS_TABLE
#define EVENTS_TABLE \
    { 3.5f, EV_GUST,   0, 0.85f}, \
    { 7.5f, EV_GROAN,  1, 0.95f}, \
    {12.0f, EV_PLUNGE, 0, 1.05f}, \
    {16.0f, EV_PLUNGE, 1, 1.30f}, \
    {21.0f, EV_GROAN,  2, 1.10f}, \
    {26.5f, EV_PLUNGE, 2, 1.20f}, \
    {31.0f, EV_GROAN,  3, 1.05f}, \
    {35.5f, EV_DROP,   0, 1.00f}, \
    {38.6f, EV_DROP,   1, 1.15f}, \
    {42.5f, EV_GROAN,  4, 1.05f}, \
    {45.5f, EV_DROP,   2, 1.20f}, \
    {49.0f, EV_DROP,   3, 1.05f}, \
    {52.0f, EV_GUST,   2, 1.10f}, \
    {56.0f, EV_AURORA, 0, 1.15f}, \
    {59.2f, EV_AURORA, 1, 1.45f}, \
    {64.5f, EV_GROAN,  5, 1.10f}
#endif

static const Event EVENTS[NUM_EVENTS] = { EVENTS_TABLE };

#define D0 1553
#define D1 2089
#define D2 2749
#define D3 3671
#define COMB_N 139

static float out_pcm[AUDIO_TOTAL_FRAMES * 2];
static float rb0[D0];
static float rb1[D1];
static float rb2[D2];
static float rb3[D3];
static float comb_buf[COMB_N];

/* Exact integer PCG matching shaders/common.glsl and src/score.asm */
static __attribute__((noinline)) uint32_t pcg32(uint32_t x) {
    x = x * 747796405u + 2891336453u;
    uint32_t s = (x >> 28u) + 4u;
    x = ((x >> s) ^ x) * 277803737u;
    return (x >> 22u) ^ x;
}

static __attribute__((noinline)) float rnd_u(uint32_t x) {
    return (float)(pcg32(x) >> 8u) * 5.9604645e-8f;
}

static __attribute__((noinline)) float clampf(float x, float a, float b) {
    float t = x < a ? a : x;
    return t > b ? b : t;
}

static __attribute__((noinline)) float smoothf(float a, float b, float x) {
    float t = clampf((x - a) / (b - a), 0.0f, 1.0f);
    return (t * t) * (3.0f - 2.0f * t);
}

static __attribute__((noinline)) float smootherf(float x) {
    float t = clampf(x, 0.0f, 1.0f);
    float t3 = (t * t) * t;
    return t3 * (t * (t * 6.0f - 15.0f) + 10.0f);
}

/* exp(-x) for x >= 0 via (1 + x/16)^-16: zero libm, bit-identical in SSE2 & WASM */
static __attribute__((noinline)) float exp_neg(float x) {
    if (x <= 0.0f) return 1.0f;
    if (x > 80.0f) return 0.0f;
    float y = 1.0f / (1.0f + x * 0.0625f);
    y = y * y;
    y = y * y;
    y = y * y;
    return y * y;
}

/* sin(2*pi*p) for any p: 7th-order folded minimax in pure float32 */
static __attribute__((noinline)) float sin2pi(float p) {
    int32_t ip = (int32_t)p;
    float x = p - (float)ip;
    if (x < 0.0f) x = x + 1.0f;
    if (x > 0.5f) x = x - 1.0f;
    if (x > 0.25f) x = 0.5f - x;
    else if (x < -0.25f) x = -0.5f - x;
    float x2 = x * x;
    float r = -76.70586f * x2 + 81.60525f;
    r = r * x2 - 41.34170f;
    r = r * x2 + 6.2831853f;
    return x * r;
}

static __attribute__((noinline)) float soft_tanh(float x) {
    if (x >= 3.0f) return 1.0f;
    if (x <= -3.0f) return -1.0f;
    float x2 = x * x;
    return (x * (27.0f + x2)) / (27.0f + 9.0f * x2);
}

static __attribute__((noinline)) float warm_saw(float ph) {
    float s = 2.0f * ph - 1.0f;
    return s - 0.24f * ((s * s) * s);
}

/* 14 bars of 5.0 s (5/4 glacial meter = 70.0 s).
 * Voices [0..3]: slow bowed string cluster (contrabass, cello, viola I, viola II).
 * Voice  [4]:    singing glass harmonica fundamental (stretched partials 1, 2.004, 3.013, 4.028).
 * D1=36.7081, Bb1=58.2705, C2=65.4064, D2=73.4162, F2=87.3071, G2=97.9989, A2=110.000,
 * C3=130.813, D3=146.832, Eb3=155.563, E3=164.814, F3=174.614, Fs3=184.997, G3=195.998,
 * A3=220.000, C4=261.626, D4=293.665, E4=329.628, F4=349.228, Fs4=369.994, A4=440.000,
 * C5=523.251, D5=587.330, E5=659.255, Fs5=739.989, A5=880.000.
 */
static const float BAR_HZ[14][5] = {
    /* Act I (0-15s, Bars 0..2): Arctic surface sastrugi — D2 pedal, close E3-F3 cluster rub, high glass harmonica */
    {73.4162f, 110.0000f, 164.8140f, 174.6140f, 587.3300f}, /* 0-5s   Dm(add9) icy cluster */
    {73.4162f, 110.0000f, 164.8140f, 195.9980f, 659.2550f}, /* 5-10s  Glass sings E5 */
    {65.4064f,  97.9989f, 146.8320f, 174.6140f, 523.2510f}, /* 10-15s Approaching moulin lip */
    /* Act II (15-35s, Bars 3..6): Helical moulin plunge — sub D1 enters, harmony descends into sapphire */
    {36.7081f,  73.4162f, 146.8320f, 164.8140f, 440.0000f}, /* 15-20s Plunge over the lip! */
    {36.7081f,  87.3071f, 130.8130f, 174.6140f, 349.2280f}, /* 20-25s Cyan to sapphire spiral */
    {58.2705f,  87.3071f, 146.8320f, 164.8140f, 329.6280f}, /* 25-30s Deep Bbmaj7#11 shaft */
    {36.7081f,  87.3071f, 130.8130f, 155.5630f, 293.6650f}, /* 30-35s Basal cobalt plunge pool */
    /* Act III (35-50s, Bars 7..9): Englacial scalloped cathedral — suspended thousand-year blue chords & glass */
    {58.2705f,  87.3071f, 130.8130f, 220.0000f, 587.3300f}, /* 35-40s Cathedral vaults & caustics */
    {65.4064f,  97.9989f, 146.8320f, 195.9980f, 659.2550f}, /* 40-45s Translucent bubbly ice fin */
    {58.2705f, 110.0000f, 164.8140f, 174.6140f, 523.2510f}, /* 45-50s Portal twilight ahead */
    /* Act IV (50-70s, Bars 10..13): Polar night & Aurora Borealis — F3 opens UP to Lydian/Major F#3! */
    {36.7081f, 110.0000f, 164.8140f, 184.9970f, 587.3300f}, /* 50-55s Crossing the glacier arch! */
    {36.7081f, 110.0000f, 164.8140f, 184.9970f, 739.9890f}, /* 55-60s Aurora unfolds (F#5 glass!) */
    {36.7081f, 110.0000f, 164.8140f, 220.0000f, 880.0000f}, /* 60-65s ★ Money Shot FIRN peak! */
    {36.7081f,  73.4162f, 146.8320f, 184.9970f, 587.3300f}  /* 65-70s Warm Dmaj9 fades into polar night */
};

static const float DETUNE[3]      = {0.9968f, 1.0f, 1.0032f};
static const float PAN_L[3]       = {0.70f, 0.50f, 0.30f};
static const float GLASS_RATIO[4] = {1.0f, 2.004f, 3.013f, 4.028f};
static const float GLASS_GAIN[4]  = {0.54f, 0.24f, 0.13f, 0.06f};
static const float DROP_F0[4]     = {760.0f, 920.0f, 680.0f, 1060.0f};
static const float PAD_GAIN[8]    = {0.30f, 0.22f, 0.16f, 0.12f, 0.09f, 0.06f, 0.04f, 0.025f};

float *render_track(int32_t include_sfx) {
    const float dt = 1.0f / 48000.0f;

    for (int i = 0; i < D0; i++) rb0[i] = 0.0f;
    for (int i = 0; i < D1; i++) rb1[i] = 0.0f;
    for (int i = 0; i < D2; i++) rb2[i] = 0.0f;
    for (int i = 0; i < D3; i++) rb3[i] = 0.0f;
    for (int i = 0; i < COMB_N; i++) comb_buf[i] = 0.0f;

    float v_ph[4][3];
    for (int v = 0; v < 4; v++)
        for (int o = 0; o < 3; o++)
            v_ph[v][o] = 0.0f;

    float glass_ph[4] = {0.0f, 0.0f, 0.0f, 0.0f};
    float pad_ph[8]   = {0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f};

    float drop_ph = 0.0f, bg_drop_ph = 0.0f;
    float ice_sub_ph = 0.0f;

    float str_lp_l = 0.0f, str_lp_r = 0.0f;

    uint32_t rng = 0x4649524Eu; /* "FIRN" */
    float pink0 = 0.0f, pink1 = 0.0f, pink2 = 0.0f;
    float brown = 0.0f;

    /* Moulin torrent bandpass + feedback comb */
    float tor_lp = 0.0f, tor_bp = 0.0f;
    int32_t comb_i = 0;

    /* Inharmonic modal ice groan SVF resonators (3 modes) */
    float mod_lp0 = 0.0f, mod_bp0 = 0.0f;
    float mod_lp1 = 0.0f, mod_bp1 = 0.0f;
    float mod_lp2 = 0.0f, mod_bp2 = 0.0f;

    /* Arctic wind dual formant bandpasses & high shimmer */
    float wind_lp1 = 0.0f, wind_bp1 = 0.0f;
    float wind_lp2 = 0.0f, wind_bp2 = 0.0f;
    float shim_lp = 0.0f;

    int32_t i0 = 0, i1 = 0, i2 = 0, i3 = 0;
    float rd0 = 0.0f, rd1 = 0.0f, rd2 = 0.0f, rd3 = 0.0f;
    float dc_xl = 0.0f, dc_yl = 0.0f, dc_xr = 0.0f, dc_yr = 0.0f;

    /* 240 Hz control-rate cached parameters (every 200 samples) */
    int32_t ctrl_rem = 0;
    float v_hz[4] = {73.4162f, 110.0f, 164.814f, 174.614f};
    float c_glass_hz = 587.33f, c_glass_amp = 0.0f, c_glass_pan = 0.0f;
    float c_str_amp = 0.0f, c_str_fc = 0.05f;
    float c_pad_amp = 0.0f, c_pad_f0 = 146.832f;
    float c_pad_w[8] = {0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f};
    float c_rev_fb = 0.90f, c_rev_wet = 0.28f;

    /* Foley control-rate envelopes */
    float c_drop_amp = 0.0f, c_drop_hz = 800.0f, c_drop_pan = 0.0f;
    float c_bg_drop_amp = 0.0f, c_bg_drop_hz = 1100.0f, c_bg_drop_pan = 0.0f;
    float c_groan_ex = 0.0f, c_groan_sub = 0.0f, c_groan_sub_hz = 34.0f, c_groan_bend = 1.0f, c_groan_pan = 0.0f;
    float c_tor_amp = 0.0f, c_tor_fc = 0.04f, c_tor_fb = 0.58f, c_tor_pan = 0.0f;
    float c_wind_amp = 0.0f, c_wind_f1 = 0.03f, c_wind_f2 = 0.07f, c_wind_pan = 0.0f;
    float c_shim_amp = 0.0f;
    float c_onset_amp = 0.0f, c_onset_pan = 0.0f;

    for (uint32_t n = 0; n < AUDIO_TOTAL_FRAMES; n++) {
        if (ctrl_rem <= 0) {
            ctrl_rem = 200;
            float t = (float)n / 48000.0f;

            /* 1. Musical bar & smooth cluster glide (14 bars x 5.0 s = 70.0 s) */
            int32_t bar = (int32_t)(t * 0.20f);
            if (bar > 13) bar = 13;
            int32_t nbar = bar < 13 ? bar + 1 : 13;
            float bar_t = t - (float)bar * 5.0f;
            float glide = smoothf(4.10f, 5.0f, bar_t);
            float vib = 1.0f + 0.0022f * sin2pi(t * 4.1f);
            for (int v = 0; v < 4; v++) {
                float h0 = BAR_HZ[bar][v];
                float h1 = BAR_HZ[nbar][v];
                float hz = h0 + (h1 - h0) * glide;
                v_hz[v] = v >= 2 ? hz * vib : hz;
            }

            /* Singing glass harmonica bowl envelope: swells cleanly inside each 5s bar with rotational shimmer */
            float gh0 = BAR_HZ[bar][4];
            float gh1 = BAR_HZ[nbar][4];
            c_glass_hz = gh0 + (gh1 - gh0) * smoothf(4.65f, 5.0f, bar_t);
            float bowl_env = smoothf(0.15f, 1.35f, bar_t) * (1.0f - smoothf(3.75f, 4.90f, bar_t));
            float bowl_rot = 0.76f + 0.24f * sin2pi(t * 3.6f);
            float glass_act = smoothf(1.2f, 4.0f, t) * (1.0f - smoothf(65.5f, 68.5f, t));
            c_glass_amp = bowl_env * bowl_rot * glass_act * 0.165f;
            c_glass_pan = 0.34f * sin2pi(t * 0.11f);

            /* Slow string cluster amplitude & dynamic glacial filter */
            c_str_amp = smoothf(0.8f, 3.8f, t) * (1.0f - smoothf(65.8f, 68.6f, t));
            float cut_s = 260.0f + 380.0f * smoothf(4.0f, 18.0f, t)
                        + 820.0f * smoothf(48.0f, 60.0f, t);
            c_str_fc = clampf((6.2831853f * cut_s) * dt, 0.01f, 0.52f);

            /* Shimmering additive Aurora Borealis pad (8 undulating magnetic partials in Act IV!) */
            c_pad_amp = smoothf(47.5f, 55.0f, t) * (1.0f - smoothf(65.5f, 68.7f, t)) * 0.23f;
            c_pad_f0 = 146.8320f;
            if (c_pad_amp > 1e-4f) {
                for (int k = 0; k < 8; k++) {
                    float lfo = 0.55f + 0.45f * sin2pi(t * (0.24f + (float)k * 0.085f) + (float)k * 0.17f);
                    c_pad_w[k] = PAD_GAIN[k] * lfo;
                }
            }

            /* Space-adaptive reverb: drier on open snow, cavernous inside scalloped ice cave, wide on lagoon */
            float in_cave = smoothf(14.5f, 20.0f, t) * (1.0f - 0.35f * smoothf(52.0f, 58.0f, t));
            c_rev_fb  = 0.895f + 0.046f * in_cave;
            c_rev_wet = 0.24f  + 0.16f  * in_cave;

            /* 2. Physical Glacial Foley locked to src/events.inc */
            if (include_sfx) {
                float d_amp = 0.0f, d_hz = 820.0f, d_pan = 0.0f;
                float gr_ex = 0.0f, gr_sub = 0.0f, gr_shz = 34.0f, gr_bend = 1.0f, gr_pan = 0.0f;
                float pl_surge = 0.0f;
                float gu_surge = 0.0f, gu_pan = 0.0f;
                float au_shim = 0.0f;
                float on_amp = 0.0f, on_pan = 0.0f;

                for (int e = 0; e < NUM_EVENTS; e++) {
                    float x = t - EVENTS[e].time;
                    if (x >= 0.0f) {
                        int32_t k = EVENTS[e].kind;
                        int32_t s = EVENTS[e].slot;
                        float a = EVENTS[e].amp;
                        float pan = ((float)((s & 3) - 1) - 0.5f) * 0.28f;

                        /* Crisp frame-accurate physical impact/attack transient within 1 video frame (16.7 ms) */
                        if (x < 0.22f) {
                            on_amp = on_amp + (exp_neg(x * 52.0f) * 0.58f) * a;
                            on_pan = pan;
                        }

                        if (k == EV_DROP && x < 0.35f) {
                            /* Minnaert (1933) bubble radial oscillation: fast upward pitch chirp + exponential decay! */
                            float f0 = DROP_F0[s & 3];
                            float chirp = 1.0f + 0.68f * (1.0f - exp_neg(x * 42.0f));
                            float env = (exp_neg(x * 21.0f) * smoothf(0.0f, 0.0018f, x)) * a;
                            if (env > d_amp) {
                                d_amp = env;
                                d_hz = f0 * chirp;
                                d_pan = pan;
                            }
                        } else if (k == EV_GROAN && x < 2.8f) {
                            /* Deep glacier stick-slip ice groan & fracture creak */
                            float burst = (exp_neg(x * 24.0f) * 1.35f + exp_neg(x * 2.6f) * 0.48f) * a;
                            gr_ex = gr_ex + burst;
                            gr_sub = gr_sub + (exp_neg(x * 1.7f) * 0.72f) * a;
                            gr_shz = 31.0f + 12.0f * exp_neg(x * 2.2f);
                            gr_bend = 0.86f + 0.14f * exp_neg(x * 1.9f);
                            gr_pan = pan;
                        } else if (k == EV_PLUNGE && x < 3.6f) {
                            /* Moulin waterfall cascade surge */
                            float surge = (exp_neg(x * 18.0f) * 0.95f + exp_neg(x * 0.95f) * 0.65f) * a;
                            pl_surge = pl_surge + surge;
                        } else if (k == EV_GUST && x < 3.8f) {
                            /* Katabatic Arctic wind gust */
                            float gust = (exp_neg(x * 16.0f) * 0.85f + smoothf(0.0f, 0.35f, x) * exp_neg(x * 0.85f) * 0.75f) * a;
                            gu_surge = gu_surge + gust;
                            gu_pan = pan;
                        } else if (k == EV_AURORA && x < 4.5f) {
                            /* Geomagnetic aurora corona crackle & crystalline shimmer */
                            float sh = (exp_neg(x * 22.0f) * 0.90f + smoothf(0.0f, 0.6f, x) * exp_neg(x * 0.75f) * 0.55f) * a;
                            au_shim = au_shim + sh;
                        }
                    }
                }

                c_drop_amp = d_amp;
                c_drop_hz  = d_hz;
                c_drop_pan = d_pan;

                /* Stochastic secondary PCG cave water drips (Minnaert bubbles) during Act III */
                uint32_t d_slot = (uint32_t)(int32_t)(t * 3.0f);
                float d_age = t - (float)d_slot * 0.3333333f;
                uint32_t dh = pcg32(d_slot * 251u + 41u);
                float bg_amp = 0.0f, bg_hz = 1100.0f, bg_pan = 0.0f;
                float cave_drip_zone = smoothf(31.0f, 35.0f, t) * (1.0f - smoothf(50.0f, 54.0f, t));
                if (cave_drip_zone > 0.05f && d_age < 0.22f && rnd_u(dh) < (0.52f * cave_drip_zone)) {
                    float bf0 = 880.0f + 620.0f * rnd_u(dh + 1u);
                    float bchirp = 1.0f + 0.58f * (1.0f - exp_neg(d_age * 46.0f));
                    bg_amp = exp_neg(d_age * 28.0f) * smoothf(0.0f, 0.0018f, d_age) * (0.25f + 0.30f * rnd_u(dh + 2u));
                    bg_hz  = bf0 * bchirp;
                    bg_pan = (rnd_u(dh + 3u) * 2.0f - 1.0f) * 0.65f;
                }
                c_bg_drop_amp = bg_amp;
                c_bg_drop_hz  = bg_hz;
                c_bg_drop_pan = bg_pan;

                /* Stochastic micro ice creaks inside the moulin & cave */
                uint32_t cr_slot = (uint32_t)(int32_t)(t * 4.0f);
                float cr_age = t - (float)cr_slot * 0.25f;
                uint32_t ch = pcg32(cr_slot * 173u + 19u);
                if (t >= 6.0f && t < 65.0f && rnd_u(ch) < 0.16f) {
                    gr_ex = gr_ex + exp_neg(cr_age * 55.0f) * (0.14f + 0.20f * rnd_u(ch + 1u));
                }
                c_groan_ex     = gr_ex;
                c_groan_sub    = gr_sub;
                c_groan_sub_hz = gr_shz;
                c_groan_bend   = gr_bend;
                c_groan_pan    = gr_pan;

                /* Moulin torrent: builds approaching the moulin lip (9-16s), roars through helical shaft (16-34s), fades down cave */
                float tor_zone = smoothf(8.5f, 15.5f, t) * (1.0f - smoothf(32.0f, 41.0f, t));
                c_tor_amp = tor_zone * 0.34f + pl_surge * 0.26f;
                float tor_hz = 220.0f + 240.0f * tor_zone + 140.0f * sin2pi(t * 0.18f);
                c_tor_fc  = clampf((6.2831853f * tor_hz) * dt, 0.015f, 0.38f);
                c_tor_fb  = 0.48f + 0.20f * smoothf(15.0f, 22.0f, t) * (1.0f - smoothf(33.0f, 38.0f, t));
                c_tor_pan = 0.28f * sin2pi(t * 0.22f);

                /* Arctic wind: exposed sastrugi surface (Act I) + cold polar night lagoon (Act IV) */
                float surf_wind = (1.0f - smoothf(15.0f, 21.0f, t)) * 0.26f
                                + smoothf(50.5f, 56.0f, t) * (1.0f - smoothf(66.0f, 68.4f, t)) * 0.18f;
                c_wind_amp = surf_wind + gu_surge * 0.24f;
                float wf1 = 195.0f + 80.0f * sin2pi(t * 0.08f);
                float wf2 = 460.0f + 150.0f * sin2pi(t * 0.13f + 0.25f);
                c_wind_f1 = clampf((6.2831853f * wf1) * dt, 0.008f, 0.30f);
                c_wind_f2 = clampf((6.2831853f * wf2) * dt, 0.015f, 0.42f);
                c_wind_pan = gu_surge > 0.1f ? gu_pan : (0.30f * sin2pi(t * 0.06f));

                c_shim_amp  = au_shim * 0.22f;
                c_onset_amp = on_amp;
                c_onset_pan = on_pan;
            }
        }
        ctrl_rem--;

        /* --- Sample-rate synthesis (48 kHz) --- */
        rng = pcg32(rng);
        float w = (float)(int32_t)rng * 4.65661287e-10f;
        pink0 = 0.99765f * pink0 + w * 0.0990460f;
        pink1 = 0.96300f * pink1 + w * 0.2965164f;
        pink2 = 0.57000f * pink2 + w * 1.0526913f;
        float pink = (pink0 + pink1 + pink2 + w * 0.1848f) * 0.18f;
        brown = clampf(brown + 0.018f * (w - brown), -1.0f, 1.0f);

        /* 1. Slow Bowed String Cluster (4 voices x 3 detuned saws + rosin whisper) */
        float st_l = 0.0f, st_r = 0.0f;
        for (int v = 0; v < 4; v++) {
            float base_f = v_hz[v] * dt;
            for (int o = 0; o < 3; o++) {
                float p = v_ph[v][o] + base_f * DETUNE[o];
                if (p >= 1.0f) p = p - 1.0f;
                v_ph[v][o] = p;
                float s = warm_saw(p);
                float pl = PAN_L[o];
                float pr = 1.0f - pl;
                if (v == 0) {
                    float sub = 0.60f * sin2pi(p) + 0.40f * s;
                    st_l = st_l + (sub * 0.095f) * pl;
                    st_r = st_r + (sub * 0.095f) * pr;
                } else {
                    float bow = s + w * 0.020f;
                    st_l = st_l + (bow * 0.078f) * pr;
                    st_r = st_r + (bow * 0.078f) * pl;
                }
            }
        }
        str_lp_l = str_lp_l + c_str_fc * (st_l * c_str_amp - str_lp_l);
        str_lp_r = str_lp_r + c_str_fc * (st_r * c_str_amp - str_lp_r);
        float mus_l = str_lp_l * 1.30f;
        float mus_r = str_lp_r * 1.30f;

        /* 2. Glass Harmonica (4 stretched crystalline partials) */
        if (c_glass_amp > 1e-4f) {
            float gs = 0.0f;
            for (int m = 0; m < 4; m++) {
                float p = glass_ph[m] + (c_glass_hz * GLASS_RATIO[m]) * dt;
                if (p >= 1.0f) p = p - 1.0f;
                glass_ph[m] = p;
                gs = gs + sin2pi(p) * GLASS_GAIN[m];
            }
            gs = gs * c_glass_amp;
            mus_l = mus_l + gs * (0.5f - 0.35f * c_glass_pan);
            mus_r = mus_r + gs * (0.5f + 0.35f * c_glass_pan);
        }

        /* 3. Shimmering Additive Aurora Pad (8 undulating harmonics in Act IV) */
        if (c_pad_amp > 1e-4f) {
            float pl_acc = 0.0f, pr_acc = 0.0f;
            for (int k = 0; k < 8; k++) {
                float harm = (float)(k + 1);
                float p = pad_ph[k] + (c_pad_f0 * harm) * dt;
                if (p >= 1.0f) p = p - 1.0f;
                pad_ph[k] = p;
                float sig = sin2pi(p) * c_pad_w[k];
                if ((k & 1) == 0) {
                    pl_acc = pl_acc + sig * 0.65f;
                    pr_acc = pr_acc + sig * 0.35f;
                } else {
                    pl_acc = pl_acc + sig * 0.35f;
                    pr_acc = pr_acc + sig * 0.65f;
                }
            }
            mus_l = mus_l + pl_acc * c_pad_amp;
            mus_r = mus_r + pr_acc * c_pad_amp;
        }

        /* 4. Procedural Glacial Foley (only when include_sfx != 0 -> audio != music) */
        float sfx_l = 0.0f, sfx_r = 0.0f;
        if (include_sfx) {
            /* (a) Hero Minnaert bubble water drops (upward chirp + decay) */
            if (c_drop_amp > 1e-4f) {
                drop_ph = drop_ph + c_drop_hz * dt;
                if (drop_ph >= 1.0f) drop_ph = drop_ph - 1.0f;
                float ds = sin2pi(drop_ph) * (c_drop_amp * 0.46f);
                sfx_l = sfx_l + ds * (0.5f - 0.38f * c_drop_pan);
                sfx_r = sfx_r + ds * (0.5f + 0.38f * c_drop_pan);
            }
            /* Secondary cave Minnaert drips */
            if (c_bg_drop_amp > 1e-4f) {
                bg_drop_ph = bg_drop_ph + c_bg_drop_hz * dt;
                if (bg_drop_ph >= 1.0f) bg_drop_ph = bg_drop_ph - 1.0f;
                float bds = sin2pi(bg_drop_ph) * (c_bg_drop_amp * 0.30f);
                sfx_l = sfx_l + bds * (0.5f - 0.40f * c_bg_drop_pan);
                sfx_r = sfx_r + bds * (0.5f + 0.40f * c_bg_drop_pan);
            }

            /* (b) Glacial ice groans & creaks: noise-excited 3-mode inharmonic resonators + sub flexure */
            float g_in = (pink * 0.75f + w * 0.35f) * c_groan_ex;
            float f_m0 = 0.0190f * c_groan_bend; /* ~145 Hz */
            float f_m1 = 0.0445f * c_groan_bend; /* ~340 Hz */
            float f_m2 = 0.1060f * c_groan_bend; /* ~815 Hz */
            mod_lp0 = mod_lp0 + f_m0 * (g_in - mod_lp0 - 0.045f * mod_bp0);
            mod_bp0 = mod_bp0 + f_m0 * mod_lp0;
            mod_lp1 = mod_lp1 + f_m1 * (g_in - mod_lp1 - 0.038f * mod_bp1);
            mod_bp1 = mod_bp1 + f_m1 * mod_lp1;
            mod_lp2 = mod_lp2 + f_m2 * (g_in - mod_lp2 - 0.055f * mod_bp2);
            mod_bp2 = mod_bp2 + f_m2 * mod_lp2;
            float groan_sig = (mod_lp0 * 0.52f + mod_lp1 * 0.34f + mod_lp2 * 0.20f) * 0.55f;
            if (c_groan_sub > 1e-4f) {
                ice_sub_ph = ice_sub_ph + c_groan_sub_hz * dt;
                if (ice_sub_ph >= 1.0f) ice_sub_ph = ice_sub_ph - 1.0f;
                groan_sig = groan_sig + (sin2pi(ice_sub_ph) * 0.42f + brown * 0.28f) * c_groan_sub;
            }
            sfx_l = sfx_l + groan_sig * (0.5f - 0.35f * c_groan_pan);
            sfx_r = sfx_r + groan_sig * (0.5f + 0.35f * c_groan_pan);

            /* (c) Moulin torrent: bandpass-filtered water rush + tubular feedback comb filter */
            float t_src = brown * 1.35f + pink * 0.95f;
            tor_lp = tor_lp + c_tor_fc * (t_src - tor_lp);
            tor_bp = tor_bp + c_tor_fc * (tor_lp - tor_bp);
            float bp_out = tor_lp - tor_bp;
            float c_del = comb_buf[comb_i];
            float c_new = bp_out + c_del * c_tor_fb;
            comb_buf[comb_i] = c_new;
            comb_i++;
            if (comb_i >= COMB_N) comb_i = 0;
            float tor_sig = (bp_out * 0.65f + c_del * 0.45f) * c_tor_amp;
            sfx_l = sfx_l + tor_sig * (0.5f - 0.30f * c_tor_pan);
            sfx_r = sfx_r + tor_sig * (0.5f + 0.30f * c_tor_pan);

            /* (d) Arctic wind: dual drifting formant bandpasses */
            wind_lp1 = wind_lp1 + c_wind_f1 * (pink - wind_lp1);
            wind_bp1 = wind_bp1 + c_wind_f1 * (wind_lp1 - wind_bp1);
            wind_lp2 = wind_lp2 + c_wind_f2 * (pink - wind_lp2);
            wind_bp2 = wind_bp2 + c_wind_f2 * (wind_lp2 - wind_bp2);
            float wsig = ((wind_lp1 - wind_bp1) * 1.35f + (wind_lp2 - wind_bp2) * 0.90f) * c_wind_amp;
            sfx_l = sfx_l + wsig * (0.5f - 0.35f * c_wind_pan);
            sfx_r = sfx_r + wsig * (0.5f + 0.35f * c_wind_pan);

            /* (e) High crystalline aurora/spindrift shimmer + frame-accurate event onset transient */
            shim_lp = shim_lp + 0.32f * (w - shim_lp);
            float shim = (w - shim_lp) * c_shim_amp;
            sfx_l = sfx_l + shim * 0.48f;
            sfx_r = sfx_r + shim * 0.52f;

            if (c_onset_amp > 1e-4f) {
                float atk = (pink * 1.10f + w * 0.40f) * c_onset_amp;
                sfx_l = sfx_l + atk * (0.5f - 0.35f * c_onset_pan);
                sfx_r = sfx_r + atk * (0.5f + 0.35f * c_onset_pan);
            }
        }

        /* 5. 4-Line Householder FDN Stereo Reverb (space-adaptive glacial acoustics) */
        float in_l = mus_l + sfx_l;
        float in_r = mus_r + sfx_r;
        float t0 = rb0[i0];
        float t1 = rb1[i1];
        float t2 = rb2[i2];
        float t3 = rb3[i3];
        rd0 = rd0 + 0.32f * (t0 - rd0);
        rd1 = rd1 + 0.32f * (t1 - rd1);
        rd2 = rd2 + 0.32f * (t2 - rd2);
        rd3 = rd3 + 0.32f * (t3 - rd3);
        float hsum = ((rd0 + rd1) + (rd2 + rd3)) * 0.5f;
        rb0[i0] = in_l * 0.28f + (hsum - rd0) * c_rev_fb;
        rb1[i1] = in_r * 0.28f + (hsum - rd1) * c_rev_fb;
        rb2[i2] = in_l * 0.22f + (hsum - rd2) * c_rev_fb;
        rb3[i3] = in_r * 0.22f + (hsum - rd3) * c_rev_fb;
        i0++; if (i0 >= D0) i0 = 0;
        i1++; if (i1 >= D1) i1 = 0;
        i2++; if (i2 >= D2) i2 = 0;
        i3++; if (i3 >= D3) i3 = 0;

        float mix_l = in_l * 0.80f + (t0 + t2) * c_rev_wet;
        float mix_r = in_r * 0.80f + (t1 + t3) * c_rev_wet;

        /* 6. DC blocker, master fade, soft limiter (<= -1.15 dBFS), and strict 120 ms silent tail */
        float yl = (mix_l - dc_xl) + 0.9993f * dc_yl;
        dc_xl = mix_l;
        dc_yl = yl;
        float yr = (mix_r - dc_xr) + 0.9993f * dc_yr;
        dc_xr = mix_r;
        dc_yr = yr;

        float tf = (float)n / 48000.0f;
        float env = smoothf(0.0f, 0.40f, tf) * (1.0f - smoothf(68.2f, 69.85f, tf));
        if (n >= (uint32_t)(AUDIO_TOTAL_FRAMES - 5760)) {
            float rem = (float)(AUDIO_TOTAL_FRAMES - 4800 - (int32_t)n) * (1.0f / 960.0f);
            env = env * clampf(rem, 0.0f, 1.0f);
        }
        out_pcm[n * 2 + 0] = (soft_tanh(yl * 1.45f) * 0.875f) * env;
        out_pcm[n * 2 + 1] = (soft_tanh(yr * 1.45f) * 0.875f) * env;
    }

    return out_pcm;
}

float *render(void) {
    return render_track(1);
}

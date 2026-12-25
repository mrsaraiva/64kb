#include <stdint.h>

#define AUDIO_SAMPLE_RATE 48000
#define AUDIO_DURATION_SEC 68
#define AUDIO_TOTAL_FRAMES (AUDIO_SAMPLE_RATE * AUDIO_DURATION_SEC)

#define EV_CRACK 0
#define EV_STEAM 1
#define EV_BURST 2
#define EV_PLATE 3
#define EV_FALL  4
#define NUM_EVENTS 16

typedef struct {
    float time;
    int32_t kind;
    int32_t vent;
    float height;
} Event;

/* Mirrors src/events.inc; web/web.py verifies/injects EVENTS_TABLE at build time. */
#ifndef EVENTS_TABLE
#define EVENTS_TABLE \
    { 4.0f, EV_CRACK, 3,  0.0f}, \
    { 8.5f, EV_STEAM, 3,  0.0f}, \
    {12.0f, EV_BURST, 7, 10.0f}, \
    {16.0f, EV_BURST, 4,  9.0f}, \
    {21.0f, EV_BURST, 3,  8.0f}, \
    {24.0f, EV_BURST, 3,  6.0f}, \
    {28.0f, EV_PLATE, 7,  0.0f}, \
    {30.0f, EV_PLATE, 7,  0.0f}, \
    {32.0f, EV_BURST, 2,  9.0f}, \
    {36.0f, EV_BURST, 4, 11.0f}, \
    {40.0f, EV_BURST, 5,  5.0f}, \
    {43.2f, EV_BURST, 7, 14.0f}, \
    {48.0f, EV_BURST, 3,  9.0f}, \
    {52.0f, EV_FALL,  7,  0.0f}, \
    {58.0f, EV_STEAM, 7,  0.0f}, \
    {61.0f, EV_CRACK, 7,  0.0f}
#endif

static const Event EVENTS[NUM_EVENTS] = { EVENTS_TABLE };
static const float VENT_BASE[7] = {14.0f, 22.0f, 34.0f, 45.0f, 38.0f, 24.0f, 16.0f};

#define D0 1481
#define D1 1993
#define D2 2579
#define D3 3467

static float out_pcm[AUDIO_TOTAL_FRAMES * 2];
static float rb0[D0];
static float rb1[D1];
static float rb2[D2];
static float rb3[D3];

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
    return t * t * (3.0f - 2.0f * t);
}

static __attribute__((noinline)) float smootherf(float x) {
    float t = clampf(x, 0.0f, 1.0f);
    float t3 = t * t * t;
    return t3 * (t * (t * 6.0f - 15.0f) + 10.0f);
}

/* exp(-x) for x >= 0 via (1 + x/16)^-16: branchless, zero libm, bit-identical in SSE2 & WASM */
static __attribute__((noinline)) float exp_neg(float x) {
    if (x <= 0.0f) return 1.0f;
    if (x > 80.0f) return 0.0f;
    float y = 1.0f / (1.0f + x * 0.0625f);
    y = y * y;
    y = y * y;
    y = y * y;
    return y * y;
}

/* sin(2*pi*p) for p in [0, 1): 7th-order folded minimax in pure float32 */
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

/* Smooth C1 rational tanh saturator clamping cleanly at |x| >= 3 */
static __attribute__((noinline)) float soft_tanh(float x) {
    if (x >= 3.0f) return 1.0f;
    if (x <= -3.0f) return -1.0f;
    float x2 = x * x;
    return x * (27.0f + x2) / (27.0f + 9.0f * x2);
}

static __attribute__((noinline)) float warm_saw(float ph) {
    float s = 2.0f * ph - 1.0f;
    return s - 0.24f * (s * s * s);
}

/* E Phrygian chord table across 17 bars (4.0 s per bar at 60 BPM = 68.0 s).
 * Voices: [0] sub/contrabass, [1] low brass fifth/root, [2] cello I, [3] cello II (Phrygian E/F/G/A).
 * Exact float32 Hz values eliminate exp/pow drift across platforms.
 * E1=41.2034, F1=43.6535, B1=61.7354, C2=65.4064, E2=82.4069, F2=87.3071, G2=97.9989,
 * A2=110.000, B2=123.471, C3=130.813, D3=146.832, E3=164.814, F3=174.614, G3=195.998.
 */
static const float BAR_HZ[17][4] = {
    /* Act I (Bars 0..2, 0-12 s): Low E2 cello enters; F2 enters at Bar 1 (4 s hairline glow) */
    {41.2034f, 82.4069f,  82.4069f,  82.4069f}, /* 0-4s   E1, E2 */
    {41.2034f, 82.4069f,  82.4069f,  87.3071f}, /* 4-8s   E2 + F2 half-step rub! */
    {41.2034f, 82.4069f,  87.3071f,  97.9989f}, /* 8-12s  Macro tension E+F+G */
    /* Act II (Bars 3..7, 12-32 s): Rupture! Low brass E1+B1, cellos climb E-F-G-A */
    {41.2034f, 61.7354f,  82.4069f, 164.8140f}, /* 12-16s Rupture on E5 */
    {41.2034f, 61.7354f,  87.3071f, 174.6140f}, /* 16-20s Phrygian F over E-B */
    {41.2034f, 61.7354f,  97.9989f, 195.9980f}, /* 20-24s Climb to G3 */
    {43.6535f, 65.4064f,  87.3071f, 220.0000f}, /* 24-28s Fmaj7#11 magma surge */
    {41.2034f, 61.7354f, 123.4710f, 174.6140f}, /* 28-32s Channel flight E+B+F3 */
    /* Act III (Bars 8..12, 32-52 s): Full chord opens over F, timpani roll 40->44s peak */
    {43.6535f, 65.4064f, 130.8130f, 195.9980f}, /* 32-36s Wide plume over F1-C2-C3-G3 */
    {43.6535f, 82.4069f, 123.4710f, 174.6140f}, /* 36-40s F1-E2-B2-F3 ceiling closes */
    {41.2034f, 61.7354f, 130.8130f, 174.6140f}, /* 40-44s Timpani crescendo roll -> 44s! */
    {43.6535f, 87.3071f, 130.8130f, 195.9980f}, /* 44-48s Money Shot Peak! (no drums) */
    {41.2034f, 61.7354f, 123.4710f, 174.6140f}, /* 48-52s Returning E-B-F3 */
    /* Act IV (Bars 13..16, 52-68 s): Fountains fail; solo cellos resolve F -> E on black basalt */
    {41.2034f, 82.4069f, 123.4710f, 174.6140f}, /* 52-56s Collapse, brass leaves */
    {41.2034f, 82.4069f, 123.4710f, 174.6140f}, /* 56-60s TEFRA burns orange on F3 */
    {41.2034f, 82.4069f, 123.4710f, 164.8140f}, /* 60-64s F3 resolves down to E3! */
    {41.2034f, 82.4069f,  82.4069f, 164.8140f}  /* 64-68s Pure E octave fades to silence */
};

static const float DETUNE[3] = {0.9965f, 1.0f, 1.0035f};
static const float TIMP_RATIO[5] = {1.0f, 1.504f, 1.984f, 2.441f, 2.912f};
static const float TIMP_GAIN[5]  = {0.46f, 0.24f, 0.14f, 0.09f, 0.05f};

float *render_track(int32_t include_sfx) {
    const float dt = 1.0f / 48000.0f;

    for (int i = 0; i < D0; i++) rb0[i] = 0.0f;
    for (int i = 0; i < D1; i++) rb1[i] = 0.0f;
    for (int i = 0; i < D2; i++) rb2[i] = 0.0f;
    for (int i = 0; i < D3; i++) rb3[i] = 0.0f;

    float v_ph[4][3];
    for (int v = 0; v < 4; v++)
        for (int o = 0; o < 3; o++)
            v_ph[v][o] = 0.0f;

    float timp_ph[5] = {0.0f, 0.0f, 0.0f, 0.0f, 0.0f};
    float rumb_ph1 = 0.0f, rumb_ph2 = 0.0f;
    float burst_ph = 0.0f, clot_ph = 0.0f;

    float mus_lp_l = 0.0f, mus_lp_r = 0.0f;
    float brass_lp_l = 0.0f, brass_lp_r = 0.0f;

    uint32_t rng = 0x54454652u; /* "TEFR" */
    float pink0 = 0.0f, pink1 = 0.0f, pink2 = 0.0f;
    float brown = 0.0f;

    float roar_lp1 = 0.0f, roar_bp1 = 0.0f;
    float roar_lp2 = 0.0f, roar_bp2 = 0.0f;
    float wind_lp1 = 0.0f, wind_bp1 = 0.0f;
    float wind_lp2 = 0.0f, wind_bp2 = 0.0f;
    float steam_lp = 0.0f;
    float glass_lp1 = 0.0f, glass_bp1 = 0.0f;
    float glass_lp2 = 0.0f, glass_bp2 = 0.0f;

    int32_t i0 = 0, i1 = 0, i2 = 0, i3 = 0;
    float rd0 = 0.0f, rd1 = 0.0f, rd2 = 0.0f, rd3 = 0.0f;
    float dc_xl = 0.0f, dc_yl = 0.0f, dc_xr = 0.0f, dc_yr = 0.0f;

    /* Control-rate (240 Hz, every 200 samples) cached envelopes */
    int32_t ctrl_rem = 0;
    float c_sum_h = 0.0f;
    float c_front = 0.0f;
    float c_cello_amp = 0.0f;
    float c_brass_amp = 0.0f;
    float c_mus_fc = 0.05f;
    float c_brass_fc = 0.05f;
    float c_timp_env = 0.0f, c_timp_f0 = 41.2034f, c_timp_pan = 0.0f;
    float c_rumb_amp = 0.0f;
    float c_roar_amp = 0.0f, c_roar_f1 = 0.02f, c_roar_f2 = 0.05f;
    float c_burst_noise = 0.0f, c_burst_sub = 0.0f, c_burst_hz = 45.0f, c_burst_pan = 0.0f;
    float c_steam_amp = 0.0f, c_steam_pan = 0.0f;
    float c_crack_amp = 0.0f, c_crack_pan = 0.0f;
    float c_clot_amp = 0.0f, c_clot_hz = 160.0f, c_clot_pan = 0.0f;
    float c_wind_amp = 0.0f, c_wind_f1 = 0.025f, c_wind_f2 = 0.06f, c_wind_pan = 0.0f;
    float c_onset_amp = 0.0f, c_onset_pan = 0.0f;
    float v_hz[4] = {41.2034f, 82.4069f, 82.4069f, 82.4069f};

    for (uint32_t n = 0; n < AUDIO_TOTAL_FRAMES; n++) {
        if (ctrl_rem <= 0) {
            ctrl_rem = 200;
            float t = (float)n / 48000.0f;

            /* 1. Musical bar & glide in E Phrygian */
            int32_t bar = (int32_t)(t * 0.25f);
            if (bar > 16) bar = 16;
            int32_t nbar = bar < 16 ? bar + 1 : 16;
            float bar_t = t - (float)bar * 4.0f;
            float glide = smoothf(3.35f, 4.0f, bar_t);
            float vib = 1.0f + 0.0024f * sin2pi(t * 4.4f);
            for (int v = 0; v < 4; v++) {
                float h0 = BAR_HZ[bar][v];
                float h1 = BAR_HZ[nbar][v];
                float hz = h0 + (h1 - h0) * glide;
                v_hz[v] = v >= 2 ? hz * vib : hz;
            }

            c_cello_amp = smoothf(1.8f, 4.5f, t) * (1.0f - smoothf(64.2f, 66.8f, t));
            c_brass_amp = smoothf(11.95f, 12.6f, t) * (1.0f - smoothf(51.8f, 55.2f, t));
            float cut_c = 220.0f + 340.0f * smoothf(4.0f, 12.0f, t)
                        + 950.0f * smoothf(12.0f, 44.0f, t) * (1.0f - 0.55f * smoothf(52.0f, 60.0f, t));
            c_mus_fc = clampf(6.2831853f * cut_c * dt, 0.01f, 0.55f);
            float cut_b = 180.0f + 1150.0f * smoothf(12.0f, 44.0f, t);
            c_brass_fc = clampf(6.2831853f * cut_b * dt, 0.01f, 0.55f);

            /* 2. Timpani: beats 1 and 4 in Bars 3..9 & 12, crescendo 8 Hz roll in Bar 10 (40-44s),
             * silent in Bar 11 (44-48s after the peak hit at 44.0s!), leaves at 52s. */
            float t_env = 0.0f, t_f0 = 41.2034f, t_pan = 0.0f;
            if (t >= 12.0f && t < 52.5f) {
                if (t >= 40.0f && t < 44.0f) {
                    /* Bar 10 crescendo roll into Money Shot peak */
                    float rt = t - 40.0f;
                    int32_t stroke = (int32_t)(rt * 8.0f);
                    float st = rt - (float)stroke * 0.125f;
                    float swell = 0.25f + 0.85f * smootherf(rt * 0.25f);
                    t_env = exp_neg(st * 13.0f) * smoothf(0.0f, 0.006f, st) * swell;
                    t_f0 = (stroke & 1) ? 61.7354f : 41.2034f;
                    t_pan = (stroke & 1) ? 0.28f : -0.28f;
                } else if (t >= 44.0f && t < 48.0f) {
                    /* Downbeat thunderous hit at 44.0 s, then one bar without drums */
                    float st = t - 44.0f;
                    t_env = exp_neg(st * 2.4f) * smoothf(0.0f, 0.005f, st) * 1.25f;
                    t_f0 = 41.2034f;
                } else if (t < 40.0f || t >= 48.0f) {
                    /* Beats 1 (bar_t >= 0) and 4 (bar_t >= 3.0) */
                    float st = bar_t < 3.0f ? bar_t : (bar_t - 3.0f);
                    float acc = bar_t < 3.0f ? 0.85f : 0.62f;
                    t_env = exp_neg(st * 3.2f) * smoothf(0.0f, 0.006f, st) * acc;
                    t_f0 = bar_t < 3.0f ? BAR_HZ[bar][0] : 61.7354f;
                    t_pan = bar_t < 3.0f ? -0.18f : 0.22f;
                }
            }
            c_timp_env = t_env;
            c_timp_f0 = t_f0;
            c_timp_pan = t_pan;

            /* 3. Shared volcanic clock: analytical fountain heights + all 16 events.inc rows */
            if (include_sfx) {
                float energy = smoothf(12.0f, 15.0f, t) * (1.0f - smoothf(52.0f, 57.5f, t));
                c_front = t >= 12.0f ? (1.0f - exp_neg((t - 12.0f) * 0.454545f)) : 0.0f;
                float sum_h = 0.0f;
                for (int i = 0; i < 7; i++) {
                    uint32_t ti = (uint32_t)(int32_t)(t * 0.9f);
                    float tf = t * 0.9f - (float)ti;
                    float n0 = rnd_u(ti + (uint32_t)(i * 17));
                    float n1 = rnd_u(ti + 1u + (uint32_t)(i * 17));
                    float vn = n0 + (n1 - n0) * smootherf(tf);
                    sum_h = sum_h + energy * VENT_BASE[i] * (0.78f + 0.22f * vn);
                }

                float b_noise = 0.0f, b_sub = 0.0f, b_hz = 45.0f, b_pan = 0.0f, b_wsum = 0.001f;
                float st_burst = 0.0f, st_pan = 0.0f;
                float cr_amp = 0.0f, cr_pan = 0.0f;
                float on_amp = 0.0f, on_pan = 0.0f;

                for (int e = 0; e < NUM_EVENTS; e++) {
                    float x = t - EVENTS[e].time;
                    if (x >= 0.0f) {
                        int32_t k = EVENTS[e].kind;
                        int32_t v = EVENTS[e].vent;
                        float pan = v == 7 ? 0.0f : (float)(v - 3) * 0.22f;
                        if (x < 0.25f) {
                            on_amp = on_amp + exp_neg(x * 48.0f) * 0.55f;
                            on_pan = pan;
                        }

                        if (k == EV_BURST && x < 7.0f) {
                            float g = x < 0.8f ? smootherf(x * 1.25f) : exp_neg((x - 0.8f) * 0.625f);
                            float h_add = EVENTS[e].height * (v == 7 ? 4.8f : 1.0f) * g;
                            sum_h = sum_h + h_add;
                            /* Immediate pressure-wave shock at x=0 + 0.8s burst swell + falling 60->35 Hz tone */
                            float onset = exp_neg(x * 26.0f) * (v == 7 ? 1.35f : 1.05f);
                            float swell = g * (EVENTS[e].height * 0.055f) + onset * 0.95f;
                            b_noise = b_noise + swell;
                            float sub_e = exp_neg(x * 2.2f) * (EVENTS[e].height * 0.055f) + onset * 0.85f;
                            b_sub = b_sub + sub_e;
                            b_hz = 35.0f + 25.0f * exp_neg(x * 1.8f);
                            b_pan = b_pan + pan * swell;
                            b_wsum = b_wsum + swell;
                        } else if (k == EV_CRACK && x < 1.8f) {
                            /* Hairline crack at 4.0s and final basalt set crack at 61.0s */
                            float snap = exp_neg(x * 38.0f) * 1.45f + 0.40f * exp_neg(x * 7.5f);
                            cr_amp = cr_amp + snap * (e == 15 ? 1.25f : 1.0f);
                            cr_pan = e == 15 ? 0.12f : -0.15f;
                        } else if (k == EV_STEAM && x < 4.5f) {
                            /* Steam blast at 8.5s and Title hiss at 58.0s: immediate pressurized vent pop + hiss */
                            float pop = exp_neg(x * 28.0f) * 1.65f;
                            float hiss = pop + smoothf(0.0f, 0.18f, x) * exp_neg(x * 0.85f) * 1.10f;
                            st_burst = st_burst + hiss;
                            st_pan = pan;
                        } else if (k == EV_PLATE && x < 1.5f) {
                            /* Crust plate split & overturn at 28.0s and 30.0s */
                            float snap = exp_neg(x * 32.0f) * 1.55f + exp_neg(x * 5.0f) * 0.45f;
                            cr_amp = cr_amp + snap;
                            cr_pan = (e & 1) ? 0.35f : -0.35f;
                            b_sub = b_sub + exp_neg(x * 8.0f) * 0.65f;
                        } else if (k == EV_FALL && x < 4.0f) {
                            /* Last collapse at 52.0s */
                            float groan = exp_neg(x * 22.0f) * 1.15f + exp_neg(x * 1.1f) * 0.55f;
                            b_sub = b_sub + groan;
                            b_hz = 24.0f + 24.0f * exp_neg(x * 1.4f);
                        }
                    }
                }

                c_sum_h = sum_h;
                float h_norm = clampf(sum_h * 0.0045f, 0.0f, 1.4f);

                /* Ground rumble: pre-rupture stir from 2.2s, full power with front & height */
                float pre_rumb = smoothf(2.0f, 11.5f, t) * (1.0f - smoothf(12.0f, 13.5f, t)) * 0.28f;
                c_rumb_amp = pre_rumb + (0.22f * c_front + 0.48f * h_norm) * (1.0f - smoothf(53.0f, 60.5f, t));

                /* Roar: 90-700 Hz moving bandpasses brighter with sum_h */
                c_roar_amp = (0.14f + 0.65f * h_norm) * energy;
                float rf1 = 95.0f + 160.0f * h_norm;
                float rf2 = 240.0f + 440.0f * h_norm;
                c_roar_f1 = clampf(6.2831853f * rf1 * dt, 0.005f, 0.35f);
                c_roar_f2 = clampf(6.2831853f * rf2 * dt, 0.01f, 0.45f);

                c_burst_noise = b_noise;
                c_burst_sub = b_sub;
                c_burst_hz = b_hz;
                c_burst_pan = clampf(b_pan / b_wsum, -0.75f, 0.75f);

                /* PCG-scheduled granular basalt splits (64 slots) & clot landing thuds (48 slots) */
                uint32_t g_slot = (uint32_t)(int32_t)(t * 8.0f);
                float g_age = t - (float)g_slot * 0.125f;
                uint32_t gh = pcg32(g_slot * 131u + 17u);
                if (t >= 13.0f && t < 63.0f && rnd_u(gh) < (0.18f + 0.42f * energy)) {
                    cr_amp = cr_amp + exp_neg(g_age * 110.0f) * (0.22f + 0.35f * rnd_u(gh + 1u));
                    cr_pan = (rnd_u(gh + 2u) * 2.0f - 1.0f) * 0.65f;
                }
                c_crack_amp = cr_amp;
                c_crack_pan = cr_pan;

                uint32_t c_slot = (uint32_t)(int32_t)(t * 5.0f);
                float c_age = t - (float)c_slot * 0.20f;
                uint32_t ch = pcg32(c_slot * 977u + 53u);
                float cl_amp = 0.0f, cl_hz = 160.0f, cl_pan = 0.0f;
                if (t >= 13.5f && t < 56.5f && rnd_u(ch) < (0.55f * energy)) {
                    cl_amp = exp_neg(c_age * 34.0f) * smoothf(0.0f, 0.004f, c_age) * (0.20f + 0.30f * rnd_u(ch + 1u));
                    cl_hz = 120.0f + 160.0f * rnd_u(ch + 2u);
                    cl_pan = (rnd_u(ch + 3u) * 2.0f - 1.0f) * 0.7f;
                }
                c_clot_amp = cl_amp;
                c_clot_hz = cl_hz;
                c_clot_pan = cl_pan;

                /* Steam hiss: meltwater along snow line + Boiling flutter + Event 1/10/14 */
                float flutter = 0.72f + 0.28f * sin2pi(t * 6.3f);
                float base_steam = smoothf(2.8f, 5.0f, t) * 0.07f * (1.0f - smoothf(54.0f, 62.5f, t))
                                 + energy * 0.14f;
                c_steam_amp = (base_steam + st_burst * 0.32f) * flutter;
                c_steam_pan = st_burst > 0.05f ? st_pan : 0.25f * sin2pi(t * 0.19f);

                /* Arctic wind: alone in first & last bars, present across tundra */
                c_wind_amp = (0.24f - 0.10f * energy) * (1.0f - smoothf(65.5f, 67.6f, t));
                float wf1 = 185.0f + 75.0f * sin2pi(t * 0.07f);
                float wf2 = 420.0f + 140.0f * sin2pi(t * 0.11f + 0.3f);
                c_wind_f1 = clampf(6.2831853f * wf1 * dt, 0.005f, 0.30f);
                c_wind_f2 = clampf(6.2831853f * wf2 * dt, 0.01f, 0.40f);
                c_wind_pan = 0.30f * sin2pi(t * 0.05f);
                c_onset_amp = on_amp;
                c_onset_pan = on_pan;
            }
        }
        ctrl_rem--;

        /* --- Sample-rate synthesis --- */
        rng = pcg32(rng);
        float w = (float)(int32_t)rng * 4.65661287e-10f;
        pink0 = 0.99765f * pink0 + w * 0.0990460f;
        pink1 = 0.96300f * pink1 + w * 0.2965164f;
        pink2 = 0.57000f * pink2 + w * 1.0526913f;
        float pink = (pink0 + pink1 + pink2 + w * 0.1848f) * 0.18f;
        brown = clampf(brown + 0.018f * (w - brown), -1.0f, 1.0f);

        /* 1. Cello & Low Brass (3 detuned saws per voice + bow/breath noise) */
        float vc_l = 0.0f, vc_r = 0.0f;
        float br_l = 0.0f, br_r = 0.0f;
        for (int v = 0; v < 4; v++) {
            float base_f = v_hz[v] * dt;
            for (int o = 0; o < 3; o++) {
                float p = v_ph[v][o] + base_f * DETUNE[o];
                if (p >= 1.0f) p = p - 1.0f;
                v_ph[v][o] = p;
                float s = warm_saw(p);
                float pan_l = o == 0 ? 0.68f : (o == 2 ? 0.32f : 0.50f);
                float pan_r = 1.0f - pan_l;
                if (v < 2) {
                    /* Voice 0 (contrabass/tuba) & Voice 1 (low brass/cello bass) */
                    float cs = 0.55f * sin2pi(p) + 0.45f * s;
                    vc_l = vc_l + cs * 0.075f * pan_l;
                    vc_r = vc_r + cs * 0.075f * pan_r;
                    br_l = br_l + (s + pink * 0.06f) * 0.115f * pan_l;
                    br_r = br_r + (s + pink * 0.06f) * 0.115f * pan_r;
                } else {
                    /* Voices 2 & 3: Phrygian cellos (E-F-G-A) with bow rosin whisper */
                    float bow = s + w * 0.025f;
                    vc_l = vc_l + bow * 0.090f * pan_r;
                    vc_r = vc_r + bow * 0.090f * pan_l;
                }
            }
        }
        mus_lp_l = mus_lp_l + c_mus_fc * (vc_l * c_cello_amp - mus_lp_l);
        mus_lp_r = mus_lp_r + c_mus_fc * (vc_r * c_cello_amp - mus_lp_r);
        brass_lp_l = brass_lp_l + c_brass_fc * (br_l * c_brass_amp - brass_lp_l);
        brass_lp_r = brass_lp_r + c_brass_fc * (br_r * c_brass_amp - brass_lp_r);

        float mus_l = (mus_lp_l + brass_lp_l) * 1.32f;
        float mus_r = (mus_lp_r + brass_lp_r) * 1.32f;

        /* 2. Timpani (5 inharmonic circular membrane modes) */
        if (c_timp_env > 1e-4f) {
            float pitch_drop = 1.0f + 0.14f * c_timp_env;
            float ts = 0.0f;
            for (int m = 0; m < 5; m++) {
                float p = timp_ph[m] + c_timp_f0 * TIMP_RATIO[m] * pitch_drop * dt;
                if (p >= 1.0f) p = p - 1.0f;
                timp_ph[m] = p;
                ts = ts + sin2pi(p) * TIMP_GAIN[m];
            }
            ts = ts * c_timp_env * 0.52f;
            mus_l = mus_l + ts * (0.5f - 0.35f * c_timp_pan);
            mus_r = mus_r + ts * (0.5f + 0.35f * c_timp_pan);
        }

        /* 3. Volcanic Foley (only when include_sfx != 0) */
        float sfx_l = 0.0f, sfx_r = 0.0f;
        if (include_sfx) {
            /* Ground infrasonic rumble 28 & 36 Hz + 2nd/3rd harmonics */
            rumb_ph1 = rumb_ph1 + 28.0f * dt;
            if (rumb_ph1 >= 1.0f) rumb_ph1 = rumb_ph1 - 1.0f;
            rumb_ph2 = rumb_ph2 + 36.2f * dt;
            if (rumb_ph2 >= 1.0f) rumb_ph2 = rumb_ph2 - 1.0f;
            float p2a = rumb_ph1 * 2.0f; if (p2a >= 1.0f) p2a = p2a - 1.0f;
            float p3a = rumb_ph1 * 3.0f; while (p3a >= 1.0f) p3a = p3a - 1.0f;
            float p2b = rumb_ph2 * 2.0f; if (p2b >= 1.0f) p2b = p2b - 1.0f;
            float rumb = (0.52f * sin2pi(rumb_ph1) + 0.36f * sin2pi(rumb_ph2)
                        + 0.22f * sin2pi(p2a) + 0.14f * sin2pi(p3a) + 0.16f * sin2pi(p2b))
                       * c_rumb_amp * 0.44f;
            sfx_l = sfx_l + rumb;
            sfx_r = sfx_r + rumb;

            /* Fountain roar: brown + pink through 2 moving bandpasses */
            float r_src = brown * 1.8f + pink * 0.85f;
            roar_lp1 = roar_lp1 + c_roar_f1 * (r_src - roar_lp1);
            roar_bp1 = roar_bp1 + c_roar_f1 * (roar_lp1 - roar_bp1);
            roar_lp2 = roar_lp2 + c_roar_f2 * (pink - roar_lp2);
            roar_bp2 = roar_bp2 + c_roar_f2 * (roar_lp2 - roar_bp2);
            float roar = ((roar_lp1 - roar_bp1) * 1.4f + (roar_lp2 - roar_bp2) * 1.1f)
                       * (c_roar_amp + c_burst_noise * 0.45f);
            sfx_l = sfx_l + roar * (0.52f - 0.28f * c_burst_pan);
            sfx_r = sfx_r + roar * (0.52f + 0.28f * c_burst_pan);

            /* Burst sub tone (falling 60 -> 35 Hz) & shock noise */
            if (c_burst_sub > 1e-4f) {
                burst_ph = burst_ph + c_burst_hz * dt;
                if (burst_ph >= 1.0f) burst_ph = burst_ph - 1.0f;
                float bs = (sin2pi(burst_ph) * 0.42f + brown * 0.55f) * c_burst_sub;
                sfx_l = sfx_l + bs * (0.5f - 0.32f * c_burst_pan);
                sfx_r = sfx_r + bs * (0.5f + 0.32f * c_burst_pan);
            }

            /* Ballistic clot landing thuds (120-280 Hz) */
            if (c_clot_amp > 1e-4f) {
                clot_ph = clot_ph + c_clot_hz * dt;
                if (clot_ph >= 1.0f) clot_ph = clot_ph - 1.0f;
                float cl = sin2pi(clot_ph) * c_clot_amp * 0.38f;
                sfx_l = sfx_l + cl * (0.5f - 0.4f * c_clot_pan);
                sfx_r = sfx_r + cl * (0.5f + 0.4f * c_clot_pan);
            }

            /* Granular basalt & plate splits: glassy resonators at ~2.2 kHz and ~4.4 kHz */
            float g_ex = w * c_crack_amp;
            glass_lp1 = glass_lp1 + 0.28f * (g_ex - glass_lp1 - 0.14f * glass_bp1);
            glass_bp1 = glass_bp1 + 0.28f * glass_lp1;
            glass_lp2 = glass_lp2 + 0.54f * (g_ex - glass_lp2 - 0.12f * glass_bp2);
            glass_bp2 = glass_bp2 + 0.54f * glass_lp2;
            float crack_sig = (glass_lp1 * 0.55f + glass_lp2 * 0.45f) * 0.42f;
            sfx_l = sfx_l + crack_sig * (0.5f - 0.38f * c_crack_pan);
            sfx_r = sfx_r + crack_sig * (0.5f + 0.38f * c_crack_pan);

            /* Snow-melt steam hiss: high-passed above ~2.5 kHz */
            steam_lp = steam_lp + 0.28f * (w - steam_lp);
            float hiss = (w - steam_lp) * c_steam_amp * 0.34f;
            sfx_l = sfx_l + hiss * (0.5f - 0.35f * c_steam_pan);
            sfx_r = sfx_r + hiss * (0.5f + 0.35f * c_steam_pan);

            /* Arctic tundra wind: two drifting low bandpasses */
            wind_lp1 = wind_lp1 + c_wind_f1 * (pink - wind_lp1);
            wind_bp1 = wind_bp1 + c_wind_f1 * (wind_lp1 - wind_bp1);
            wind_lp2 = wind_lp2 + c_wind_f2 * (pink - wind_lp2);
            wind_bp2 = wind_bp2 + c_wind_f2 * (wind_lp2 - wind_bp2);
            float wsig = ((wind_lp1 - wind_bp1) * 1.4f + (wind_lp2 - wind_bp2) * 0.9f) * c_wind_amp;
            sfx_l = sfx_l + wsig * (0.5f - 0.35f * c_wind_pan);
            sfx_r = sfx_r + wsig * (0.5f + 0.35f * c_wind_pan);

            if (c_onset_amp > 1e-4f) {
                float atk = (pink * 1.15f + w * 0.38f) * c_onset_amp;
                sfx_l = sfx_l + atk * (0.5f - 0.35f * c_onset_pan);
                sfx_r = sfx_r + atk * (0.5f + 0.35f * c_onset_pan);
            }
        }

        /* 4. 4-line Householder FDN stereo reverb (3.2 s tail) */
        float in_l = mus_l + sfx_l;
        float in_r = mus_r + sfx_r;
        float t0 = rb0[i0];
        float t1 = rb1[i1];
        float t2 = rb2[i2];
        float t3 = rb3[i3];
        rd0 = rd0 + 0.34f * (t0 - rd0);
        rd1 = rd1 + 0.34f * (t1 - rd1);
        rd2 = rd2 + 0.34f * (t2 - rd2);
        rd3 = rd3 + 0.34f * (t3 - rd3);
        float hsum = (rd0 + rd1 + rd2 + rd3) * 0.5f;
        float fb = 0.932f;
        rb0[i0] = in_l * 0.30f + (hsum - rd0) * fb;
        rb1[i1] = in_r * 0.30f + (hsum - rd1) * fb;
        rb2[i2] = in_l * 0.24f + (hsum - rd2) * fb;
        rb3[i3] = in_r * 0.24f + (hsum - rd3) * fb;
        i0++; if (i0 >= D0) i0 = 0;
        i1++; if (i1 >= D1) i1 = 0;
        i2++; if (i2 >= D2) i2 = 0;
        i3++; if (i3 >= D3) i3 = 0;

        float mix_l = in_l * 0.80f + (t0 + t2) * 0.28f;
        float mix_r = in_r * 0.80f + (t1 + t3) * 0.28f;

        /* 5. DC blocker, master fade, soft limiter (<= -1 dBFS), and strict 120 ms silent tail */
        float yl = mix_l - dc_xl + 0.9993f * dc_yl;
        dc_xl = mix_l;
        dc_yl = yl;
        float yr = mix_r - dc_xr + 0.9993f * dc_yr;
        dc_xr = mix_r;
        dc_yr = yr;

        float tf = (float)n / 48000.0f;
        float env = smoothf(0.0f, 0.35f, tf) * (1.0f - smoothf(66.2f, 67.85f, tf));
        if (n >= (uint32_t)(AUDIO_TOTAL_FRAMES - 5760)) {
            /* Last 120 ms: fade smoothly to exact 0.0f over 20 ms, then 100+ ms exact zero */
            float rem = (float)(AUDIO_TOTAL_FRAMES - 4800 - (int32_t)n) * (1.0f / 960.0f);
            env = env * clampf(rem, 0.0f, 1.0f);
        }
        out_pcm[n * 2 + 0] = soft_tanh(yl * 1.42f) * 0.875f * env;
        out_pcm[n * 2 + 1] = soft_tanh(yr * 1.42f) * 0.875f * env;
    }

    return out_pcm;
}

float *render(void) {
    return render_track(1);
}

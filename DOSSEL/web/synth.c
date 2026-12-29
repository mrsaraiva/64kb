#include <stdint.h>

#define AUDIO_SAMPLE_RATE 48000
#define AUDIO_DURATION_SEC 68
#define AUDIO_TOTAL_FRAMES (AUDIO_SAMPLE_RATE * AUDIO_DURATION_SEC)

#define EV_DRIP   0
#define EV_SABIA  1
#define EV_CICADA 2
#define EV_GUST   3
#define NUM_EVENTS 16

typedef struct {
    float time;
    int32_t kind;
    int32_t locus;
    float amp;
} Event;

/* Mirrors src/events.inc; web/web.py injects EVENTS_TABLE at build time. */
#ifndef EVENTS_TABLE
#define EVENTS_TABLE \
    { 2.2f, EV_DRIP,   0, 1.00f}, \
    { 5.0f, EV_DRIP,   1, 0.90f}, \
    { 7.4f, EV_DRIP,   2, 1.00f}, \
    {10.5f, EV_DRIP,   3, 0.85f}, \
    {13.5f, EV_DRIP,   1, 0.95f}, \
    {15.2f, EV_SABIA,  0, 0.90f}, \
    {18.5f, EV_DRIP,   4, 0.85f}, \
    {22.0f, EV_SABIA,  1, 1.00f}, \
    {26.5f, EV_CICADA, 2, 0.95f}, \
    {31.0f, EV_SABIA,  3, 1.00f}, \
    {35.5f, EV_GUST,   4, 1.00f}, \
    {38.5f, EV_SABIA,  2, 0.95f}, \
    {44.0f, EV_GUST,   5, 1.20f}, \
    {47.5f, EV_CICADA, 3, 0.90f}, \
    {54.5f, EV_SABIA,  4, 1.00f}, \
    {60.5f, EV_SABIA,  5, 0.85f}
#endif

static const Event EVENTS[NUM_EVENTS] = { EVENTS_TABLE };

#define D0 1511
#define D1 2039
#define D2 2677
#define D3 3557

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
    return (float)(int32_t)(pcg32(x) >> 8u) * 5.9604645e-8f;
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

/* sin(2*pi*p) for p in (-inf, inf): 7th-order folded minimax in pure float32 */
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

/* D Lydian / Brazilian Pastoral String Quartet Chords across 17 bars (4.0s per bar = 68.0s).
 * Voices: [0] Contrabass, [1] Cello, [2] Viola, [3] Violin.
 */
static const float STR_HZ[17][4] = {
    /* Act I (0-16s): Serrapilheira — hushed morning strings awaken */
    { 73.4162f, 146.8324f, 220.0000f, 293.6648f}, /* 0-4s   D5 open */
    { 73.4162f, 146.8324f, 220.0000f, 329.6276f}, /* 4-8s   Dsus2 */
    {123.4710f, 184.9972f, 246.9417f, 369.9944f}, /* 8-12s  Bm9 fern shoots */
    {110.0000f, 164.8138f, 277.1826f, 415.3047f}, /* 12-16s Amaj7 first sunbeam */
    /* Act II (16-36s): Subida pelo Tronco — rising warm harmonies */
    { 73.4162f, 146.8324f, 277.1826f, 369.9944f}, /* 16-20s Dmaj7 */
    { 82.4069f, 164.8138f, 246.9417f, 415.3047f}, /* 20-24s Eadd9 bromeliads */
    { 92.4986f, 184.9972f, 277.1826f, 440.0000f}, /* 24-28s F#m7 god rays */
    { 73.4162f, 164.8138f, 246.9417f, 415.3047f}, /* 28-32s Dmaj9#11 */
    {110.0000f, 220.0000f, 329.6276f, 493.8833f}, /* 32-36s Aadd9 lower crown */
    /* Act III (36-52s): A Copa & Morpho — luminous D Lydian cathedral */
    { 73.4162f, 184.9972f, 293.6648f, 554.3653f}, /* 36-40s Dmaj7 high C#5 */
    { 82.4069f, 207.6523f, 329.6276f, 587.3295f}, /* 40-44s E13 crescendo to Morpho */
    { 73.4162f, 220.0000f, 369.9944f, 659.2551f}, /* 44-48s MONEY SHOT Dmaj9#11 (E5) */
    { 92.4986f, 220.0000f, 329.6276f, 554.3653f}, /* 48-52s F#m9 ascending */
    /* Act IV (52-68s): Emergente, Serra do Mar & DOSSEL Title */
    { 73.4162f, 146.8324f, 293.6648f, 587.3295f}, /* 52-56s Emergent breakthrough */
    { 82.4069f, 164.8138f, 329.6276f, 493.8833f}, /* 56-60s DOSSEL over Serra do Mar */
    {110.0000f, 164.8138f, 277.1826f, 440.0000f}, /* 60-64s Aadd11 horizon */
    { 73.4162f, 146.8324f, 220.0000f, 369.9944f}  /* 64-68s D major peaceful fade */
};

/* 8-pitch D Lydian rosewood marimba scale (D4 E4 F#4 G#4 A4 B4 C#5 E5) */
static const float MAR_SCALE[8] = {
    293.6648f, 329.6276f, 369.9944f, 415.3047f,
    440.0000f, 493.8833f, 554.3653f, 659.2551f
};

/* Melodic degree pattern across 16 steps of a 4.0s bar (Brazilian 3+3+2 feel) */
static const int32_t MAR_DEG[16] = {
    0, 2, 4, 3,  5, 4, 6, 2,  4, 3, 5, 7,  6, 4, 2, 1
};

/* Step velocity masks per act: 0=Act I sparse, 1=Act II 3+3+2, 2=Act III cascade, 3=Act IV bells */
static const float MAR_VEL[4][16] = {
    {0.75f, 0.00f, 0.00f, 0.00f, 0.00f, 0.00f, 0.55f, 0.00f, 0.00f, 0.00f, 0.65f, 0.00f, 0.00f, 0.00f, 0.00f, 0.00f},
    {0.92f, 0.00f, 0.00f, 0.78f, 0.00f, 0.00f, 0.85f, 0.00f, 0.88f, 0.00f, 0.00f, 0.76f, 0.00f, 0.00f, 0.80f, 0.00f},
    {1.00f, 0.52f, 0.64f, 0.88f, 0.56f, 0.66f, 0.92f, 0.50f, 0.96f, 0.54f, 0.68f, 0.86f, 0.60f, 0.52f, 0.84f, 0.58f},
    {0.90f, 0.00f, 0.00f, 0.00f, 0.00f, 0.00f, 0.74f, 0.00f, 0.00f, 0.00f, 0.00f, 0.00f, 0.78f, 0.00f, 0.00f, 0.00f}
};

/* Three calls separated by inhalations. Units are ms, Hz and percent pressure. */
static const struct { uint16_t start, length, entry, apex, exit, pressure; } SABIA[8] = {
    {0, 187, 1760, 2110, 1840, 118},
    {229, 81, 2160, 2430, 2720, 71},
    {332, 253, 2540, 2280, 1590, 95},
    {812, 137, 1510, 1870, 1810, 84},
    {981, 219, 2010, 2450, 2120, 100},
    {1414, 95, 2640, 2420, 1980, 67},
    {1535, 115, 1820, 1940, 2310, 81},
    {1702, 213, 2280, 2020, 1440, 88},
};
static float bird_echo[2048];

static const float DETUNE[3] = {0.9968f, 1.0000f, 1.0032f};

float *render_track(int32_t include_sfx) {
    const float dt = 1.0f / 48000.0f;

    for (int i = 0; i < 2048; i++) bird_echo[i] = 0.0f;
    for (int i = 0; i < D0; i++) rb0[i] = 0.0f;
    for (int i = 0; i < D1; i++) rb1[i] = 0.0f;
    for (int i = 0; i < D2; i++) rb2[i] = 0.0f;
    for (int i = 0; i < D3; i++) rb3[i] = 0.0f;

    float v_ph[4][3];
    for (int v = 0; v < 4; v++)
        for (int o = 0; o < 3; o++)
            v_ph[v][o] = 0.0f;

    /* 3 rosewood marimba voices: [0,1] alternating lead mallets, [2] warm bass marimba */
    float mar_ph1[3] = {0.0f, 0.0f, 0.0f};
    float mar_ph2[3] = {0.0f, 0.0f, 0.0f};
    float mar_ph3[3] = {0.0f, 0.0f, 0.0f};
    float mar_f0[3]  = {293.6648f, 369.9944f, 146.8324f};
    float mar_e1[3]  = {0.0f, 0.0f, 0.0f};
    float mar_e2[3]  = {0.0f, 0.0f, 0.0f};
    float mar_e3[3]  = {0.0f, 0.0f, 0.0f};
    float mar_hit[3] = {0.0f, 0.0f, 0.0f};
    float mar_pan[3] = {-0.25f, 0.25f, 0.0f};
    int32_t prev_gstep = -1;

    float str_lp_l = 0.0f, str_lp_r = 0.0f;
    float mal_lp = 0.0f;

    uint32_t rng = 0x444F5353u; /* "DOSS" */
    float pink0 = 0.0f, pink1 = 0.0f, pink2 = 0.0f;

    /* Foley oscillator & filter states */
    float drip_ph = 0.0f, thud_ph = 0.0f, micro_ph = 0.0f;
    float sabia_phc = 0.0f, sabia_ph2 = 0.0f;
    float pressure = 0.0f, pitch = 0.0f, air_fast = 0.0f, air_slow = 0.0f, air_lp = 0.0f;
    float cic_lp1 = 0.0f, cic_bp1 = 0.0f;
    float cic_lp2 = 0.0f, cic_bp2 = 0.0f;
    float brz_lp1 = 0.0f, brz_bp1 = 0.0f;
    float brz_lp2 = 0.0f, brz_bp2 = 0.0f;
    float leaf_lp = 0.0f;

    int32_t i0 = 0, i1 = 0, i2 = 0, i3 = 0;
    float rd0 = 0.0f, rd1 = 0.0f, rd2 = 0.0f, rd3 = 0.0f;
    float dc_xl = 0.0f, dc_yl = 0.0f, dc_xr = 0.0f, dc_yr = 0.0f;

    /* 400 Hz control-rate (every 120 samples = 2.5 ms) cached parameters */
    int32_t ctrl_rem = 0;
    float v_hz[4] = {73.4162f, 146.8324f, 220.0000f, 293.6648f};
    float c_str_amp = 0.0f, c_str_fc = 0.05f, c_high_amp = 0.0f;
    float c_mar_gain = 0.0f;

    float c_drip_bub = 0.0f, c_drip_hz = 800.0f, c_drip_slap = 0.0f, c_drip_thud = 0.0f, c_drip_pan = 0.0f;
    float c_micro_amp = 0.0f, c_micro_hz = 1300.0f, c_micro_pan = 0.0f;
    float c_sabia_amp = 0.0f, c_sabia_hz = 2400.0f, c_sabia_air = 0.0f, c_sabia_pan = 0.0f;
    float c_cic_amp = 0.0f, c_cic_pan = 0.0f;
    float c_brz_amp = 0.0f, c_brz_f1 = 0.04f, c_brz_f2 = 0.11f, c_brz_pan = 0.0f;
    float c_rustle_amp = 0.0f, c_rustle_pan = 0.0f;

    for (uint32_t n = 0; n < AUDIO_TOTAL_FRAMES; n++) {
        /* Exact 16th-note grid trigger: 12,000 samples = 0.25s */
        int32_t gstep = (int32_t)(n / 12000u);
        if (gstep != prev_gstep) {
            prev_gstep = gstep;
            int32_t bar = gstep >> 4;
            int32_t step = gstep & 15;
            if (bar < 16) {
                int32_t act = bar < 4 ? 0 : (bar < 9 ? 1 : (bar < 13 ? 2 : 3));
                float vel = MAR_VEL[act][step];
                if (bar == 0 && step == 0) vel = 0.0f; /* gentle fade-in on bar 0 */
                if (vel > 0.0f) {
                    int32_t slot = step & 1;
                    int32_t deg = (MAR_DEG[step] + (bar & 3)) & 7;
                    float oct = (act == 2 && ((step & 3) == 3)) ? 2.0f : 1.0f;
                    if (act == 0) oct = 0.5f;
                    float hz = MAR_SCALE[deg] * oct;
                    mar_f0[slot]  = hz;
                    mar_e1[slot]  = vel;
                    mar_e2[slot]  = vel * 0.42f;
                    mar_e3[slot]  = vel * 0.18f;
                    mar_hit[slot] = vel;
                    mar_pan[slot] = -0.34f + 0.095f * (float)deg;
                }
                /* Warm bass marimba pulse on beat 1 (step 0) and tresillo beat (step 6) from bar 2..15 */
                if (bar >= 2 && (step == 0 || (act >= 1 && act <= 2 && step == 6))) {
                    float bvel = step == 0 ? 0.85f : 0.62f;
                    mar_f0[2]  = STR_HZ[bar][1];
                    mar_e1[2]  = bvel;
                    mar_e2[2]  = bvel * 0.36f;
                    mar_e3[2]  = bvel * 0.12f;
                    mar_hit[2] = bvel * 0.8f;
                    mar_pan[2] = step == 0 ? -0.14f : 0.16f;
                }
            }
        }

        if (ctrl_rem <= 0) {
            ctrl_rem = 120;
            float t = (float)(int32_t)n / 48000.0f;

            /* 1. Symphonic Strings (4 voices in D Lydian) */
            int32_t bar = (int32_t)(t * 0.25f);
            if (bar > 16) bar = 16;
            int32_t nbar = bar < 16 ? bar + 1 : 16;
            float bar_t = t - (float)bar * 4.0f;
            float glide = smoothf(3.30f, 4.0f, bar_t);
            float vib = 1.0f + 0.0026f * sin2pi(t * 5.1f);
            for (int v = 0; v < 4; v++) {
                float h0 = STR_HZ[bar][v];
                float h1 = STR_HZ[nbar][v];
                float hz = h0 + (h1 - h0) * glide;
                v_hz[v] = v >= 2 ? hz * vib : hz;
            }

            c_str_amp = smoothf(1.2f, 5.5f, t)
                      * (0.52f + 0.48f * smoothf(14.0f, 38.0f, t))
                      * (1.0f - smoothf(63.8f, 67.2f, t));
            c_high_amp = smoothf(12.0f, 22.0f, t) * (0.65f + 0.45f * smoothf(36.0f, 45.0f, t));
            float cut_s = 310.0f + 420.0f * smoothf(6.0f, 20.0f, t)
                        + 1250.0f * smoothf(24.0f, 45.0f, t) * (1.0f - 0.35f * smoothf(58.0f, 66.0f, t));
            c_str_fc = clampf(6.2831853f * cut_s * dt, 0.01f, 0.52f);
            c_mar_gain = smoothf(1.5f, 3.5f, t) * (1.0f - smoothf(62.5f, 66.5f, t));

            /* 2. Atlantic Rainforest Foley (shared 16-event clock + continuous canopy life) */
            if (include_sfx) {
                float dr_bub = 0.0f, dr_hz = 800.0f, dr_slap = 0.0f, dr_thud = 0.0f, dr_pan = 0.0f;
                float sb_amp = 0.0f, sb_hz = 2400.0f, sb_air = 0.0f, sb_pan = 0.0f;
                float ci_amp = 0.0f, ci_pan = 0.0f;
                float rs_amp = 0.0f, rs_pan = 0.0f;

                for (int e = 0; e < NUM_EVENTS; e++) {
                    float x = t - EVENTS[e].time;
                    if (x >= 0.0f) {
                        int32_t k = EVENTS[e].kind;
                        int32_t loc = EVENTS[e].locus;
                        float amp = EVENTS[e].amp;
                        float pan = -0.45f + 0.18f * (float)loc;

                        if (k == EV_DRIP && x < 0.35f) {
                            /* Broad-leaf water impact slap + upward-chirping Minnaert bubble plink */
                            float atk = smoothf(0.0f, 0.0012f, x);
                            dr_slap = dr_slap + atk * exp_neg(x * 78.0f) * amp * 1.45f;
                            dr_thud = dr_thud + atk * exp_neg(x * 46.0f) * amp * 1.15f;
                            float b_env = atk * exp_neg(x * 38.0f) * amp * 1.35f;
                            if (b_env > dr_bub) {
                                dr_bub = b_env;
                                float base_b = 720.0f + 85.0f * (float)loc;
                                dr_hz = base_b * (1.0f + 1.65f * clampf(x * 26.0f, 0.0f, 1.0f));
                                dr_pan = pan;
                            }
                        } else if (k == EV_SABIA && x < 2.04f) {
                            sb_pan = pan;
                            float clock = x * (1.0f + pan * 0.08f);
                            for (int i = 0; i < 8; ++i) {
                                uint32_t seed = loc * 1024 + i * 64;
                                float delay = i ? 0.015f * rnd_u(seed) : 0.0f;
                                float age = clock - (SABIA[i].start * 0.001f + delay);
                                if (age < 0.0f || age >= (SABIA[i].length * 0.001f)) continue;
                                float u = age / (SABIA[i].length * 0.001f);
                                int j = (i + 3 * loc) & 7;
                                float f = SABIA[j].entry + (SABIA[j].apex - SABIA[j].entry) * smoothf(0.0f, 0.38f, u)
                                        + (SABIA[j].exit - SABIA[j].apex) * smoothf(0.32f, 1.0f, u);

                                /* Interpolated pressure wander, with a flutter on selected tails. */
                                float z = age * 22.0f;
                                int k0 = (int)z;
                                float r = rnd_u(seed + k0 + 2);
                                float drift = r + (rnd_u(seed + k0 + 3) - r) * smoothf(0.0f, 1.0f, z - (float)k0);
                                float trill = (i == 2 || i == 7) ?
                                    sin2pi(age * (36.0f + 10.0f * pan)) * smoothf(0.16f, 0.68f, u) : 0.0f;
                                sb_hz = f * (1.0f + pan * 0.14f + (drift - 0.5f) * 0.018f + trill * 0.015f);
                                sb_amp = smoothf(0.0f, 0.008f, age) * (1.0f - smoothf(0.52f, 1.0f, u))
                                       * (SABIA[i].pressure * 0.01f) * amp * (0.95f + 0.11f * rnd_u(seed + 1))
                                       * (1.0f - 0.21f * u + 0.16f * trill);
                                sb_air = 1.0f - smoothf(0.002f, 0.018f, age);
                                break;
                            }
                        } else if (k == EV_CICADA && x < 3.4f) {
                            /* Amplitude-modulated 164 Hz tymbal buzz over resonant noise band */
                            float pulse = sin2pi(x * 164.0f);
                            float pm = pulse > 0.0f ? pulse * pulse : 0.0f;
                            float swell = smoothf(0.0f, 0.002f, x)
                                        * (0.75f * exp_neg(x * 18.0f) + 0.95f * exp_neg(x * 0.85f))
                                        * (0.38f + 0.62f * pm) * amp;
                            ci_amp = ci_amp + swell;
                            ci_pan = pan;
                        } else if (k == EV_GUST && x < 3.2f) {
                            /* Close sunlit foliage flutter & Morpho breeze gust at 35.5s and 44.0s */
                            float flutter = 0.68f + 0.32f * sin2pi(x * 19.0f);
                            float g_env = smoothf(0.0f, 0.002f, x)
                                        * (1.15f * exp_neg(x * 16.0f) + 0.72f * exp_neg(x * 1.05f))
                                        * flutter * amp;
                            rs_amp = rs_amp + g_env;
                            rs_pan = loc == 5 ? 0.08f : -0.22f;
                        }
                    }
                }

                c_drip_bub  = dr_bub;
                c_drip_hz   = dr_hz;
                c_drip_slap = dr_slap;
                c_drip_thud = dr_thud;
                c_drip_pan  = dr_pan;

                c_sabia_amp = sb_amp;
                c_sabia_hz  = sb_hz;
                c_sabia_air  = sb_air;
                c_sabia_pan = sb_pan;

                /* Subtle distant cicada shimmer in mid-canopy (18..50s) + foreground cicada events */
                float bg_cic = smoothf(18.0f, 24.0f, t) * (1.0f - smoothf(49.0f, 54.0f, t))
                             * (0.045f + 0.030f * sin2pi(t * 148.0f));
                c_cic_amp = ci_amp + bg_cic;
                c_cic_pan = ci_amp > 0.08f ? ci_pan : 0.35f * sin2pi(t * 0.13f);

                /* Granular background leaf drips in wet understory (Act I-II, tapering up into canopy) */
                uint32_t d_slot = (uint32_t)(int32_t)(t * 9.0f);
                float d_age = t - (float)(int32_t)d_slot * 0.1111111f;
                uint32_t dh = pcg32(d_slot * 313u + 29u);
                float under_wet = smoothf(0.4f, 1.8f, t) * (1.0f - 0.82f * smoothf(24.0f, 42.0f, t))
                                * (1.0f - smoothf(64.0f, 66.8f, t));
                float mc_amp = 0.0f, mc_hz = 1300.0f, mc_pan = 0.0f;
                if (rnd_u(dh) < 0.42f * under_wet) {
                    mc_amp = smoothf(0.0f, 0.0015f, d_age) * exp_neg(d_age * 72.0f)
                           * (0.14f + 0.22f * rnd_u(dh + 1u));
                    mc_hz = (1050.0f + 950.0f * rnd_u(dh + 2u)) * (1.0f + 0.9f * clampf(d_age * 30.0f, 0.0f, 1.0f));
                    mc_pan = (rnd_u(dh + 3u) * 2.0f - 1.0f) * 0.72f;
                }
                c_micro_amp = mc_amp;
                c_micro_hz  = mc_hz;
                c_micro_pan = mc_pan;

                /* Gentle morning breeze in the high crowns (grows as we ascend from floor to emergent top) */
                float height_air = 0.10f + 0.22f * smoothf(16.0f, 54.0f, t);
                c_brz_amp = (height_air + rs_amp * 0.35f) * smoothf(0.3f, 2.0f, t) * (1.0f - smoothf(65.0f, 67.5f, t));
                float bf1 = 310.0f + 130.0f * sin2pi(t * 0.08f) + 260.0f * clampf(rs_amp, 0.0f, 1.2f);
                float bf2 = 880.0f + 320.0f * sin2pi(t * 0.11f + 0.25f) + 520.0f * clampf(rs_amp, 0.0f, 1.2f);
                c_brz_f1 = clampf(6.2831853f * bf1 * dt, 0.008f, 0.38f);
                c_brz_f2 = clampf(6.2831853f * bf2 * dt, 0.015f, 0.48f);
                c_brz_pan = 0.28f * sin2pi(t * 0.06f);

                c_rustle_amp = rs_amp;
                c_rustle_pan = rs_pan;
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

        /* 1. Warm Symphonic Strings (4 voices x 3 detuned oscillators) */
        float st_l = 0.0f, st_r = 0.0f;
        for (int v = 0; v < 4; v++) {
            float base_f = v_hz[v] * dt;
            float vgain = v == 0 ? 0.082f : (v == 1 ? 0.076f : (v == 2 ? 0.068f * c_high_amp : 0.062f * c_high_amp));
            for (int o = 0; o < 3; o++) {
                float p = v_ph[v][o] + base_f * DETUNE[o];
                if (p >= 1.0f) p = p - 1.0f;
                v_ph[v][o] = p;
                float s = warm_saw(p);
                float sig = v == 0 ? (0.58f * sin2pi(p) + 0.42f * s) : (s + w * 0.014f);
                float pan_l = o == 0 ? 0.68f : (o == 2 ? 0.32f : 0.50f);
                if (v & 1) pan_l = 1.0f - pan_l;
                st_l = st_l + sig * vgain * pan_l;
                st_r = st_r + sig * vgain * (1.0f - pan_l);
            }
        }
        str_lp_l = str_lp_l + c_str_fc * (st_l * c_str_amp - str_lp_l);
        str_lp_r = str_lp_r + c_str_fc * (st_r * c_str_amp - str_lp_r);

        /* 2. Rosewood Marimba (3 voices x 3 physical arch-carved modes: 1.0, 3.98, 9.20 + yarn mallet knock) */
        mal_lp = mal_lp + 0.22f * (pink - mal_lp);
        float mal_noise = pink - mal_lp;
        float mar_l = 0.0f, mar_r = 0.0f;
        for (int m = 0; m < 3; m++) {
            if (mar_e1[m] > 1e-5f) {
                float f_dt = mar_f0[m] * dt;
                float p1 = mar_ph1[m] + f_dt;
                if (p1 >= 1.0f) p1 = p1 - 1.0f;
                mar_ph1[m] = p1;

                float p2 = mar_ph2[m] + f_dt * 3.98f;
                while (p2 >= 1.0f) p2 = p2 - 1.0f;
                mar_ph2[m] = p2;

                float p3 = mar_ph3[m] + f_dt * 9.20f;
                while (p3 >= 1.0f) p3 = p3 - 1.0f;
                mar_ph3[m] = p3;

                /* Per-sample exponential decays: fundamental ~0.58s, 4x harmonic ~0.095s, 9.2x woody knock ~0.018s */
                mar_e1[m]  = mar_e1[m] * 0.999964f;
                mar_e2[m]  = mar_e2[m] * 0.999780f;
                mar_e3[m]  = mar_e3[m] * 0.998850f;
                mar_hit[m] = mar_hit[m] * 0.994500f;

                float bar_sig = sin2pi(p1) * mar_e1[m]
                              + sin2pi(p2) * mar_e2[m]
                              + sin2pi(p3) * mar_e3[m]
                              + mal_noise * mar_hit[m] * 0.42f;
                float g = (m == 2 ? 0.21f : 0.185f) * c_mar_gain;
                mar_l = mar_l + bar_sig * g * (0.5f - 0.38f * mar_pan[m]);
                mar_r = mar_r + bar_sig * g * (0.5f + 0.38f * mar_pan[m]);
            }
        }

        float mus_l = str_lp_l * 1.24f + mar_l;
        float mus_r = str_lp_r * 1.24f + mar_r;

        /* 3. Atlantic Rainforest Foley (only when include_sfx != 0) */
        float sfx_l = 0.0f, sfx_r = 0.0f;
        if (include_sfx) {
            /* A. Focal raindrop on leaf & puddle: Minnaert bubble chirp + wet leaf slap */
            if (c_drip_bub > 1e-4f || c_drip_slap > 1e-4f) {
                drip_ph = drip_ph + c_drip_hz * dt;
                if (drip_ph >= 1.0f) drip_ph = drip_ph - 1.0f;
                thud_ph = thud_ph + 135.0f * dt;
                if (thud_ph >= 1.0f) thud_ph = thud_ph - 1.0f;
                float dr = sin2pi(drip_ph) * c_drip_bub * 0.28f
                         + sin2pi(thud_ph) * c_drip_thud * 0.22f
                         + (pink * 0.9f + w * 0.35f) * c_drip_slap * 0.30f;
                sfx_l = sfx_l + dr * (0.5f - 0.38f * c_drip_pan);
                sfx_r = sfx_r + dr * (0.5f + 0.38f * c_drip_pan);
            }

            /* B. Granular background leaf drips */
            if (c_micro_amp > 1e-4f) {
                micro_ph = micro_ph + c_micro_hz * dt;
                if (micro_ph >= 1.0f) micro_ph = micro_ph - 1.0f;
                float md = (sin2pi(micro_ph) * 0.52f + mal_noise * 0.85f) * c_micro_amp * 0.28f;
                sfx_l = sfx_l + md * (0.5f - 0.42f * c_micro_pan);
                sfx_r = sfx_r + md * (0.5f + 0.42f * c_micro_pan);
            }

            /* C. Paired labia, pressure-dependent harmonics and a short band of air noise. */
            float bird = 0.0f;
            if (c_sabia_amp > 0.0f || pressure > 1e-5f) {
                if (pressure == 0.0f) pitch = c_sabia_hz;
                pressure += 0.03f * (c_sabia_amp - pressure);
                if (c_sabia_amp > 0.0f) pitch += 0.018f * (c_sabia_hz - pitch);
                float step = pitch * dt;
                sabia_phc += step;
                if (sabia_phc >= 1.0f) sabia_phc -= 1.0f;
                sabia_ph2 += step * 1.004f;
                if (sabia_ph2 >= 1.0f) sabia_ph2 -= 1.0f;
                float tone = sin2pi(sabia_phc) + 0.12f * sin2pi(sabia_ph2)
                           + pressure * (0.16f * sin2pi(2.0f * sabia_phc)
                           + 0.06f * pressure * sin2pi(3.0f * sabia_phc));
                air_fast += 0.65f * (w - air_fast);
                air_slow += 0.21f * (w - air_slow);
                float source = pressure * (tone + 0.29f * c_sabia_air * (air_fast - air_slow));
                float distance = 4.0f * c_sabia_pan * c_sabia_pan;
                air_lp += (0.68f - 0.38f * distance) * (source - air_lp);
                bird = air_lp * (0.21f - 0.04f * distance);
            } else {
                pressure = air_lp = air_fast = air_slow = 0.0f;
            }
            /* Keep writing through rests so only the last 43 ms can reflect into the FDN. */
            bird_echo[n & 2047] = bird;
            sfx_l += bird * (0.5f - 0.36f * c_sabia_pan) + 0.11f * bird_echo[(n - 659) & 2047];
            sfx_r += bird * (0.5f + 0.36f * c_sabia_pan) + 0.095f * bird_echo[(n - 1249) & 2047];

            /* D. Cicadas (AM-modulated dual high-Q noise resonators at ~4.4 & ~5.9 kHz) */
            if (c_cic_amp > 1e-4f) {
                float cex = w * c_cic_amp;
                cic_lp1 = cic_lp1 + 0.55f * (cex - cic_lp1 * 0.14f - cic_bp1);
                cic_bp1 = cic_bp1 + 0.55f * cic_lp1;
                cic_lp2 = cic_lp2 + 0.72f * (cex - cic_lp2 * 0.14f - cic_bp2);
                cic_bp2 = cic_bp2 + 0.72f * cic_lp2;
                float csig = (cic_lp1 * 0.6f + cic_lp2 * 0.4f) * 0.25f;
                sfx_l = sfx_l + csig * (0.5f - 0.38f * c_cic_pan);
                sfx_r = sfx_r + csig * (0.5f + 0.38f * c_cic_pan);
            }

            /* E. Canopy breeze & sunlit foliage flutter */
            brz_lp1 = brz_lp1 + c_brz_f1 * (pink - brz_lp1);
            brz_bp1 = brz_bp1 + c_brz_f1 * (brz_lp1 - brz_bp1);
            brz_lp2 = brz_lp2 + c_brz_f2 * (pink - brz_lp2);
            brz_bp2 = brz_bp2 + c_brz_f2 * (brz_lp2 - brz_bp2);
            float bsig = ((brz_lp1 - brz_bp1) * 1.35f + (brz_lp2 - brz_bp2) * 0.95f) * c_brz_amp * 0.55f;
            sfx_l = sfx_l + bsig * (0.5f - 0.32f * c_brz_pan);
            sfx_r = sfx_r + bsig * (0.5f + 0.32f * c_brz_pan);

            if (c_rustle_amp > 1e-4f) {
                leaf_lp = leaf_lp + 0.34f * (w - leaf_lp);
                float rsig = ((w - leaf_lp) * 0.42f + pink * 0.85f) * c_rustle_amp * 0.28f;
                sfx_l = sfx_l + rsig * (0.5f - 0.36f * c_rustle_pan);
                sfx_r = sfx_r + rsig * (0.5f + 0.36f * c_rustle_pan);
            }
        }

        /* 4. 4-line Householder FDN forest cathedral stereo reverb */
        float in_l = mus_l + sfx_l;
        float in_r = mus_r + sfx_r;
        float t0 = rb0[i0];
        float t1 = rb1[i1];
        float t2 = rb2[i2];
        float t3 = rb3[i3];
        rd0 = rd0 + 0.36f * (t0 - rd0);
        rd1 = rd1 + 0.36f * (t1 - rd1);
        rd2 = rd2 + 0.36f * (t2 - rd2);
        rd3 = rd3 + 0.36f * (t3 - rd3);
        float hsum = (rd0 + rd1 + rd2 + rd3) * 0.5f;
        float fb = 0.918f;
        rb0[i0] = in_l * 0.29f + (hsum - rd0) * fb;
        rb1[i1] = in_r * 0.29f + (hsum - rd1) * fb;
        rb2[i2] = in_l * 0.23f + (hsum - rd2) * fb;
        rb3[i3] = in_r * 0.23f + (hsum - rd3) * fb;
        i0++; if (i0 >= D0) i0 = 0;
        i1++; if (i1 >= D1) i1 = 0;
        i2++; if (i2 >= D2) i2 = 0;
        i3++; if (i3 >= D3) i3 = 0;

        float mix_l = in_l * 0.80f + (t0 + t2) * 0.29f;
        float mix_r = in_r * 0.80f + (t1 + t3) * 0.29f;

        /* 5. DC blocker, master fade, soft limiter (<= -1 dBFS), and strict 120 ms silent tail */
        float yl = mix_l - dc_xl + 0.9993f * dc_yl;
        dc_xl = mix_l;
        dc_yl = yl;
        float yr = mix_r - dc_xr + 0.9993f * dc_yr;
        dc_xr = mix_r;
        dc_yr = yr;

        float tf = (float)(int32_t)n / 48000.0f;
        float env = smoothf(0.0f, 0.35f, tf) * (1.0f - smoothf(66.0f, 67.85f, tf));
        if (n >= (uint32_t)(AUDIO_TOTAL_FRAMES - 5760)) {
            float rem = (float)(AUDIO_TOTAL_FRAMES - 4800 - (int32_t)n) * (1.0f / 960.0f);
            env = env * clampf(rem, 0.0f, 1.0f);
        }
        out_pcm[n * 2 + 0] = soft_tanh(yl * 1.82f) * 0.865f * env;
        out_pcm[n * 2 + 1] = soft_tanh(yr * 1.82f) * 0.865f * env;
    }

    return out_pcm;
}

float *render(void) {
    return render_track(1);
}

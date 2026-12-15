#include "audio.h"
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

#define TAU 6.28318530718f

static inline float clampf(float x, float a, float b) {
    return x < a ? a : (x > b ? b : x);
}

static inline float smoothstepf(float a, float b, float x) {
    float t = clampf((x - a) / (b - a), 0.0f, 1.0f);
    return t * t * (3.0f - 2.0f * t);
}

static uint32_t rng_state = 0x54484552u;
static inline float rand_bipolar(void) {
    uint32_t x = rng_state;
    x ^= x << 13;
    x ^= x >> 17;
    x ^= x << 5;
    rng_state = x;
    return (float)(int32_t)x * 4.65661287e-10f;
}

static inline float midi_hz(float m) {
    return 440.0f * powf(2.0f, (m - 69.0f) / 12.0f);
}

/* Warm analog-style soft saw wave from phase in [0, 1) */
static inline float warm_saw(float ph) {
    float s = 2.0f * ph - 1.0f;
    return s - 0.25f * s * s * s;
}

/* Lightning strike timestamps matching shaders/thermocline.frag */
typedef struct {
    float t0;
    float gain;
    float pan;
    float bright;
} ThunderEvt;

static const ThunderEvt THUNDERS[] = {
    {12.6f, 0.35f, -0.25f, 0.25f},
    {28.8f, 0.55f,  0.30f, 0.45f},
    {37.6f, 0.85f, -0.35f, 0.85f},
    {41.8f, 0.90f,  0.20f, 0.95f},
    {44.0f, 1.25f,  0.05f, 1.00f},
    {48.9f, 0.95f, -0.15f, 0.90f},
    {56.8f, 0.40f,  0.10f, 0.18f},
};

void render_audio_buffer(float *out, size_t total_frames, int include_sfx) {
    rng_state = 0x54484552u;
    const float sr = (float)AUDIO_SAMPLE_RATE;
    const float dt = 1.0f / sr;

    /* Chord progression across 8 nine-second bars (total 72s) */
    /* MIDI notes: 5-voice lush voicings */
    static const float chords[8][5] = {
        {26.0f, 38.0f, 45.0f, 52.0f, 53.0f}, /* 0-9s:   Dm9 brooding ocean */
        {22.0f, 34.0f, 45.0f, 50.0f, 57.0f}, /* 9-18s:  Bbmaj7 approaching wall */
        {31.0f, 43.0f, 50.0f, 57.0f, 58.0f}, /* 18-27s: Gm9 ascending updraft */
        {33.0f, 45.0f, 52.0f, 55.0f, 62.0f}, /* 27-36s: A7sus4 tension climb */
        {26.0f, 38.0f, 45.0f, 53.0f, 60.0f}, /* 36-45s: Dm7 electric heart */
        {24.0f, 36.0f, 43.0f, 50.0f, 58.0f}, /* 45-54s: C9sus4 anvil peak */
        {26.0f, 38.0f, 45.0f, 54.0f, 61.0f}, /* 54-63s: Dmaj9 stratospheric break! */
        {26.0f, 38.0f, 45.0f, 54.0f, 64.0f}, /* 63-72s: Dmaj9(#11/add9) luminous resolve */
    };

    /* 5 voices x 3 detuned oscillators */
    float ph[5][3];
    memset(ph, 0, sizeof(ph));
    float chime_ph[4] = {0}, chime_mod[4] = {0};
    float pulse_ph = 0.0f;

    /* Filter states */
    float lp_l = 0.0f, lp_r = 0.0f;
    float pink_b0 = 0.0f, pink_b1 = 0.0f, pink_b2 = 0.0f;
    float wind_bp1 = 0.0f, wind_lp1 = 0.0f;
    float wind_bp2 = 0.0f, wind_lp2 = 0.0f;
    float th_lp = 0.0f;

    /* 4-tap stereo reverb delay buffers */
    enum { D0 = 1429, D1 = 1877, D2 = 2447, D3 = 3163 };
    float *rb0 = calloc(D0, sizeof(float));
    float *rb1 = calloc(D1, sizeof(float));
    float *rb2 = calloc(D2, sizeof(float));
    float *rb3 = calloc(D3, sizeof(float));
    int i0 = 0, i1 = 0, i2 = 0, i3 = 0;
    float rd0 = 0.0f, rd1 = 0.0f, rd2 = 0.0f, rd3 = 0.0f;

    /* DC blocker state */
    float dc_x_l = 0.0f, dc_y_l = 0.0f;
    float dc_x_r = 0.0f, dc_y_r = 0.0f;

    for (size_t n = 0; n < total_frames; n++) {
        float t = (float)n * dt;

        /* ---- 1. Musical Score Layer ---- */
        int bar = (int)(t / 9.0f);
        if (bar > 7) bar = 7;
        int next_bar = (bar < 7) ? bar + 1 : 7;
        float bar_t = t - (float)bar * 9.0f;
        float glide = smoothstepf(7.6f, 9.0f, bar_t);

        float str_l = 0.0f, str_r = 0.0f;
        static const float detune[3] = {0.9962f, 1.0f, 1.0038f};
        static const float pan_o[3]  = {-0.65f, 0.0f, 0.65f};

        for (int v = 0; v < 5; v++) {
            float m = chords[bar][v] * (1.0f - glide) + chords[next_bar][v] * glide;
            float f0 = midi_hz(m);
            /* Subtle vibrato on upper voices */
            float vib = (v >= 2) ? 1.0f + 0.0022f * sinf(TAU * 4.6f * t + (float)v * 1.1f) : 1.0f;
            float v_gain = (v == 0) ? 0.24f : (v == 1 ? 0.18f : 0.13f);

            for (int o = 0; o < 3; o++) {
                float freq = f0 * detune[o] * vib;
                ph[v][o] += freq * dt;
                if (ph[v][o] >= 1.0f) ph[v][o] -= 1.0f;
                float sig = (v == 0)
                    ? (0.65f * sinf(TAU * ph[v][o]) + 0.35f * warm_saw(ph[v][o]))
                    : warm_saw(ph[v][o]);
                float p = pan_o[o] * (v == 0 ? 0.15f : 0.85f);
                str_l += sig * v_gain * (0.5f - 0.38f * p);
                str_r += sig * v_gain * (0.5f + 0.38f * p);
            }
        }

        /* Dynamic low-pass sweep across the 4 acts */
        float cutoff = 260.0f
            + 420.0f * smoothstepf(4.0f, 22.0f, t)
            + 1200.0f * smoothstepf(20.0f, 42.0f, t)
            - 550.0f * smoothstepf(53.0f, 61.0f, t)
            + 680.0f * (smoothstepf(54.0f, 59.0f, t) * (1.0f - smoothstepf(63.0f, 71.0f, t)));
        float fc = clampf(TAU * cutoff * dt, 0.01f, 0.65f);
        lp_l += fc * (str_l - lp_l);
        lp_r += fc * (str_r - lp_r);

        /* Sub-bass dramatic swells & timpani-like pulse in Acts I-III */
        float pulse_env = 0.0f;
        if (t > 2.0f && t < 54.0f) {
            float beat_t = fmodf(t, 1.5f); /* 40 BPM / 80 BPM cinematic pulse */
            float beat_amp = smoothstepf(2.0f, 16.0f, t) * (1.0f - smoothstepf(49.0f, 54.5f, t));
            pulse_env = expf(-beat_t * 5.2f) * beat_amp * 0.28f;
        }
        float sub_hz = midi_hz(chords[bar][0]);
        pulse_ph += sub_hz * dt;
        if (pulse_ph >= 1.0f) pulse_ph -= 1.0f;
        float sub_pulse = sinf(TAU * pulse_ph) * pulse_env;

        /* Act IV celestial high harmonic starlight chimes (54..71s) */
        float chime_l = 0.0f, chime_r = 0.0f;
        float act4_amp = smoothstepf(54.5f, 58.0f, t) * (1.0f - smoothstepf(68.5f, 71.5f, t));
        if (act4_amp > 0.001f) {
            static const float arp_notes[6] = {74.0f, 78.0f, 81.0f, 85.0f, 88.0f, 93.0f}; /* D5 F#5 A5 C#6 E6 A6 */
            for (int c = 0; c < 4; c++) {
                float period = 2.25f + (float)c * 0.65f;
                float ct = fmodf(t + (float)c * 0.55f, period);
                int idx = ((int)(t / period) + c * 2) % 6;
                float cf = midi_hz(arp_notes[idx]);
                float env = expf(-ct * 1.45f) * smoothstepf(0.0f, 0.035f, ct);
                chime_ph[c] += cf * dt;
                chime_mod[c] += cf * 2.0f * dt;
                if (chime_ph[c] >= 1.0f) chime_ph[c] -= 1.0f;
                if (chime_mod[c] >= 1.0f) chime_mod[c] -= 1.0f;
                float fm = sinf(TAU * chime_ph[c] + 0.55f * env * sinf(TAU * chime_mod[c]));
                float pan = ((c & 1) ? 0.55f : -0.55f) * (0.5f + 0.5f * sinf(t * 0.3f + (float)c));
                chime_l += fm * env * act4_amp * 0.11f * (0.5f - 0.4f * pan);
                chime_r += fm * env * act4_amp * 0.11f * (0.5f + 0.4f * pan);
            }
        }

        float mus_l = lp_l * 0.72f + sub_pulse + chime_l;
        float mus_r = lp_r * 0.72f + sub_pulse + chime_r;

        /* ---- 2. Atmospheric SFX Layer (only when include_sfx == 1) ---- */
        float sfx_l = 0.0f, sfx_r = 0.0f;
        if (include_sfx) {
            float w = rand_bipolar();
            /* Paul Kellet pink noise approximation */
            pink_b0 = 0.99765f * pink_b0 + w * 0.0990460f;
            pink_b1 = 0.96300f * pink_b1 + w * 0.2965164f;
            pink_b2 = 0.57000f * pink_b2 + w * 1.0526913f;
            float pink = (pink_b0 + pink_b1 + pink_b2 + w * 0.1848f) * 0.16f;

            /* Wind & ocean surf + stratospheric air whisper */
            float wind_f = 220.0f
                + 180.0f * sinf(t * 0.45f) * (1.0f - smoothstepf(52.0f, 60.0f, t))
                + 420.0f * smoothstepf(18.0f, 38.0f, t) * (1.0f - smoothstepf(53.0f, 60.0f, t));
            float wf = clampf(TAU * wind_f * dt, 0.005f, 0.45f);
            wind_lp1 += wf * (pink - wind_lp1);
            wind_bp1 += wf * 0.65f * (wind_lp1 - wind_bp1);

            float wind_f2 = 540.0f + 280.0f * smoothstepf(16.0f, 44.0f, t) * (1.0f - smoothstepf(52.0f, 62.0f, t));
            float wf2 = clampf(TAU * wind_f2 * dt, 0.005f, 0.45f);
            wind_lp2 += wf2 * (pink - wind_lp2);
            wind_bp2 += wf2 * 0.55f * (wind_lp2 - wind_bp2);

            float ocean_surf = (1.0f - smoothstepf(17.0f, 24.0f, t)) * (0.28f + 0.16f * sinf(t * 0.85f));
            float storm_roar = smoothstepf(16.0f, 26.0f, t) * (1.0f - smoothstepf(53.0f, 59.0f, t)) * 0.42f;
            float strat_air = smoothstepf(54.0f, 60.0f, t) * 0.10f;

            float w_pan = 0.25f * sinf(t * 0.37f);
            float wind_sig = (wind_lp1 * (ocean_surf + strat_air) + (wind_bp1 + wind_bp2 * 0.6f) * storm_roar);
            sfx_l += wind_sig * (0.55f - 0.3f * w_pan);
            sfx_r += wind_sig * (0.55f + 0.3f * w_pan);

            /* Synchronized Thunder Booms & Electric Crackles */
            float th_sum_l = 0.0f, th_sum_r = 0.0f;
            for (size_t k = 0; k < sizeof(THUNDERS) / sizeof(THUNDERS[0]); k++) {
                float td = t - THUNDERS[k].t0;
                if (td >= 0.0f && td < 4.5f) {
                    /* Initial plasma crackle (0..0.22s) */
                    float crack = expf(-td * 22.0f) * THUNDERS[k].bright * (fabsf(w) > 0.65f ? w * 1.4f : w * 0.35f);
                    /* Chest-rattling sub-bass pressure wave */
                    float boom_hz = 75.0f * expf(-td * 5.0f) + 27.0f;
                    float boom = sinf(TAU * boom_hz * td) * expf(-td * 2.6f) * smoothstepf(0.0f, 0.015f, td);
                    /* Deep rolling rumble noise */
                    float rumble = expf(-td * 0.95f) * smoothstepf(0.02f, 0.18f, td) * (0.55f + 0.45f * sinf(td * 9.0f + (float)k));
                    th_lp += 0.025f * (pink * rumble - th_lp);
                    float ts = (crack * 0.38f + boom * 0.55f + th_lp * 1.65f) * THUNDERS[k].gain;
                    float p = THUNDERS[k].pan;
                    th_sum_l += ts * (0.5f - 0.35f * p);
                    th_sum_r += ts * (0.5f + 0.35f * p);
                }
            }
            sfx_l += th_sum_l;
            sfx_r += th_sum_r;
        }

        /* ---- 3. Stereo Cathedral / Concert Reverb ---- */
        float in_l = mus_l + sfx_l;
        float in_r = mus_r + sfx_r;
        float rev_in_l = in_l * 0.36f;
        float rev_in_r = in_r * 0.36f;

        float t0 = rb0[i0];
        float t1 = rb1[i1];
        float t2 = rb2[i2];
        float t3 = rb3[i3];
        rd0 += 0.38f * (t0 - rd0);
        rd1 += 0.38f * (t1 - rd1);
        rd2 += 0.38f * (t2 - rd2);
        rd3 += 0.38f * (t3 - rd3);

        rb0[i0] = rev_in_l + rd2 * 0.48f - rd1 * 0.24f;
        rb1[i1] = rev_in_r + rd3 * 0.48f + rd0 * 0.24f;
        rb2[i2] = rev_in_l - rd0 * 0.46f + rd3 * 0.22f;
        rb3[i3] = rev_in_r + rd1 * 0.46f - rd2 * 0.22f;
        i0 = (i0 + 1) % D0;
        i1 = (i1 + 1) % D1;
        i2 = (i2 + 1) % D2;
        i3 = (i3 + 1) % D3;

        float mix_l = in_l * 0.78f + (t0 + t2) * 0.32f;
        float mix_r = in_r * 0.78f + (t1 + t3) * 0.32f;

        /* ---- 4. DC Blocker, Soft Limiter & Clean Envelope ---- */
        float env_in = smoothstepf(0.0f, 0.25f, t);
        float env_out = 1.0f - smoothstepf(69.8f, 71.75f, t);
        float master_env = env_in * env_out;

        mix_l = tanhf(mix_l * 0.85f) * master_env;
        mix_r = tanhf(mix_r * 0.85f) * master_env;

        /* DC blocker */
        float y_l = mix_l - dc_x_l + 0.9994f * dc_y_l;
        dc_x_l = mix_l;
        dc_y_l = y_l;
        float y_r = mix_r - dc_x_r + 0.9994f * dc_y_r;
        dc_x_r = mix_r;
        dc_y_r = y_r;

        /* Hard safety clamp + smooth C1 silence in final 0.1s */
        float tail_zero = 1.0f - smoothstepf(71.75f, 71.92f, t);
        out[n * 2 + 0] = clampf(y_l * tail_zero, -0.999f, 0.999f);
        out[n * 2 + 1] = clampf(y_r * tail_zero, -0.999f, 0.999f);
    }

    free(rb0);
    free(rb1);
    free(rb2);
    free(rb3);
}

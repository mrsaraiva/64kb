#include "audio.h"
#include <math.h>
#include <string.h>

extern uint32_t xorshift32_asm(uint32_t *state);
extern void master_soft_limit_asm(float *buf, size_t float_count);

#define PI_F 3.14159265358979f
#define TAU_F 6.28318530717959f

static inline float midi_hz(int note) {
    return 440.0f * powf(2.0f, ((float)note - 69.0f) / 12.0f);
}

static inline float frand_bipolar(uint32_t *rng) {
    uint32_t r = xorshift32_asm(rng);
    return ((float)(r >> 8) * (1.0f / 8388608.0f)) - 1.0f;
}

typedef struct {
    int active;
    float phase, dphase;
    float age, dur, amp, pan;
} PianoVoice;

typedef struct {
    int active;
    float phase, dphase, target_dphase;
    float age, amp;
} BassVoice;

typedef struct {
    int active;
    float t, decay, amp, pan;
    float phases[7];
    float freqs[7];
} RideVoice;

typedef struct {
    int active;
    float t, f0, f1, decay, noise_amt, rim_amt, amp, pan;
    float phase1, phase2, hp_prev;
} DrumVoice;

typedef struct {
    int active;
    int kind; // 0=tick, 1=platen_slam, 2=paper_swish
    float t, amp, pan;
    float phase, hp_prev, lp_prev;
} FoleyVoice;

// 8-bar Swiss club chord progression (MIDI notes, rootless 4-note voicings)
static const int CHORDS[8][4] = {
    {56, 60, 63, 67}, // Bar 0: Fm9
    {56, 60, 63, 67}, // Bar 1: Fm9
    {56, 60, 61, 65}, // Bar 2: Bbm9
    {55, 58, 61, 65}, // Bar 3: Eb13
    {55, 59, 60, 64}, // Bar 4: AbMaj9
    {53, 56, 60, 67}, // Bar 5: DbMaj7#11
    {53, 59, 63, 68}, // Bar 6: G7alt
    {52, 58, 61, 64}  // Bar 7: C7b9
};

// Walking upright bass lines per bar (4 beats + chromatic approach on beat 4)
static const int BASS_WALK[8][4] = {
    {41, 44, 48, 46}, // Fm:  F2 Ab2 C3 Bb2
    {41, 43, 44, 45}, // Fm:  F2 G2  Ab2 A2->Bb
    {46, 49, 53, 52}, // Bbm: Bb2 Db3 F3 E3->Eb
    {51, 49, 46, 45}, // Eb7: Eb3 Db3 Bb2 A2->Ab
    {44, 48, 51, 50}, // Ab:  Ab2 C3 Eb3 D3->Db
    {49, 48, 44, 42}, // Db:  Db3 C3 Ab2 Gb2->G
    {43, 47, 50, 49}, // G7:  G2 B2 D3 Db3->C
    {48, 52, 46, 40}  // C7:  C3 E3 Bb2 E2->F2
};

static void trigger_piano_chord(PianoVoice *pv, int max_v, int bar, float amp, float dur) {
    const int *notes = CHORDS[bar & 7];
    for (int n = 0; n < 4; n++) {
        int slot = 0;
        float oldest = -1.0f;
        for (int i = 0; i < max_v; i++) {
            if (!pv[i].active) { slot = i; break; }
            if (pv[i].age > oldest) { oldest = pv[i].age; slot = i; }
        }
        pv[slot].active = 1;
        pv[slot].phase = 0.0f;
        pv[slot].dphase = TAU_F * midi_hz(notes[n]) / AUDIO_SR;
        pv[slot].age = 0.0f;
        pv[slot].dur = dur;
        pv[slot].amp = amp * (0.95f - 0.05f * n);
        pv[slot].pan = 0.42f + 0.06f * n;
    }
}

static void trigger_ride(RideVoice *rv, int max_v, float decay, float amp) {
    static const float RATIOS[7] = {1.0f, 1.483f, 2.137f, 2.971f, 3.893f, 5.141f, 6.731f};
    int slot = (rv[0].active && rv[0].t < rv[1].t) ? 1 : 0;
    if (max_v < 2) slot = 0;
    rv[slot].active = 1;
    rv[slot].t = 0.0f;
    rv[slot].decay = decay;
    rv[slot].amp = amp;
    rv[slot].pan = 0.68f;
    for (int k = 0; k < 7; k++) {
        rv[slot].freqs[k] = 338.0f * RATIOS[k];
        rv[slot].phases[k] = 0.25f * k;
    }
}

static void trigger_drum(DrumVoice *dv, float f0, float f1, float decay, float noise_amt, float rim_amt, float amp, float pan) {
    dv->active = 1;
    dv->t = 0.0f;
    dv->f0 = f0;
    dv->f1 = f1;
    dv->decay = decay;
    dv->noise_amt = noise_amt;
    dv->rim_amt = rim_amt;
    dv->amp = amp;
    dv->pan = pan;
    dv->phase1 = 0.0f;
    dv->phase2 = 0.0f;
    dv->hp_prev = 0.0f;
}

static void trigger_foley(FoleyVoice *fv, int max_v, int kind, float amp, float pan) {
    int slot = 0;
    float oldest = -1.0f;
    for (int i = 0; i < max_v; i++) {
        if (!fv[i].active) { slot = i; break; }
        if (fv[i].t > oldest) { oldest = fv[i].t; slot = i; }
    }
    fv[slot].active = 1;
    fv[slot].kind = kind;
    fv[slot].t = 0.0f;
    fv[slot].amp = amp;
    fv[slot].pan = pan;
    fv[slot].phase = 0.0f;
    fv[slot].hp_prev = 0.0f;
    fv[slot].lp_prev = 0.0f;
}

void synth_infinite_press_audio(float *out_stereo, int with_sfx) {
    memset(out_stereo, 0, sizeof(float) * AUDIO_FLOATS);

    PianoVoice pv[12];
    BassVoice bv;
    RideVoice rv[2];
    DrumVoice kick, snare, hat, tom;
    FoleyVoice fv[6];

    memset(pv, 0, sizeof(pv));
    memset(&bv, 0, sizeof(bv));
    memset(rv, 0, sizeof(rv));
    memset(&kick, 0, sizeof(kick));
    memset(&snare, 0, sizeof(snare));
    memset(&hat, 0, sizeof(hat));
    memset(&tom, 0, sizeof(tom));
    memset(fv, 0, sizeof(fv));

    uint32_t rng = 0x19581964u;
    const int BEAT_SAMPLES = AUDIO_SR / 2; // 120 BPM -> 24000 samples/beat
    const int SWING_SAMPLES = (int)(BEAT_SAMPLES * 0.655f); // 15720 samples

    // Room early reflection delay line (max 2048 samples ~42ms)
    float roomL[2048] = {0}, roomR[2048] = {0};
    int room_idx = 0;

    // Pre-schedule bar/beat triggers inside sample loop cleanly
    int last_beat = -1;
    int last_swing = -1;
    int last_grid_step = -1;

    float dc_xL = 0.0f, dc_yL = 0.0f;
    float dc_xR = 0.0f, dc_yR = 0.0f;

    for (int s = 0; s < AUDIO_FRAMES; s++) {
        float t_sec = (float)s / AUDIO_SR;
        int beat_idx = s / BEAT_SAMPLES;       // 0..127
        int beat_pos = s % BEAT_SAMPLES;
        int bar = beat_idx / 4;                // 0..31
        int b_in_bar = beat_idx & 3;           // 0..3
        int act = beat_idx / 32;               // 0..3

        // Quarter-note downbeat trigger
        if (beat_idx != last_beat && beat_idx < 126) {
            last_beat = beat_idx;

            // 1. Ride cymbal (starts bar 0 beat 0 gently, drives bars 1..30)
            if (beat_idx < 123) {
                float r_amp = (act == 0 && bar == 0) ? 0.14f : ((b_in_bar == 0 || b_in_bar == 2) ? 0.24f : 0.18f);
                float r_dec = (b_in_bar == 0 || b_in_bar == 2) ? 6.5f : 12.0f;
                trigger_ride(rv, 2, r_dec, r_amp);
            }

            // 2. Hi-hat foot chik on beats 2 & 4 (b_in_bar == 1 or 3)
            if (beat_idx >= 2 && beat_idx < 123 && (b_in_bar == 1 || b_in_bar == 3)) {
                trigger_drum(&hat, 5100.0f, 5100.0f, 44.0f, 1.0f, 0.0f, 0.20f, 0.34f);
            }

            // 3. Feathered kick on downbeats (1 & 3, louder in Act III)
            if (beat_idx >= 4 && beat_idx < 122 && (b_in_bar == 0 || (act == 2 && b_in_bar == 2))) {
                float k_amp = (act == 2) ? 0.42f : 0.25f;
                trigger_drum(&kick, 96.0f, 46.0f, 24.0f, 0.06f, 0.0f, k_amp, 0.50f);
            }

            // 4. Snare rimshots & comping
            if (beat_idx >= 12 && beat_idx < 121) {
                if (act == 2 && (b_in_bar == 1 || b_in_bar == 3)) {
                    trigger_drum(&snare, 195.0f, 145.0f, 19.0f, 0.72f, 0.55f, 0.34f, 0.45f);
                } else if (act == 1 && b_in_bar == 3 && (bar & 1)) {
                    trigger_drum(&snare, 190.0f, 148.0f, 22.0f, 0.65f, 0.40f, 0.22f, 0.45f);
                }
            }

            // 5. Walking Upright Double Bass
            if (beat_idx < 124) {
                int play_bass = 0;
                int note = BASS_WALK[bar & 7][b_in_bar];
                float b_amp = 0.46f;
                if (act == 0 && bar == 0) {
                    play_bass = (b_in_bar == 0 || b_in_bar == 2);
                    note = 41; // F2 pedal in intro
                    b_amp = 0.40f;
                } else if (act == 3 && bar >= 30) {
                    play_bass = (bar == 30 && b_in_bar == 0);
                    note = 41;
                    b_amp = 0.50f;
                } else {
                    play_bass = 1;
                }
                if (play_bass) {
                    bv.active = 1;
                    bv.age = 0.0f;
                    bv.amp = b_amp;
                    bv.target_dphase = TAU_F * midi_hz(note) / AUDIO_SR;
                    bv.dphase = bv.target_dphase * 1.028f;
                    bv.phase = 0.0f;
                }
            }

            // 6. Bebop Piano Stabs (Charleston beat 1, plus final held chords)
            if (beat_idx < 122) {
                if (b_in_bar == 0 && (bar >= 1 || act > 0)) {
                    float dur = (act == 3 && bar >= 30) ? 1.8f : ((act == 0 && bar == 1) ? 0.65f : 0.36f);
                    float p_amp = (act == 2) ? 0.22f : 0.17f;
                    trigger_piano_chord(pv, 12, bar, p_amp, dur);
                } else if (act == 2 && b_in_bar == 2 && (bar & 1)) {
                    trigger_piano_chord(pv, 12, bar, 0.18f, 0.24f);
                }
            }

            // 7. Letterpress SFX in `audio` mode ONLY
            if (with_sfx) {
                if (act == 0 && (beat_idx == 4 || beat_idx == 6 || beat_idx == 8 ||
                                 beat_idx == 10 || beat_idx == 12 || beat_idx == 16)) {
                    trigger_foley(fv, 6, 1, 0.36f, 0.45f + 0.04f * (beat_idx % 3));
                }
                if (act == 2 && (beat_idx == 64 || beat_idx == 70 || beat_idx == 76 ||
                                 beat_idx == 82 || beat_idx == 88)) {
                    // Heavy Saul Bass polarity cut slam
                    trigger_foley(fv, 6, 1, 0.42f, 0.50f);
                }
                if (beat_idx == 30 || beat_idx == 62 || beat_idx == 94) {
                    // Paper wipe swish at Act transitions
                    trigger_foley(fv, 6, 2, 0.26f, 0.55f);
                }
            }
        }

        // Swung eighth-note (&) trigger at SWING_SAMPLES
        if (beat_pos == SWING_SAMPLES && beat_idx != last_swing && beat_idx < 121) {
            last_swing = beat_idx;

            // Classic jazz skip note on Ride before beats 1 and 3 (i.e. 2+ and 4+)
            if (beat_idx >= 4 && (b_in_bar == 1 || b_in_bar == 3)) {
                trigger_ride(rv, 2, 18.0f, 0.15f);
            }

            // Syncopated Bebop piano stab on 2+ or 4+
            if (beat_idx >= 8 && ((b_in_bar == 1 && (bar % 2 == 0)) || (b_in_bar == 3 && (bar % 2 == 1)))) {
                trigger_piano_chord(pv, 12, bar, 0.15f, 0.22f);
            }

            // Ghost snare & Act III cascading tom fills!
            if (act == 1 && b_in_bar == 0 && (bar % 2 == 1)) {
                trigger_drum(&snare, 190.0f, 155.0f, 26.0f, 0.6f, 0.2f, 0.11f, 0.44f);
            }
            if (act == 2 && (bar % 2 == 1)) {
                if (b_in_bar == 1) trigger_drum(&tom, 235.0f, 168.0f, 14.0f, 0.12f, 0.0f, 0.30f, 0.38f);
                if (b_in_bar == 2) trigger_drum(&tom, 178.0f, 122.0f, 14.0f, 0.12f, 0.0f, 0.32f, 0.52f);
                if (b_in_bar == 3) trigger_drum(&tom, 132.0f, 86.0f,  12.0f, 0.14f, 0.0f, 0.35f, 0.64f);
            }
        }

        // Fine mechanical grid & registration stamp ticks (`audio` mode ONLY)
        if (with_sfx) {
            int grid_step = (int)(t_sec * 9.0f);
            if (grid_step != last_grid_step) {
                last_grid_step = grid_step;
                float beat_f = t_sec * 2.0f;
                if (beat_f >= 0.8f && beat_f <= 4.4f) {
                    trigger_foley(fv, 6, 0, 0.16f, 0.30f + 0.40f * ((grid_step % 7) / 6.0f));
                } else if (beat_f >= 106.5f && beat_f <= 110.5f) {
                    trigger_foley(fv, 6, 0, 0.20f, 0.35f + 0.30f * ((grid_step % 5) / 4.0f));
                }
            }
        }

        // Accumulate dry stereo signal
        float dryL = 0.0f, dryR = 0.0f;
        float noise = frand_bipolar(&rng);

        // Step Upright Double Bass
        if (bv.active) {
            bv.age += 1.0f / AUDIO_SR;
            // Glide quickly from initial pluck sharpness down to exact pitch
            bv.dphase += (bv.target_dphase - bv.dphase) * 0.0045f;
            bv.phase += bv.dphase;
            if (bv.phase > TAU_F) bv.phase -= TAU_F;

            float env = (1.0f - expf(-bv.age * 320.0f)) * expf(-bv.age * 3.1f);
            float br = expf(-bv.age * 16.0f);
            float thump = sinf(bv.age * TAU_F * 108.0f) * expf(-bv.age * 110.0f) * 0.22f;
            float sig = (0.78f * sinf(bv.phase) +
                         0.28f * br * sinf(2.0f * bv.phase) +
                         0.09f * br * br * sinf(3.0f * bv.phase) + thump) * env * bv.amp;
            dryL += sig * 0.53f;
            dryR += sig * 0.47f;
            if (bv.age > 2.2f) bv.active = 0;
        }

        // Step Piano voices
        for (int i = 0; i < 12; i++) {
            if (!pv[i].active) continue;
            pv[i].age += 1.0f / AUDIO_SR;
            pv[i].phase += pv[i].dphase;
            if (pv[i].phase > TAU_F) pv[i].phase -= TAU_F;

            float dec = 1.0f / pv[i].dur;
            float env = (1.0f - expf(-pv[i].age * 420.0f)) * expf(-pv[i].age * dec * 2.2f);
            float br = expf(-pv[i].age * 9.5f);
            float hammer = noise * expf(-pv[i].age * 240.0f) * 0.12f;
            float sig = (sinf(pv[i].phase) +
                         0.36f * br * sinf(2.0f * pv[i].phase) +
                         0.14f * br * br * sinf(3.0f * pv[i].phase) +
                         0.04f * br * br * br * sinf(4.0f * pv[i].phase) + hammer) * env * pv[i].amp;
            dryL += sig * (1.0f - pv[i].pan);
            dryR += sig * pv[i].pan;
            if (pv[i].age > pv[i].dur * 2.8f) pv[i].active = 0;
        }

        // Step Ride Cymbal
        for (int i = 0; i < 2; i++) {
            if (!rv[i].active) continue;
            rv[i].t += 1.0f / AUDIO_SR;
            float env = (1.0f - expf(-rv[i].t * 900.0f)) * expf(-rv[i].t * rv[i].decay);
            float metal = 0.0f;
            for (int k = 0; k < 7; k++) {
                rv[i].phases[k] += TAU_F * rv[i].freqs[k] / AUDIO_SR;
                if (rv[i].phases[k] > TAU_F) rv[i].phases[k] -= TAU_F;
                metal += sinf(rv[i].phases[k]) * (0.28f - 0.025f * k);
            }
            float stick = noise * expf(-rv[i].t * 320.0f) * 0.45f;
            float shimmer = noise * expf(-rv[i].t * rv[i].decay * 1.4f) * 0.25f;
            float sig = (metal * 0.55f + stick + shimmer) * env * rv[i].amp;
            dryL += sig * (1.0f - rv[i].pan);
            dryR += sig * rv[i].pan;
            if (rv[i].t > 1.4f) rv[i].active = 0;
        }

        // Step Kick, Snare, Hi-Hat, Tom
        DrumVoice *drums[4] = {&kick, &snare, &hat, &tom};
        for (int d = 0; d < 4; d++) {
            DrumVoice *dv = drums[d];
            if (!dv->active) continue;
            dv->t += 1.0f / AUDIO_SR;
            float env = (1.0f - expf(-dv->t * 1100.0f)) * expf(-dv->t * dv->decay);
            float f = dv->f1 + (dv->f0 - dv->f1) * expf(-dv->t * 55.0f);
            dv->phase1 += TAU_F * f / AUDIO_SR;
            if (dv->phase1 > TAU_F) dv->phase1 -= TAU_F;
            dv->phase2 += TAU_F * (f * 1.62f) / AUDIO_SR;
            if (dv->phase2 > TAU_F) dv->phase2 -= TAU_F;

            float hp_n = noise - 0.78f * dv->hp_prev;
            dv->hp_prev = noise;

            float body = sinf(dv->phase1) + 0.35f * sinf(dv->phase2) * expf(-dv->t * 25.0f);
            float rim = dv->rim_amt * sinf(dv->t * TAU_F * 1050.0f) * expf(-dv->t * 140.0f);
            float sig = (body * (1.0f - 0.55f * dv->noise_amt) + hp_n * dv->noise_amt + rim) * env * dv->amp;
            dryL += sig * (1.0f - dv->pan);
            dryR += sig * dv->pan;
            if (dv->t > 0.65f) dv->active = 0;
        }

        // Step Letterpress Foley (only active when with_sfx != 0)
        for (int i = 0; i < 6; i++) {
            if (!fv[i].active) continue;
            fv[i].t += 1.0f / AUDIO_SR;
            float sig = 0.0f;
            if (fv[i].kind == 0) {
                // Crisp mechanical tick
                float env = expf(-fv[i].t * 260.0f);
                sig = (sinf(fv[i].t * TAU_F * 2150.0f) * 0.6f +
                       sinf(fv[i].t * TAU_F * 4350.0f) * 0.35f + noise * 0.35f) * env * fv[i].amp;
                if (fv[i].t > 0.06f) fv[i].active = 0;
            } else if (fv[i].kind == 1) {
                // Platen press cast-iron slam + crisp paper snap
                float env = expf(-fv[i].t * 36.0f);
                float f = 48.0f + 78.0f * expf(-fv[i].t * 70.0f);
                fv[i].phase += TAU_F * f / AUDIO_SR;
                float snap = (noise - 0.6f * fv[i].hp_prev) * expf(-fv[i].t * 160.0f) * 0.55f;
                fv[i].hp_prev = noise;
                sig = (sinf(fv[i].phase) * env + snap) * fv[i].amp;
                if (fv[i].t > 0.28f) fv[i].active = 0;
            } else {
                // Paper wipe swish
                float env = sinf(PI_F * fminf(fv[i].t / 0.22f, 1.0f));
                fv[i].lp_prev += 0.22f * (noise - fv[i].lp_prev);
                float bp = fv[i].lp_prev - 0.80f * fv[i].hp_prev;
                fv[i].hp_prev = fv[i].lp_prev;
                sig = bp * env * env * fv[i].amp * 1.6f;
                if (fv[i].t > 0.22f) fv[i].active = 0;
            }
            dryL += sig * (1.0f - fv[i].pan);
            dryR += sig * fv[i].pan;
        }

        // Subtle Zurich studio early reflections
        int tap1 = (room_idx - 792) & 2047;  // ~16.5ms
        int tap2 = (room_idx - 1344) & 2047; // ~28.0ms
        float wetL = 0.08f * roomR[tap1] + 0.06f * roomL[tap2];
        float wetR = 0.08f * roomL[tap1] + 0.06f * roomR[tap2];
        roomL[room_idx] = dryL + 0.15f * wetL;
        roomR[room_idx] = dryR + 0.15f * wetR;
        room_idx = (room_idx + 1) & 2047;

        float mixL = dryL + wetL;
        float mixR = dryR + wetR;

        // DC blocker (20 Hz high-pass)
        float outL = mixL - dc_xL + 0.9974f * dc_yL;
        dc_xL = mixL; dc_yL = outL;
        float outR = mixR - dc_xR + 0.9974f * dc_yR;
        dc_xR = mixR; dc_yR = outR;

        // Smooth fade-in (15ms) and clean fade-out to exact silence (< 0.01) by 63.75s
        float env_master = 1.0f;
        if (s < 720) {
            env_master = (float)s / 720.0f;
        } else if (s >= 2966400 && s < 3060000) {
            float u = (float)(3060000 - s) / (float)(3060000 - 2966400);
            env_master = u * u;
        } else if (s >= 3060000) {
            env_master = 0.0f;
        }

        out_stereo[2 * s + 0] = outL * env_master * 0.92f;
        out_stereo[2 * s + 1] = outR * env_master * 0.92f;
    }

    // SSE2 NASM x86-64 soft limiter & strict [-0.995, 0.995] clamp
    master_soft_limit_asm(out_stereo, AUDIO_FLOATS);
}

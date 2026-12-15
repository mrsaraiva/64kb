#pragma once
#include <stdint.h>

#define SOLARIS_SR 48000
#define SOLARIS_DUR_SEC 72
#define SOLARIS_TOTAL_SAMPLES (SOLARIS_SR * SOLARIS_DUR_SEC)

typedef struct {
    double ph[12];
    uint32_t rng;
    /* Wind stereo filters */
    float wlp_l[2], wlp_r[2];
    float wbp_l[2], wbp_r[2];
    /* Harmonic pad lowpass filter */
    float plp_l, plp_r;
    /* Crystalline chimes */
    double ch_ph[6];
    float ch_env[3];
    float ch_pan[3];
    int ch_idx;
    /* 4-tap FDN cathedral reverb */
    float *rv[4];
    int rv_len[4];
    int rv_pos[4];
    float rv_lp[4];
    /* DC blockers & stereo reverb sub-bass mono crossover */
    float dc_x[2], dc_y[2];
    float side_lp;
} SolarisAudio;

void solaris_audio_init(SolarisAudio *a);
void solaris_audio_free(SolarisAudio *a);
/* music_only = 0 -> full audio (with desert wind); music_only = 1 -> pure score */
void solaris_audio_render(SolarisAudio *a, float *out_stereo, int frames,
                          int start_frame, int music_only);

#pragma once
#include <stdint.h>

#define GW_SAMPLE_RATE 48000
#define GW_DURATION_SEC 72
#define GW_TOTAL_FRAMES (GW_SAMPLE_RATE * GW_DURATION_SEC)
#define GW_TOTAL_SAMPLES (GW_TOTAL_FRAMES * 2)

/* Synthesize 72s stereo float32 PCM into out_lr (GW_TOTAL_SAMPLES floats).
 * include_ambience = 1 for full workshop audio, 0 for musical score only.
 */
void gw_synth_audio(float *out_lr, int include_ambience);

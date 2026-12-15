#pragma once
#include <stddef.h>

#define AUDIO_SAMPLE_RATE 48000
#define AUDIO_DURATION_SEC 72
#define AUDIO_TOTAL_FRAMES (AUDIO_SAMPLE_RATE * AUDIO_DURATION_SEC)

void render_audio_buffer(float *stereo_out, size_t total_frames, int include_sfx);

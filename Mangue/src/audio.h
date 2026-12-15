#pragma once
#include <stdint.h>

#define AUDIO_SR 48000
#define AUDIO_SECONDS 72
#define AUDIO_TOTAL_FRAMES (AUDIO_SR * AUDIO_SECONDS)

typedef struct AudioState AudioState;

AudioState *audio_create(int include_ambience);
void audio_destroy(AudioState *st);
void audio_render_block(AudioState *st, float *out_interleaved, int num_frames);

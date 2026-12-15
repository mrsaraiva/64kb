#pragma once
#include <stddef.h>
#include <stdint.h>

#define AUDIO_SR      48000
#define AUDIO_SECS    64
#define AUDIO_FRAMES  (AUDIO_SR * AUDIO_SECS)
#define AUDIO_CH      2
#define AUDIO_FLOATS  (AUDIO_FRAMES * AUDIO_CH)

void synth_infinite_press_audio(float *out_stereo, int with_sfx);

#ifndef KINTSUGI_H
#define KINTSUGI_H

#include <stdint.h>

#define KINTSUGI_FPS 60
#define KINTSUGI_SECS 72
#define KINTSUGI_FRAMES (KINTSUGI_FPS * KINTSUGI_SECS) /* 4320 */
#define KINTSUGI_AUDIO_RATE 48000
#define KINTSUGI_AUDIO_SAMPLES (KINTSUGI_AUDIO_RATE * KINTSUGI_SECS) /* 3456000 */

#define NUM_SHARDS 28
#define MAX_SHARD_SLOTS 32
#define MAX_NBRS 12
#define NUM_FILAMENTS 24

typedef struct {
    float x, y, z, w;
} vec4_t;

typedef struct {
    int32_t x, y, z, w;
} ivec4_t;

/* Matches std140 SceneUBO in GLSL */
typedef struct {
    vec4_t uTime;      /* x=t, y=frame_f, z=shatterAmt, w=goldMelt */
    vec4_t uCamPos;    /* xyz=eye, w=tanHalfFov */
    vec4_t uCamFwd;    /* xyz=fwd, w=aspect */
    vec4_t uCamRight;  /* xyz=right, w=masterFade */
    vec4_t uCamUp;     /* xyz=up, w=titleAlpha */
    vec4_t uFX;        /* x=impactFlash, y=hairline, z=dustAmt, w=isExploded */
    vec4_t uShardPos[MAX_SHARD_SLOTS];   /* xyz=world COM, w=boundR */
    vec4_t uShardQuat[MAX_SHARD_SLOTS];  /* xyzw=unit quat (local->world) */
    vec4_t uShardSeed[MAX_SHARD_SLOTS];  /* xyz=rest seed, w=veinProgress */
    vec4_t uShardCom[MAX_SHARD_SLOTS];   /* xyz=rest COM, w=hotGlow */
    ivec4_t uShardNbrs[MAX_SHARD_SLOTS * 3]; /* 12 neighbor IDs per shard */
    vec4_t uFilA[NUM_FILAMENTS];         /* xyz=world pt A, w=alpha */
    vec4_t uFilB[NUM_FILAMENTS];         /* xyz=world pt B, w=sag */
} SceneUBO;

void kintsugi_scene_init(void);
void kintsugi_scene_eval(int frame, int width, int height, SceneUBO *ubo);
void kintsugi_audio_render(float *out_stereo, int num_frames, int include_sfx);

#endif

#include "kintsugi.h"
#include <math.h>
#include <string.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

typedef struct { float x, y, z; } v3;

static float clampf(float x, float a, float b) { return x < a ? a : (x > b ? b : x); }
static float lerpf(float a, float b, float t) { return a + (b - a) * t; }
static float minf(float a, float b) { return a < b ? a : b; }
static float maxf(float a, float b) { return a > b ? a : b; }

static float smoothstepf(float e0, float e1, float x) {
    float t = clampf((x - e0) / (e1 - e0), 0.0f, 1.0f);
    return t * t * (3.0f - 2.0f * t);
}

static float smootherstepf(float e0, float e1, float x) {
    float t = clampf((x - e0) / (e1 - e0), 0.0f, 1.0f);
    return t * t * t * (t * (t * 6.0f - 15.0f) + 10.0f);
}

static v3 v3_make(float x, float y, float z) { v3 r = {x, y, z}; return r; }
static v3 v3_add(v3 a, v3 b) { return v3_make(a.x + b.x, a.y + b.y, a.z + b.z); }
static v3 v3_sub(v3 a, v3 b) { return v3_make(a.x - b.x, a.y - b.y, a.z - b.z); }
static v3 v3_mul(v3 a, float s) { return v3_make(a.x * s, a.y * s, a.z * s); }
static float v3_dot(v3 a, v3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static float v3_len(v3 a) { return sqrtf(v3_dot(a, a)); }

static v3 v3_cross(v3 a, v3 b) {
    return v3_make(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
}

static v3 v3_norm(v3 a) {
    float l = v3_len(a);
    return l > 1e-7f ? v3_mul(a, 1.0f / l) : v3_make(0.0f, 1.0f, 0.0f);
}

static vec4_t quat_axis_angle(v3 axis, float ang) {
    v3 a = v3_norm(axis);
    float s = sinf(ang * 0.5f), c = cosf(ang * 0.5f);
    vec4_t q = {a.x * s, a.y * s, a.z * s, c};
    return q;
}

static vec4_t quat_mul(vec4_t a, vec4_t b) {
    vec4_t r = {
        a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
        a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
        a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
        a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z
    };
    return r;
}

static v3 quat_rot(vec4_t q, v3 v) {
    v3 u = {q.x, q.y, q.z};
    v3 uv = v3_cross(u, v);
    v3 uuv = v3_cross(u, uv);
    return v3_add(v, v3_mul(v3_add(v3_mul(uv, q.w), uuv), 2.0f));
}

static uint32_t rng_state;
static float frand01(void) {
    rng_state = rng_state * 747796405u + 2891336453u;
    uint32_t w = ((rng_state >> ((rng_state >> 28u) + 4u)) ^ rng_state) * 277803737u;
    w = (w >> 22u) ^ w;
    return (float)(w & 0x00FFFFFFu) / 16777216.0f;
}

static float smin_cpu(float a, float b, float k) {
    float h = clampf(0.5f + 0.5f * (b - a) / k, 0.0f, 1.0f);
    return lerpf(b, a, h) - k * h * (1.0f - h);
}

static float sd_seg_taper_2d(float px, float py, float ax, float ay, float ta,
                             float bx, float by, float tb) {
    float pax = px - ax, pay = py - ay;
    float bax = bx - ax, bay = by - ay;
    float den = bax * bax + bay * bay;
    float h = clampf((pax * bax + pay * bay) / (den > 1e-8f ? den : 1e-8f), 0.0f, 1.0f);
    float dx = pax - bax * h, dy = pay - bay * h;
    return sqrtf(dx * dx + dy * dy) - lerpf(ta, tb, h);
}

/* Matches GLSL sdBowlProfile exactly */
static float sd_bowl_cpu(v3 q) {
    float r = sqrtf(q.x * q.x + q.z * q.z);
    float ang = atan2f(q.z, q.x);
    float rWarp = 1.0f + 0.018f * sinf(2.0f * ang + 0.6f) + 0.010f * cosf(3.0f * ang - 1.1f);
    float yLip = 0.016f * sinf(3.0f * ang + 0.4f) + 0.008f * cosf(5.0f * ang - 0.8f);
    float rp = r / rWarp;
    float yp = q.y - yLip * smoothstepf(0.45f, 0.86f, q.y);

    static const float pr[6] = {0.000f, 0.250f, 0.485f, 0.695f, 0.765f, 0.735f};
    static const float py[6] = {0.110f, 0.120f, 0.215f, 0.425f, 0.655f, 0.845f};
    static const float pt[6] = {0.042f, 0.040f, 0.036f, 0.033f, 0.030f, 0.025f};

    float d = 1e6f;
    for (int i = 0; i < 5; i++) {
        float ds = sd_seg_taper_2d(rp, yp, pr[i], py[i], pt[i], pr[i + 1], py[i + 1], pt[i + 1]);
        d = (i == 0) ? ds : smin_cpu(d, ds, 0.048f);
    }
    /* Carved kodai foot ring */
    float dk = sd_seg_taper_2d(rp, yp, 0.300f, 0.082f, 0.030f, 0.300f, 0.028f, 0.028f);
    d = smin_cpu(d, dk, 0.020f);
    return maxf(d, -q.y);
}

/* Matches GLSL crackWarp exactly */
static v3 warp_cpu(v3 q) {
    return v3_make(
        0.038f * (sinf(q.y * 7.3f + q.z * 6.1f) + 0.45f * cosf(q.x * 13.7f - q.y * 11.3f)),
        0.038f * (sinf(q.z * 8.1f - q.x * 5.7f) + 0.45f * cosf(q.y * 12.9f + q.z * 10.7f)),
        0.038f * (sinf(q.x * 6.7f + q.y * 7.9f) + 0.45f * cosf(q.z * 14.3f - q.x * 9.9f))
    );
}

static v3 g_seed[NUM_SHARDS];
static v3 g_com[NUM_SHARDS];
static float g_boundR[NUM_SHARDS];
static int32_t g_nbrs[NUM_SHARDS][MAX_NBRS];
static v3 g_expDir[NUM_SHARDS];
static v3 g_rotAxis[NUM_SHARDS];
static float g_rotAng[NUM_SHARDS];
static float g_hRank[NUM_SHARDS];

static int g_filA[NUM_FILAMENTS];
static int g_filB[NUM_FILAMENTS];
static v3 g_filPt[NUM_FILAMENTS];
static int g_numFilaments = 0;

void kintsugi_scene_init(void) {
    rng_state = 0x5A17C0DEu;

    /* 0: Kodai foot anchor */
    g_seed[0] = v3_make(0.02f, 0.08f, -0.01f);

    /* Ring 1: 6 lower hip shards */
    for (int i = 0; i < 6; i++) {
        float a = (float)i * (2.0f * (float)M_PI / 6.0f) + 0.25f + (frand01() - 0.5f) * 0.30f;
        float r = 0.50f + (frand01() - 0.5f) * 0.04f;
        float y = 0.23f + (frand01() - 0.5f) * 0.07f;
        g_seed[1 + i] = v3_make(r * cosf(a), y, r * sinf(a));
    }
    /* Ring 2: 10 mid belly shards */
    for (int i = 0; i < 10; i++) {
        float a = (float)i * (2.0f * (float)M_PI / 10.0f) + 0.55f + (frand01() - 0.5f) * 0.24f;
        float r = 0.72f + (frand01() - 0.5f) * 0.05f;
        float y = 0.49f + (frand01() - 0.5f) * 0.11f;
        g_seed[7 + i] = v3_make(r * cosf(a), y, r * sinf(a));
    }
    /* Ring 3: 11 upper wall / rim shards (varied widths) */
    for (int i = 0; i < 11; i++) {
        float a = (float)i * (2.0f * (float)M_PI / 11.0f) + 0.12f + (frand01() - 0.5f) * 0.26f;
        float r = 0.74f + (frand01() - 0.5f) * 0.05f;
        float y = 0.76f + (frand01() - 0.5f) * 0.09f;
        g_seed[17 + i] = v3_make(r * cosf(a), y, r * sinf(a));
    }

    /* Sample interior of the bowl to find exact COM, neighbor topology & shared seams */
    v3 comSum[NUM_SHARDS];
    int comCnt[NUM_SHARDS];
    int pairCnt[NUM_SHARDS][NUM_SHARDS];
    v3 pairSum[NUM_SHARDS][NUM_SHARDS];
    memset(comSum, 0, sizeof(comSum));
    memset(comCnt, 0, sizeof(comCnt));
    memset(pairCnt, 0, sizeof(pairCnt));
    memset(pairSum, 0, sizeof(pairSum));

    const float step = 0.024f;
    for (float y = 0.0f; y <= 0.90f; y += step) {
        for (float z = -0.85f; z <= 0.85f; z += step) {
            for (float x = -0.85f; x <= 0.85f; x += step) {
                float r2 = x * x + z * z;
                if (r2 > 0.74f) continue;
                v3 q = v3_make(x, y, z);
                if (sd_bowl_cpu(q) > 0.015f) continue;

                v3 qw = v3_add(q, warp_cpu(q));
                int id1 = 0, id2 = 1;
                float d1 = 1e9f, d2 = 1e9f;
                for (int i = 0; i < NUM_SHARDS; i++) {
                    v3 d = v3_sub(qw, g_seed[i]);
                    float dist2 = v3_dot(d, d);
                    if (dist2 < d1) {
                        d2 = d1; id2 = id1;
                        d1 = dist2; id1 = i;
                    } else if (dist2 < d2) {
                        d2 = dist2; id2 = i;
                    }
                }
                comSum[id1] = v3_add(comSum[id1], q);
                comCnt[id1]++;
                float gap = sqrtf(d2) - sqrtf(d1);
                if (gap < 0.048f) {
                    int a = id1 < id2 ? id1 : id2;
                    int b = id1 < id2 ? id2 : id1;
                    pairCnt[a][b]++;
                    pairSum[a][b] = v3_add(pairSum[a][b], q);
                }
            }
        }
    }

    for (int i = 0; i < NUM_SHARDS; i++) {
        g_com[i] = comCnt[i] > 0 ? v3_mul(comSum[i], 1.0f / (float)comCnt[i]) : g_seed[i];
        g_boundR[i] = 0.12f;
    }

    /* Second pass: tight spherical bounding radius around true COM */
    const float step2 = 0.028f;
    for (float y = 0.0f; y <= 0.90f; y += step2) {
        for (float z = -0.85f; z <= 0.85f; z += step2) {
            for (float x = -0.85f; x <= 0.85f; x += step2) {
                if (x * x + z * z > 0.74f) continue;
                v3 q = v3_make(x, y, z);
                if (sd_bowl_cpu(q) > 0.025f) continue;
                v3 qw = v3_add(q, warp_cpu(q));
                int id1 = 0;
                float d1 = 1e9f;
                for (int i = 0; i < NUM_SHARDS; i++) {
                    v3 d = v3_sub(qw, g_seed[i]);
                    float dist2 = v3_dot(d, d);
                    if (dist2 < d1) { d1 = dist2; id1 = i; }
                }
                float distC = v3_len(v3_sub(q, g_com[id1]));
                if (distC > g_boundR[id1]) g_boundR[id1] = distC;
            }
        }
    }
    for (int i = 0; i < NUM_SHARDS; i++) {
        g_boundR[i] += 0.045f; /* Safety margin for raised gold vein & step2 discretization */
    }

    /* Neighbor lists (up to MAX_NBRS per shard, prioritized by actual shared boundary voxels then seed distance) */
    for (int i = 0; i < NUM_SHARDS; i++) {
        int used[NUM_SHARDS];
        memset(used, 0, sizeof(used));
        used[i] = 1;
        int ncnt = 0;
        /* First pass: actual touching neighbors sorted by shared voxel count */
        for (int pass = 0; pass < MAX_NBRS; pass++) {
            int bestJ = -1, bestCnt = 0;
            for (int j = 0; j < NUM_SHARDS; j++) {
                if (used[j]) continue;
                int a = i < j ? i : j, b = i < j ? j : i;
                if (pairCnt[a][b] > bestCnt) {
                    bestCnt = pairCnt[a][b];
                    bestJ = j;
                }
            }
            if (bestJ < 0) break;
            g_nbrs[i][ncnt++] = bestJ;
            used[bestJ] = 1;
        }
        /* Fill remaining slots with nearest seeds */
        while (ncnt < MAX_NBRS) {
            int bestJ = -1;
            float bestD = 1e9f;
            for (int j = 0; j < NUM_SHARDS; j++) {
                if (used[j]) continue;
                float d = v3_len(v3_sub(g_seed[j], g_com[i]));
                if (d < bestD) { bestD = d; bestJ = j; }
            }
            if (bestJ < 0) break;
            g_nbrs[i][ncnt++] = bestJ;
            used[bestJ] = 1;
        }
    }

    /* Select 24 strongest diverse seam pairs for molten gold filaments */
    typedef struct { int a, b, cnt; v3 pt; } SeamCand;
    SeamCand cands[NUM_SHARDS * NUM_SHARDS];
    int ncands = 0;
    for (int a = 0; a < NUM_SHARDS; a++) {
        for (int b = a + 1; b < NUM_SHARDS; b++) {
            if (pairCnt[a][b] >= 6) {
                cands[ncands].a = a;
                cands[ncands].b = b;
                cands[ncands].cnt = pairCnt[a][b];
                cands[ncands].pt = v3_mul(pairSum[a][b], 1.0f / (float)pairCnt[a][b]);
                ncands++;
            }
        }
    }
    /* Simple greedy sort descending by pairCnt, preferring varied vertical tiers */
    for (int i = 0; i < ncands - 1; i++) {
        for (int j = i + 1; j < ncands; j++) {
            if (cands[j].cnt > cands[i].cnt) {
                SeamCand tmp = cands[i]; cands[i] = cands[j]; cands[j] = tmp;
            }
        }
    }
    int shardDeg[NUM_SHARDS];
    memset(shardDeg, 0, sizeof(shardDeg));
    g_numFilaments = 0;
    for (int pass = 0; pass < 2 && g_numFilaments < NUM_FILAMENTS; pass++) {
        for (int i = 0; i < ncands && g_numFilaments < NUM_FILAMENTS; i++) {
            int a = cands[i].a, b = cands[i].b;
            if (pass == 0 && (shardDeg[a] >= 2 || shardDeg[b] >= 2)) continue;
            int dup = 0;
            for (int k = 0; k < g_numFilaments; k++) {
                if (g_filA[k] == a && g_filB[k] == b) { dup = 1; break; }
            }
            if (dup) continue;
            g_filA[g_numFilaments] = a;
            g_filB[g_numFilaments] = b;
            g_filPt[g_numFilaments] = cands[i].pt;
            shardDeg[a]++;
            shardDeg[b]++;
            g_numFilaments++;
        }
    }

    /* Sculpted explosion vectors, tumble axes & height ranks per shard */
    for (int i = 0; i < NUM_SHARDS; i++) {
        v3 c = g_com[i];
        float radial = sqrtf(c.x * c.x + c.z * c.z);
        v3 radDir = radial > 0.05f
            ? v3_make(c.x / radial, 0.0f, c.z / radial)
            : v3_make(0.0f, 1.0f, 0.0f);
        float hNorm = clampf(c.y / 0.85f, 0.0f, 1.0f);
        g_hRank[i] = hNorm;

        if (i == 0) {
            /* Kodai foot stays essentially seated on pedestal */
            g_expDir[i] = v3_make(0.01f, 0.025f, -0.01f);
            g_rotAxis[i] = v3_norm(v3_make(0.6f, 0.2f, 0.8f));
            g_rotAng[i] = 0.05f;
        } else {
            float tierAmp = 0.38f + 0.78f * powf(hNorm, 0.85f) + (frand01() - 0.5f) * 0.18f;
            float lift = 0.12f + 0.56f * hNorm + (frand01() - 0.3f) * 0.12f;
            /* Dispersed golden-angle + random 3D tumble axes so adjacent rim shards never align edge-on */
            float ga = (float)i * 2.3999632f;
            v3 tang = v3_make(-radDir.z, 0.0f, radDir.x);
            float swirl = (frand01() - 0.5f) * 0.30f;
            g_expDir[i] = v3_add(v3_mul(radDir, tierAmp),
                                 v3_add(v3_make(0.0f, lift, 0.0f), v3_mul(tang, swirl)));
            g_rotAxis[i] = v3_norm(v3_make(cosf(ga) * 0.7f + (frand01() - 0.5f) * 0.6f,
                                           sinf(ga * 1.3f) * 0.5f + (frand01() - 0.5f) * 0.5f,
                                           sinf(ga) * 0.7f + (frand01() - 0.5f) * 0.6f));
            float mag = 0.40f + (0.45f + 0.75f * frand01()) * hNorm;
            g_rotAng[i] = mag * ((i & 1) ? 1.0f : -1.0f);
        }
    }
}

void kintsugi_scene_eval(int frame, int width, int height, SceneUBO *ubo) {
    memset(ubo, 0, sizeof(*ubo));
    float t = (float)frame / (float)KINTSUGI_FPS;
    float aspect = (float)width / (float)height;

    /* Strict pure black on frames 0 and 4319 */
    float masterFade = 1.0f;
    if (frame <= 0 || frame >= KINTSUGI_FRAMES - 1) {
        masterFade = 0.0f;
    } else if (t < 2.2f) {
        masterFade = smoothstepf(0.02f, 2.2f, t);
    } else if (t > 69.2f) {
        masterFade = 1.0f - smoothstepf(69.2f, 71.90f, t);
    }

    /* Bowl turntable rotation: smooth slow turn in Act I, holds across shatter/reassemble, resumes in Act IV */
    float bowlYaw = 0.0f;
    if (t < 16.0f) {
        bowlYaw = 0.16f * t - 0.04f * smoothstepf(12.0f, 16.0f, t);
    } else if (t < 55.5f) {
        float baseYaw = 0.16f * 16.0f - 0.04f;
        bowlYaw = baseYaw + 0.03f * smoothstepf(16.0f, 55.5f, t);
    } else {
        float baseYaw = 0.16f * 16.0f - 0.04f + 0.03f;
        bowlYaw = baseYaw + 0.13f * (t - 55.5f);
    }
    vec4_t qBowl = quat_axis_angle(v3_make(0.0f, 1.0f, 0.0f), bowlYaw);

    /* Act II ultra-slow-motion expansion + Act III cascading reassembly */
    float uExp = clampf((t - 16.0f) / 20.5f, 0.0f, 1.0f);
    float globalExp = 0.0f;
    if (t > 16.0f) {
        /* Fast burst at t=16..17.2s, decelerating into ultra-slow-motion drift */
        float normDen = powf(1.0f / 1.08f, 0.52f);
        globalExp = powf(uExp / (uExp + 0.08f), 0.52f) / normDen;
        /* Soften initial 3 frames so shatter isn't harsh 1-frame pop */
        globalExp *= smoothstepf(16.00f, 16.12f, t);
    }

    int anyExploded = (globalExp > 1e-5f && t < 55.2f) ? 1 : 0;

    /* Copy neighbor array */
    for (int i = 0; i < NUM_SHARDS; i++) {
        for (int b = 0; b < 3; b++) {
            ubo->uShardNbrs[i * 3 + b].x = g_nbrs[i][b * 4 + 0];
            ubo->uShardNbrs[i * 3 + b].y = g_nbrs[i][b * 4 + 1];
            ubo->uShardNbrs[i * 3 + b].z = g_nbrs[i][b * 4 + 2];
            ubo->uShardNbrs[i * 3 + b].w = g_nbrs[i][b * 4 + 3];
        }
    }

    v3 worldFilPosA[NUM_SHARDS], worldFilPosB[NUM_SHARDS];
    (void)worldFilPosA; (void)worldFilPosB;

    v3 shardWorldCom[NUM_SHARDS];
    vec4_t shardWorldQuat[NUM_SHARDS];

    for (int i = 0; i < NUM_SHARDS; i++) {
        float h = g_hRank[i];
        /* Bottom-to-top cascading reassembly in Act III */
        float tStart = 37.2f + 4.4f * h;
        float tEnd = 46.8f + 7.6f * h;
        float sReasm = smootherstepf(tStart, tEnd, t);
        float E = globalExp * (1.0f - sReasm);

        /* Subtle helical draw-in path during Act III reassembly */
        float spiral = 0.14f * sinf((float)M_PI * sReasm) * (1.0f - 0.7f * (i == 0 ? 1.0f : 0.0f));
        v3 com = g_com[i];
        v3 tang = v3_norm(v3_make(-com.z, 0.0f, com.x + 1e-4f));
        /* Gentle suspended slow-motion breathing float in Act II */
        float floatBob = 0.025f * sinf(t * 0.45f + (float)i * 1.3f) * E;
        v3 localOff = v3_add(v3_mul(g_expDir[i], E),
                             v3_add(v3_mul(tang, spiral), v3_make(0.0f, floatBob, 0.0f)));
        v3 restWorld = quat_rot(qBowl, com);
        v3 offWorld = quat_rot(qBowl, localOff);
        v3 posWorld = v3_add(restWorld, offWorld);

        vec4_t qExp = quat_axis_angle(g_rotAxis[i], g_rotAng[i] * E);
        vec4_t qWorld = quat_mul(qBowl, qExp);

        /* Per-shard gold vein wetting & subtle molten fusion glow (kept sculptural, never clipped white) */
        float veinProg = smoothstepf(35.8f + (1.0f - h) * 1.5f, 41.0f + h * 3.0f, t);
        float seatPulse = smoothstepf(tStart + 1.5f, tEnd - 0.5f, t) * expf(-maxf(0.0f, t - tEnd) * 0.65f);
        if (t < tStart) seatPulse = 0.0f;
        float wakeGlow = 0.28f * smoothstepf(35.8f, 38.5f, t) * (1.0f - smoothstepf(48.0f, 55.5f, t));
        float hot = clampf(wakeGlow + 0.62f * seatPulse, 0.0f, 0.85f);
        if (t >= 56.0f) hot *= expf(-(t - 56.0f) * 1.4f);

        shardWorldCom[i] = posWorld;
        shardWorldQuat[i] = qWorld;

        ubo->uShardPos[i] = (vec4_t){posWorld.x, posWorld.y, posWorld.z, g_boundR[i]};
        ubo->uShardQuat[i] = qWorld;
        ubo->uShardSeed[i] = (vec4_t){g_seed[i].x, g_seed[i].y, g_seed[i].z, veinProg};
        ubo->uShardCom[i] = (vec4_t){com.x, com.y, com.z, hot};
    }

    /* Molten gold filaments bridging mating shard edges in Act III */
    for (int k = 0; k < g_numFilaments; k++) {
        int a = g_filA[k], b = g_filB[k];
        v3 relA = v3_sub(g_filPt[k], g_com[a]);
        v3 relB = v3_sub(g_filPt[k], g_com[b]);
        v3 pA = v3_add(shardWorldCom[a], quat_rot(shardWorldQuat[a], relA));
        v3 pB = v3_add(shardWorldCom[b], quat_rot(shardWorldQuat[b], relB));
        float gap = v3_len(v3_sub(pA, pB));

        /* Filament appears as Act III wakes up (t=36..54s), vanishes smoothly once gap closes */
        float timeAlpha = smoothstepf(35.8f, 38.6f, t) * (1.0f - smoothstepf(52.5f, 54.8f, t));
        float gapAlpha = smoothstepf(0.012f, 0.065f, gap);
        float alpha = timeAlpha * gapAlpha;
        float sag = 0.08f * minf(gap, 1.0f) * (1.0f - 0.5f * smoothstepf(42.0f, 52.0f, t));

        ubo->uFilA[k] = (vec4_t){pA.x, pA.y, pA.z, alpha};
        ubo->uFilB[k] = (vec4_t){pB.x, pB.y, pB.z, sag};
    }

    /* Camera choreography across the 4 acts */
    float camAngle = 0.48f;
    float camDist = 2.65f;
    float camY = 0.88f;
    float targetY = 0.42f;
    float fovDeg = 38.0f;

    if (t < 16.0f) {
        /* Act I: Meditative slow push-in + subtle elevation glide */
        float u = smootherstepf(0.0f, 16.0f, t);
        camAngle = 0.45f + 0.35f * u;
        camDist = lerpf(2.85f, 2.22f, u);
        camY = lerpf(0.76f, 0.96f, u);
        targetY = lerpf(0.38f, 0.44f, u);
        fovDeg = lerpf(38.0f, 34.0f, u);
    } else if (t < 36.0f) {
        /* Act II: Dramatic pull-back & sweeping chiaroscuro orbit around suspended shard cloud */
        float u = smootherstepf(16.0f, 36.0f, t);
        float burstZoom = smoothstepf(16.0f, 18.2f, t);
        camAngle = 0.80f + 1.05f * u;
        camDist = lerpf(2.22f, 4.25f, burstZoom) + 0.20f * sinf(u * (float)M_PI);
        camY = lerpf(0.96f, 1.42f, u);
        targetY = lerpf(0.44f, 0.62f, smoothstepf(16.0f, 24.0f, t));
        fovDeg = lerpf(34.0f, 41.5f, burstZoom);
    } else if (t < 56.0f) {
        /* Act III: Slow orbiting push-in as liquid gold weaves shards back onto pedestal */
        float u = smootherstepf(36.0f, 56.0f, t);
        float zoomU = smootherstepf(38.5f, 56.0f, t);
        camAngle = 1.85f + 1.10f * u;
        camDist = lerpf(4.25f, 2.38f, zoomU);
        camY = lerpf(1.42f, 0.92f, u);
        targetY = lerpf(0.62f, 0.36f, u);
        fovDeg = lerpf(41.5f, 34.5f, zoomU);
    } else {
        /* Act IV: Intimate macro orbit around mended golden chawan */
        float u = smootherstepf(56.0f, 72.0f, t);
        camAngle = 2.95f + 0.85f * u;
        camDist = lerpf(2.38f, 2.16f, u);
        camY = lerpf(0.92f, 0.84f, u);
        targetY = lerpf(0.36f, 0.32f, u);
        fovDeg = lerpf(34.5f, 31.5f, u);
    }

    /* Micro camera tremor right on the shatter impact at t=16.0..16.5s */
    float shakeEnv = (t >= 16.0f && t < 16.65f) ? expf(-(t - 16.0f) * 9.0f) : 0.0f;
    v3 shake = v3_make(
        0.018f * shakeEnv * sinf(t * 78.0f),
        0.022f * shakeEnv * cosf(t * 94.0f),
        0.012f * shakeEnv * sinf(t * 62.0f)
    );

    v3 eye = v3_add(v3_make(camDist * cosf(camAngle), camY, camDist * sinf(camAngle)), shake);
    v3 target = v3_make(0.0f, targetY, 0.0f);
    v3 fwd = v3_norm(v3_sub(target, eye));
    v3 right = v3_norm(v3_cross(fwd, v3_make(0.0f, 1.0f, 0.0f)));
    v3 up = v3_cross(right, fwd);
    float tanHalfFov = tanf(fovDeg * (float)M_PI / 360.0f);

    /* FX channels */
    float impactFlash = (t >= 16.0f && t < 16.30f) ? expf(-(t - 16.0f) * 16.0f) : 0.0f;
    float hairline = smoothstepf(12.8f, 15.95f, t) * (1.0f - smoothstepf(16.0f, 16.3f, t));
    float dustAmt = smoothstepf(16.0f, 17.5f, t) * (1.0f - smoothstepf(52.0f, 56.8f, t));
    float goldMelt = smoothstepf(35.5f, 40.0f, t) * (1.0f - smoothstepf(53.5f, 58.0f, t));
    float titleAlpha = smoothstepf(59.8f, 62.0f, t) * (1.0f - smoothstepf(67.2f, 69.5f, t));

    ubo->uTime = (vec4_t){t, (float)frame, globalExp, goldMelt};
    ubo->uCamPos = (vec4_t){eye.x, eye.y, eye.z, tanHalfFov};
    ubo->uCamFwd = (vec4_t){fwd.x, fwd.y, fwd.z, aspect};
    ubo->uCamRight = (vec4_t){right.x, right.y, right.z, masterFade};
    ubo->uCamUp = (vec4_t){up.x, up.y, up.z, titleAlpha};
    ubo->uFX = (vec4_t){impactFlash, hairline, dustAmt, (float)anyExploded};
}

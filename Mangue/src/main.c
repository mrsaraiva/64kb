#include "gl_api.h"
#include "audio.h"
#include "shaders.h"

#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

static void *gl_fn[FN_COUNT];

static const char gl_names[] =
    "glCreateShader\0"
    "glShaderSource\0"
    "glCompileShader\0"
    "glGetShaderiv\0"
    "glGetShaderInfoLog\0"
    "glCreateProgram\0"
    "glAttachShader\0"
    "glLinkProgram\0"
    "glGetProgramiv\0"
    "glGetProgramInfoLog\0"
    "glDeleteShader\0"
    "glUseProgram\0"
    "glGetUniformLocation\0"
    "glUniform1i\0"
    "glUniform1f\0"
    "glUniform2f\0"
    "glGenVertexArrays\0"
    "glBindVertexArray\0"
    "glGenFramebuffers\0"
    "glBindFramebuffer\0"
    "glFramebufferTexture2D\0"
    "glCheckFramebufferStatus\0"
    "glActiveTexture\0";

/* Missing glUniform3f in gl_api.h? Let's load via glUniform3f or add it cleanly */
typedef void (*PFN_glUniform3f)(GLint location, GLfloat v0, GLfloat v1, GLfloat v2);
static PFN_glUniform3f p_glUniform3f;

#define GL_CALL(idx, type) ((type)gl_fn[idx])

static void load_gl_procs(int use_sdl) {
    const char *p = gl_names;
    for (int i = 0; i < FN_COUNT; ++i) {
        gl_fn[i] = use_sdl ? SDL_GL_GetProcAddress(p) : (void *)eglGetProcAddress(p);
        p += strlen(p) + 1;
    }
    p_glUniform3f = (PFN_glUniform3f)(use_sdl ? SDL_GL_GetProcAddress("glUniform3f")
                                              : (void *)eglGetProcAddress("glUniform3f"));
}

static GLuint compile_shader2(GLenum type, const char *s1, const char *s2) {
    const char *srcs[2] = { s1, s2 };
    GLuint s = GL_CALL(FN_glCreateShader, PFN_glCreateShader)(type);
    GL_CALL(FN_glShaderSource, PFN_glShaderSource)(s, s2 ? 2 : 1, srcs, NULL);
    GL_CALL(FN_glCompileShader, PFN_glCompileShader)(s);
    GLint ok = 0;
    GL_CALL(FN_glGetShaderiv, PFN_glGetShaderiv)(s, GL_COMPILE_STATUS, &ok);
    if (!ok) {
        char log[1024];
        GL_CALL(FN_glGetShaderInfoLog, PFN_glGetShaderInfoLog)(s, sizeof(log), NULL, log);
        fprintf(stderr, "Shader error:\n%s\n", log);
        exit(1);
    }
    return s;
}

static GLuint link_program(const char *vs_src, const char *fs1, const char *fs2) {
    GLuint vs = compile_shader2(GL_VERTEX_SHADER, vs_src, NULL);
    GLuint fs = compile_shader2(GL_FRAGMENT_SHADER, fs1, fs2);
    GLuint prog = GL_CALL(FN_glCreateProgram, PFN_glCreateProgram)();
    GL_CALL(FN_glAttachShader, PFN_glAttachShader)(prog, vs);
    GL_CALL(FN_glAttachShader, PFN_glAttachShader)(prog, fs);
    GL_CALL(FN_glLinkProgram, PFN_glLinkProgram)(prog);
    GLint ok = 0;
    GL_CALL(FN_glGetProgramiv, PFN_glGetProgramiv)(prog, GL_LINK_STATUS, &ok);
    if (!ok) {
        char log[1024];
        GL_CALL(FN_glGetProgramInfoLog, PFN_glGetProgramInfoLog)(prog, sizeof(log), NULL, log);
        fprintf(stderr, "Link error:\n%s\n", log);
        exit(1);
    }
    GL_CALL(FN_glDeleteShader, PFN_glDeleteShader)(vs);
    GL_CALL(FN_glDeleteShader, PFN_glDeleteShader)(fs);
    return prog;
}

typedef struct {
    GLuint fbo;
    GLuint tex;
    int w, h;
} RenderTarget;

static RenderTarget make_target(int w, int h, GLint internal_fmt, GLenum type, GLint filter) {
    RenderTarget rt = {0, 0, w, h};
    glGenTextures(1, &rt.tex);
    glBindTexture(GL_TEXTURE_2D, rt.tex);
    glTexImage2D(GL_TEXTURE_2D, 0, internal_fmt, w, h, 0, GL_RGBA, type, NULL);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MIN_FILTER, filter);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MAG_FILTER, filter);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_S, GL_CLAMP_TO_EDGE);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_T, GL_CLAMP_TO_EDGE);
    GL_CALL(FN_glGenFramebuffers, PFN_glGenFramebuffers)(1, &rt.fbo);
    GL_CALL(FN_glBindFramebuffer, PFN_glBindFramebuffer)(GL_FRAMEBUFFER, rt.fbo);
    GL_CALL(FN_glFramebufferTexture2D, PFN_glFramebufferTexture2D)(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, rt.tex, 0);
    if (GL_CALL(FN_glCheckFramebufferStatus, PFN_glCheckFramebufferStatus)(GL_FRAMEBUFFER) != GL_FRAMEBUFFER_COMPLETE) {
        fprintf(stderr, "Incomplete FBO %dx%d\n", w, h);
        exit(1);
    }
    return rt;
}

/* --- 4-Act Scene Choreography Keyframes --- */
typedef struct {
    float t;
    float cam[3];
    float tgt[3];
    float focal;
    float waterY;
    float sunElev;
    float sunAzim;
    float focusDist;
    float cocScale;
} Keyframe;

static const Keyframe KEYS[] = {
    /* Act I: Low Tide & Aerial Roots (0..18s) - open sunlit channel, no heron photobomb */
    {  0.0f, {-0.84f, 0.23f, -4.35f}, {-0.45f, 0.16f, -1.50f}, 1.65f, -0.17f,  7.5f, 0.14f, 2.2f, 0.000f },
    { 10.5f, {-0.72f, 0.25f, -3.72f}, {-0.42f, 0.17f, -1.55f}, 1.68f, -0.14f,  6.0f, 0.12f, 2.0f, 0.001f },
    /* Act II: Rising Brackish Tide (18..36s) */
    { 18.0f, {-0.52f, 0.34f, -2.95f}, {-0.12f, 0.36f,  0.20f}, 1.75f, -0.04f,  4.4f, 0.10f, 2.6f, 0.002f },
    { 27.0f, {-0.38f, 0.50f, -1.65f}, { 0.02f, 0.50f,  2.20f}, 1.85f,  0.16f,  2.4f, 0.08f, 3.5f, 0.003f },
    /* Act III: The White Heron (36..56s) - turn smoothly toward right cove reveal */
    { 36.0f, {-0.18f, 0.54f,  0.25f}, { 1.12f, 0.60f,  3.35f}, 2.40f,  0.28f,  0.2f, 0.08f, 3.3f, 0.008f },
    { 46.0f, {-0.05f, 0.53f,  0.78f}, { 1.14f, 0.58f,  3.35f}, 2.65f,  0.31f, -1.3f, 0.07f, 2.85f, 0.010f },
    { 53.5f, { 0.02f, 0.58f,  1.25f}, { 1.05f, 0.60f,  4.10f}, 2.25f,  0.33f, -2.4f, 0.06f, 3.2f, 0.006f },
    /* Act IV: Blue Hour & Title (56..72s) - glide smoothly past cove into open channel */
    { 57.5f, { 0.05f, 0.68f,  3.60f}, { 0.45f, 0.60f, 12.00f}, 1.80f,  0.35f, -3.5f, 0.05f, 5.5f, 0.002f },
    { 64.0f, { 0.24f, 0.78f,  5.15f}, { 0.48f, 0.58f, 16.50f}, 1.65f,  0.37f, -4.3f, 0.04f, 7.0f, 0.000f },
    { 72.0f, { 0.42f, 0.88f,  6.20f}, { 0.45f, 0.56f, 18.00f}, 1.62f,  0.38f, -4.9f, 0.04f, 7.5f, 0.000f },
};

static float hermite_eval(float p0, float p1, float p2, float p3, float t0, float t1, float t2, float t3, float u) {
    float dt = t2 - t1;
    float m1 = ((p2 - p0) / (t2 - t0)) * dt;
    float m2 = ((p3 - p1) / (t3 - t1)) * dt;
    float u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * p1 + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2 + (u3 - u2) * m2;
}

static void eval_scene_state(float t, Keyframe *out) {
    const int n = (int)(sizeof(KEYS) / sizeof(KEYS[0]));
    int i = 0;
    while (i + 1 < n && t > KEYS[i + 1].t) i++;
    if (i >= n - 1) i = n - 2;
    int i0 = i > 0 ? i - 1 : 0;
    int i1 = i;
    int i2 = i + 1;
    int i3 = (i + 2 < n) ? i + 2 : n - 1;

    float t1 = KEYS[i1].t, t2 = KEYS[i2].t;
    float t0 = (i0 == i1) ? (t1 - (t2 - t1)) : KEYS[i0].t;
    float t3 = (i3 == i2) ? (t2 + (t2 - t1)) : KEYS[i3].t;
    float u = (t - t1) / (t2 - t1);
    if (u < 0.0f) u = 0.0f;
    if (u > 1.0f) u = 1.0f;

    const float *a = &KEYS[i0].focal;
    const float *b = &KEYS[i1].focal;
    const float *c = &KEYS[i2].focal;
    const float *d = &KEYS[i3].focal;
    /* Interpolate all 12 floats from cam[0]..cocScale cleanly */
    const float *pa = KEYS[i0].cam, *pb = KEYS[i1].cam, *pc = KEYS[i2].cam, *pd = KEYS[i3].cam;
    float *po = out->cam;
    (void)a; (void)b; (void)c; (void)d;
    for (int k = 0; k < 12; ++k) {
        po[k] = hermite_eval(pa[k], pb[k], pc[k], pd[k], t0, t1, t2, t3, u);
    }
    out->t = t;
}

typedef struct {
    GLuint vao;
    GLuint pScene, pVol, pBlur, pPost;
    RenderTarget fScene, fVolA, fVolB, fBloomA, fBloomB, fOut;
    int w, h;
    int headless;
} Pipeline;

static void bind_tex(GLuint prog, const char *name, int unit, GLuint tex) {
    GL_CALL(FN_glActiveTexture, PFN_glActiveTexture)(GL_TEXTURE0 + unit);
    glBindTexture(GL_TEXTURE_2D, tex);
    GLint loc = GL_CALL(FN_glGetUniformLocation, PFN_glGetUniformLocation)(prog, name);
    if (loc >= 0) GL_CALL(FN_glUniform1i, PFN_glUniform1i)(loc, unit);
}

static void u1f(GLuint p, const char *n, float v) {
    GLint l = GL_CALL(FN_glGetUniformLocation, PFN_glGetUniformLocation)(p, n);
    if (l >= 0) GL_CALL(FN_glUniform1f, PFN_glUniform1f)(l, v);
}
static void u1i(GLuint p, const char *n, int v) {
    GLint l = GL_CALL(FN_glGetUniformLocation, PFN_glGetUniformLocation)(p, n);
    if (l >= 0) GL_CALL(FN_glUniform1i, PFN_glUniform1i)(l, v);
}
static void u2f(GLuint p, const char *n, float x, float y) {
    GLint l = GL_CALL(FN_glGetUniformLocation, PFN_glGetUniformLocation)(p, n);
    if (l >= 0) GL_CALL(FN_glUniform2f, PFN_glUniform2f)(l, x, y);
}
static void u3f(GLuint p, const char *n, float x, float y, float z) {
    GLint l = GL_CALL(FN_glGetUniformLocation, PFN_glGetUniformLocation)(p, n);
    if (l >= 0) p_glUniform3f(l, x, y, z);
}

static void init_pipeline(Pipeline *pl, int w, int h, int headless) {
    pl->w = w;
    pl->h = h;
    pl->headless = headless;
    GL_CALL(FN_glGenVertexArrays, PFN_glGenVertexArrays)(1, &pl->vao);
    GL_CALL(FN_glBindVertexArray, PFN_glBindVertexArray)(pl->vao);

    char *sh = (char *)malloc(SH_RAW_SIZE);
    size_t ip = 0, op = 0;
    while (op < SH_RAW_SIZE) {
        uint8_t fl = sh_blob[ip++];
        for (int b = 0; b < 8 && op < SH_RAW_SIZE; ++b) {
            if (fl & (1u << b)) {
                uint16_t tk = (uint16_t)sh_blob[ip] | ((uint16_t)sh_blob[ip + 1] << 8);
                ip += 2;
                int len = (tk & 15) + 3;
                int dist = (tk >> 4) + 1;
                for (int k = 0; k < len; ++k) sh[op + k] = sh[op - dist + k];
                op += (size_t)len;
            } else {
                sh[op++] = (char)sh_blob[ip++];
            }
        }
    }

    const char *s_common = sh + OFF_common_glsl;
    const char *s_quad   = sh + OFF_quad_vert;
    pl->pScene = link_program(s_quad, s_common, sh + OFF_scene_frag);
    pl->pVol   = link_program(s_quad, s_common, sh + OFF_volumetric_frag);
    pl->pBlur  = link_program(s_quad, sh + OFF_blur_frag, NULL);
    pl->pPost  = link_program(s_quad, sh + OFF_post_frag, NULL);
    free(sh);

    pl->fScene  = make_target(w, h, GL_RGBA16F, GL_FLOAT, GL_LINEAR);
    pl->fVolA   = make_target(w / 2, h / 2, GL_RGBA16F, GL_FLOAT, GL_LINEAR);
    pl->fVolB   = make_target(w / 2, h / 2, GL_RGBA16F, GL_FLOAT, GL_LINEAR);
    pl->fBloomA = make_target(w / 4, h / 4, GL_RGBA16F, GL_FLOAT, GL_LINEAR);
    pl->fBloomB = make_target(w / 4, h / 4, GL_RGBA16F, GL_FLOAT, GL_LINEAR);
    if (headless) {
        pl->fOut = make_target(w, h, GL_RGBA8, GL_UNSIGNED_BYTE, GL_NEAREST);
    }
}

static void render_frame(Pipeline *pl, int frame) {
    float t = (float)frame / 60.0f;
    Keyframe kf;
    eval_scene_state(t, &kf);

    float elevRad = kf.sunElev * (float)(M_PI / 180.0);
    float sx = sinf(kf.sunAzim) * cosf(elevRad);
    float sy = sinf(elevRad);
    float sz = cosf(kf.sunAzim) * cosf(elevRad);

    GL_CALL(FN_glBindVertexArray, PFN_glBindVertexArray)(pl->vao);

    /* 1. Scene Pass */
    GL_CALL(FN_glBindFramebuffer, PFN_glBindFramebuffer)(GL_FRAMEBUFFER, pl->fScene.fbo);
    glViewport(0, 0, pl->w, pl->h);
    GL_CALL(FN_glUseProgram, PFN_glUseProgram)(pl->pScene);
    u2f(pl->pScene, "uRes", (float)pl->w, (float)pl->h);
    u1f(pl->pScene, "uTime", t);
    u1i(pl->pScene, "uFrame", frame);
    u3f(pl->pScene, "uCamPos", kf.cam[0], kf.cam[1], kf.cam[2]);
    u3f(pl->pScene, "uCamTarget", kf.tgt[0], kf.tgt[1], kf.tgt[2]);
    u1f(pl->pScene, "uFocal", kf.focal);
    u1f(pl->pScene, "uWaterY", kf.waterY);
    u3f(pl->pScene, "uSunDir", sx, sy, sz);
    u1f(pl->pScene, "uSunElev", kf.sunElev);
    u1f(pl->pScene, "uFocusDist", kf.focusDist);
    u1f(pl->pScene, "uCocScale", kf.cocScale);
    glDrawArrays(GL_TRIANGLES, 0, 3);

    /* 2. Half-res Volumetric Mist & God-rays */
    GL_CALL(FN_glBindFramebuffer, PFN_glBindFramebuffer)(GL_FRAMEBUFFER, pl->fVolA.fbo);
    glViewport(0, 0, pl->w / 2, pl->h / 2);
    GL_CALL(FN_glUseProgram, PFN_glUseProgram)(pl->pVol);
    bind_tex(pl->pVol, "uSceneTex", 0, pl->fScene.tex);
    u2f(pl->pVol, "uRes", (float)pl->w, (float)pl->h);
    u1f(pl->pVol, "uTime", t);
    u1i(pl->pVol, "uFrame", frame);
    u3f(pl->pVol, "uCamPos", kf.cam[0], kf.cam[1], kf.cam[2]);
    u3f(pl->pVol, "uCamTarget", kf.tgt[0], kf.tgt[1], kf.tgt[2]);
    u1f(pl->pVol, "uFocal", kf.focal);
    u1f(pl->pVol, "uWaterY", kf.waterY);
    u3f(pl->pVol, "uSunDir", sx, sy, sz);
    u1f(pl->pVol, "uSunElev", kf.sunElev);
    glDrawArrays(GL_TRIANGLES, 0, 3);

    /* 3. Blur Volumetric Buffer (H then V) */
    GL_CALL(FN_glUseProgram, PFN_glUseProgram)(pl->pBlur);
    u1i(pl->pBlur, "uExtract", 0);
    GL_CALL(FN_glBindFramebuffer, PFN_glBindFramebuffer)(GL_FRAMEBUFFER, pl->fVolB.fbo);
    bind_tex(pl->pBlur, "uTex", 0, pl->fVolA.tex);
    u2f(pl->pBlur, "uDir", 2.0f / (float)pl->w, 0.0f);
    glDrawArrays(GL_TRIANGLES, 0, 3);

    GL_CALL(FN_glBindFramebuffer, PFN_glBindFramebuffer)(GL_FRAMEBUFFER, pl->fVolA.fbo);
    bind_tex(pl->pBlur, "uTex", 0, pl->fVolB.tex);
    u2f(pl->pBlur, "uDir", 0.0f, 2.0f / (float)pl->h);
    glDrawArrays(GL_TRIANGLES, 0, 3);

    /* 4. Bloom Extract + Separable Blur (quarter-res) */
    glViewport(0, 0, pl->w / 4, pl->h / 4);
    GL_CALL(FN_glBindFramebuffer, PFN_glBindFramebuffer)(GL_FRAMEBUFFER, pl->fBloomA.fbo);
    bind_tex(pl->pBlur, "uTex", 0, pl->fScene.tex);
    u1i(pl->pBlur, "uExtract", 1);
    u2f(pl->pBlur, "uDir", 1.0f / (float)pl->w, 1.0f / (float)pl->h);
    glDrawArrays(GL_TRIANGLES, 0, 3);

    u1i(pl->pBlur, "uExtract", 0);
    GL_CALL(FN_glBindFramebuffer, PFN_glBindFramebuffer)(GL_FRAMEBUFFER, pl->fBloomB.fbo);
    bind_tex(pl->pBlur, "uTex", 0, pl->fBloomA.tex);
    u2f(pl->pBlur, "uDir", 4.0f / (float)pl->w, 0.0f);
    glDrawArrays(GL_TRIANGLES, 0, 3);

    GL_CALL(FN_glBindFramebuffer, PFN_glBindFramebuffer)(GL_FRAMEBUFFER, pl->fBloomA.fbo);
    bind_tex(pl->pBlur, "uTex", 0, pl->fBloomB.tex);
    u2f(pl->pBlur, "uDir", 0.0f, 4.0f / (float)pl->h);
    glDrawArrays(GL_TRIANGLES, 0, 3);

    /* 5. Post-process Composite */
    GL_CALL(FN_glBindFramebuffer, PFN_glBindFramebuffer)(GL_FRAMEBUFFER, pl->headless ? pl->fOut.fbo : 0);
    glViewport(0, 0, pl->w, pl->h);
    GL_CALL(FN_glUseProgram, PFN_glUseProgram)(pl->pPost);
    bind_tex(pl->pPost, "uSceneTex", 0, pl->fScene.tex);
    bind_tex(pl->pPost, "uVolTex",   1, pl->fVolA.tex);
    bind_tex(pl->pPost, "uBloomTex", 2, pl->fBloomA.tex);
    u2f(pl->pPost, "uRes", (float)pl->w, (float)pl->h);
    u1f(pl->pPost, "uTime", t);
    u1i(pl->pPost, "uFrame", frame);
    u1f(pl->pPost, "uFocusDist", kf.focusDist);
    u1f(pl->pPost, "uCocScale", kf.cocScale);
    glDrawArrays(GL_TRIANGLES, 0, 3);
}

static int parse_frame(const char *s, int *out) {
    if (!s || !*s) return 0;
    long v = 0;
    for (const char *p = s; *p; ++p) {
        if (*p < '0' || *p > '9') return 0;
        v = v * 10 + (*p - '0');
        if (v > 4319) return 0;
    }
    *out = (int)v;
    return 1;
}

static int run_audio_stdout(int include_ambience) {
    AudioState *st = audio_create(include_ambience);
    if (!st) return 1;
    float buf[4096 * 2];
    int rem = AUDIO_TOTAL_FRAMES;
    while (rem > 0) {
        int chunk = rem > 4096 ? 4096 : rem;
        audio_render_block(st, buf, chunk);
        if (fwrite(buf, sizeof(float) * 2, (size_t)chunk, stdout) != (size_t)chunk) {
            audio_destroy(st);
            return 1;
        }
        rem -= chunk;
    }
    audio_destroy(st);
    fflush(stdout);
    return 0;
}

static int run_headless(int start_frame, int end_frame, int w, int h) {
    PFNEGLGETPLATFORMDISPLAYEXT getPlat = (PFNEGLGETPLATFORMDISPLAYEXT)eglGetProcAddress("eglGetPlatformDisplayEXT");
    EGLDisplay dpy = EGL_NO_DISPLAY;
    if (getPlat) dpy = getPlat(EGL_PLATFORM_SURFACELESS_MESA, EGL_DEFAULT_DISPLAY, NULL);
    if (dpy == EGL_NO_DISPLAY) dpy = eglGetDisplay(EGL_DEFAULT_DISPLAY);
    if (dpy == EGL_NO_DISPLAY || !eglInitialize(dpy, NULL, NULL)) {
        fprintf(stderr, "EGL init failed\n");
        return 1;
    }
    eglBindAPI(EGL_OPENGL_API);
    EGLint cfgAttr[] = {
        EGL_SURFACE_TYPE, EGL_PBUFFER_BIT,
        EGL_RENDERABLE_TYPE, EGL_OPENGL_BIT,
        EGL_RED_SIZE, 8, EGL_GREEN_SIZE, 8, EGL_BLUE_SIZE, 8, EGL_ALPHA_SIZE, 8,
        EGL_NONE
    };
    EGLConfig cfg;
    EGLint ncfg = 0;
    if (!eglChooseConfig(dpy, cfgAttr, &cfg, 1, &ncfg) || ncfg == 0) {
        EGLint cfgFallback[] = { EGL_RENDERABLE_TYPE, EGL_OPENGL_BIT, EGL_NONE };
        if (!eglChooseConfig(dpy, cfgFallback, &cfg, 1, &ncfg) || ncfg == 0) return 1;
    }
    EGLint ctxAttr[] = {
        EGL_CONTEXT_MAJOR_VERSION, 4,
        EGL_CONTEXT_MINOR_VERSION, 5,
        EGL_CONTEXT_OPENGL_PROFILE_MASK, EGL_CONTEXT_OPENGL_CORE_PROFILE_BIT,
        EGL_NONE
    };
    EGLContext ctx = eglCreateContext(dpy, cfg, EGL_NO_CONTEXT, ctxAttr);
    if (!ctx) {
        fprintf(stderr, "EGL context failed\n");
        return 1;
    }
    EGLSurface surf = EGL_NO_SURFACE;
    if (!eglMakeCurrent(dpy, EGL_NO_SURFACE, EGL_NO_SURFACE, ctx)) {
        EGLint pb[] = { EGL_WIDTH, 1, EGL_HEIGHT, 1, EGL_NONE };
        surf = eglCreatePbufferSurface(dpy, cfg, pb);
        if (!eglMakeCurrent(dpy, surf, surf, ctx)) return 1;
    }

    load_gl_procs(0);
    Pipeline pl;
    init_pipeline(&pl, w, h, 1);

    size_t stride = (size_t)w * 4;
    size_t frameBytes = stride * (size_t)h;
    uint8_t *raw = (uint8_t *)malloc(frameBytes);
    uint8_t *flipped = (uint8_t *)malloc(frameBytes);
    if (!raw || !flipped) return 1;

    glPixelStorei(GL_PACK_ALIGNMENT, 1);
    for (int f = start_frame; f <= end_frame; ++f) {
        render_frame(&pl, f);
        glFinish();
        glReadPixels(0, 0, w, h, GL_RGBA, GL_UNSIGNED_BYTE, raw);
        for (int y = 0; y < h; ++y) {
            memcpy(flipped + (size_t)y * stride, raw + (size_t)(h - 1 - y) * stride, stride);
        }
        if (fwrite(flipped, 1, frameBytes, stdout) != frameBytes) {
            free(raw);
            free(flipped);
            return 1;
        }
    }
    fflush(stdout);
    free(raw);
    free(flipped);
    eglMakeCurrent(dpy, EGL_NO_SURFACE, EGL_NO_SURFACE, EGL_NO_CONTEXT);
    if (surf != EGL_NO_SURFACE) eglDestroySurface(dpy, surf);
    eglDestroyContext(dpy, ctx);
    eglTerminate(dpy);
    return 0;
}

static int run_live(void) {
    int has_audio = 1;
    if (SDL_Init(SDL_INIT_VIDEO | SDL_INIT_AUDIO) != 0) {
        has_audio = 0;
        if (SDL_Init(SDL_INIT_VIDEO) != 0) {
            fprintf(stderr, "SDL_Init failed\n");
            return 1;
        }
    }
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_MAJOR_VERSION, 4);
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_MINOR_VERSION, 5);
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_PROFILE_MASK, SDL_GL_CONTEXT_PROFILE_CORE);
    SDL_GL_SetAttribute(SDL_GL_DOUBLEBUFFER, 1);

    SDL_Window *win = SDL_CreateWindow("MANGUE", SDL_WINDOWPOS_CENTERED, SDL_WINDOWPOS_CENTERED,
                                       1280, 720, SDL_WINDOW_OPENGL | SDL_WINDOW_SHOWN);
    if (!win) {
        SDL_Quit();
        return 1;
    }
    SDL_GLContext ctx = SDL_GL_CreateContext(win);
    if (!ctx) {
        SDL_DestroyWindow(win);
        SDL_Quit();
        return 1;
    }
    SDL_GL_SetSwapInterval(1);
    load_gl_procs(1);

    Pipeline pl;
    init_pipeline(&pl, 1280, 720, 0);

    SDL_AudioDeviceID adev = 0;
    AudioState *ast = NULL;
    if (has_audio) {
        SDL_AudioSpec want = {0}, got = {0};
        want.freq = AUDIO_SR;
        want.format = AUDIO_F32LSB;
        want.channels = 2;
        want.samples = 1024;
        adev = SDL_OpenAudioDevice(NULL, 0, &want, &got, 0);
        if (adev != 0) {
            ast = audio_create(1);
            if (ast) SDL_PauseAudioDevice(adev, 0);
        }
    }

    uint32_t t0 = SDL_GetTicks();
    int running = 1;
    int audio_frames_queued = 0;
    float abuf[2048 * 2];

    while (running) {
        SDL_Event ev;
        while (SDL_PollEvent(&ev)) {
            if (ev.type == SDL_QUIT) running = 0;
            if (ev.type == SDL_KEYDOWN && (ev.key.keysym.sym == SDLK_ESCAPE || ev.key.keysym.sym == SDLK_q)) {
                running = 0;
            }
        }
        if (adev && ast && audio_frames_queued < AUDIO_TOTAL_FRAMES) {
            while (SDL_GetQueuedAudioSize(adev) < (Uint32)(AUDIO_SR * 2 * sizeof(float) / 4)) {
                int rem = AUDIO_TOTAL_FRAMES - audio_frames_queued;
                if (rem <= 0) break;
                int n = rem > 2048 ? 2048 : rem;
                audio_render_block(ast, abuf, n);
                SDL_QueueAudio(adev, abuf, (Uint32)(n * 2 * sizeof(float)));
                audio_frames_queued += n;
            }
        }
        uint32_t elapsed = SDL_GetTicks() - t0;
        int frame = (int)((elapsed * 60u) / 1000u);
        if (frame >= 4320) break;
        render_frame(&pl, frame);
        SDL_GL_SwapWindow(win);
    }

    if (adev) SDL_CloseAudioDevice(adev);
    if (ast) audio_destroy(ast);
    SDL_GL_DeleteContext(ctx);
    SDL_DestroyWindow(win);
    SDL_Quit();
    return 0;
}

int main(int argc, char **argv) {
    if (argc == 1) return run_live();

    if (strcmp(argv[1], "audio") == 0) {
        if (argc != 2) { fprintf(stderr, "usage: %s audio\n", argv[0]); return 1; }
        return run_audio_stdout(1);
    }
    if (strcmp(argv[1], "music") == 0) {
        if (argc != 2) { fprintf(stderr, "usage: %s music\n", argv[0]); return 1; }
        return run_audio_stdout(0);
    }

    int w = 1280, h = 720;
    if (argc >= 3) {
        if (argc > 3 || strcmp(argv[2], "4k") != 0) {
            fprintf(stderr, "usage: %s [<frame>|video [4k]|audio|music]\n", argv[0]);
            return 1;
        }
        w = 3840;
        h = 2160;
    }

    if (strcmp(argv[1], "video") == 0) {
        return run_headless(0, 4319, w, h);
    }

    int frame = 0;
    if (!parse_frame(argv[1], &frame)) {
        fprintf(stderr, "invalid frame '%s' (expected 0..4319)\n", argv[1]);
        return 1;
    }
    return run_headless(frame, frame, w, h);
}

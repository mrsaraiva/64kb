#define _GNU_SOURCE
#include <EGL/egl.h>
#include <EGL/eglext.h>
#include <GL/glcorearb.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <errno.h>

#include "audio.h"
#include "shaders.h"

#define DEMO_W 1280
#define DEMO_H 720
#define UHD_W 3840
#define UHD_H 2160
#define FPS 60
#define TOTAL_FRAMES (GW_DURATION_SEC * FPS) /* 4320 */
#define CAUSTIC_RES 1024
#define PHOTON_DIM 256

/* Minimal SDL2 ABI declarations (linked against libSDL2-2.0.so.0) */
#define SDL_INIT_VIDEO 0x00000020u
#define SDL_INIT_AUDIO 0x00000010u
#define SDL_WINDOWPOS_CENTERED 0x2FFF0000u
#define SDL_WINDOW_OPENGL 0x00000002u
#define SDL_GL_DOUBLEBUFFER 5
#define SDL_GL_CONTEXT_MAJOR_VERSION 17
#define SDL_GL_CONTEXT_MINOR_VERSION 18
#define SDL_GL_CONTEXT_PROFILE_MASK 21
#define SDL_GL_CONTEXT_PROFILE_CORE 0x0001
#define AUDIO_F32LSB 0x8120
#define SDL_QUIT_EV 0x100u
#define SDL_KEYDOWN_EV 0x300u
#define SDLK_ESCAPE_KEY 27

typedef struct {
    int freq;
    uint16_t format;
    uint8_t channels;
    uint8_t silence;
    uint16_t samples;
    uint16_t padding;
    uint32_t size;
    void (*callback)(void *, uint8_t *, int);
    void *userdata;
} SDL_AudioSpec;

typedef union {
    uint32_t type;
    uint8_t raw[56];
} SDL_Event;

extern int SDL_Init(uint32_t flags);
extern void SDL_Quit(void);
extern int SDL_GL_SetAttribute(int attr, int value);
extern void *SDL_CreateWindow(const char *title, int x, int y, int w, int h, uint32_t flags);
extern void SDL_DestroyWindow(void *win);
extern void *SDL_GL_CreateContext(void *win);
extern void SDL_GL_DeleteContext(void *ctx);
extern int SDL_GL_SetSwapInterval(int interval);
extern void SDL_GL_SwapWindow(void *win);
extern void *SDL_GL_GetProcAddress(const char *proc);
extern uint32_t SDL_OpenAudioDevice(const char *dev, int iscap, const SDL_AudioSpec *desired, SDL_AudioSpec *obtained, int allowed);
extern void SDL_CloseAudioDevice(uint32_t dev);
extern void SDL_PauseAudioDevice(uint32_t dev, int pause_on);
extern int SDL_QueueAudio(uint32_t dev, const void *data, uint32_t len);
extern int SDL_PollEvent(SDL_Event *ev);
extern uint32_t SDL_GetTicks(void);
extern void SDL_Delay(uint32_t ms);

/* GL 1.1 core symbols from libGL.so.1 */
extern void glGenTextures(GLsizei n, GLuint *textures);
extern void glBindTexture(GLenum target, GLuint texture);
extern void glTexParameteri(GLenum target, GLenum pname, GLint param);
extern void glViewport(GLint x, GLint y, GLsizei width, GLsizei height);
extern void glDrawArrays(GLenum mode, GLint first, GLsizei count);
extern void glReadPixels(GLint x, GLint y, GLsizei width, GLsizei height, GLenum format, GLenum type, void *pixels);
extern void glPixelStorei(GLenum pname, GLint param);
extern void glFinish(void);
extern void glEnable(GLenum cap);
extern void glDisable(GLenum cap);
extern void glBlendFunc(GLenum sfactor, GLenum dfactor);
extern void glClearColor(GLfloat r, GLfloat g, GLfloat b, GLfloat a);
extern void glClear(GLbitfield mask);

/* Compact GL 4.5 function pointer table */
static void *gl_fn[27];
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
    "glTexStorage2D\0"
    "glTexStorage3D\0"
    "glDrawArraysInstanced\0"
    "glBindImageTexture\0"
    "glDispatchCompute\0"
    "glMemoryBarrier\0"
    "glActiveTexture\0"
    "glGetProgramInfoLog\0";

#define p_glCreateShader       ((PFNGLCREATESHADERPROC)gl_fn[0])
#define p_glShaderSource       ((PFNGLSHADERSOURCEPROC)gl_fn[1])
#define p_glCompileShader      ((PFNGLCOMPILESHADERPROC)gl_fn[2])
#define p_glGetShaderiv        ((PFNGLGETSHADERIVPROC)gl_fn[3])
#define p_glGetShaderInfoLog   ((PFNGLGETSHADERINFOLOGPROC)gl_fn[4])
#define p_glCreateProgram      ((PFNGLCREATEPROGRAMPROC)gl_fn[5])
#define p_glAttachShader       ((PFNGLATTACHSHADERPROC)gl_fn[6])
#define p_glLinkProgram        ((PFNGLLINKPROGRAMPROC)gl_fn[7])
#define p_glGetProgramiv       ((PFNGLGETPROGRAMIVPROC)gl_fn[8])
#define p_glUseProgram         ((PFNGLUSEPROGRAMPROC)gl_fn[9])
#define p_glGetUniformLocation ((PFNGLGETUNIFORMLOCATIONPROC)gl_fn[10])
#define p_glUniform1i          ((PFNGLUNIFORM1IPROC)gl_fn[11])
#define p_glUniform1f          ((PFNGLUNIFORM1FPROC)gl_fn[12])
#define p_glUniform2f          ((PFNGLUNIFORM2FPROC)gl_fn[13])
#define p_glGenVertexArrays    ((PFNGLGENVERTEXARRAYSPROC)gl_fn[14])
#define p_glBindVertexArray    ((PFNGLBINDVERTEXARRAYPROC)gl_fn[15])
#define p_glGenFramebuffers    ((PFNGLGENFRAMEBUFFERSPROC)gl_fn[16])
#define p_glBindFramebuffer    ((PFNGLBINDFRAMEBUFFERPROC)gl_fn[17])
#define p_glFramebufferTexture2D ((PFNGLFRAMEBUFFERTEXTURE2DPROC)gl_fn[18])
#define p_glTexStorage2D       ((PFNGLTEXSTORAGE2DPROC)gl_fn[19])
#define p_glTexStorage3D       ((PFNGLTEXSTORAGE3DPROC)gl_fn[20])
#define p_glDrawArraysInstanced ((PFNGLDRAWARRAYSINSTANCEDPROC)gl_fn[21])
#define p_glBindImageTexture   ((PFNGLBINDIMAGETEXTUREPROC)gl_fn[22])
#define p_glDispatchCompute    ((PFNGLDISPATCHCOMPUTEPROC)gl_fn[23])
#define p_glMemoryBarrier      ((PFNGLMEMORYBARRIERPROC)gl_fn[24])
#define p_glActiveTexture      ((PFNGLACTIVETEXTUREPROC)gl_fn[25])
#define p_glGetProgramInfoLog  ((PFNGLGETPROGRAMINFOLOGPROC)gl_fn[26])

static void load_gl_procs(int use_sdl) {
    const char *p = gl_names;
    for (int i = 0; i < 27; i++) {
        gl_fn[i] = use_sdl ? SDL_GL_GetProcAddress(p) : (void *)eglGetProcAddress(p);
        p += strlen(p) + 1;
    }
}

static uint8_t sh_unpacked[SH_UNPACKED_LEN];
static const char *sh_chunks[SH_NUM_CHUNKS];

static void unpack_shaders(void) {
    int i = 0, o = 0;
    while (i < SH_PACKED_LEN) {
        uint8_t b = SH_PACKED[i++];
        if (b < 0x80) {
            sh_unpacked[o++] = b;
        } else {
            int len = ((b >> 3) & 0x0F) + 3;
            int dist = ((b & 0x07) << 8) | SH_PACKED[i++];
            for (int k = 0; k < len; k++) {
                sh_unpacked[o + k] = sh_unpacked[o - dist - 1 + k];
            }
            o += len;
        }
    }
    int p = 0;
    for (int c = 0; c < SH_NUM_CHUNKS; c++) {
        sh_chunks[c] = (const char *)(sh_unpacked + p);
        while (sh_unpacked[p] != 0) p++;
        p++;
    }
}

static GLuint compile_shader(GLenum type, int idx) {
    static const char hdr[] = "#version 450 core\n";
    const char *body = sh_chunks[idx];
    const char *srcs[3];
    int count;
    if (body[0] == '1') {
        srcs[0] = hdr;
        srcs[1] = sh_chunks[SH_IDX_COMMON];
        srcs[2] = body + 1;
        count = 3;
    } else {
        srcs[0] = hdr;
        srcs[1] = body + 1;
        count = 2;
    }
    GLuint sh = p_glCreateShader(type);
    p_glShaderSource(sh, count, srcs, NULL);
    p_glCompileShader(sh);
    GLint ok = 0;
    p_glGetShaderiv(sh, GL_COMPILE_STATUS, &ok);
    if (!ok) {
        char log[1024];
        p_glGetShaderInfoLog(sh, sizeof(log), NULL, log);
        fprintf(stderr, "Shader error (%u idx=%d): %s\n", type, idx, log);
        exit(2);
    }
    return sh;
}

static GLuint link_program(GLuint a, GLuint b) {
    GLuint prog = p_glCreateProgram();
    p_glAttachShader(prog, a);
    if (b) p_glAttachShader(prog, b);
    p_glLinkProgram(prog);
    GLint ok = 0;
    p_glGetProgramiv(prog, GL_LINK_STATUS, &ok);
    if (!ok) {
        char log[1024];
        p_glGetProgramInfoLog(prog, sizeof(log), NULL, log);
        fprintf(stderr, "Link error: %s\n", log);
        exit(2);
    }
    return prog;
}

static void create_fbo_tex(int w, int h, GLenum fmt, GLuint *tex, GLuint *fbo) {
    glGenTextures(1, tex);
    glBindTexture(GL_TEXTURE_2D, *tex);
    p_glTexStorage2D(GL_TEXTURE_2D, 1, fmt, w, h);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MIN_FILTER, GL_LINEAR);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MAG_FILTER, GL_LINEAR);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_S, GL_CLAMP_TO_EDGE);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_T, GL_CLAMP_TO_EDGE);
    p_glGenFramebuffers(1, fbo);
    p_glBindFramebuffer(GL_FRAMEBUFFER, *fbo);
    p_glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, *tex, 0);
}

static int write_all(int fd, const void *buf, size_t len) {
    const uint8_t *p = (const uint8_t *)buf;
    while (len > 0) {
        ssize_t n = write(fd, p, len);
        if (n < 0) {
            if (errno == EINTR) continue;
            return -1;
        }
        p += n;
        len -= (size_t)n;
    }
    return 0;
}

static int parse_frame_arg(const char *s, int *out_frame) {
    if (!s || !*s) return -1;
    long v = 0;
    for (const char *c = s; *c; c++) {
        if (*c < '0' || *c > '9') return -1;
        v = v * 10 + (*c - '0');
        if (v >= TOTAL_FRAMES) return -1;
    }
    *out_frame = (int)v;
    return 0;
}

typedef struct {
    GLuint progCaustics, progSplat, progResolve, progScene, progBloom, progPost;
    GLuint vao;
    GLuint photonGridTex;
    GLuint causticRawTex, causticRawFbo;
    GLuint causticTex, causticFbo;
    GLuint sceneTex, sceneFbo;
    GLuint bloomTexA, bloomFboA;
    GLuint bloomTexB, bloomFboB;
    GLuint outTex, outFbo;
    GLint locCausTime, locSplatTime;
    GLint locSceneTime, locSceneRes;
    GLint locBloomMode, locBloomTexel;
    GLint locPostTime, locPostFrame, locPostFlipY, locPostRes;
    int width, height;
} GfxPipeline;

static void init_pipeline(GfxPipeline *g, int w, int h, int headless) {
    memset(g, 0, sizeof(*g));
    g->width = w;
    g->height = h;
    unpack_shaders();

    GLuint qv = compile_shader(GL_VERTEX_SHADER, SH_IDX_QUAD_VERT);
    GLuint cc = compile_shader(GL_COMPUTE_SHADER, SH_IDX_CAUSTICS_COMP);
    GLuint sv = compile_shader(GL_VERTEX_SHADER, SH_IDX_CAUSTICS_SPLAT_VERT);
    GLuint sf_splat = compile_shader(GL_FRAGMENT_SHADER, SH_IDX_CAUSTICS_SPLAT_FRAG);
    GLuint rf = compile_shader(GL_FRAGMENT_SHADER, SH_IDX_CAUSTICS_RESOLVE_FRAG);
    GLuint sf = compile_shader(GL_FRAGMENT_SHADER, SH_IDX_SCENE_FRAG);
    GLuint bf = compile_shader(GL_FRAGMENT_SHADER, SH_IDX_BLOOM_FRAG);
    GLuint pf = compile_shader(GL_FRAGMENT_SHADER, SH_IDX_POST_FRAG);

    g->progCaustics = link_program(cc, 0);
    g->progSplat    = link_program(sv, sf_splat);
    g->progResolve  = link_program(qv, rf);
    g->progScene    = link_program(qv, sf);
    g->progBloom    = link_program(qv, bf);
    g->progPost     = link_program(qv, pf);

    g->locCausTime   = p_glGetUniformLocation(g->progCaustics, "uTime");
    g->locSplatTime  = p_glGetUniformLocation(g->progSplat, "uTime");
    g->locSceneTime  = p_glGetUniformLocation(g->progScene, "uTime");
    g->locSceneRes   = p_glGetUniformLocation(g->progScene, "uResolution");
    g->locBloomMode  = p_glGetUniformLocation(g->progBloom, "uMode");
    g->locBloomTexel = p_glGetUniformLocation(g->progBloom, "uTexelSize");
    g->locPostTime   = p_glGetUniformLocation(g->progPost, "uTime");
    g->locPostFrame  = p_glGetUniformLocation(g->progPost, "uFrame");
    g->locPostFlipY  = p_glGetUniformLocation(g->progPost, "uFlipY");
    g->locPostRes    = p_glGetUniformLocation(g->progPost, "uResolution");

    p_glGenVertexArrays(1, &g->vao);
    p_glBindVertexArray(g->vao);

    glGenTextures(1, &g->photonGridTex);
    glBindTexture(GL_TEXTURE_2D_ARRAY, g->photonGridTex);
    p_glTexStorage3D(GL_TEXTURE_2D_ARRAY, 1, GL_RGBA32F, PHOTON_DIM, PHOTON_DIM, 6);
    glTexParameteri(GL_TEXTURE_2D_ARRAY, GL_TEXTURE_MIN_FILTER, GL_NEAREST);
    glTexParameteri(GL_TEXTURE_2D_ARRAY, GL_TEXTURE_MAG_FILTER, GL_NEAREST);

    create_fbo_tex(CAUSTIC_RES, CAUSTIC_RES, GL_RGBA16F, &g->causticRawTex, &g->causticRawFbo);
    create_fbo_tex(CAUSTIC_RES, CAUSTIC_RES, GL_RGBA16F, &g->causticTex, &g->causticFbo);
    create_fbo_tex(w, h, GL_RGBA16F, &g->sceneTex, &g->sceneFbo);
    create_fbo_tex(w / 2, h / 2, GL_RGBA16F, &g->bloomTexA, &g->bloomFboA);
    create_fbo_tex(w / 2, h / 2, GL_RGBA16F, &g->bloomTexB, &g->bloomFboB);
    if (headless) {
        create_fbo_tex(w, h, GL_RGBA8, &g->outTex, &g->outFbo);
    }
    glPixelStorei(GL_PACK_ALIGNMENT, 1);
}

static void render_frame(GfxPipeline *g, int frame, int headless) {
    float t = (float)frame / (float)FPS;
    int bw = g->width / 2;
    int bh = g->height / 2;

    if (frame > 0 && frame < TOTAL_FRAMES - 1) {
        /* 1. Trace 256x256x6 coherent spectral photon rays */
        p_glUseProgram(g->progCaustics);
        p_glUniform1f(g->locCausTime, t);
        p_glBindImageTexture(0, g->photonGridTex, 0, GL_TRUE, 0, GL_WRITE_ONLY, GL_RGBA32F);
        p_glDispatchCompute(PHOTON_DIM / 16, PHOTON_DIM / 16, 6);
        p_glMemoryBarrier(GL_SHADER_IMAGE_ACCESS_BARRIER_BIT | GL_TEXTURE_FETCH_BARRIER_BIT);

        /* 2. Additive Jacobian mesh splat into 1024x1024 RGBA16F caustic buffer */
        p_glBindFramebuffer(GL_FRAMEBUFFER, g->causticRawFbo);
        glViewport(0, 0, CAUSTIC_RES, CAUSTIC_RES);
        glClearColor(0.0f, 0.0f, 0.0f, 0.0f);
        glClear(GL_COLOR_BUFFER_BIT);
        glEnable(GL_BLEND);
        glBlendFunc(GL_ONE, GL_ONE);
        p_glUseProgram(g->progSplat);
        p_glUniform1f(g->locSplatTime, t);
        p_glActiveTexture(GL_TEXTURE0);
        glBindTexture(GL_TEXTURE_2D_ARRAY, g->photonGridTex);
        p_glDrawArraysInstanced(GL_TRIANGLES, 0, 255 * 255 * 6, 6);
        glDisable(GL_BLEND);

        /* 3. Gentle 5-tap resolve for antialiasing caustic edges */
        p_glBindFramebuffer(GL_FRAMEBUFFER, g->causticFbo);
        glViewport(0, 0, CAUSTIC_RES, CAUSTIC_RES);
        p_glUseProgram(g->progResolve);
        p_glActiveTexture(GL_TEXTURE0);
        glBindTexture(GL_TEXTURE_2D, g->causticRawTex);
        glDrawArrays(GL_TRIANGLES, 0, 3);

        /* 3. Render HDR workshop scene + 5-wavelength glass optics */
        p_glBindFramebuffer(GL_FRAMEBUFFER, g->sceneFbo);
        glViewport(0, 0, g->width, g->height);
        p_glUseProgram(g->progScene);
        p_glUniform1f(g->locSceneTime, t);
        p_glUniform2f(g->locSceneRes, (float)g->width, (float)g->height);
        p_glActiveTexture(GL_TEXTURE0);
        glBindTexture(GL_TEXTURE_2D, g->causticTex);
        glDrawArrays(GL_TRIANGLES, 0, 3);

        /* 4. Dual-pass HDR Gaussian bloom */
        p_glUseProgram(g->progBloom);
        glViewport(0, 0, bw, bh);

        p_glBindFramebuffer(GL_FRAMEBUFFER, g->bloomFboA);
        p_glUniform1i(g->locBloomMode, 0);
        p_glUniform2f(g->locBloomTexel, 1.0f / (float)g->width, 1.0f / (float)g->height);
        p_glActiveTexture(GL_TEXTURE0);
        glBindTexture(GL_TEXTURE_2D, g->sceneTex);
        glDrawArrays(GL_TRIANGLES, 0, 3);

        for (int pass = 0; pass < 2; pass++) {
            p_glBindFramebuffer(GL_FRAMEBUFFER, g->bloomFboB);
            p_glUniform1i(g->locBloomMode, 1);
            p_glUniform2f(g->locBloomTexel, 1.0f / (float)bw, 1.0f / (float)bh);
            glBindTexture(GL_TEXTURE_2D, g->bloomTexA);
            glDrawArrays(GL_TRIANGLES, 0, 3);

            p_glBindFramebuffer(GL_FRAMEBUFFER, g->bloomFboA);
            p_glUniform1i(g->locBloomMode, 2);
            glBindTexture(GL_TEXTURE_2D, g->bloomTexB);
            glDrawArrays(GL_TRIANGLES, 0, 3);
        }
    }

    /* 5. Post-process: Bokeh DOF, bloom, ACES filmic, SDF title, fade, pure black guard */
    p_glBindFramebuffer(GL_FRAMEBUFFER, headless ? g->outFbo : 0);
    glViewport(0, 0, g->width, g->height);
    p_glUseProgram(g->progPost);
    p_glUniform1f(g->locPostTime, t);
    p_glUniform1i(g->locPostFrame, frame);
    p_glUniform1i(g->locPostFlipY, headless);
    p_glUniform2f(g->locPostRes, (float)g->width, (float)g->height);
    p_glActiveTexture(GL_TEXTURE0);
    glBindTexture(GL_TEXTURE_2D, g->sceneTex);
    p_glActiveTexture(GL_TEXTURE1);
    glBindTexture(GL_TEXTURE_2D, g->bloomTexA);
    glDrawArrays(GL_TRIANGLES, 0, 3);
}

static int run_headless(int single_frame, int is_video, int is_4k) {
    int w = is_4k ? UHD_W : DEMO_W;
    int h = is_4k ? UHD_H : DEMO_H;

    EGLDisplay dpy = eglGetPlatformDisplay(EGL_PLATFORM_SURFACELESS_MESA, EGL_DEFAULT_DISPLAY, NULL);
    if (dpy == EGL_NO_DISPLAY || !eglInitialize(dpy, NULL, NULL)) {
        dpy = eglGetDisplay(EGL_DEFAULT_DISPLAY);
        if (dpy == EGL_NO_DISPLAY || !eglInitialize(dpy, NULL, NULL)) {
            fprintf(stderr, "EGL initialization failed\n");
            return 1;
        }
    }
    eglBindAPI(EGL_OPENGL_API);

    static const EGLint ctx_attr[] = {
        EGL_CONTEXT_MAJOR_VERSION, 4,
        EGL_CONTEXT_MINOR_VERSION, 5,
        EGL_CONTEXT_OPENGL_PROFILE_MASK, EGL_CONTEXT_OPENGL_CORE_PROFILE_BIT,
        EGL_NONE
    };
    EGLSurface surf = EGL_NO_SURFACE;
    EGLContext ctx = eglCreateContext(dpy, NULL, EGL_NO_CONTEXT, ctx_attr);
    if (ctx == EGL_NO_CONTEXT) {
        static const EGLint cfg_attr[] = {
            EGL_SURFACE_TYPE, EGL_PBUFFER_BIT,
            EGL_RENDERABLE_TYPE, EGL_OPENGL_BIT,
            EGL_RED_SIZE, 8, EGL_GREEN_SIZE, 8, EGL_BLUE_SIZE, 8, EGL_ALPHA_SIZE, 8,
            EGL_NONE
        };
        static const EGLint pb_attr[] = { EGL_WIDTH, 1, EGL_HEIGHT, 1, EGL_NONE };
        EGLConfig cfg;
        EGLint ncfg = 0;
        if (!eglChooseConfig(dpy, cfg_attr, &cfg, 1, &ncfg) || ncfg == 0) {
            fprintf(stderr, "EGL config selection failed\n");
            return 1;
        }
        surf = eglCreatePbufferSurface(dpy, cfg, pb_attr);
        ctx = eglCreateContext(dpy, cfg, EGL_NO_CONTEXT, ctx_attr);
    }
    if (ctx == EGL_NO_CONTEXT || !eglMakeCurrent(dpy, surf, surf, ctx)) {
        fprintf(stderr, "EGL context creation failed\n");
        return 1;
    }

    load_gl_procs(0);
    GfxPipeline gfx;
    init_pipeline(&gfx, w, h, 1);

    size_t frame_bytes = (size_t)w * (size_t)h * 4;
    uint8_t *pixels = (uint8_t *)malloc(frame_bytes);
    if (!pixels) return 1;

    int fStart = is_video ? 0 : single_frame;
    int fEnd   = is_video ? TOTAL_FRAMES : single_frame + 1;
    for (int f = fStart; f < fEnd; f++) {
        render_frame(&gfx, f, 1);
        glFinish();
        glReadPixels(0, 0, w, h, GL_RGBA, GL_UNSIGNED_BYTE, pixels);
        if (write_all(STDOUT_FILENO, pixels, frame_bytes) != 0) {
            free(pixels);
            return 1;
        }
    }

    free(pixels);
    eglMakeCurrent(dpy, EGL_NO_SURFACE, EGL_NO_SURFACE, EGL_NO_CONTEXT);
    if (surf != EGL_NO_SURFACE) eglDestroySurface(dpy, surf);
    eglDestroyContext(dpy, ctx);
    eglTerminate(dpy);
    return 0;
}

static int run_live(void) {
    float *audio_buf = (float *)malloc((size_t)GW_TOTAL_SAMPLES * sizeof(float));
    if (!audio_buf) return 1;
    gw_synth_audio(audio_buf, 1);

    if (SDL_Init(SDL_INIT_VIDEO | SDL_INIT_AUDIO) != 0) {
        free(audio_buf);
        fprintf(stderr, "SDL_Init failed\n");
        return 1;
    }
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_MAJOR_VERSION, 4);
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_MINOR_VERSION, 5);
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_PROFILE_MASK, SDL_GL_CONTEXT_PROFILE_CORE);
    SDL_GL_SetAttribute(SDL_GL_DOUBLEBUFFER, 1);

    void *win = SDL_CreateWindow("GLASSWORKS", SDL_WINDOWPOS_CENTERED, SDL_WINDOWPOS_CENTERED,
                                 DEMO_W, DEMO_H, SDL_WINDOW_OPENGL);
    if (!win) {
        SDL_Quit();
        free(audio_buf);
        return 1;
    }
    void *glctx = SDL_GL_CreateContext(win);
    if (!glctx) {
        SDL_DestroyWindow(win);
        SDL_Quit();
        free(audio_buf);
        return 1;
    }
    SDL_GL_SetSwapInterval(1);

    load_gl_procs(1);
    GfxPipeline gfx;
    init_pipeline(&gfx, DEMO_W, DEMO_H, 0);

    SDL_AudioSpec want;
    memset(&want, 0, sizeof(want));
    want.freq = GW_SAMPLE_RATE;
    want.format = AUDIO_F32LSB;
    want.channels = 2;
    want.samples = 2048;
    uint32_t adev = SDL_OpenAudioDevice(NULL, 0, &want, NULL, 0);
    if (adev != 0) {
        SDL_QueueAudio(adev, audio_buf, (uint32_t)(GW_TOTAL_SAMPLES * sizeof(float)));
        SDL_PauseAudioDevice(adev, 0);
    }

    uint32_t t0 = SDL_GetTicks();
    int running = 1;
    while (running) {
        SDL_Event ev;
        while (SDL_PollEvent(&ev)) {
            if (ev.type == SDL_QUIT_EV) running = 0;
            if (ev.type == SDL_KEYDOWN_EV && *(int32_t *)(ev.raw + 20) == SDLK_ESCAPE_KEY) running = 0;
        }
        uint32_t now = SDL_GetTicks();
        int frame = (int)(((uint64_t)(now - t0) * FPS) / 1000u);
        if (frame >= TOTAL_FRAMES) break;
        render_frame(&gfx, frame, 0);
        SDL_GL_SwapWindow(win);
        SDL_Delay(1);
    }

    if (adev != 0) SDL_CloseAudioDevice(adev);
    SDL_GL_DeleteContext(glctx);
    SDL_DestroyWindow(win);
    SDL_Quit();
    free(audio_buf);
    return 0;
}

int main(int argc, char **argv) {
    if (argc == 1) {
        return run_live();
    }
    if (argc == 2) {
        if (strcmp(argv[1], "audio") == 0 || strcmp(argv[1], "music") == 0) {
            int amb = (argv[1][0] == 'a');
            float *buf = (float *)malloc((size_t)GW_TOTAL_SAMPLES * sizeof(float));
            if (!buf) return 1;
            gw_synth_audio(buf, amb);
            int rc = write_all(STDOUT_FILENO, buf, (size_t)GW_TOTAL_SAMPLES * sizeof(float));
            free(buf);
            return rc == 0 ? 0 : 1;
        }
        if (strcmp(argv[1], "video") == 0) {
            return run_headless(0, 1, 0);
        }
        int frame = 0;
        if (parse_frame_arg(argv[1], &frame) == 0) {
            return run_headless(frame, 0, 0);
        }
    } else if (argc == 3 && strcmp(argv[2], "4k") == 0) {
        if (strcmp(argv[1], "video") == 0) {
            return run_headless(0, 1, 1);
        }
        int frame = 0;
        if (parse_frame_arg(argv[1], &frame) == 0) {
            return run_headless(frame, 0, 1);
        }
    }
    fprintf(stderr, "Usage: %s [<frame> [4k] | video [4k] | audio | music]\n", argv[0]);
    return 1;
}

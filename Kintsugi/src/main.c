#include "kintsugi.h"
#include "shaders.h"

#include <EGL/egl.h>
#include <EGL/eglext.h>
#include <GL/gl.h>
#include <GL/glext.h>

#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* Minimal SDL2 ABI declarations (avoiding dependency on -dev headers) */
#define SDL_INIT_AUDIO 0x00000010u
#define SDL_INIT_VIDEO 0x00000020u
#define SDL_WINDOWPOS_CENTERED 0x2FFF0000u
#define SDL_WINDOW_OPENGL 0x00000002u
#define SDL_WINDOW_SHOWN 0x00000004u
#define SDL_GL_DOUBLEBUFFER 5
#define SDL_GL_CONTEXT_MAJOR_VERSION 17
#define SDL_GL_CONTEXT_MINOR_VERSION 18
#define SDL_GL_CONTEXT_PROFILE_MASK 21
#define SDL_GL_CONTEXT_PROFILE_CORE 1
#define SDL_QUIT 0x100u
#define SDL_KEYDOWN 0x300u
#define SDLK_ESCAPE 27
#define AUDIO_F32LSB 0x8120u

typedef struct {
    int freq;
    uint16_t format;
    uint8_t channels;
    uint8_t silence;
    uint16_t samples;
    uint16_t padding;
    uint32_t size;
    void (*callback)(void *userdata, uint8_t *stream, int len);
    void *userdata;
} SDL_AudioSpec;

typedef union {
    uint32_t type;
    struct {
        uint32_t type, timestamp, windowID;
        uint8_t state, repeat, padding2, padding3;
        int32_t scancode, sym;
        uint16_t mod;
    } key;
    uint8_t padding[56];
} SDL_Event;

extern int SDL_Init(uint32_t flags);
extern void SDL_Quit(void);
extern int SDL_GL_SetAttribute(int attr, int value);
extern void *SDL_CreateWindow(const char *title, int x, int y, int w, int h, uint32_t flags);
extern void SDL_DestroyWindow(void *win);
extern void *SDL_GL_CreateContext(void *win);
extern void SDL_GL_DeleteContext(void *ctx);
extern void SDL_GL_SwapWindow(void *win);
extern int SDL_GL_SetSwapInterval(int interval);
extern void *SDL_GL_GetProcAddress(const char *proc);
extern int SDL_PollEvent(SDL_Event *event);
extern uint32_t SDL_OpenAudioDevice(const char *dev, int iscap, const SDL_AudioSpec *desired,
                                    SDL_AudioSpec *obtained, int allowed_changes);
extern void SDL_PauseAudioDevice(uint32_t dev, int pause_on);
extern void SDL_CloseAudioDevice(uint32_t dev);
extern uint32_t SDL_GetTicks(void);
extern void SDL_Delay(uint32_t ms);

/* Dynamic GL 4.5 functions loaded once from active EGL/SDL context */
static PFNGLCREATESHADERPROC p_glCreateShader;
static PFNGLSHADERSOURCEPROC p_glShaderSource;
static PFNGLCOMPILESHADERPROC p_glCompileShader;
static PFNGLGETSHADERIVPROC p_glGetShaderiv;
static PFNGLGETSHADERINFOLOGPROC p_glGetShaderInfoLog;
static PFNGLCREATEPROGRAMPROC p_glCreateProgram;
static PFNGLATTACHSHADERPROC p_glAttachShader;
static PFNGLLINKPROGRAMPROC p_glLinkProgram;
static PFNGLGETPROGRAMIVPROC p_glGetProgramiv;
static PFNGLGETPROGRAMINFOLOGPROC p_glGetProgramInfoLog;
static PFNGLUSEPROGRAMPROC p_glUseProgram;
static PFNGLGENVERTEXARRAYSPROC p_glGenVertexArrays;
static PFNGLBINDVERTEXARRAYPROC p_glBindVertexArray;
static PFNGLGENBUFFERSPROC p_glGenBuffers;
static PFNGLBINDBUFFERPROC p_glBindBuffer;
static PFNGLBUFFERDATAPROC p_glBufferData;
static PFNGLBUFFERSUBDATAPROC p_glBufferSubData;
static PFNGLBINDBUFFERBASEPROC p_glBindBufferBase;
static PFNGLGENFRAMEBUFFERSPROC p_glGenFramebuffers;
static PFNGLBINDFRAMEBUFFERPROC p_glBindFramebuffer;
static PFNGLFRAMEBUFFERTEXTURE2DPROC p_glFramebufferTexture2D;
static PFNGLDRAWBUFFERSPROC p_glDrawBuffers;
static PFNGLACTIVETEXTUREPROC p_glActiveTexture;
static PFNGLDRAWARRAYSINSTANCEDPROC p_glDrawArraysInstanced;
static PFNGLUNIFORM1IPROC p_glUniform1i;

static void load_gl_procs(void *(*loader)(const char *)) {
    static const char names[] =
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
        "glUseProgram\0"
        "glGenVertexArrays\0"
        "glBindVertexArray\0"
        "glGenBuffers\0"
        "glBindBuffer\0"
        "glBufferData\0"
        "glBufferSubData\0"
        "glBindBufferBase\0"
        "glGenFramebuffers\0"
        "glBindFramebuffer\0"
        "glFramebufferTexture2D\0"
        "glDrawBuffers\0"
        "glActiveTexture\0"
        "glDrawArraysInstanced\0"
        "glUniform1i\0";
    void **targets[] = {
        (void **)&p_glCreateShader, (void **)&p_glShaderSource,
        (void **)&p_glCompileShader, (void **)&p_glGetShaderiv,
        (void **)&p_glGetShaderInfoLog, (void **)&p_glCreateProgram,
        (void **)&p_glAttachShader, (void **)&p_glLinkProgram,
        (void **)&p_glGetProgramiv, (void **)&p_glGetProgramInfoLog,
        (void **)&p_glUseProgram, (void **)&p_glGenVertexArrays,
        (void **)&p_glBindVertexArray, (void **)&p_glGenBuffers,
        (void **)&p_glBindBuffer, (void **)&p_glBufferData,
        (void **)&p_glBufferSubData, (void **)&p_glBindBufferBase,
        (void **)&p_glGenFramebuffers, (void **)&p_glBindFramebuffer,
        (void **)&p_glFramebufferTexture2D, (void **)&p_glDrawBuffers,
        (void **)&p_glActiveTexture, (void **)&p_glDrawArraysInstanced,
        (void **)&p_glUniform1i
    };
    const char *p = names;
    for (size_t i = 0; i < sizeof(targets) / sizeof(targets[0]); i++) {
        *targets[i] = loader(p);
        p += strlen(p) + 1;
    }
}

static void *egl_loader(const char *name) {
    return (void *)eglGetProcAddress(name);
}

static GLuint compile_shader(GLenum type, const char *src) {
    GLuint s = p_glCreateShader(type);
    p_glShaderSource(s, 1, &src, NULL);
    p_glCompileShader(s);
    GLint ok = 0;
    p_glGetShaderiv(s, GL_COMPILE_STATUS, &ok);
    if (!ok) {
        char log[1024];
        p_glGetShaderInfoLog(s, sizeof(log), NULL, log);
        fprintf(stderr, "Shader compile error: %s\n", log);
        exit(2);
    }
    return s;
}

static GLuint link_program(const char *vs, const char *fs) {
    GLuint v = compile_shader(GL_VERTEX_SHADER, vs);
    GLuint f = compile_shader(GL_FRAGMENT_SHADER, fs);
    GLuint p = p_glCreateProgram();
    p_glAttachShader(p, v);
    p_glAttachShader(p, f);
    p_glLinkProgram(p);
    GLint ok = 0;
    p_glGetProgramiv(p, GL_LINK_STATUS, &ok);
    if (!ok) {
        char log[1024];
        p_glGetProgramInfoLog(p, sizeof(log), NULL, log);
        fprintf(stderr, "Program link error: %s\n", log);
        exit(2);
    }
    return p;
}

static GLuint make_tex(int w, int h, GLenum internalFmt, GLenum fmt, GLenum type, GLint filter) {
    GLuint t = 0;
    glGenTextures(1, &t);
    glBindTexture(GL_TEXTURE_2D, t);
    glTexImage2D(GL_TEXTURE_2D, 0, internalFmt, w, h, 0, fmt, type, NULL);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MIN_FILTER, filter);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MAG_FILTER, filter);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_S, GL_CLAMP_TO_EDGE);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_T, GL_CLAMP_TO_EDGE);
    return t;
}

typedef struct {
    GLuint vao, ubo;
    GLuint progRay, progPart, progBloom, progPost;
    GLuint fboHdr, texHdr, texDepth;
    GLuint fboBloomA, texBloomA, fboBloomB, texBloomB;
    GLuint fboOut, texOut;
    int width, height;
} GfxState;

static void gfx_init(GfxState *g, int w, int h, int need_out_fbo) {
    memset(g, 0, sizeof(*g));
    g->width = w;
    g->height = h;

    p_glGenVertexArrays(1, &g->vao);
    p_glBindVertexArray(g->vao);

    p_glGenBuffers(1, &g->ubo);
    p_glBindBuffer(GL_UNIFORM_BUFFER, g->ubo);
    p_glBufferData(GL_UNIFORM_BUFFER, sizeof(SceneUBO), NULL, GL_DYNAMIC_DRAW);
    p_glBindBufferBase(GL_UNIFORM_BUFFER, 0, g->ubo);

    g->progRay = link_program(sh_quad_vert, sh_raymarch_frag);
    g->progPart = link_program(sh_particles_vert, sh_particles_frag);
    g->progBloom = link_program(sh_quad_vert, sh_bloom_frag);
    g->progPost = link_program(sh_quad_vert, sh_post_frag);

    g->texHdr = make_tex(w, h, GL_RGBA16F, GL_RGBA, GL_FLOAT, GL_LINEAR);
    g->texDepth = make_tex(w, h, GL_R32F, GL_RED, GL_FLOAT, GL_NEAREST);
    p_glGenFramebuffers(1, &g->fboHdr);
    p_glBindFramebuffer(GL_FRAMEBUFFER, g->fboHdr);
    p_glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, g->texHdr, 0);
    p_glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT1, GL_TEXTURE_2D, g->texDepth, 0);

    int bw = w / 2, bh = h / 2;
    g->texBloomA = make_tex(bw, bh, GL_RGBA16F, GL_RGBA, GL_FLOAT, GL_LINEAR);
    p_glGenFramebuffers(1, &g->fboBloomA);
    p_glBindFramebuffer(GL_FRAMEBUFFER, g->fboBloomA);
    p_glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, g->texBloomA, 0);

    g->texBloomB = make_tex(bw, bh, GL_RGBA16F, GL_RGBA, GL_FLOAT, GL_LINEAR);
    p_glGenFramebuffers(1, &g->fboBloomB);
    p_glBindFramebuffer(GL_FRAMEBUFFER, g->fboBloomB);
    p_glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, g->texBloomB, 0);

    if (need_out_fbo) {
        g->texOut = make_tex(w, h, GL_RGBA8, GL_RGBA, GL_UNSIGNED_BYTE, GL_NEAREST);
        p_glGenFramebuffers(1, &g->fboOut);
        p_glBindFramebuffer(GL_FRAMEBUFFER, g->fboOut);
        p_glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, g->texOut, 0);
    }
}

static void gfx_render_frame(GfxState *g, int frame, GLuint target_fbo) {
    SceneUBO ubo;
    kintsugi_scene_eval(frame, g->width, g->height, &ubo);
    p_glBindBuffer(GL_UNIFORM_BUFFER, g->ubo);
    p_glBufferSubData(GL_UNIFORM_BUFFER, 0, sizeof(ubo), &ubo);

    p_glBindVertexArray(g->vao);

    /* Pass 1: Raymarch scene + depth */
    p_glBindFramebuffer(GL_FRAMEBUFFER, g->fboHdr);
    static const GLenum bufs2[2] = {GL_COLOR_ATTACHMENT0, GL_COLOR_ATTACHMENT1};
    p_glDrawBuffers(2, bufs2);
    glViewport(0, 0, g->width, g->height);
    glDisable(GL_BLEND);
    p_glUseProgram(g->progRay);
    glDrawArrays(GL_TRIANGLES, 0, 3);

    /* Pass 2: Occluded 3D dust & gold embers */
    static const GLenum bufs1[1] = {GL_COLOR_ATTACHMENT0};
    p_glDrawBuffers(1, bufs1);
    glEnable(GL_BLEND);
    glBlendFunc(GL_ONE, GL_ONE_MINUS_SRC_ALPHA);
    p_glActiveTexture(GL_TEXTURE0);
    glBindTexture(GL_TEXTURE_2D, g->texDepth);
    p_glUseProgram(g->progPart);
    p_glDrawArraysInstanced(GL_TRIANGLE_STRIP, 0, 4, 900);
    glDisable(GL_BLEND);

    /* Pass 3: Bloom extract + separable blur */
    int bw = g->width / 2, bh = g->height / 2;
    glViewport(0, 0, bw, bh);
    p_glUseProgram(g->progBloom);

    p_glBindFramebuffer(GL_FRAMEBUFFER, g->fboBloomA);
    glBindTexture(GL_TEXTURE_2D, g->texHdr);
    p_glUniform1i(0, 0);
    glDrawArrays(GL_TRIANGLES, 0, 3);

    p_glBindFramebuffer(GL_FRAMEBUFFER, g->fboBloomB);
    glBindTexture(GL_TEXTURE_2D, g->texBloomA);
    p_glUniform1i(0, 1);
    glDrawArrays(GL_TRIANGLES, 0, 3);

    p_glBindFramebuffer(GL_FRAMEBUFFER, g->fboBloomA);
    glBindTexture(GL_TEXTURE_2D, g->texBloomB);
    p_glUniform1i(0, 2);
    glDrawArrays(GL_TRIANGLES, 0, 3);

    /* Pass 4: Post-processing, DoF, ACES, KINTSUGI title, master fade */
    p_glBindFramebuffer(GL_FRAMEBUFFER, target_fbo);
    glViewport(0, 0, g->width, g->height);
    p_glUseProgram(g->progPost);
    p_glActiveTexture(GL_TEXTURE0);
    glBindTexture(GL_TEXTURE_2D, g->texHdr);
    p_glActiveTexture(GL_TEXTURE1);
    glBindTexture(GL_TEXTURE_2D, g->texBloomA);
    p_glActiveTexture(GL_TEXTURE2);
    glBindTexture(GL_TEXTURE_2D, g->texDepth);
    glDrawArrays(GL_TRIANGLES, 0, 3);
}

static void flip_and_write_rgba(uint8_t *buf, int w, int h) {
    size_t rowBytes = (size_t)w * 4;
    uint8_t *tmp = (uint8_t *)malloc(rowBytes);
    if (!tmp) exit(3);
    for (int y = 0; y < h / 2; y++) {
        uint8_t *top = buf + (size_t)y * rowBytes;
        uint8_t *bot = buf + (size_t)(h - 1 - y) * rowBytes;
        memcpy(tmp, top, rowBytes);
        memcpy(top, bot, rowBytes);
        memcpy(bot, tmp, rowBytes);
    }
    free(tmp);
    fwrite(buf, 1, (size_t)h * rowBytes, stdout);
}

static int run_headless(int start_frame, int end_frame, int w, int h) {
    EGLDisplay dpy = EGL_NO_DISPLAY;
    PFNEGLGETPLATFORMDISPLAYEXTPROC getPlat =
        (PFNEGLGETPLATFORMDISPLAYEXTPROC)eglGetProcAddress("eglGetPlatformDisplayEXT");
    if (getPlat) {
        dpy = getPlat(EGL_PLATFORM_SURFACELESS_MESA, EGL_DEFAULT_DISPLAY, NULL);
    }
    if (dpy == EGL_NO_DISPLAY) {
        dpy = eglGetDisplay(EGL_DEFAULT_DISPLAY);
    }
    if (dpy == EGL_NO_DISPLAY || !eglInitialize(dpy, NULL, NULL)) {
        fprintf(stderr, "EGL init failed\n");
        return 1;
    }
    if (!eglBindAPI(EGL_OPENGL_API)) {
        fprintf(stderr, "EGL bind OpenGL failed\n");
        return 1;
    }

    static const EGLint cfgAttrsPb[] = {
        EGL_SURFACE_TYPE, EGL_PBUFFER_BIT,
        EGL_RENDERABLE_TYPE, EGL_OPENGL_BIT,
        EGL_RED_SIZE, 8, EGL_GREEN_SIZE, 8, EGL_BLUE_SIZE, 8, EGL_ALPHA_SIZE, 8,
        EGL_NONE
    };
    static const EGLint cfgAttrsAny[] = {
        EGL_SURFACE_TYPE, EGL_DONT_CARE,
        EGL_RENDERABLE_TYPE, EGL_OPENGL_BIT,
        EGL_NONE
    };
    EGLConfig cfg = NULL;
    EGLint nCfg = 0;
    if ((!eglChooseConfig(dpy, cfgAttrsPb, &cfg, 1, &nCfg) || nCfg == 0) &&
        (!eglChooseConfig(dpy, cfgAttrsAny, &cfg, 1, &nCfg) || nCfg == 0)) {
        cfg = NULL; /* EGL_KHR_no_config_context fallback on surfaceless */
    }

    static const EGLint ctxAttrs[] = {
        EGL_CONTEXT_MAJOR_VERSION, 4,
        EGL_CONTEXT_MINOR_VERSION, 5,
        EGL_CONTEXT_OPENGL_PROFILE_MASK, EGL_CONTEXT_OPENGL_CORE_PROFILE_BIT,
        EGL_NONE
    };
    EGLContext ctx = eglCreateContext(dpy, cfg, EGL_NO_CONTEXT, ctxAttrs);
    if (ctx == EGL_NO_CONTEXT) {
        fprintf(stderr, "EGL context failed\n");
        return 1;
    }

    EGLSurface surf = EGL_NO_SURFACE;
    if (!eglMakeCurrent(dpy, EGL_NO_SURFACE, EGL_NO_SURFACE, ctx)) {
        static const EGLint pbAttrs[] = {EGL_WIDTH, 1, EGL_HEIGHT, 1, EGL_NONE};
        surf = eglCreatePbufferSurface(dpy, cfg, pbAttrs);
        if (surf == EGL_NO_SURFACE || !eglMakeCurrent(dpy, surf, surf, ctx)) {
            fprintf(stderr, "EGL makeCurrent failed\n");
            return 1;
        }
    }

    load_gl_procs(egl_loader);
    kintsugi_scene_init();

    GfxState gfx;
    gfx_init(&gfx, w, h, 1);

    uint8_t *pixels = (uint8_t *)malloc((size_t)w * h * 4);
    if (!pixels) return 1;

    for (int f = start_frame; f <= end_frame; f++) {
        gfx_render_frame(&gfx, f, gfx.fboOut);
        glFinish();
        glReadPixels(0, 0, w, h, GL_RGBA, GL_UNSIGNED_BYTE, pixels);
        flip_and_write_rgba(pixels, w, h);
    }

    fflush(stdout);
    free(pixels);
    eglMakeCurrent(dpy, EGL_NO_SURFACE, EGL_NO_SURFACE, EGL_NO_CONTEXT);
    if (surf != EGL_NO_SURFACE) eglDestroySurface(dpy, surf);
    eglDestroyContext(dpy, ctx);
    eglTerminate(dpy);
    return 0;
}

typedef struct {
    const float *pcm;
    size_t total_frames;
    volatile size_t cursor;
} AudioStreamState;

static void sdl_audio_cb(void *userdata, uint8_t *stream, int len) {
    AudioStreamState *st = (AudioStreamState *)userdata;
    size_t frames = (size_t)len / (2 * sizeof(float));
    float *out = (float *)stream;
    size_t pos = st->cursor;
    for (size_t i = 0; i < frames; i++) {
        if (pos < st->total_frames) {
            out[i * 2 + 0] = st->pcm[pos * 2 + 0];
            out[i * 2 + 1] = st->pcm[pos * 2 + 1];
            pos++;
        } else {
            out[i * 2 + 0] = 0.0f;
            out[i * 2 + 1] = 0.0f;
        }
    }
    st->cursor = pos;
}

static int run_live(void) {
    if (SDL_Init(SDL_INIT_VIDEO | SDL_INIT_AUDIO) != 0) {
        fprintf(stderr, "SDL_Init failed\n");
        return 1;
    }

    SDL_GL_SetAttribute(SDL_GL_CONTEXT_MAJOR_VERSION, 4);
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_MINOR_VERSION, 5);
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_PROFILE_MASK, SDL_GL_CONTEXT_PROFILE_CORE);
    SDL_GL_SetAttribute(SDL_GL_DOUBLEBUFFER, 1);

    void *win = SDL_CreateWindow("Kintsugi", SDL_WINDOWPOS_CENTERED, SDL_WINDOWPOS_CENTERED,
                                 1280, 720, SDL_WINDOW_OPENGL | SDL_WINDOW_SHOWN);
    if (!win) {
        SDL_Quit();
        return 1;
    }
    void *glCtx = SDL_GL_CreateContext(win);
    if (!glCtx) {
        SDL_DestroyWindow(win);
        SDL_Quit();
        return 1;
    }
    SDL_GL_SetSwapInterval(1);

    load_gl_procs(SDL_GL_GetProcAddress);
    kintsugi_scene_init();

    GfxState gfx;
    gfx_init(&gfx, 1280, 720, 0);

    float *pcm = (float *)malloc((size_t)KINTSUGI_AUDIO_SAMPLES * 2 * sizeof(float));
    if (!pcm) return 1;
    kintsugi_audio_render(pcm, KINTSUGI_AUDIO_SAMPLES, 1);

    AudioStreamState ast = {pcm, KINTSUGI_AUDIO_SAMPLES, 0};
    SDL_AudioSpec want, have;
    memset(&want, 0, sizeof(want));
    want.freq = KINTSUGI_AUDIO_RATE;
    want.format = AUDIO_F32LSB;
    want.channels = 2;
    want.samples = 1024;
    want.callback = sdl_audio_cb;
    want.userdata = &ast;

    uint32_t dev = SDL_OpenAudioDevice(NULL, 0, &want, &have, 0);
    if (dev) SDL_PauseAudioDevice(dev, 0);

    uint32_t t0 = SDL_GetTicks();
    int running = 1;
    while (running) {
        SDL_Event ev;
        while (SDL_PollEvent(&ev)) {
            if (ev.type == SDL_QUIT || (ev.type == SDL_KEYDOWN && ev.key.sym == SDLK_ESCAPE)) {
                running = 0;
            }
        }
        double sec = dev
            ? (double)ast.cursor / (double)KINTSUGI_AUDIO_RATE
            : (double)(SDL_GetTicks() - t0) * 0.001;
        int frame = (int)(sec * (double)KINTSUGI_FPS);
        if (frame >= KINTSUGI_FRAMES) break;

        gfx_render_frame(&gfx, frame, 0);
        SDL_GL_SwapWindow(win);
    }

    if (dev) SDL_CloseAudioDevice(dev);
    free(pcm);
    SDL_GL_DeleteContext(glCtx);
    SDL_DestroyWindow(win);
    SDL_Quit();
    return 0;
}

static int parse_frame(const char *s, int *out) {
    if (!s || !*s) return 0;
    char *end = NULL;
    long v = strtol(s, &end, 10);
    if (*end != '\0' || v < 0 || v >= KINTSUGI_FRAMES) return 0;
    *out = (int)v;
    return 1;
}

int main(int argc, char **argv) {
    if (argc == 1) {
        return run_live();
    }
    if (argc == 2) {
        if (strcmp(argv[1], "audio") == 0 || strcmp(argv[1], "music") == 0) {
            int sfx = (argv[1][0] == 'a');
            float *pcm = (float *)malloc((size_t)KINTSUGI_AUDIO_SAMPLES * 2 * sizeof(float));
            if (!pcm) return 1;
            kintsugi_audio_render(pcm, KINTSUGI_AUDIO_SAMPLES, sfx);
            fwrite(pcm, sizeof(float), (size_t)KINTSUGI_AUDIO_SAMPLES * 2, stdout);
            fflush(stdout);
            free(pcm);
            return 0;
        }
        if (strcmp(argv[1], "video") == 0) {
            return run_headless(0, KINTSUGI_FRAMES - 1, 1280, 720);
        }
        int frame = 0;
        if (parse_frame(argv[1], &frame)) {
            return run_headless(frame, frame, 1280, 720);
        }
        fprintf(stderr, "Invalid argument: %s\n", argv[1]);
        return 1;
    }
    if (argc == 3 && strcmp(argv[2], "4k") == 0) {
        if (strcmp(argv[1], "video") == 0) {
            return run_headless(0, KINTSUGI_FRAMES - 1, 3840, 2160);
        }
        int frame = 0;
        if (parse_frame(argv[1], &frame)) {
            return run_headless(frame, frame, 3840, 2160);
        }
    }
    fprintf(stderr, "Usage: %s [frame|video [4k]|audio|music]\n", argv[0]);
    return 1;
}

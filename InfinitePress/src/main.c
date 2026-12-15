#define GL_GLEXT_PROTOTYPES 0
#include <EGL/egl.h>
#include <EGL/eglext.h>
#include <GL/gl.h>
#include <GL/glext.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "audio.h"
#include "../build/shaders.h"

#define TOTAL_FRAMES 3840
#define W_HD 1280
#define H_HD 720
#define W_4K 3840
#define H_4K 2160

// Minimal SDL2 ABI declarations (linked directly against libSDL2-2.0.so.0)
#define SDL_INIT_AUDIO           0x00000010u
#define SDL_INIT_VIDEO           0x00000020u
#define SDL_WINDOWPOS_CENTERED   0x2FFF0000u
#define SDL_WINDOW_OPENGL        0x00000002u
#define SDL_GL_DOUBLEBUFFER      5
#define SDL_GL_CONTEXT_MAJOR     17
#define SDL_GL_CONTEXT_MINOR     18
#define SDL_GL_CONTEXT_PROFILE   21
#define SDL_GL_PROFILE_CORE      1
#define AUDIO_F32LSB             0x8120u
#define SDL_QUIT                 0x100u
#define SDL_KEYDOWN              0x300u
#define SDLK_ESCAPE              27
#define SDLK_q                   113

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
    struct {
        uint32_t type, timestamp, windowID;
        uint8_t state, repeat, pad1, pad2;
        int32_t scancode, sym;
        uint16_t mod;
        uint32_t unused;
    } key;
    uint8_t raw[64];
} SDL_Event;

extern int SDL_Init(uint32_t flags);
extern void SDL_Quit(void);
extern void *SDL_CreateWindow(const char *title, int x, int y, int w, int h, uint32_t flags);
extern void SDL_DestroyWindow(void *window);
extern int SDL_GL_SetAttribute(int attr, int value);
extern void *SDL_GL_CreateContext(void *window);
extern void SDL_GL_DeleteContext(void *context);
extern int SDL_GL_SetSwapInterval(int interval);
extern void SDL_GL_SwapWindow(void *window);
extern void *SDL_GL_GetProcAddress(const char *proc);
extern uint32_t SDL_OpenAudioDevice(const char *dev, int iscapture, const SDL_AudioSpec *desired, SDL_AudioSpec *obtained, int allowed_changes);
extern void SDL_CloseAudioDevice(uint32_t dev);
extern void SDL_PauseAudioDevice(uint32_t dev, int pause_on);
extern int SDL_QueueAudio(uint32_t dev, const void *data, uint32_t len);
extern uint32_t SDL_GetQueuedAudioSize(uint32_t dev);
extern int SDL_PollEvent(SDL_Event *event);
extern void SDL_Delay(uint32_t ms);
extern int SDL_ShowCursor(int toggle);

// Compact GL function loader table
static struct {
    PFNGLCREATESHADERPROC           CreateShader;
    PFNGLSHADERSOURCEPROC           ShaderSource;
    PFNGLCOMPILESHADERPROC          CompileShader;
    PFNGLGETSHADERIVPROC            GetShaderiv;
    PFNGLGETSHADERINFOLOGPROC       GetShaderInfoLog;
    PFNGLCREATEPROGRAMPROC          CreateProgram;
    PFNGLATTACHSHADERPROC           AttachShader;
    PFNGLLINKPROGRAMPROC            LinkProgram;
    PFNGLGETPROGRAMIVPROC           GetProgramiv;
    PFNGLGETPROGRAMINFOLOGPROC      GetProgramInfoLog;
    PFNGLUSEPROGRAMPROC             UseProgram;
    PFNGLGETUNIFORMLOCATIONPROC     GetUniformLocation;
    PFNGLUNIFORM1IPROC              Uniform1i;
    PFNGLUNIFORM2FPROC              Uniform2f;
    PFNGLGENVERTEXARRAYSPROC        GenVertexArrays;
    PFNGLBINDVERTEXARRAYPROC        BindVertexArray;
    PFNGLGENFRAMEBUFFERSPROC        GenFramebuffers;
    PFNGLBINDFRAMEBUFFERPROC        BindFramebuffer;
    PFNGLGENRENDERBUFFERSPROC       GenRenderbuffers;
    PFNGLBINDRENDERBUFFERPROC       BindRenderbuffer;
    PFNGLRENDERBUFFERSTORAGEPROC    RenderbufferStorage;
    PFNGLFRAMEBUFFERRENDERBUFFERPROC FramebufferRenderbuffer;
    PFNGLCHECKFRAMEBUFFERSTATUSPROC CheckFramebufferStatus;
} gl;

static const char GL_NAMES[] =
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
    "glGetUniformLocation\0"
    "glUniform1i\0"
    "glUniform2f\0"
    "glGenVertexArrays\0"
    "glBindVertexArray\0"
    "glGenFramebuffers\0"
    "glBindFramebuffer\0"
    "glGenRenderbuffers\0"
    "glBindRenderbuffer\0"
    "glRenderbufferStorage\0"
    "glFramebufferRenderbuffer\0"
    "glCheckFramebufferStatus\0";

static int load_gl(void *(*loader)(const char *)) {
    void **ptrs = (void **)&gl;
    const char *p = GL_NAMES;
    size_t count = sizeof(gl) / sizeof(void *);
    for (size_t i = 0; i < count; i++) {
        ptrs[i] = loader(p);
        if (!ptrs[i]) {
            fprintf(stderr, "Missing GL proc: %s\n", p);
            return -1;
        }
        p += strlen(p) + 1;
    }
    return 0;
}

static void *egl_loader(const char *name) {
    return (void *)eglGetProcAddress(name);
}

static GLuint compile_shader(GLenum type, const char *src) {
    GLuint s = gl.CreateShader(type);
    gl.ShaderSource(s, 1, &src, NULL);
    gl.CompileShader(s);
    GLint ok = 0;
    gl.GetShaderiv(s, GL_COMPILE_STATUS, &ok);
    if (!ok) {
        char log[1024];
        gl.GetShaderInfoLog(s, sizeof(log), NULL, log);
        fprintf(stderr, "Shader compile error:\n%s\n", log);
        return 0;
    }
    return s;
}

static GLuint build_program(void) {
    GLuint vs = compile_shader(GL_VERTEX_SHADER, VERT_SRC);
    GLuint fs = compile_shader(GL_FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return 0;
    GLuint p = gl.CreateProgram();
    gl.AttachShader(p, vs);
    gl.AttachShader(p, fs);
    gl.LinkProgram(p);
    GLint ok = 0;
    gl.GetProgramiv(p, GL_LINK_STATUS, &ok);
    if (!ok) {
        char log[1024];
        gl.GetProgramInfoLog(p, sizeof(log), NULL, log);
        fprintf(stderr, "Program link error:\n%s\n", log);
        return 0;
    }
    return p;
}

static int parse_frame(const char *s, int *out) {
    if (!s || !*s) return -1;
    long v = 0;
    for (const char *c = s; *c; c++) {
        if (*c < '0' || *c > '9') return -1;
        v = v * 10 + (*c - '0');
        if (v >= TOTAL_FRAMES) return -1;
    }
    *out = (int)v;
    return 0;
}

static int run_audio(int with_sfx) {
    float *pcm = (float *)malloc(sizeof(float) * AUDIO_FLOATS);
    if (!pcm) return 1;
    synth_infinite_press_audio(pcm, with_sfx);
    size_t written = fwrite(pcm, sizeof(float), AUDIO_FLOATS, stdout);
    fflush(stdout);
    free(pcm);
    return (written == AUDIO_FLOATS) ? 0 : 1;
}

static EGLDisplay init_headless_egl(void) {
    EGLDisplay dpy = eglGetPlatformDisplay(EGL_PLATFORM_SURFACELESS_MESA, EGL_DEFAULT_DISPLAY, NULL);
    if (dpy != EGL_NO_DISPLAY && eglInitialize(dpy, NULL, NULL)) {
        return dpy;
    }
    PFNEGLQUERYDEVICESEXTPROC qDev = (PFNEGLQUERYDEVICESEXTPROC)eglGetProcAddress("eglQueryDevicesEXT");
    if (qDev) {
        EGLDeviceEXT devs[8];
        EGLint n = 0;
        if (qDev(8, devs, &n)) {
            for (EGLint i = 0; i < n; i++) {
                dpy = eglGetPlatformDisplay(EGL_PLATFORM_DEVICE_EXT, devs[i], NULL);
                if (dpy != EGL_NO_DISPLAY && eglInitialize(dpy, NULL, NULL)) {
                    return dpy;
                }
            }
        }
    }
    dpy = eglGetDisplay(EGL_DEFAULT_DISPLAY);
    if (dpy != EGL_NO_DISPLAY && eglInitialize(dpy, NULL, NULL)) {
        return dpy;
    }
    return EGL_NO_DISPLAY;
}

static int run_headless(int start_frame, int end_frame, int w, int h) {
    EGLDisplay dpy = init_headless_egl();
    if (dpy == EGL_NO_DISPLAY) {
        fprintf(stderr, "Failed to initialize headless EGL\n");
        return 1;
    }
    if (!eglBindAPI(EGL_OPENGL_API)) {
        fprintf(stderr, "eglBindAPI failed\n");
        eglTerminate(dpy);
        return 1;
    }
    static const EGLint cfg_attr[] = {
        EGL_RENDERABLE_TYPE, EGL_OPENGL_BIT,
        EGL_NONE
    };
    EGLConfig cfg = NULL;
    EGLint ncfg = 0;
    eglChooseConfig(dpy, cfg_attr, &cfg, 1, &ncfg);
    static const EGLint ctx_attr[] = {
        EGL_CONTEXT_MAJOR_VERSION, 4,
        EGL_CONTEXT_MINOR_VERSION, 5,
        EGL_CONTEXT_OPENGL_PROFILE_MASK, EGL_CONTEXT_OPENGL_CORE_PROFILE_BIT,
        EGL_NONE
    };
    EGLContext ctx = eglCreateContext(dpy, ncfg ? cfg : EGL_NO_CONFIG_KHR, EGL_NO_CONTEXT, ctx_attr);
    if (ctx == EGL_NO_CONTEXT || !eglMakeCurrent(dpy, EGL_NO_SURFACE, EGL_NO_SURFACE, ctx)) {
        fprintf(stderr, "Failed to create/bind headless GL 4.5 context\n");
        eglTerminate(dpy);
        return 1;
    }

    if (load_gl(egl_loader) != 0) {
        eglTerminate(dpy);
        return 1;
    }

    GLuint fbo = 0, rbo = 0, vao = 0;
    gl.GenFramebuffers(1, &fbo);
    gl.BindFramebuffer(GL_FRAMEBUFFER, fbo);
    gl.GenRenderbuffers(1, &rbo);
    gl.BindRenderbuffer(GL_RENDERBUFFER, rbo);
    gl.RenderbufferStorage(GL_RENDERBUFFER, GL_RGBA8, w, h);
    gl.FramebufferRenderbuffer(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_RENDERBUFFER, rbo);
    if (gl.CheckFramebufferStatus(GL_FRAMEBUFFER) != GL_FRAMEBUFFER_COMPLETE) {
        fprintf(stderr, "Incomplete FBO\n");
        eglTerminate(dpy);
        return 1;
    }

    GLuint prog = build_program();
    if (!prog) {
        eglTerminate(dpy);
        return 1;
    }
    gl.GenVertexArrays(1, &vao);
    gl.BindVertexArray(vao);
    gl.UseProgram(prog);
    GLint locFrame = gl.GetUniformLocation(prog, "uFrame");
    GLint locRes = gl.GetUniformLocation(prog, "uRes");

    size_t row_bytes = (size_t)w * 4;
    size_t img_bytes = row_bytes * (size_t)h;
    uint8_t *buf = (uint8_t *)malloc(img_bytes);
    if (!buf) {
        eglTerminate(dpy);
        return 1;
    }

    glViewport(0, 0, w, h);
    glPixelStorei(GL_PACK_ALIGNMENT, 1);

    int rc = 0;
    for (int f = start_frame; f <= end_frame; f++) {
        gl.Uniform2f(locRes, (float)w, (float)h);
        gl.Uniform1i(locFrame, f);
        glDrawArrays(GL_TRIANGLES, 0, 3);
        glFinish();
        glReadPixels(0, 0, w, h, GL_RGBA, GL_UNSIGNED_BYTE, buf);
        for (int y = h - 1; y >= 0; y--) {
            if (fwrite(buf + (size_t)y * row_bytes, 1, row_bytes, stdout) != row_bytes) {
                rc = 1;
                break;
            }
        }
        if (rc) break;
    }
    fflush(stdout);
    free(buf);
    eglMakeCurrent(dpy, EGL_NO_SURFACE, EGL_NO_SURFACE, EGL_NO_CONTEXT);
    eglDestroyContext(dpy, ctx);
    eglTerminate(dpy);
    return rc;
}

static int run_live(void) {
    if (SDL_Init(SDL_INIT_VIDEO | SDL_INIT_AUDIO) != 0) {
        fprintf(stderr, "SDL_Init failed\n");
        return 1;
    }
    SDL_GL_SetAttribute(SDL_GL_DOUBLEBUFFER, 1);
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_MAJOR, 4);
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_MINOR, 5);
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_PROFILE, SDL_GL_PROFILE_CORE);

    void *win = SDL_CreateWindow("INFINITE PRESS", SDL_WINDOWPOS_CENTERED, SDL_WINDOWPOS_CENTERED,
                                 W_HD, H_HD, SDL_WINDOW_OPENGL);
    if (!win) {
        fprintf(stderr, "SDL_CreateWindow failed\n");
        SDL_Quit();
        return 1;
    }
    void *ctx = SDL_GL_CreateContext(win);
    if (!ctx) {
        fprintf(stderr, "SDL_GL_CreateContext failed\n");
        SDL_DestroyWindow(win);
        SDL_Quit();
        return 1;
    }
    SDL_GL_SetSwapInterval(1);
    SDL_ShowCursor(0);

    if (load_gl(SDL_GL_GetProcAddress) != 0) {
        SDL_GL_DeleteContext(ctx);
        SDL_DestroyWindow(win);
        SDL_Quit();
        return 1;
    }

    GLuint prog = build_program();
    if (!prog) {
        SDL_GL_DeleteContext(ctx);
        SDL_DestroyWindow(win);
        SDL_Quit();
        return 1;
    }
    GLuint vao = 0;
    gl.GenVertexArrays(1, &vao);
    gl.BindVertexArray(vao);
    gl.UseProgram(prog);
    GLint locFrame = gl.GetUniformLocation(prog, "uFrame");
    GLint locRes = gl.GetUniformLocation(prog, "uRes");

    float *pcm = (float *)malloc(sizeof(float) * AUDIO_FLOATS);
    if (!pcm) {
        SDL_GL_DeleteContext(ctx);
        SDL_DestroyWindow(win);
        SDL_Quit();
        return 1;
    }
    synth_infinite_press_audio(pcm, 1);

    SDL_AudioSpec want = {0};
    want.freq = AUDIO_SR;
    want.format = AUDIO_F32LSB;
    want.channels = AUDIO_CH;
    want.samples = 1024;
    uint32_t dev = SDL_OpenAudioDevice(NULL, 0, &want, NULL, 0);
    uint32_t total_bytes = (uint32_t)(AUDIO_FLOATS * sizeof(float));
    if (dev) {
        SDL_QueueAudio(dev, pcm, total_bytes);
        SDL_PauseAudioDevice(dev, 0);
    }

    int running = 1;
    int frame = 0;
    while (running && frame < TOTAL_FRAMES) {
        SDL_Event ev;
        while (SDL_PollEvent(&ev)) {
            if (ev.type == SDL_QUIT) running = 0;
            if (ev.type == SDL_KEYDOWN && (ev.key.sym == SDLK_ESCAPE || ev.key.sym == SDLK_q)) running = 0;
        }
        if (dev) {
            uint32_t rem = SDL_GetQueuedAudioSize(dev);
            if (rem == 0) break;
            uint32_t played = total_bytes - rem;
            double secs = (double)played / (double)(AUDIO_SR * AUDIO_CH * sizeof(float));
            frame = (int)(secs * 60.0);
            if (frame >= TOTAL_FRAMES) frame = TOTAL_FRAMES - 1;
        }
        glViewport(0, 0, W_HD, H_HD);
        gl.Uniform2f(locRes, (float)W_HD, (float)H_HD);
        gl.Uniform1i(locFrame, frame);
        glDrawArrays(GL_TRIANGLES, 0, 3);
        SDL_GL_SwapWindow(win);
        if (!dev) {
            frame++;
            SDL_Delay(16);
        }
    }

    if (dev) SDL_CloseAudioDevice(dev);
    free(pcm);
    SDL_GL_DeleteContext(ctx);
    SDL_DestroyWindow(win);
    SDL_Quit();
    return 0;
}

int main(int argc, char **argv) {
    if (argc == 1) {
        return run_live();
    }
    if (argc == 2) {
        if (strcmp(argv[1], "audio") == 0) return run_audio(1);
        if (strcmp(argv[1], "music") == 0) return run_audio(0);
        if (strcmp(argv[1], "video") == 0) return run_headless(0, TOTAL_FRAMES - 1, W_HD, H_HD);
        int frame = -1;
        if (parse_frame(argv[1], &frame) == 0) {
            return run_headless(frame, frame, W_HD, H_HD);
        }
    } else if (argc == 3 && strcmp(argv[2], "4k") == 0) {
        if (strcmp(argv[1], "video") == 0) return run_headless(0, TOTAL_FRAMES - 1, W_4K, H_4K);
        int frame = -1;
        if (parse_frame(argv[1], &frame) == 0) {
            return run_headless(frame, frame, W_4K, H_4K);
        }
    }
    fprintf(stderr, "Usage: %s [<frame 0..3839> [4k] | video [4k] | audio | music]\n", argv[0]);
    return 1;
}

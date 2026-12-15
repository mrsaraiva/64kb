#pragma once
#include <stdint.h>
#include <stddef.h>
#include <EGL/egl.h>
#include <EGL/eglext.h>
#include <GL/gl.h>
#include <GL/glext.h>

/* Minimal SDL2 ABI declarations (avoiding missing SDL2 headers) */
#define SDL_INIT_AUDIO           0x00000010u
#define SDL_INIT_VIDEO           0x00000020u
#define SDL_WINDOW_OPENGL        0x00000002u
#define SDL_WINDOW_SHOWN         0x00000004u
#define SDL_WINDOWPOS_CENTERED   0x2FFF0000u
#define SDL_GL_DOUBLEBUFFER      5
#define SDL_GL_CONTEXT_MAJOR_VERSION 17
#define SDL_GL_CONTEXT_MINOR_VERSION 18
#define SDL_GL_CONTEXT_PROFILE_MASK  21
#define SDL_GL_CONTEXT_PROFILE_CORE  1
#define SDL_QUIT                 0x100u
#define SDL_KEYDOWN              0x300u
#define SDLK_ESCAPE              27
#define SDLK_q                   'q'
#define AUDIO_F32LSB             0x8120u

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
        uint32_t type;
        uint32_t timestamp;
        uint32_t windowID;
        uint8_t state;
        uint8_t repeat;
        uint8_t pad[2];
        int32_t scancode;
        int32_t sym;
        uint16_t mod;
        uint32_t unused;
    } key;
    uint8_t pad[64];
} SDL_Event;

extern int SDL_Init(uint32_t flags);
extern void SDL_Quit(void);
extern void *SDL_CreateWindow(const char *title, int x, int y, int w, int h, uint32_t flags);
extern void SDL_DestroyWindow(void *window);
extern int SDL_GL_SetAttribute(int attr, int value);
extern void *SDL_GL_CreateContext(void *window);
extern void SDL_GL_DeleteContext(void *ctx);
extern int SDL_GL_SetSwapInterval(int interval);
extern void SDL_GL_SwapWindow(void *window);
extern void *SDL_GL_GetProcAddress(const char *proc);
extern int SDL_PollEvent(SDL_Event *event);
extern uint32_t SDL_GetTicks(void);
extern void SDL_Delay(uint32_t ms);
extern uint32_t SDL_OpenAudioDevice(const char *device, int iscapture,
                                    const SDL_AudioSpec *desired,
                                    SDL_AudioSpec *obtained, int allowed_changes);
extern void SDL_PauseAudioDevice(uint32_t dev, int pause_on);
extern void SDL_CloseAudioDevice(uint32_t dev);
extern int SDL_QueueAudio(uint32_t dev, const void *data, uint32_t len);
extern uint32_t SDL_GetQueuedAudioSize(uint32_t dev);

/* Compact GL 4.5 dynamic function table */
#define GL_PROC_LIST(X) \
    X(PFNGLCREATESHADERPROC,            glCreateShader) \
    X(PFNGLSHADERSOURCEPROC,            glShaderSource) \
    X(PFNGLCOMPILESHADERPROC,           glCompileShader) \
    X(PFNGLGETSHADERIVPROC,             glGetShaderiv) \
    X(PFNGLGETSHADERINFOLOGPROC,        glGetShaderInfoLog) \
    X(PFNGLCREATEPROGRAMPROC,           glCreateProgram) \
    X(PFNGLATTACHSHADERPROC,            glAttachShader) \
    X(PFNGLLINKPROGRAMPROC,             glLinkProgram) \
    X(PFNGLGETPROGRAMIVPROC,            glGetProgramiv) \
    X(PFNGLGETPROGRAMINFOLOGPROC,       glGetProgramInfoLog) \
    X(PFNGLDELETESHADERPROC,            glDeleteShader) \
    X(PFNGLUSEPROGRAMPROC,              glUseProgram) \
    X(PFNGLGETUNIFORMLOCATIONPROC,      glGetUniformLocation) \
    X(PFNGLUNIFORM1FPROC,               glUniform1f) \
    X(PFNGLUNIFORM1IPROC,               glUniform1i) \
    X(PFNGLUNIFORM2FPROC,               glUniform2f) \
    X(PFNGLUNIFORM3FPROC,               glUniform3f) \
    X(PFNGLDISPATCHCOMPUTEPROC,         glDispatchCompute) \
    X(PFNGLMEMORYBARRIERPROC,           glMemoryBarrier) \
    X(PFNGLACTIVETEXTUREPROC,           glActiveTexture) \
    X(PFNGLTEXSTORAGE2DPROC,            glTexStorage2D) \
    X(PFNGLTEXSTORAGE3DPROC,            glTexStorage3D) \
    X(PFNGLBINDIMAGETEXTUREPROC,        glBindImageTexture) \
    X(PFNGLGENFRAMEBUFFERSPROC,         glGenFramebuffers) \
    X(PFNGLBINDFRAMEBUFFERPROC,         glBindFramebuffer) \
    X(PFNGLFRAMEBUFFERTEXTURE2DPROC,    glFramebufferTexture2D) \
    X(PFNGLGENVERTEXARRAYSPROC,         glGenVertexArrays) \
    X(PFNGLBINDVERTEXARRAYPROC,         glBindVertexArray)

typedef struct {
    #define DECLARE_GL(type, name) type name;
    GL_PROC_LIST(DECLARE_GL)
    #undef DECLARE_GL
} GLProcs;

static GLProcs g_gl;

static int load_gl_procs(void *(*loader)(const char *)) {
    static const char names[] =
        #define NAME_GL(type, name) #name "\0"
        GL_PROC_LIST(NAME_GL)
        #undef NAME_GL
        ;
    void **dst = (void **)&g_gl;
    const char *p = names;
    for (size_t i = 0; i < sizeof(g_gl) / sizeof(void *); i++) {
        dst[i] = loader(p);
        if (!dst[i]) return 0;
        while (*p++) {}
    }
    return 1;
}

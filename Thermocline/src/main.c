#define _GNU_SOURCE
#include <dlfcn.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "gl_api.h"
#include "audio.h"
#include "shaders_gen.h"

#define WIDTH_HD   1280
#define HEIGHT_HD  720
#define WIDTH_4K   3840
#define HEIGHT_4K  2160
#define TOTAL_FRAMES 4320

static void *(*g_loader_fn)(const char *) = NULL;
static void *egl_or_dl_proc(const char *name) {
    void *p = (void *)eglGetProcAddress(name);
    if (!p) p = dlsym(RTLD_DEFAULT, name);
    return p;
}
static void *sdl_or_dl_proc(const char *name) {
    void *p = SDL_GL_GetProcAddress(name);
    if (!p) p = dlsym(RTLD_DEFAULT, name);
    return p;
}

static GLuint compile_shader(GLenum type, const char *src) {
    GLuint sh = g_gl.glCreateShader(type);
    g_gl.glShaderSource(sh, 1, &src, NULL);
    g_gl.glCompileShader(sh);
    GLint ok = 0;
    g_gl.glGetShaderiv(sh, GL_COMPILE_STATUS, &ok);
    if (!ok) {
        char log[1024];
        g_gl.glGetShaderInfoLog(sh, sizeof(log), NULL, log);
        fprintf(stderr, "shader compile err: %s\n", log);
        exit(1);
    }
    return sh;
}

static GLuint link_program2(GLuint s1, GLuint s2) {
    GLuint prog = g_gl.glCreateProgram();
    g_gl.glAttachShader(prog, s1);
    if (s2) g_gl.glAttachShader(prog, s2);
    g_gl.glLinkProgram(prog);
    GLint ok = 0;
    g_gl.glGetProgramiv(prog, GL_LINK_STATUS, &ok);
    if (!ok) {
        char log[1024];
        g_gl.glGetProgramInfoLog(prog, sizeof(log), NULL, log);
        fprintf(stderr, "program link err: %s\n", log);
        exit(1);
    }
    g_gl.glDeleteShader(s1);
    if (s2) g_gl.glDeleteShader(s2);
    return prog;
}

typedef struct {
    GLuint vao;
    GLuint prog_main;
    GLuint prog_post;
    GLuint tex_base3d;
    GLuint tex_detail3d;
    GLuint fbo_scene;
    GLuint tex_scene;
    GLuint fbo_out;
    GLuint tex_out;
    GLint u_res_main, u_time_main, u_base_main, u_detail_main;
    GLint u_scene_post, u_res_post, u_time_post, u_flip_post;
    int w, h;
} Renderer;

static void init_renderer(Renderer *r, int w, int h, int create_out_fbo) {
    memset(r, 0, sizeof(*r));
    r->w = w;
    r->h = h;

    g_gl.glGenVertexArrays(1, &r->vao);
    g_gl.glBindVertexArray(r->vao);

    /* Generate 3D Perlin-Worley base & detail noise textures on GPU */
    GLuint cs = compile_shader(GL_COMPUTE_SHADER, SHADER_NOISE_COMP);
    GLuint prog_cs = link_program2(cs, 0);

    glGenTextures(1, &r->tex_base3d);
    glBindTexture(GL_TEXTURE_3D, r->tex_base3d);
    g_gl.glTexStorage3D(GL_TEXTURE_3D, 1, GL_RGBA8, 128, 128, 128);
    glTexParameteri(GL_TEXTURE_3D, GL_TEXTURE_MIN_FILTER, GL_LINEAR);
    glTexParameteri(GL_TEXTURE_3D, GL_TEXTURE_MAG_FILTER, GL_LINEAR);
    glTexParameteri(GL_TEXTURE_3D, GL_TEXTURE_WRAP_S, GL_REPEAT);
    glTexParameteri(GL_TEXTURE_3D, GL_TEXTURE_WRAP_T, GL_REPEAT);
    glTexParameteri(GL_TEXTURE_3D, GL_TEXTURE_WRAP_R, GL_REPEAT);

    glGenTextures(1, &r->tex_detail3d);
    glBindTexture(GL_TEXTURE_3D, r->tex_detail3d);
    g_gl.glTexStorage3D(GL_TEXTURE_3D, 1, GL_RGBA8, 64, 64, 64);
    glTexParameteri(GL_TEXTURE_3D, GL_TEXTURE_MIN_FILTER, GL_LINEAR);
    glTexParameteri(GL_TEXTURE_3D, GL_TEXTURE_MAG_FILTER, GL_LINEAR);
    glTexParameteri(GL_TEXTURE_3D, GL_TEXTURE_WRAP_S, GL_REPEAT);
    glTexParameteri(GL_TEXTURE_3D, GL_TEXTURE_WRAP_T, GL_REPEAT);
    glTexParameteri(GL_TEXTURE_3D, GL_TEXTURE_WRAP_R, GL_REPEAT);

    g_gl.glUseProgram(prog_cs);
    GLint u_mode = g_gl.glGetUniformLocation(prog_cs, "u_mode");
    g_gl.glBindImageTexture(0, r->tex_base3d, 0, GL_TRUE, 0, GL_WRITE_ONLY, GL_RGBA8);
    g_gl.glBindImageTexture(1, r->tex_detail3d, 0, GL_TRUE, 0, GL_WRITE_ONLY, GL_RGBA8);

    g_gl.glUniform1i(u_mode, 0);
    g_gl.glDispatchCompute(16, 16, 16);
    g_gl.glUniform1i(u_mode, 1);
    g_gl.glDispatchCompute(8, 8, 8);
    g_gl.glMemoryBarrier(GL_SHADER_IMAGE_ACCESS_BARRIER_BIT | GL_TEXTURE_FETCH_BARRIER_BIT);

    /* Graphics programs */
    GLuint vs1 = compile_shader(GL_VERTEX_SHADER, SHADER_QUAD_VERT);
    GLuint fs1 = compile_shader(GL_FRAGMENT_SHADER, SHADER_MAIN_FRAG);
    r->prog_main = link_program2(vs1, fs1);

    GLuint vs2 = compile_shader(GL_VERTEX_SHADER, SHADER_QUAD_VERT);
    GLuint fs2 = compile_shader(GL_FRAGMENT_SHADER, SHADER_POST_FRAG);
    r->prog_post = link_program2(vs2, fs2);

    r->u_res_main    = g_gl.glGetUniformLocation(r->prog_main, "u_res");
    r->u_time_main   = g_gl.glGetUniformLocation(r->prog_main, "u_time");
    r->u_base_main   = g_gl.glGetUniformLocation(r->prog_main, "u_baseNoise");
    r->u_detail_main = g_gl.glGetUniformLocation(r->prog_main, "u_detailNoise");

    r->u_scene_post  = g_gl.glGetUniformLocation(r->prog_post, "u_scene");
    r->u_res_post    = g_gl.glGetUniformLocation(r->prog_post, "u_res");
    r->u_time_post   = g_gl.glGetUniformLocation(r->prog_post, "u_time");
    r->u_flip_post   = g_gl.glGetUniformLocation(r->prog_post, "u_flip");

    /* HDR scene FBO */
    glGenTextures(1, &r->tex_scene);
    glBindTexture(GL_TEXTURE_2D, r->tex_scene);
    g_gl.glTexStorage2D(GL_TEXTURE_2D, 1, GL_RGBA16F, w, h);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MIN_FILTER, GL_LINEAR);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MAG_FILTER, GL_LINEAR);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_S, GL_CLAMP_TO_EDGE);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_T, GL_CLAMP_TO_EDGE);

    g_gl.glGenFramebuffers(1, &r->fbo_scene);
    g_gl.glBindFramebuffer(GL_FRAMEBUFFER, r->fbo_scene);
    g_gl.glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, r->tex_scene, 0);

    if (create_out_fbo) {
        glGenTextures(1, &r->tex_out);
        glBindTexture(GL_TEXTURE_2D, r->tex_out);
        g_gl.glTexStorage2D(GL_TEXTURE_2D, 1, GL_RGBA8, w, h);
        glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MIN_FILTER, GL_NEAREST);
        glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MAG_FILTER, GL_NEAREST);

        g_gl.glGenFramebuffers(1, &r->fbo_out);
        g_gl.glBindFramebuffer(GL_FRAMEBUFFER, r->fbo_out);
        g_gl.glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, r->tex_out, 0);
    }
    g_gl.glBindFramebuffer(GL_FRAMEBUFFER, 0);
}

static void render_frame(const Renderer *r, float t, int flip) {
    glViewport(0, 0, r->w, r->h);

    /* Pass 1: HDR volumetric raymarch */
    g_gl.glBindFramebuffer(GL_FRAMEBUFFER, r->fbo_scene);
    g_gl.glUseProgram(r->prog_main);
    g_gl.glUniform2f(r->u_res_main, (float)r->w, (float)r->h);
    g_gl.glUniform1f(r->u_time_main, t);
    g_gl.glActiveTexture(GL_TEXTURE0);
    glBindTexture(GL_TEXTURE_3D, r->tex_base3d);
    g_gl.glUniform1i(r->u_base_main, 0);
    g_gl.glActiveTexture(GL_TEXTURE1);
    glBindTexture(GL_TEXTURE_3D, r->tex_detail3d);
    g_gl.glUniform1i(r->u_detail_main, 1);
    glDrawArrays(GL_TRIANGLES, 0, 3);

    /* Pass 2: Bloom, ACES tone map, title & fade */
    g_gl.glBindFramebuffer(GL_FRAMEBUFFER, r->fbo_out);
    g_gl.glUseProgram(r->prog_post);
    g_gl.glActiveTexture(GL_TEXTURE0);
    glBindTexture(GL_TEXTURE_2D, r->tex_scene);
    g_gl.glUniform1i(r->u_scene_post, 0);
    g_gl.glUniform2f(r->u_res_post, (float)r->w, (float)r->h);
    g_gl.glUniform1f(r->u_time_post, t);
    g_gl.glUniform1i(r->u_flip_post, flip);
    glDrawArrays(GL_TRIANGLES, 0, 3);
}

/* ---------------- Headless EGL Setup ---------------- */
static int run_headless(int start_frame, int frame_count, int w, int h) {
    EGLDisplay dpy = eglGetPlatformDisplay(EGL_PLATFORM_SURFACELESS_MESA, EGL_DEFAULT_DISPLAY, NULL);
    if (dpy == EGL_NO_DISPLAY || !eglInitialize(dpy, NULL, NULL)) {
        dpy = eglGetDisplay(EGL_DEFAULT_DISPLAY);
        if (dpy == EGL_NO_DISPLAY || !eglInitialize(dpy, NULL, NULL)) {
            fprintf(stderr, "eglInitialize failed\n");
            return 1;
        }
    }
    if (!eglBindAPI(EGL_OPENGL_API)) {
        fprintf(stderr, "eglBindAPI(OPENGL) failed\n");
        return 1;
    }

    static const EGLint cfg_attrs[] = {
        EGL_RENDERABLE_TYPE, EGL_OPENGL_BIT,
        EGL_RED_SIZE, 8, EGL_GREEN_SIZE, 8, EGL_BLUE_SIZE, 8, EGL_ALPHA_SIZE, 8,
        EGL_NONE
    };
    EGLConfig cfg = NULL;
    EGLint ncfg = 0;
    if (!eglChooseConfig(dpy, cfg_attrs, &cfg, 1, &ncfg) || ncfg == 0) {
        static const EGLint cfg_pbuf[] = {
            EGL_SURFACE_TYPE, EGL_PBUFFER_BIT,
            EGL_RENDERABLE_TYPE, EGL_OPENGL_BIT,
            EGL_NONE
        };
        if (!eglChooseConfig(dpy, cfg_pbuf, &cfg, 1, &ncfg) || ncfg == 0) {
            fprintf(stderr, "eglChooseConfig failed\n");
            return 1;
        }
    }

    static const EGLint ctx_attrs[] = {
        EGL_CONTEXT_MAJOR_VERSION, 4,
        EGL_CONTEXT_MINOR_VERSION, 5,
        EGL_CONTEXT_OPENGL_PROFILE_MASK, EGL_CONTEXT_OPENGL_CORE_PROFILE_BIT,
        EGL_NONE
    };
    EGLContext ctx = eglCreateContext(dpy, cfg, EGL_NO_CONTEXT, ctx_attrs);
    if (ctx == EGL_NO_CONTEXT) {
        fprintf(stderr, "eglCreateContext failed\n");
        return 1;
    }

    EGLSurface surf = EGL_NO_SURFACE;
    if (!eglMakeCurrent(dpy, EGL_NO_SURFACE, EGL_NO_SURFACE, ctx)) {
        static const EGLint pb_attrs[] = { EGL_WIDTH, 1, EGL_HEIGHT, 1, EGL_NONE };
        surf = eglCreatePbufferSurface(dpy, cfg, pb_attrs);
        if (surf == EGL_NO_SURFACE || !eglMakeCurrent(dpy, surf, surf, ctx)) {
            fprintf(stderr, "eglMakeCurrent failed\n");
            return 1;
        }
    }

    g_loader_fn = egl_or_dl_proc;
    if (!load_gl_procs(g_loader_fn)) {
        fprintf(stderr, "load_gl_procs failed\n");
        return 1;
    }

    Renderer r;
    init_renderer(&r, w, h, 1);

    size_t frame_bytes = (size_t)w * (size_t)h * 4;
    uint8_t *pixels = malloc(frame_bytes);
    if (!pixels) return 1;
    glPixelStorei(GL_PACK_ALIGNMENT, 1);

    for (int i = 0; i < frame_count; i++) {
        int f = start_frame + i;
        render_frame(&r, (float)f / 60.0f, 1);
        glReadPixels(0, 0, w, h, GL_RGBA, GL_UNSIGNED_BYTE, pixels);
        if (fwrite(pixels, 1, frame_bytes, stdout) != frame_bytes) {
            free(pixels);
            return 1;
        }
    }
    fflush(stdout);
    free(pixels);
    eglMakeCurrent(dpy, EGL_NO_SURFACE, EGL_NO_SURFACE, EGL_NO_CONTEXT);
    if (surf != EGL_NO_SURFACE) eglDestroySurface(dpy, surf);
    eglDestroyContext(dpy, ctx);
    eglTerminate(dpy);
    return 0;
}

/* ---------------- Live SDL2 Playback ---------------- */
static int run_live(void) {
    if (SDL_Init(SDL_INIT_VIDEO | SDL_INIT_AUDIO) != 0) {
        fprintf(stderr, "SDL_Init failed\n");
        return 1;
    }
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_MAJOR_VERSION, 4);
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_MINOR_VERSION, 5);
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_PROFILE_MASK, SDL_GL_CONTEXT_PROFILE_CORE);
    SDL_GL_SetAttribute(SDL_GL_DOUBLEBUFFER, 1);

    void *win = SDL_CreateWindow("THERMOCLINE", SDL_WINDOWPOS_CENTERED, SDL_WINDOWPOS_CENTERED,
                                 WIDTH_HD, HEIGHT_HD, SDL_WINDOW_OPENGL | SDL_WINDOW_SHOWN);
    if (!win) { SDL_Quit(); return 1; }
    void *glctx = SDL_GL_CreateContext(win);
    if (!glctx) { SDL_DestroyWindow(win); SDL_Quit(); return 1; }
    SDL_GL_SetSwapInterval(1);

    g_loader_fn = sdl_or_dl_proc;
    if (!load_gl_procs(g_loader_fn)) {
        SDL_GL_DeleteContext(glctx); SDL_DestroyWindow(win); SDL_Quit();
        return 1;
    }

    Renderer r;
    init_renderer(&r, WIDTH_HD, HEIGHT_HD, 0);

    size_t total_floats = (size_t)AUDIO_TOTAL_FRAMES * 2;
    float *pcm = malloc(total_floats * sizeof(float));
    if (!pcm) return 1;
    render_audio_buffer(pcm, AUDIO_TOTAL_FRAMES, 1);

    SDL_AudioSpec want = {0};
    want.freq = AUDIO_SAMPLE_RATE;
    want.format = AUDIO_F32LSB;
    want.channels = 2;
    want.samples = 1024;
    uint32_t dev = SDL_OpenAudioDevice(NULL, 0, &want, NULL, 0);
    if (dev != 0) {
        SDL_QueueAudio(dev, pcm, (uint32_t)(total_floats * sizeof(float)));
        SDL_PauseAudioDevice(dev, 0);
    }

    uint32_t t0 = SDL_GetTicks();
    int running = 1;
    while (running) {
        SDL_Event ev;
        while (SDL_PollEvent(&ev)) {
            if (ev.type == SDL_QUIT) running = 0;
            else if (ev.type == SDL_KEYDOWN &&
                     (ev.key.sym == SDLK_ESCAPE || ev.key.sym == SDLK_q)) {
                running = 0;
            }
        }
        float elapsed = (float)(SDL_GetTicks() - t0) * 0.001f;
        if (elapsed >= (float)AUDIO_DURATION_SEC) break;
        render_frame(&r, elapsed, 0);
        SDL_GL_SwapWindow(win);
    }

    if (dev != 0) SDL_CloseAudioDevice(dev);
    free(pcm);
    SDL_GL_DeleteContext(glctx);
    SDL_DestroyWindow(win);
    SDL_Quit();
    return 0;
}

static int parse_frame(const char *s, int *out) {
    if (!s || s[0] < '0' || s[0] > '9') return 0;
    char *end = NULL;
    long v = strtol(s, &end, 10);
    if (!end || *end != '\0' || v < 0 || v >= TOTAL_FRAMES) return 0;
    *out = (int)v;
    return 1;
}

int main(int argc, char **argv) {
    if (argc == 1) return run_live();

    if (argc == 2 && (strcmp(argv[1], "audio") == 0 || strcmp(argv[1], "music") == 0)) {
        int sfx = (argv[1][0] == 'a');
        size_t bytes = (size_t)AUDIO_TOTAL_FRAMES * 2 * sizeof(float);
        float *pcm = malloc(bytes);
        if (!pcm) return 1;
        render_audio_buffer(pcm, AUDIO_TOTAL_FRAMES, sfx);
        size_t wr = fwrite(pcm, 1, bytes, stdout);
        fflush(stdout);
        free(pcm);
        return (wr == bytes) ? 0 : 1;
    }

    int is_4k = 0;
    if (argc == 3) {
        if (strcmp(argv[2], "4k") != 0) return 1;
        is_4k = 1;
    } else if (argc > 3) {
        return 1;
    }

    int w = is_4k ? WIDTH_4K : WIDTH_HD;
    int h = is_4k ? HEIGHT_4K : HEIGHT_HD;

    if (strcmp(argv[1], "video") == 0) {
        return run_headless(0, TOTAL_FRAMES, w, h);
    }

    int frame = 0;
    if (parse_frame(argv[1], &frame)) {
        return run_headless(frame, 1, w, h);
    }

    return 1;
}

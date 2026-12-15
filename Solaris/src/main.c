#define GL_GLEXT_PROTOTYPES
#include <EGL/egl.h>
#include <EGL/eglext.h>
#include <GL/gl.h>
#include <GL/glext.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "audio.h"
#include "sdl_min.h"
#include "shaders.h"

#define TOTAL_FRAMES 4320

typedef struct {
    GLuint vao;
    GLuint prog_scene, prog_resolve, prog_bloom, prog_post;
    GLuint fbo_scene, tex_color, tex_vol;
    GLuint fbo_comp, tex_comp;
    GLuint fbo_bloom[2], tex_bloom[2];
    GLuint fbo_out, tex_out;
    int w, h;
} Renderer;

static GLuint compile_shader(GLenum type, const char *src) {
    GLuint s = glCreateShader(type);
    glShaderSource(s, 1, &src, NULL);
    glCompileShader(s);
    GLint ok = 0;
    glGetShaderiv(s, GL_COMPILE_STATUS, &ok);
    if (!ok) {
        char log[1024];
        glGetShaderInfoLog(s, sizeof(log), NULL, log);
        fprintf(stderr, "Shader error: %s\n", log);
        exit(1);
    }
    return s;
}

static GLuint link_program(const char *vsrc, const char *fsrc) {
    GLuint vs = compile_shader(GL_VERTEX_SHADER, vsrc);
    GLuint fs = compile_shader(GL_FRAGMENT_SHADER, fsrc);
    GLuint p = glCreateProgram();
    glAttachShader(p, vs);
    glAttachShader(p, fs);
    glLinkProgram(p);
    GLint ok = 0;
    glGetProgramiv(p, GL_LINK_STATUS, &ok);
    if (!ok) {
        char log[1024];
        glGetProgramInfoLog(p, sizeof(log), NULL, log);
        fprintf(stderr, "Link error: %s\n", log);
        exit(1);
    }
    glDeleteShader(vs);
    glDeleteShader(fs);
    return p;
}

static GLuint make_tex(int w, int h, GLint internal_fmt, GLenum fmt, GLenum type) {
    GLuint t;
    glGenTextures(1, &t);
    glBindTexture(GL_TEXTURE_2D, t);
    glTexImage2D(GL_TEXTURE_2D, 0, internal_fmt, w, h, 0, fmt, type, NULL);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MIN_FILTER, GL_LINEAR);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MAG_FILTER, GL_LINEAR);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_S, GL_CLAMP_TO_EDGE);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_T, GL_CLAMP_TO_EDGE);
    return t;
}

static void renderer_resize(Renderer *r, int w, int h, int headless) {
    if (r->w == w && r->h == h) return;
    r->w = w;
    r->h = h;

    if (r->fbo_scene) {
        glDeleteFramebuffers(1, &r->fbo_scene);
        glDeleteFramebuffers(1, &r->fbo_comp);
        glDeleteFramebuffers(2, r->fbo_bloom);
        glDeleteTextures(1, &r->tex_color);
        glDeleteTextures(1, &r->tex_vol);
        glDeleteTextures(1, &r->tex_comp);
        glDeleteTextures(2, r->tex_bloom);
        if (r->fbo_out) {
            glDeleteFramebuffers(1, &r->fbo_out);
            glDeleteTextures(1, &r->tex_out);
        }
    }

    r->tex_color = make_tex(w, h, GL_RGBA16F, GL_RGBA, GL_HALF_FLOAT);
    r->tex_vol = make_tex(w, h, GL_RGBA16F, GL_RGBA, GL_HALF_FLOAT);
    glGenFramebuffers(1, &r->fbo_scene);
    glBindFramebuffer(GL_FRAMEBUFFER, r->fbo_scene);
    glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, r->tex_color, 0);
    glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT1, GL_TEXTURE_2D, r->tex_vol, 0);
    static const GLenum bufs[2] = {GL_COLOR_ATTACHMENT0, GL_COLOR_ATTACHMENT1};
    glDrawBuffers(2, bufs);

    r->tex_comp = make_tex(w, h, GL_RGBA16F, GL_RGBA, GL_HALF_FLOAT);
    glGenFramebuffers(1, &r->fbo_comp);
    glBindFramebuffer(GL_FRAMEBUFFER, r->fbo_comp);
    glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, r->tex_comp, 0);

    int bw = w / 2, bh = h / 2;
    glGenFramebuffers(2, r->fbo_bloom);
    for (int i = 0; i < 2; i++) {
        r->tex_bloom[i] = make_tex(bw, bh, GL_RGBA16F, GL_RGBA, GL_HALF_FLOAT);
        glBindFramebuffer(GL_FRAMEBUFFER, r->fbo_bloom[i]);
        glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, r->tex_bloom[i], 0);
    }

    if (headless) {
        r->tex_out = make_tex(w, h, GL_RGBA8, GL_RGBA, GL_UNSIGNED_BYTE);
        glGenFramebuffers(1, &r->fbo_out);
        glBindFramebuffer(GL_FRAMEBUFFER, r->fbo_out);
        glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, r->tex_out, 0);
    }
}

static void renderer_init(Renderer *r, int w, int h, int headless) {
    memset(r, 0, sizeof(*r));
    glGenVertexArrays(1, &r->vao);
    glBindVertexArray(r->vao);
    r->prog_scene = link_program(SH_QUAD_VERT, SH_SCENE_FRAG);
    r->prog_resolve = link_program(SH_QUAD_VERT, SH_RESOLVE_FRAG);
    r->prog_bloom = link_program(SH_QUAD_VERT, SH_BLOOM_FRAG);
    r->prog_post = link_program(SH_QUAD_VERT, SH_POST_FRAG);
    renderer_resize(r, w, h, headless);
}

static void renderer_draw(Renderer *r, int frame, int headless) {
    float t = (float)frame / 60.0f;
    int bw = r->w / 2, bh = r->h / 2;

    glBindVertexArray(r->vao);

    /* Pass 1: Raymarch + MRT (color + volumetric/depth) */
    glBindFramebuffer(GL_FRAMEBUFFER, r->fbo_scene);
    glViewport(0, 0, r->w, r->h);
    glUseProgram(r->prog_scene);
    glUniform2f(glGetUniformLocation(r->prog_scene, "uRes"), (float)r->w, (float)r->h);
    glUniform1f(glGetUniformLocation(r->prog_scene, "uTime"), t);
    glDrawArrays(GL_TRIANGLES, 0, 3);

    /* Pass 2: Edge-aware bilateral volumetric resolve */
    glBindFramebuffer(GL_FRAMEBUFFER, r->fbo_comp);
    glUseProgram(r->prog_resolve);
    glActiveTexture(GL_TEXTURE0);
    glBindTexture(GL_TEXTURE_2D, r->tex_color);
    glActiveTexture(GL_TEXTURE1);
    glBindTexture(GL_TEXTURE_2D, r->tex_vol);
    glUniform1i(glGetUniformLocation(r->prog_resolve, "uTex0"), 0);
    glUniform1i(glGetUniformLocation(r->prog_resolve, "uTex1"), 1);
    glUniform2f(glGetUniformLocation(r->prog_resolve, "uRes"), (float)r->w, (float)r->h);
    glDrawArrays(GL_TRIANGLES, 0, 3);

    /* Pass 3: Half-res bloom (extract+H -> V -> H -> V) */
    glViewport(0, 0, bw, bh);
    glUseProgram(r->prog_bloom);
    glUniform2f(glGetUniformLocation(r->prog_bloom, "uRes"), (float)bw, (float)bh);
    glUniform1i(glGetUniformLocation(r->prog_bloom, "uTex0"), 0);
    for (int p = 0; p < 4; p++) {
        glBindFramebuffer(GL_FRAMEBUFFER, r->fbo_bloom[p & 1]);
        glActiveTexture(GL_TEXTURE0);
        glBindTexture(GL_TEXTURE_2D, p == 0 ? r->tex_comp : r->tex_bloom[(p - 1) & 1]);
        glUniform1i(glGetUniformLocation(r->prog_bloom, "uPass"), p == 0 ? 0 : (p & 1 ? 1 : 2));
        glDrawArrays(GL_TRIANGLES, 0, 3);
    }

    /* Pass 4: Filmic tone map + bloom + SOLARIS title + Y-flip for readPixels */
    glBindFramebuffer(GL_FRAMEBUFFER, headless ? r->fbo_out : 0);
    glViewport(0, 0, r->w, r->h);
    glUseProgram(r->prog_post);
    glActiveTexture(GL_TEXTURE0);
    glBindTexture(GL_TEXTURE_2D, r->tex_comp);
    glActiveTexture(GL_TEXTURE1);
    glBindTexture(GL_TEXTURE_2D, r->tex_bloom[1]);
    glUniform1i(glGetUniformLocation(r->prog_post, "uTex0"), 0);
    glUniform1i(glGetUniformLocation(r->prog_post, "uTex1"), 1);
    glUniform2f(glGetUniformLocation(r->prog_post, "uRes"), (float)r->w, (float)r->h);
    glUniform1f(glGetUniformLocation(r->prog_post, "uTime"), t);
    glUniform1i(glGetUniformLocation(r->prog_post, "uFrame"), frame);
    glUniform1f(glGetUniformLocation(r->prog_post, "uFlipY"), headless ? 1.0f : 0.0f);
    glDrawArrays(GL_TRIANGLES, 0, 3);
}

static int init_egl(EGLDisplay *out_dpy, EGLContext *out_ctx, EGLSurface *out_surf) {
    EGLDisplay dpy = EGL_NO_DISPLAY;
    EGLint maj = 0, min = 0;

    dpy = eglGetPlatformDisplay(EGL_PLATFORM_SURFACELESS_MESA, EGL_DEFAULT_DISPLAY, NULL);
    if (dpy == EGL_NO_DISPLAY || !eglInitialize(dpy, &maj, &min)) {
        dpy = eglGetDisplay(EGL_DEFAULT_DISPLAY);
        if (dpy == EGL_NO_DISPLAY || !eglInitialize(dpy, &maj, &min)) {
            PFNEGLQUERYDEVICESEXTPROC qdev =
                (PFNEGLQUERYDEVICESEXTPROC)eglGetProcAddress("eglQueryDevicesEXT");
            EGLDeviceEXT devs[4];
            EGLint ndev = 0;
            if (qdev && qdev(4, devs, &ndev) && ndev > 0) {
                dpy = eglGetPlatformDisplay(EGL_PLATFORM_DEVICE_EXT, devs[0], NULL);
                if (dpy == EGL_NO_DISPLAY || !eglInitialize(dpy, &maj, &min)) return 0;
            } else {
                return 0;
            }
        }
    }

    if (!eglBindAPI(EGL_OPENGL_API)) return 0;
    static const EGLint cfg_attr[] = {
        EGL_RENDERABLE_TYPE, EGL_OPENGL_BIT,
        EGL_SURFACE_TYPE, EGL_PBUFFER_BIT,
        EGL_NONE
    };
    EGLConfig cfg;
    EGLint ncfg = 0;
    if (!eglChooseConfig(dpy, cfg_attr, &cfg, 1, &ncfg) || ncfg == 0) {
        static const EGLint sl_attr[] = {EGL_RENDERABLE_TYPE, EGL_OPENGL_BIT, EGL_NONE};
        if (!eglChooseConfig(dpy, sl_attr, &cfg, 1, &ncfg) || ncfg == 0) return 0;
    }

    static const EGLint ctx_attr[] = {
        EGL_CONTEXT_MAJOR_VERSION, 4,
        EGL_CONTEXT_MINOR_VERSION, 5,
        EGL_CONTEXT_OPENGL_PROFILE_MASK, EGL_CONTEXT_OPENGL_CORE_PROFILE_BIT,
        EGL_NONE
    };
    EGLContext ctx = eglCreateContext(dpy, cfg, EGL_NO_CONTEXT, ctx_attr);
    if (ctx == EGL_NO_CONTEXT) return 0;

    EGLSurface surf = EGL_NO_SURFACE;
    if (!eglMakeCurrent(dpy, EGL_NO_SURFACE, EGL_NO_SURFACE, ctx)) {
        static const EGLint pb_attr[] = {EGL_WIDTH, 1, EGL_HEIGHT, 1, EGL_NONE};
        surf = eglCreatePbufferSurface(dpy, cfg, pb_attr);
        if (surf == EGL_NO_SURFACE || !eglMakeCurrent(dpy, surf, surf, ctx)) return 0;
    }
    *out_dpy = dpy;
    *out_ctx = ctx;
    *out_surf = surf;
    return 1;
}

static int run_headless(int frame_start, int frame_count, int w, int h) {
    EGLDisplay dpy;
    EGLContext ctx;
    EGLSurface surf;
    if (!init_egl(&dpy, &ctx, &surf)) {
        fprintf(stderr, "Failed to initialize headless EGL OpenGL 4.5 context\n");
        return 1;
    }

    Renderer r;
    renderer_init(&r, w, h, 1);
    size_t sz = (size_t)w * (size_t)h * 4u;
    unsigned char *pix = (unsigned char *)malloc(sz);
    if (!pix) return 1;

    glPixelStorei(GL_PACK_ALIGNMENT, 1);
    for (int i = 0; i < frame_count; i++) {
        renderer_draw(&r, frame_start + i, 1);
        glBindFramebuffer(GL_FRAMEBUFFER, r.fbo_out);
        glReadPixels(0, 0, w, h, GL_RGBA, GL_UNSIGNED_BYTE, pix);
        if (fwrite(pix, 1, sz, stdout) != sz) {
            free(pix);
            return 1;
        }
    }
    fflush(stdout);
    free(pix);
    eglMakeCurrent(dpy, EGL_NO_SURFACE, EGL_NO_SURFACE, EGL_NO_CONTEXT);
    if (surf != EGL_NO_SURFACE) eglDestroySurface(dpy, surf);
    eglDestroyContext(dpy, ctx);
    eglTerminate(dpy);
    return 0;
}

static int run_audio_stdout(int music_only) {
    SolarisAudio a;
    solaris_audio_init(&a);
    const int chunk = 4096;
    float *buf = (float *)malloc((size_t)chunk * 2u * sizeof(float));
    if (!buf) return 1;
    int pos = 0;
    while (pos < SOLARIS_TOTAL_SAMPLES) {
        int n = SOLARIS_TOTAL_SAMPLES - pos;
        if (n > chunk) n = chunk;
        solaris_audio_render(&a, buf, n, pos, music_only);
        if (fwrite(buf, sizeof(float) * 2u, (size_t)n, stdout) != (size_t)n) {
            free(buf);
            solaris_audio_free(&a);
            return 1;
        }
        pos += n;
    }
    fflush(stdout);
    free(buf);
    solaris_audio_free(&a);
    return 0;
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

    SDL_Window *win = SDL_CreateWindow("SOLARIS", SDL_WINDOWPOS_CENTERED,
                                       SDL_WINDOWPOS_CENTERED, 1280, 720,
                                       SDL_WINDOW_OPENGL | SDL_WINDOW_SHOWN | SDL_WINDOW_RESIZABLE);
    if (!win) return 1;
    SDL_GLContext ctx = SDL_GL_CreateContext(win);
    if (!ctx) return 1;
    SDL_GL_SetSwapInterval(1);

    Renderer r;
    renderer_init(&r, 1280, 720, 0);

    SDL_AudioSpec want;
    memset(&want, 0, sizeof(want));
    want.freq = SOLARIS_SR;
    want.format = AUDIO_F32LSB;
    want.channels = 2;
    want.samples = 1024;
    SDL_AudioDeviceID dev = SDL_OpenAudioDevice(NULL, 0, &want, NULL, 0);
    SolarisAudio audio;
    solaris_audio_init(&audio);
    float abuf[2048 * 2];
    int audio_pos = 0;
    if (dev) SDL_PauseAudioDevice(dev, 0);

    int running = 1, paused = 0;
    uint32_t t0 = SDL_GetTicks();
    uint32_t pause_acc = 0, pause_start = 0;

    while (running) {
        SDL_Event ev;
        while (SDL_PollEvent(&ev)) {
            if (ev.type == SDL_QUIT) running = 0;
            else if (ev.type == SDL_KEYDOWN) {
                int sym = ev.key.keysym.sym;
                if (sym == SDLK_ESCAPE || sym == 'q') running = 0;
                else if (sym == SDLK_SPACE) {
                    paused = !paused;
                    if (paused) {
                        pause_start = SDL_GetTicks();
                        if (dev) SDL_PauseAudioDevice(dev, 1);
                    } else {
                        pause_acc += SDL_GetTicks() - pause_start;
                        if (dev) SDL_PauseAudioDevice(dev, 0);
                    }
                }
            }
        }

        if (!paused && dev) {
            while (SDL_GetQueuedAudioSize(dev) < (uint32_t)(SOLARIS_SR / 4) * 8u) {
                int rem = SOLARIS_TOTAL_SAMPLES - audio_pos;
                int n = rem < 2048 ? rem : 2048;
                solaris_audio_render(&audio, abuf, n, audio_pos, 0);
                SDL_QueueAudio(dev, abuf, (uint32_t)n * 8u);
                audio_pos += n;
                if (audio_pos >= SOLARIS_TOTAL_SAMPLES) {
                    audio_pos = 0;
                    solaris_audio_free(&audio);
                    solaris_audio_init(&audio);
                }
            }
        }

        int dw = 1280, dh = 720;
        SDL_GL_GetDrawableSize(win, &dw, &dh);
        if (dw > 0 && dh > 0) renderer_resize(&r, dw, dh, 0);

        uint32_t now = paused ? pause_start : SDL_GetTicks();
        double elapsed = (double)(now - t0 - pause_acc) * 0.001;
        int frame = ((int)(elapsed * 60.0)) % TOTAL_FRAMES;
        renderer_draw(&r, frame, 0);
        SDL_GL_SwapWindow(win);
        if (paused) SDL_Delay(16);
    }

    if (dev) SDL_CloseAudioDevice(dev);
    solaris_audio_free(&audio);
    SDL_GL_DeleteContext(ctx);
    SDL_DestroyWindow(win);
    SDL_Quit();
    return 0;
}

static int parse_frame(const char *s, int *out) {
    if (!s || !*s) return 0;
    long v = 0;
    for (const char *p = s; *p; p++) {
        if (*p < '0' || *p > '9') return 0;
        v = v * 10 + (*p - '0');
        if (v >= TOTAL_FRAMES) return 0;
    }
    *out = (int)v;
    return 1;
}

int main(int argc, char **argv) {
    if (argc == 1) return run_live();

    if (argc == 2 && strcmp(argv[1], "audio") == 0) return run_audio_stdout(0);
    if (argc == 2 && strcmp(argv[1], "music") == 0) return run_audio_stdout(1);

    int w = 1280, h = 720;
    if (argc == 3) {
        if (strcmp(argv[2], "4k") != 0) {
            fprintf(stderr, "Unknown option: %s\n", argv[2]);
            return 1;
        }
        w = 3840;
        h = 2160;
    } else if (argc > 3) {
        fprintf(stderr, "Too many arguments\n");
        return 1;
    }

    if (strcmp(argv[1], "video") == 0) return run_headless(0, TOTAL_FRAMES, w, h);

    int frame = 0;
    if (parse_frame(argv[1], &frame)) return run_headless(frame, 1, w, h);

    fprintf(stderr, "Invalid argument: %s\n", argv[1]);
    return 1;
}

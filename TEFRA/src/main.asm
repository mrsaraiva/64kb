; Pure x86-64 NASM Host & CLI Entrypoint for Demo 38: TEFRA
; Zero C, zero gcc, zero libm — links only against SDL2, EGL, GL, and libc.

BITS 64
default rel

%define WIDTH_HD      1280
%define HEIGHT_HD     720
%define WIDTH_4K      3840
%define HEIGHT_4K     2160
%define TOTAL_FRAMES  4080
%define AUDIO_BYTES   (48000 * 68 * 2 * 4)

; EGL constants
%define EGL_PLATFORM_SURFACELESS_MESA     0x31DD
%define EGL_OPENGL_API                    0x30A2
%define EGL_OPENGL_BIT                    0x0008
%define EGL_RENDERABLE_TYPE               0x3040
%define EGL_SURFACE_TYPE                  0x3033
%define EGL_PBUFFER_BIT                   0x0001
%define EGL_RED_SIZE                      0x3024
%define EGL_GREEN_SIZE                    0x3023
%define EGL_BLUE_SIZE                     0x3022
%define EGL_ALPHA_SIZE                    0x3021
%define EGL_WIDTH                         0x3057
%define EGL_HEIGHT                        0x3056
%define EGL_NONE                          0x3038
%define EGL_CONTEXT_MAJOR_VERSION         0x3098
%define EGL_CONTEXT_MINOR_VERSION         0x30FB
%define EGL_CONTEXT_OPENGL_PROFILE_MASK   0x30FD
%define EGL_CONTEXT_OPENGL_CORE_PROFILE_BIT 0x00000001

; SDL2 constants
%define SDL_INIT_AUDIO                    0x00000010
%define SDL_INIT_VIDEO                    0x00000020
%define SDL_WINDOW_OPENGL                 0x00000002
%define SDL_WINDOW_SHOWN                  0x00000004
%define SDL_WINDOWPOS_CENTERED            0x2FFF0000
%define SDL_GL_DOUBLEBUFFER               5
%define SDL_GL_CONTEXT_MAJOR_VERSION      17
%define SDL_GL_CONTEXT_MINOR_VERSION      18
%define SDL_GL_CONTEXT_PROFILE_MASK       21
%define SDL_GL_CONTEXT_PROFILE_CORE       1
%define SDL_QUIT                          0x100
%define SDL_KEYDOWN                       0x300
%define SDLK_ESCAPE                       27
%define SDLK_Q                            'q'
%define AUDIO_F32LSB                      0x8120

extern malloc
extern free
extern strcmp
extern strtol
extern exit

extern eglGetPlatformDisplay
extern eglGetDisplay
extern eglInitialize
extern eglBindAPI
extern eglChooseConfig
extern eglCreateContext
extern eglCreatePbufferSurface
extern eglMakeCurrent
extern eglGetProcAddress
extern eglDestroySurface
extern eglDestroyContext
extern eglTerminate

extern SDL_Init
extern SDL_Quit
extern SDL_CreateWindow
extern SDL_DestroyWindow
extern SDL_GL_SetAttribute
extern SDL_GL_CreateContext
extern SDL_GL_DeleteContext
extern SDL_GL_SetSwapInterval
extern SDL_GL_SwapWindow
extern SDL_GL_GetProcAddress
extern SDL_PollEvent
extern SDL_GetTicks
extern SDL_OpenAudioDevice
extern SDL_PauseAudioDevice
extern SDL_CloseAudioDevice
extern SDL_QueueAudio

%include "shaders_gen.inc"
%include "score.asm"
%include "gpu.asm"

section .rodata
    str_audio:   db "audio", 0
    str_music:   db "music", 0
    str_video:   db "video", 0
    str_4k:      db "4k", 0
    str_title:   db "TEFRA", 0

    align 4
    egl_cfg_attrs:
        dd EGL_RENDERABLE_TYPE, EGL_OPENGL_BIT
        dd EGL_RED_SIZE, 8, EGL_GREEN_SIZE, 8, EGL_BLUE_SIZE, 8, EGL_ALPHA_SIZE, 8
        dd EGL_NONE
    egl_cfg_pbuf:
        dd EGL_SURFACE_TYPE, EGL_PBUFFER_BIT
        dd EGL_RENDERABLE_TYPE, EGL_OPENGL_BIT
        dd EGL_NONE
    egl_ctx_attrs:
        dd EGL_CONTEXT_MAJOR_VERSION, 4
        dd EGL_CONTEXT_MINOR_VERSION, 5
        dd EGL_CONTEXT_OPENGL_PROFILE_MASK, EGL_CONTEXT_OPENGL_CORE_PROFILE_BIT
        dd EGL_NONE
    egl_pb_attrs:
        dd EGL_WIDTH, 1, EGL_HEIGHT, 1, EGL_NONE

    c_60:        dd 60.0
    c_ms_to_s:   dd 0.001
    c_68:        dd 68.0

section .text
global _start

; int write_all(int fd=edi, const void *buf=rsi, size_t len=rdx) -> eax (1=ok, 0=err)
write_all:
    push    rbx
    push    r12
    push    r13
    mov     ebx, edi
    mov     r12, rsi
    mov     r13, rdx
.loop:
    test    r13, r13
    jz      .ok
    mov     eax, 1                  ; sys_write
    mov     edi, ebx
    mov     rsi, r12
    mov     rdx, r13
    syscall
    cmp     rax, -4                 ; -EINTR
    je      .loop
    cmp     rax, 0
    jle     .fail
    add     r12, rax
    sub     r13, rax
    jmp     .loop
.ok:
    mov     eax, 1
    jmp     .ret
.fail:
    xor     eax, eax
.ret:
    pop     r13
    pop     r12
    pop     rbx
    ret

; int parse_frame(const char *s=rdi, int *out=rsi) -> eax (1=ok, 0=invalid)
parse_frame:
    push    rbx
    push    r12
    sub     rsp, 24                 ; 8 + 16 + 24 = 48 (16-byte aligned)
    mov     r12, rsi
    test    rdi, rdi
    jz      .bad
    movzx   eax, byte [rdi]
    cmp     al, '0'
    jb      .bad
    cmp     al, '9'
    ja      .bad
    lea     rsi, [rsp]
    mov     edx, 10
    call    strtol
    mov     rcx, [rsp]
    test    rcx, rcx
    jz      .bad
    cmp     byte [rcx], 0
    jne     .bad
    cmp     rax, 0
    jl      .bad
    cmp     rax, TOTAL_FRAMES
    jge     .bad
    mov     [r12], eax
    mov     eax, 1
    jmp     .ret
.bad:
    xor     eax, eax
.ret:
    add     rsp, 24
    pop     r12
    pop     rbx
    ret

; void do_audio(int include_sfx = edi) -> exits
do_audio:
    push    rbp
    mov     rbp, rsp
    push    rbx
    push    r12
    mov     ebx, edi

    mov     edi, AUDIO_BYTES
    call    malloc
    test    rax, rax
    jz      .err
    mov     r12, rax

    mov     rdi, r12
    mov     esi, AUDIO_TOTAL_FRAMES
    mov     edx, ebx
    call    render_audio_buffer

    mov     edi, 1
    mov     rsi, r12
    mov     edx, AUDIO_BYTES
    call    write_all
    mov     ebx, eax

    mov     rdi, r12
    call    free

    xor     edi, edi
    test    ebx, ebx
    jnz     .exit
.err:
    mov     edi, 1
.exit:
    call    exit

; int run_headless(int start_frame=edi, int frame_count=esi, int w=edx, int h=ecx)
run_headless:
    push    rbp
    push    rbx
    push    r12
    push    r13
    push    r14
    push    r15
    mov     rbp, rsp
    sub     rsp, 72                 ; 8 + 48 + 72 = 128 (16-byte aligned)

    mov     [rbp - 8], edi          ; start_frame
    mov     [rbp - 12], esi         ; frame_count
    mov     [rbp - 16], edx         ; w
    mov     [rbp - 20], ecx         ; h
    call    cm_unpack               ; Shaders, before any driver code runs.

    mov     edi, EGL_PLATFORM_SURFACELESS_MESA
    xor     esi, esi
    xor     edx, edx
    call    eglGetPlatformDisplay
    mov     r12, rax                ; dpy
    test    r12, r12
    jz      .try_default_dpy
    mov     rdi, r12
    xor     esi, esi
    xor     edx, edx
    call    eglInitialize
    test    eax, eax
    jnz     .egl_inited

.try_default_dpy:
    xor     edi, edi
    call    eglGetDisplay
    mov     r12, rax
    test    r12, r12
    jz      .fail
    mov     rdi, r12
    xor     esi, esi
    xor     edx, edx
    call    eglInitialize
    test    eax, eax
    jz      .fail

.egl_inited:
    mov     edi, EGL_OPENGL_API
    call    eglBindAPI
    test    eax, eax
    jz      .fail

    mov     rdi, r12
    lea     rsi, [rel egl_cfg_attrs]
    lea     rdx, [rbp - 32]         ; cfg
    mov     ecx, 1
    lea     r8, [rbp - 36]          ; ncfg
    call    eglChooseConfig
    test    eax, eax
    jz      .try_pbuf_cfg
    cmp     dword [rbp - 36], 0
    jnz     .cfg_ok

.try_pbuf_cfg:
    mov     rdi, r12
    lea     rsi, [rel egl_cfg_pbuf]
    lea     rdx, [rbp - 32]
    mov     ecx, 1
    lea     r8, [rbp - 36]
    call    eglChooseConfig
    test    eax, eax
    jz      .fail
    cmp     dword [rbp - 36], 0
    jz      .fail

.cfg_ok:
    mov     rdi, r12
    mov     rsi, [rbp - 32]
    xor     edx, edx
    lea     rcx, [rel egl_ctx_attrs]
    call    eglCreateContext
    mov     r13, rax                ; ctx
    test    r13, r13
    jz      .fail

    xor     r14d, r14d              ; surf = EGL_NO_SURFACE
    mov     rdi, r12
    xor     esi, esi
    xor     edx, edx
    mov     rcx, r13
    call    eglMakeCurrent
    test    eax, eax
    jnz     .cur_ok

    mov     rdi, r12
    mov     rsi, [rbp - 32]
    lea     rdx, [rel egl_pb_attrs]
    call    eglCreatePbufferSurface
    mov     r14, rax
    test    r14, r14
    jz      .fail
    mov     rdi, r12
    mov     rsi, r14
    mov     rdx, r14
    mov     rcx, r13
    call    eglMakeCurrent
    test    eax, eax
    jz      .fail

.cur_ok:
    lea     rdi, [rel eglGetProcAddress]
    call    load_gl_procs
    test    eax, eax
    jz      .fail

    mov     edi, [rbp - 16]         ; w
    mov     esi, [rbp - 20]         ; h
    mov     edx, 1                  ; create_out_fbo = 1
    call    init_renderer

    mov     eax, [rbp - 16]
    imul    eax, [rbp - 20]
    shl     rax, 2                  ; frame_bytes = w * h * 4
    mov     [rbp - 48], rax
    mov     rdi, rax
    call    malloc
    test    rax, rax
    jz      .fail
    mov     r15, rax                ; pixels

    mov     edi, 0x0D05             ; GL_PACK_ALIGNMENT
    mov     esi, 1
    call    glPixelStorei

%ifdef START_FRAME
    mov     dword [rbp - 8], START_FRAME    ; tools/bench.py times one shot
%endif
    xor     ebx, ebx                ; i = 0
.frame_loop:
    cmp     ebx, [rbp - 12]
    jge     .frames_done
    mov     eax, [rbp - 8]
    add     eax, ebx
    cvtsi2ss xmm0, eax
    divss   xmm0, [rel c_60]
    mov     edi, 1                  ; flip = 1
    call    render_frame

    xor     edi, edi
    xor     esi, esi
    mov     edx, [rbp - 16]
    mov     ecx, [rbp - 20]
    mov     r8d, 0x1908             ; GL_RGBA
    mov     r9d, 0x1401             ; GL_UNSIGNED_BYTE
    sub     rsp, 16
    mov     [rsp], r15
    call    glReadPixels
    add     rsp, 16

    mov     edi, 1
    mov     rsi, r15
    mov     rdx, [rbp - 48]
    call    write_all
    test    eax, eax
    jz      .fail_free

    inc     ebx
    jmp     .frame_loop

.frames_done:
    mov     rdi, r15
    call    free
    mov     rdi, r12
    xor     esi, esi
    xor     edx, edx
    xor     ecx, ecx
    call    eglMakeCurrent
    test    r14, r14
    jz      .no_pb_destroy
    mov     rdi, r12
    mov     rsi, r14
    call    eglDestroySurface
.no_pb_destroy:
    mov     rdi, r12
    mov     rsi, r13
    call    eglDestroyContext
    mov     rdi, r12
    call    eglTerminate
    xor     eax, eax
    jmp     .ret
.fail_free:
    mov     rdi, r15
    call    free
.fail:
    mov     eax, 1
.ret:
    add     rsp, 72
    pop     r15
    pop     r14
    pop     r13
    pop     r12
    pop     rbx
    pop     rbp
    ret

; int run_live(void)
run_live:
    push    rbp
    push    rbx
    push    r12
    push    r13
    push    r14
    push    r15
    mov     rbp, rsp
    sub     rsp, 136                ; 8 + 48 + 136 = 192 (16-byte aligned)
    ; Locals: [rbp-40..rbp-9] = SDL_AudioSpec (32B), [rbp-104..rbp-41] = SDL_Event (64B)

    call    cm_unpack               ; Shaders, before any driver code runs.

    mov     edi, SDL_INIT_VIDEO | SDL_INIT_AUDIO
    call    SDL_Init
    test    eax, eax
    jnz     .fail

    mov     edi, SDL_GL_CONTEXT_MAJOR_VERSION
    mov     esi, 4
    call    SDL_GL_SetAttribute
    mov     edi, SDL_GL_CONTEXT_MINOR_VERSION
    mov     esi, 5
    call    SDL_GL_SetAttribute
    mov     edi, SDL_GL_CONTEXT_PROFILE_MASK
    mov     esi, SDL_GL_CONTEXT_PROFILE_CORE
    call    SDL_GL_SetAttribute
    mov     edi, SDL_GL_DOUBLEBUFFER
    mov     esi, 1
    call    SDL_GL_SetAttribute

    lea     rdi, [rel str_title]
    mov     esi, SDL_WINDOWPOS_CENTERED
    mov     edx, SDL_WINDOWPOS_CENTERED
    mov     ecx, WIDTH_HD
    mov     r8d, HEIGHT_HD
    mov     r9d, SDL_WINDOW_OPENGL | SDL_WINDOW_SHOWN
    call    SDL_CreateWindow
    mov     r12, rax                ; win
    test    r12, r12
    jz      .fail_quit

    mov     rdi, r12
    call    SDL_GL_CreateContext
    mov     r13, rax                ; glctx
    test    r13, r13
    jz      .fail_win

    mov     edi, 1
    call    SDL_GL_SetSwapInterval

    lea     rdi, [rel SDL_GL_GetProcAddress]
    call    load_gl_procs
    test    eax, eax
    jz      .fail_gl

    mov     edi, WIDTH_HD
    mov     esi, HEIGHT_HD
    xor     edx, edx
    call    init_renderer

    mov     edi, AUDIO_BYTES
    call    malloc
    mov     r14, rax                ; pcm
    test    r14, r14
    jz      .fail_gl

    mov     rdi, r14
    mov     esi, AUDIO_TOTAL_FRAMES
    mov     edx, 1
    call    render_audio_buffer

    ; Zero SDL_AudioSpec [rbp-40 .. rbp-9]
    lea     rdi, [rbp - 40]
    xor     eax, eax
    mov     ecx, 8
    rep     stosd
    mov     dword [rbp - 40], AUDIO_SAMPLE_RATE
    mov     word  [rbp - 36], AUDIO_F32LSB
    mov     byte  [rbp - 34], 2
    mov     word  [rbp - 32], 1024

    xor     edi, edi
    xor     esi, esi
    lea     rdx, [rbp - 40]
    xor     ecx, ecx
    xor     r8d, r8d
    call    SDL_OpenAudioDevice
    mov     r15d, eax               ; dev
    test    r15d, r15d
    jz      .no_audio
    mov     edi, r15d
    mov     rsi, r14
    mov     edx, AUDIO_BYTES
    call    SDL_QueueAudio
    mov     edi, r15d
    xor     esi, esi
    call    SDL_PauseAudioDevice
.no_audio:

    call    SDL_GetTicks
    mov     ebx, eax                ; t0

.live_loop:
.poll:
    lea     rdi, [rbp - 104]
    call    SDL_PollEvent
    test    eax, eax
    jz      .poll_done
    mov     eax, [rbp - 104]        ; ev.type
    cmp     eax, SDL_QUIT
    je      .live_end
    cmp     eax, SDL_KEYDOWN
    jne     .poll
    mov     eax, [rbp - 84]         ; ev.key.sym (offset +20 from -104 = -84)
    cmp     eax, SDLK_ESCAPE
    je      .live_end
    cmp     eax, SDLK_Q
    je      .live_end
    jmp     .poll
.poll_done:

    call    SDL_GetTicks
    sub     eax, ebx
    cvtsi2ss xmm0, eax
    mulss   xmm0, [rel c_ms_to_s]
    comiss  xmm0, [rel c_68]
    jae     .live_end

    xor     edi, edi                ; flip = 0
    call    render_frame
    mov     rdi, r12
    call    SDL_GL_SwapWindow
    jmp     .live_loop

.live_end:
    test    r15d, r15d
    jz      .skip_aud_close
    mov     edi, r15d
    call    SDL_CloseAudioDevice
.skip_aud_close:
    mov     rdi, r14
    call    free
    mov     rdi, r13
    call    SDL_GL_DeleteContext
    mov     rdi, r12
    call    SDL_DestroyWindow
    call    SDL_Quit
    xor     eax, eax
    jmp     .ret

.fail_gl:
    mov     rdi, r13
    call    SDL_GL_DeleteContext
.fail_win:
    mov     rdi, r12
    call    SDL_DestroyWindow
.fail_quit:
    call    SDL_Quit
.fail:
    mov     eax, 1
.ret:
    add     rsp, 136
    pop     r15
    pop     r14
    pop     r13
    pop     r12
    pop     rbx
    pop     rbp
    ret

_start:
    mov     r12, [rsp]              ; argc
    lea     r13, [rsp + 8]          ; argv
    and     rsp, -16                ; 16-byte align stack

    cmp     r12, 1
    jne     .not_live
    call    run_live
    mov     edi, eax
    call    exit

.not_live:
    cmp     r12, 2
    jne     .chk_headless
    mov     rdi, [r13 + 8]
    lea     rsi, [rel str_audio]
    call    strcmp
    test    eax, eax
    jnz     .chk_music
    mov     edi, 1
    call    do_audio

.chk_music:
    mov     rdi, [r13 + 8]
    lea     rsi, [rel str_music]
    call    strcmp
    test    eax, eax
    jnz     .chk_headless
    xor     edi, edi
    call    do_audio

.chk_headless:
    cmp     r12, 3
    ja      .bad_args
    xor     r14d, r14d              ; is_4k = 0
    cmp     r12, 3
    jne     .dim_ready
    mov     rdi, [r13 + 16]
    lea     rsi, [rel str_4k]
    call    strcmp
    test    eax, eax
    jnz     .bad_args
    mov     r14d, 1

.dim_ready:
    mov     r15d, WIDTH_HD
    mov     ebx, HEIGHT_HD
    test    r14d, r14d
    jz      .chk_video
    mov     r15d, WIDTH_4K
    mov     ebx, HEIGHT_4K

.chk_video:
    mov     rdi, [r13 + 8]
    lea     rsi, [rel str_video]
    call    strcmp
    test    eax, eax
    jnz     .chk_frame
    xor     edi, edi
    mov     esi, TOTAL_FRAMES
    mov     edx, r15d
    mov     ecx, ebx
    call    run_headless
    mov     edi, eax
    call    exit

.chk_frame:
    sub     rsp, 16
    mov     rdi, [r13 + 8]
    lea     rsi, [rsp]
    call    parse_frame
    test    eax, eax
    jz      .bad_args
    mov     edi, [rsp]
    add     rsp, 16
    mov     esi, 1
    mov     edx, r15d
    mov     ecx, ebx
    call    run_headless
    mov     edi, eax
    call    exit

.bad_args:
    mov     edi, 1
    call    exit

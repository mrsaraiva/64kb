; Pure x86-64 NASM entry point, CLI, EGL offscreen & SDL2 live host for Glassworks

bits 64
default rel

%define EGL_NO_CONTEXT                      0
%define EGL_NO_SURFACE                      0
%define EGL_NO_DISPLAY                      0
%define EGL_DEFAULT_DISPLAY                 0
%define EGL_OPENGL_API                      0x30A2
%define EGL_OPENGL_BIT                      0x0008
%define EGL_PBUFFER_BIT                     0x0001
%define EGL_SURFACE_TYPE                    0x3033
%define EGL_RENDERABLE_TYPE                 0x3040
%define EGL_RED_SIZE                        0x3024
%define EGL_GREEN_SIZE                      0x3023
%define EGL_BLUE_SIZE                       0x3022
%define EGL_ALPHA_SIZE                      0x3021
%define EGL_WIDTH                           0x3057
%define EGL_HEIGHT                          0x3056
%define EGL_NONE                            0x3038
%define EGL_CONTEXT_MAJOR_VERSION           0x3098
%define EGL_CONTEXT_MINOR_VERSION           0x30FB
%define EGL_CONTEXT_OPENGL_PROFILE_MASK     0x30FD
%define EGL_CONTEXT_OPENGL_CORE_PROFILE_BIT 0x00000001
%define EGL_PLATFORM_SURFACELESS_MESA       0x31DD

%define SDL_INIT_VIDEO                      0x00000020
%define SDL_INIT_AUDIO                      0x00000010
%define SDL_WINDOWPOS_CENTERED              0x2FFF0000
%define SDL_WINDOW_OPENGL                   0x00000002
%define SDL_GL_DOUBLEBUFFER                 5
%define SDL_GL_CONTEXT_MAJOR_VERSION        17
%define SDL_GL_CONTEXT_MINOR_VERSION        18
%define SDL_GL_CONTEXT_PROFILE_MASK         21
%define SDL_GL_CONTEXT_PROFILE_CORE         0x0001
%define AUDIO_F32LSB                        0x8120
%define SDL_QUIT_EV                         0x100
%define SDL_KEYDOWN_EV                      0x300
%define SDLK_ESCAPE_KEY                     27

extern __libc_start_main
extern malloc
extern free
extern strcmp

extern eglGetPlatformDisplay
extern eglGetDisplay
extern eglInitialize
extern eglBindAPI
extern eglChooseConfig
extern eglCreatePbufferSurface
extern eglCreateContext
extern eglMakeCurrent
extern eglDestroySurface
extern eglDestroyContext
extern eglTerminate

extern SDL_Init
extern SDL_Quit
extern SDL_GL_SetAttribute
extern SDL_CreateWindow
extern SDL_DestroyWindow
extern SDL_GL_CreateContext
extern SDL_GL_DeleteContext
extern SDL_GL_SetSwapInterval
extern SDL_GL_SwapWindow
extern SDL_OpenAudioDevice
extern SDL_CloseAudioDevice
extern SDL_PauseAudioDevice
extern SDL_QueueAudio
extern SDL_PollEvent
extern SDL_GetTicks
extern SDL_Delay

extern glReadPixels
extern glFinish

%include "score.asm"
%include "gpu.asm"

section .rodata
str_audio:    db "audio", 0
str_music:    db "music", 0
str_video:    db "video", 0
str_4k:       db "4k", 0
str_title:    db "GLASSWORKS", 0

err_usage:    db "Usage: glassworks [<frame> [4k] | video [4k] | audio | music]", 10
err_usage_l:  equ $ - err_usage
err_egl:      db "EGL failed", 10
err_egl_l:    equ $ - err_egl
err_sdl:      db "SDL failed", 10
err_sdl_l:    equ $ - err_sdl

align 4
egl_ctx_attr:
    dd EGL_CONTEXT_MAJOR_VERSION, 4
    dd EGL_CONTEXT_MINOR_VERSION, 5
    dd EGL_CONTEXT_OPENGL_PROFILE_MASK, EGL_CONTEXT_OPENGL_CORE_PROFILE_BIT
    dd EGL_NONE

egl_cfg_attr:
    dd EGL_SURFACE_TYPE, EGL_PBUFFER_BIT
    dd EGL_RENDERABLE_TYPE, EGL_OPENGL_BIT
    dd EGL_RED_SIZE, 8
    dd EGL_GREEN_SIZE, 8
    dd EGL_BLUE_SIZE, 8
    dd EGL_ALPHA_SIZE, 8
    dd EGL_NONE

egl_pb_attr:
    dd EGL_WIDTH, 1
    dd EGL_HEIGHT, 1
    dd EGL_NONE

section .text

global _start
_start:
    xor ebp, ebp
    mov r9, rdx
    pop rsi
    mov rdx, rsp
    and rsp, -16
    push rax
    push rsp
    xor r8d, r8d
    xor ecx, ecx
    lea rdi, [rel main]
    call __libc_start_main wrt ..plt
    hlt

; write_all(edi=fd, rsi=buf, rdx=len) -> eax (0 ok, -1 err)
write_all:
    mov r8, rsi
    mov r9, rdx
.wloop:
    test r9, r9
    jz .wok
    mov eax, 1               ; sys_write
    mov rsi, r8
    mov rdx, r9
    syscall
    cmp rax, -4              ; -EINTR
    je .wloop
    test rax, rax
    jle .wfail
    add r8, rax
    sub r9, rax
    jmp .wloop
.wok:
    xor eax, eax
    ret
.wfail:
    mov eax, -1
    ret

; print_err(rsi=msg, rdx=len) -> eax=1
print_err_ret1:
    mov edi, 2
    call write_all
    mov eax, 1
    ret

; parse_frame_arg(rdi=str, rsi=&out_frame) -> eax (0 ok, -1 err)
parse_frame_arg:
    test rdi, rdi
    jz .p_fail
    movzx eax, byte [rdi]
    test al, al
    jz .p_fail
    xor ecx, ecx             ; v = 0
.p_loop:
    movzx eax, byte [rdi]
    test al, al
    jz .p_ok
    sub al, '0'
    cmp al, 9
    ja .p_fail
    imul rcx, rcx, 10
    movzx eax, al
    add rcx, rax
    cmp rcx, TOTAL_FRAMES
    jge .p_fail
    inc rdi
    jmp .p_loop
.p_ok:
    mov [rsi], ecx
    xor eax, eax
    ret
.p_fail:
    mov eax, -1
    ret

; run_headless(edi=single_frame, esi=is_video, edx=is_4k) -> eax
run_headless:
    push rbx
    push rbp
    push r12
    push r13
    push r14
    push r15
    sub rsp, 56
    ; [rsp+0]  7th arg to glReadPixels (pixels)
    ; [rsp+16] dpy, [rsp+24] surf, [rsp+32] ctx
    ; [rsp+40] cfg, [rsp+44] ncfg
    ; [rsp+48] frame_bytes (qword)

    mov r12d, edi            ; single_frame
    mov r13d, esi            ; is_video
    test edx, edx
    jnz .use_4k
    mov r14d, DEMO_W
    mov r15d, DEMO_H
    jmp .got_dim
.use_4k:
    mov r14d, UHD_W
    mov r15d, UHD_H
.got_dim:
    ; eglGetPlatformDisplay(EGL_PLATFORM_SURFACELESS_MESA, 0, NULL)
    mov edi, EGL_PLATFORM_SURFACELESS_MESA
    xor esi, esi
    xor edx, edx
    call eglGetPlatformDisplay wrt ..plt
    mov [rsp + 16], rax
    test rax, rax
    jz .try_default_dpy
    mov rdi, rax
    xor esi, esi
    xor edx, edx
    call eglInitialize wrt ..plt
    test eax, eax
    jnz .dpy_ok

.try_default_dpy:
    xor edi, edi
    call eglGetDisplay wrt ..plt
    mov [rsp + 16], rax
    test rax, rax
    jz .egl_fail
    mov rdi, rax
    xor esi, esi
    xor edx, edx
    call eglInitialize wrt ..plt
    test eax, eax
    jz .egl_fail

.dpy_ok:
    mov edi, EGL_OPENGL_API
    call eglBindAPI wrt ..plt

    mov qword [rsp + 24], 0  ; surf = EGL_NO_SURFACE
    mov rdi, [rsp + 16]
    xor esi, esi
    xor edx, edx
    lea rcx, [rel egl_ctx_attr]
    call eglCreateContext wrt ..plt
    mov [rsp + 32], rax
    test rax, rax
    jnz .ctx_ok

    ; Fallback pbuffer
    mov rdi, [rsp + 16]
    lea rsi, [rel egl_cfg_attr]
    lea rdx, [rsp + 40]
    mov ecx, 1
    lea r8, [rsp + 44]
    call eglChooseConfig wrt ..plt
    test eax, eax
    jz .egl_fail
    cmp dword [rsp + 44], 0
    je .egl_fail

    mov rdi, [rsp + 16]
    mov rsi, [rsp + 40]
    lea rdx, [rel egl_pb_attr]
    call eglCreatePbufferSurface wrt ..plt
    mov [rsp + 24], rax

    mov rdi, [rsp + 16]
    mov rsi, [rsp + 40]
    xor edx, edx
    lea rcx, [rel egl_ctx_attr]
    call eglCreateContext wrt ..plt
    mov [rsp + 32], rax
    test rax, rax
    jz .egl_fail

.ctx_ok:
    mov rdi, [rsp + 16]
    mov rsi, [rsp + 24]
    mov rdx, rsi
    mov rcx, [rsp + 32]
    call eglMakeCurrent wrt ..plt
    test eax, eax
    jz .egl_fail

    xor edi, edi
    call load_gl_procs

    mov edi, r14d
    mov esi, r15d
    mov edx, 1
    call init_pipeline

    imul eax, r14d, 4
    imul rax, r15
    mov [rsp + 48], rax      ; frame_bytes
    mov rdi, rax
    call malloc wrt ..plt
    test rax, rax
    jz .egl_fail
    mov rbp, rax             ; pixels

    ; fStart in ebx, fEnd in r12d
    test r13d, r13d
    jnz .vid_range
    mov ebx, r12d
    lea r12d, [rbx + 1]
    jmp .frame_loop
.vid_range:
    xor ebx, ebx
    mov r12d, TOTAL_FRAMES

.frame_loop:
    mov edi, ebx
    mov esi, 1
    call render_frame
    call glFinish wrt ..plt

    xor edi, edi
    xor esi, esi
    mov edx, r14d
    mov ecx, r15d
    mov r8d, GL_RGBA
    mov r9d, GL_UNSIGNED_BYTE
    mov [rsp + 0], rbp
    call glReadPixels wrt ..plt

    mov edi, 1               ; STDOUT_FILENO
    mov rsi, rbp
    mov rdx, [rsp + 48]
    call write_all
    test eax, eax
    jnz .write_fail

    inc ebx
    cmp ebx, r12d
    jl .frame_loop

    mov rdi, rbp
    call free wrt ..plt

    mov rdi, [rsp + 16]
    xor esi, esi
    xor edx, edx
    xor ecx, ecx
    call eglMakeCurrent wrt ..plt
    cmp qword [rsp + 24], 0
    je .no_pb_destroy
    mov rdi, [rsp + 16]
    mov rsi, [rsp + 24]
    call eglDestroySurface wrt ..plt
.no_pb_destroy:
    mov rdi, [rsp + 16]
    mov rsi, [rsp + 32]
    call eglDestroyContext wrt ..plt
    mov rdi, [rsp + 16]
    call eglTerminate wrt ..plt

    xor eax, eax
    jmp .head_exit

.write_fail:
    mov rdi, rbp
    call free wrt ..plt
    mov eax, 1
    jmp .head_exit

.egl_fail:
    lea rsi, [rel err_egl]
    mov edx, err_egl_l
    call print_err_ret1

.head_exit:
    add rsp, 56
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbp
    pop rbx
    ret

; run_live(void) -> eax
run_live:
    push rbx
    push rbp
    push r12
    push r13
    push r14
    push r15
    sub rsp, 104
    ; [rsp+0..31]  SDL_AudioSpec want
    ; [rsp+32..87] SDL_Event ev
    ; [rsp+88]     adev (dword), [rsp+92] t0 (dword)

    mov edi, GW_TOTAL_SAMPLES * 4
    call malloc wrt ..plt
    test rax, rax
    jz .live_err_nomem
    mov r12, rax             ; audio_buf

    mov rdi, r12
    mov esi, 1
    call gw_synth_audio

    mov edi, SDL_INIT_VIDEO | SDL_INIT_AUDIO
    call SDL_Init wrt ..plt
    test eax, eax
    jnz .live_err_sdl

    mov edi, SDL_GL_CONTEXT_MAJOR_VERSION
    mov esi, 4
    call SDL_GL_SetAttribute wrt ..plt
    mov edi, SDL_GL_CONTEXT_MINOR_VERSION
    mov esi, 5
    call SDL_GL_SetAttribute wrt ..plt
    mov edi, SDL_GL_CONTEXT_PROFILE_MASK
    mov esi, SDL_GL_CONTEXT_PROFILE_CORE
    call SDL_GL_SetAttribute wrt ..plt
    mov edi, SDL_GL_DOUBLEBUFFER
    mov esi, 1
    call SDL_GL_SetAttribute wrt ..plt

    lea rdi, [rel str_title]
    mov esi, SDL_WINDOWPOS_CENTERED
    mov edx, SDL_WINDOWPOS_CENTERED
    mov ecx, DEMO_W
    mov r8d, DEMO_H
    mov r9d, SDL_WINDOW_OPENGL
    call SDL_CreateWindow wrt ..plt
    test rax, rax
    jz .live_err_win
    mov r13, rax             ; win

    mov rdi, r13
    call SDL_GL_CreateContext wrt ..plt
    test rax, rax
    jz .live_err_ctx
    mov r14, rax             ; glctx

    mov edi, 1
    call SDL_GL_SetSwapInterval wrt ..plt

    mov edi, 1
    call load_gl_procs

    mov edi, DEMO_W
    mov esi, DEMO_H
    xor edx, edx
    call init_pipeline

    ; Zero SDL_AudioSpec
    lea rdi, [rsp + 0]
    xor eax, eax
    mov [rdi + 0], rax
    mov [rdi + 8], rax
    mov [rdi + 16], rax
    mov [rdi + 24], rax
    mov dword [rdi + 0], GW_SAMPLE_RATE
    mov word [rdi + 4], AUDIO_F32LSB
    mov byte [rdi + 6], 2
    mov word [rdi + 8], 2048

    xor edi, edi
    xor esi, esi
    mov rdx, rdi
    lea rdx, [rsp + 0]
    xor ecx, ecx
    xor r8d, r8d
    call SDL_OpenAudioDevice wrt ..plt
    mov [rsp + 88], eax      ; adev
    test eax, eax
    jz .no_audio_dev
    mov edi, eax
    mov rsi, r12
    mov edx, GW_TOTAL_SAMPLES * 4
    call SDL_QueueAudio wrt ..plt
    mov edi, [rsp + 88]
    xor esi, esi
    call SDL_PauseAudioDevice wrt ..plt
.no_audio_dev:

    call SDL_GetTicks wrt ..plt
    mov [rsp + 92], eax      ; t0
    mov ebx, 1               ; running

.live_loop:
    test ebx, ebx
    jz .live_end
.ev_loop:
    lea rdi, [rsp + 32]
    call SDL_PollEvent wrt ..plt
    test eax, eax
    jz .ev_done
    mov eax, [rsp + 32]
    cmp eax, SDL_QUIT_EV
    je .quit_ev
    cmp eax, SDL_KEYDOWN_EV
    jne .ev_loop
    cmp dword [rsp + 32 + 20], SDLK_ESCAPE_KEY
    jne .ev_loop
.quit_ev:
    xor ebx, ebx
    jmp .ev_loop

.ev_done:
    call SDL_GetTicks wrt ..plt
    sub eax, [rsp + 92]
    mov eax, eax             ; zero-extend
    imul rax, rax, FPS
    xor edx, edx
    mov ecx, 1000
    div rcx                  ; frame in eax
    cmp eax, TOTAL_FRAMES
    jge .live_end

    mov edi, eax
    xor esi, esi
    call render_frame

    mov rdi, r13
    call SDL_GL_SwapWindow wrt ..plt
    mov edi, 1
    call SDL_Delay wrt ..plt
    jmp .live_loop

.live_end:
    mov edi, [rsp + 88]
    test edi, edi
    jz .skip_aclose
    call SDL_CloseAudioDevice wrt ..plt
.skip_aclose:
    mov rdi, r14
    call SDL_GL_DeleteContext wrt ..plt
    mov rdi, r13
    call SDL_DestroyWindow wrt ..plt
    call SDL_Quit wrt ..plt
    mov rdi, r12
    call free wrt ..plt
    xor eax, eax
    jmp .live_ret

.live_err_ctx:
    mov rdi, r13
    call SDL_DestroyWindow wrt ..plt
.live_err_win:
    call SDL_Quit wrt ..plt
.live_err_sdl:
    mov rdi, r12
    call free wrt ..plt
    lea rsi, [rel err_sdl]
    mov edx, err_sdl_l
    call print_err_ret1
    jmp .live_ret
.live_err_nomem:
    mov eax, 1
.live_ret:
    add rsp, 104
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbp
    pop rbx
    ret

; main(edi=argc, rsi=argv) -> eax
global main
main:
    push rbx
    push rbp
    push r12
    sub rsp, 16              ; [rsp+0] frame (dword)

    mov ebx, edi             ; argc
    mov rbp, rsi             ; argv

    cmp ebx, 1
    jne .not_live
    call run_live
    jmp .main_ret

.not_live:
    cmp ebx, 2
    jne .check_argc3

    mov r12, [rbp + 8]       ; argv[1]
    mov rdi, r12
    lea rsi, [rel str_audio]
    call strcmp wrt ..plt
    test eax, eax
    jz .do_audio

    mov rdi, r12
    lea rsi, [rel str_music]
    call strcmp wrt ..plt
    test eax, eax
    jz .do_music

    mov rdi, r12
    lea rsi, [rel str_video]
    call strcmp wrt ..plt
    test eax, eax
    je .do_video_hd

    mov rdi, r12
    lea rsi, [rsp + 0]
    call parse_frame_arg
    test eax, eax
    jnz .bad_args
    mov edi, [rsp + 0]
    xor esi, esi
    xor edx, edx
    call run_headless
    jmp .main_ret

.do_audio:
    mov ebx, 1
    jmp .synth_out
.do_music:
    xor ebx, ebx
.synth_out:
    mov edi, GW_TOTAL_SAMPLES * 4
    call malloc wrt ..plt
    test rax, rax
    jz .ret_one
    mov rbp, rax
    mov rdi, rbp
    mov esi, ebx
    call gw_synth_audio
    mov edi, 1
    mov rsi, rbp
    mov rdx, GW_TOTAL_SAMPLES * 4
    call write_all
    mov r12d, eax
    mov rdi, rbp
    call free wrt ..plt
    xor eax, eax
    test r12d, r12d
    jz .main_ret
    jmp .ret_one

.do_video_hd:
    xor edi, edi
    mov esi, 1
    xor edx, edx
    call run_headless
    jmp .main_ret

.check_argc3:
    cmp ebx, 3
    jne .bad_args
    mov rdi, [rbp + 16]      ; argv[2]
    lea rsi, [rel str_4k]
    call strcmp wrt ..plt
    test eax, eax
    jnz .bad_args

    mov r12, [rbp + 8]       ; argv[1]
    mov rdi, r12
    lea rsi, [rel str_video]
    call strcmp wrt ..plt
    test eax, eax
    jz .do_video_4k

    mov rdi, r12
    lea rsi, [rsp + 0]
    call parse_frame_arg
    test eax, eax
    jnz .bad_args
    mov edi, [rsp + 0]
    xor esi, esi
    mov edx, 1
    call run_headless
    jmp .main_ret

.do_video_4k:
    xor edi, edi
    mov esi, 1
    mov edx, 1
    call run_headless
    jmp .main_ret

.bad_args:
    lea rsi, [rel err_usage]
    mov edx, err_usage_l
    call print_err_ret1
    jmp .main_ret

.ret_one:
    mov eax, 1

.main_ret:
    add rsp, 16
    pop r12
    pop rbp
    pop rbx
    ret

; ============================================================================
; Mangue/src/main.asm — Pure x86-64 NASM Entry, CLI, EGL/GL, Audio & Live Loop
; ============================================================================

BITS 64

global _start
global main

; libc
extern __libc_start_main
extern __errno_location
extern malloc
extern calloc
extern free
extern write
extern exit

; EGL
extern eglGetProcAddress
extern eglGetDisplay
extern eglInitialize
extern eglBindAPI
extern eglChooseConfig
extern eglCreateContext
extern eglCreatePbufferSurface
extern eglMakeCurrent
extern eglDestroySurface
extern eglDestroyContext
extern eglTerminate

; OpenGL 1.1 core
extern glGenTextures
extern glBindTexture
extern glTexImage2D
extern glTexParameteri
extern glViewport
extern glDrawArrays
extern glPixelStorei
extern glFinish
extern glReadPixels

; SDL2
extern SDL_Init
extern SDL_Quit
extern SDL_GL_SetAttribute
extern SDL_CreateWindow
extern SDL_DestroyWindow
extern SDL_GL_CreateContext
extern SDL_GL_DeleteContext
extern SDL_GL_SetSwapInterval
extern SDL_GL_GetProcAddress
extern SDL_GL_SwapWindow
extern SDL_OpenAudioDevice
extern SDL_CloseAudioDevice
extern SDL_PauseAudioDevice
extern SDL_QueueAudio
extern SDL_GetQueuedAudioSize
extern SDL_PollEvent
extern SDL_GetTicks

; EGL / SDL2 constants
%define EGL_PLATFORM_SURFACELESS_MESA   0x31DD
%define EGL_OPENGL_API                  0x30A2
%define EGL_SURFACE_TYPE                0x3033
%define EGL_PBUFFER_BIT                 0x0001
%define EGL_RENDERABLE_TYPE             0x3040
%define EGL_OPENGL_BIT                  0x0008
%define EGL_RED_SIZE                    0x3024
%define EGL_GREEN_SIZE                  0x3023
%define EGL_BLUE_SIZE                   0x3022
%define EGL_ALPHA_SIZE                  0x3021
%define EGL_WIDTH                       0x3057
%define EGL_HEIGHT                      0x3056
%define EGL_CONTEXT_MAJOR_VERSION       0x3098
%define EGL_CONTEXT_MINOR_VERSION       0x30FB
%define EGL_CONTEXT_OPENGL_PROFILE_MASK 0x30FD
%define EGL_CONTEXT_OPENGL_CORE_PROFILE 0x0001
%define EGL_NONE                        0x3038

%define SDL_INIT_AUDIO                  0x0010
%define SDL_INIT_VIDEO                  0x0020
%define SDL_WINDOWPOS_CENTERED          0x2FFF0000
%define SDL_WINDOW_OPENGL               0x0002
%define SDL_WINDOW_SHOWN                0x0004
%define SDL_GL_DOUBLEBUFFER             5
%define SDL_GL_CONTEXT_MAJOR_VERSION    17
%define SDL_GL_CONTEXT_MINOR_VERSION    18
%define SDL_GL_CONTEXT_PROFILE_MASK     21
%define SDL_GL_CONTEXT_PROFILE_CORE     1
%define SDL_QUIT                        0x100
%define SDL_KEYDOWN                     0x300
%define SDLK_ESCAPE                     27
%define SDLK_q                          113
%define AUDIO_F32LSB                    0x8120

%define TOTAL_FRAMES                    4320
%define AUDIO_SR                        48000
%define AUDIO_TOTAL_FRAMES              (AUDIO_SR * 72)
%define GL_PACK_ALIGNMENT               0x0D05
%define GL_RGBA                         0x1908
%define GL_UNSIGNED_BYTE                0x1401

section .rodata
align 4
egl_cfg_pb:
    dd EGL_SURFACE_TYPE, EGL_PBUFFER_BIT
    dd EGL_RENDERABLE_TYPE, EGL_OPENGL_BIT
    dd EGL_RED_SIZE, 8
    dd EGL_GREEN_SIZE, 8
    dd EGL_BLUE_SIZE, 8
    dd EGL_ALPHA_SIZE, 8
    dd EGL_NONE

egl_cfg_min:
    dd EGL_RENDERABLE_TYPE, EGL_OPENGL_BIT
    dd EGL_NONE

egl_ctx_attrs:
    dd EGL_CONTEXT_MAJOR_VERSION, 4
    dd EGL_CONTEXT_MINOR_VERSION, 5
    dd EGL_CONTEXT_OPENGL_PROFILE_MASK, EGL_CONTEXT_OPENGL_CORE_PROFILE
    dd EGL_NONE

egl_pb_attrs:
    dd EGL_WIDTH, 16
    dd EGL_HEIGHT, 16
    dd EGL_NONE

s_eglGetPlatformDisplayEXT: db "eglGetPlatformDisplayEXT", 0
s_title:    db "Mangue", 0
s_video:    db "video", 0
s_audio:    db "audio", 0
s_music:    db "music", 0
s_4k:       db "4k", 0
err_usage:  db "Usage: mangue [<frame>|video|audio|music] [4k]", 10, 0
err_usage_len equ $ - err_usage - 1
err_egl:    db "EGL init failed", 10, 0
err_egl_len equ $ - err_egl - 1

section .text

; ELF entry stub via glibc __libc_start_main so dl/GL/EGL TLS is initialized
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

; int streq(const char *a, const char *b)
streq:
.loop:
    mov al, [rdi]
    mov cl, [rsi]
    cmp al, cl
    jne .ne
    test al, al
    jz .eq
    inc rdi
    inc rsi
    jmp .loop
.eq:
    mov eax, 1
    ret
.ne:
    xor eax, eax
    ret

; int parse_frame(const char *s) -> 0..4319 or -1
parse_frame:
    xor eax, eax
    movzx ecx, byte [rdi]
    test ecx, ecx
    jz .bad
.loop:
    movzx ecx, byte [rdi]
    test ecx, ecx
    jz .done
    sub ecx, '0'
    cmp ecx, 9
    ja .bad
    imul eax, eax, 10
    add eax, ecx
    cmp eax, TOTAL_FRAMES - 1
    ja .bad
    inc rdi
    jmp .loop
.done:
    ret
.bad:
    mov eax, -1
    ret

; int write_all(int fd, const void *buf, size_t len) -> 0 ok, -1 err
write_all:
    push rbx
    push r12
    push r13
    mov ebx, edi
    mov r12, rsi
    mov r13, rdx
.loop:
    test r13, r13
    jz .ok
    mov edi, ebx
    mov rsi, r12
    mov rdx, r13
    call write wrt ..plt
    cmp rax, 0
    jg .adv
    jl .chk_err
    jmp .fail
.chk_err:
    call __errno_location wrt ..plt
    cmp dword [rax], 4      ; EINTR
    je .loop
.fail:
    mov eax, -1
    jmp .done
.adv:
    add r12, rax
    sub r13, rax
    jmp .loop
.ok:
    xor eax, eax
.done:
    pop r13
    pop r12
    pop rbx
    ret

; int run_audio_stdout(int include_ambience)
run_audio_stdout:
    push rbx
    push r12
    push r13
    push r14
    sub rsp, 8
    call audio_create
    mov rbx, rax
    test rbx, rbx
    jz .fail
    mov edi, 4096 * 8
    call malloc wrt ..plt
    mov r12, rax
    test r12, r12
    jz .fail_st
    mov r13d, AUDIO_TOTAL_FRAMES
.loop:
    test r13d, r13d
    jz .ok
    mov r14d, r13d
    cmp r14d, 4096
    jle .cnt_ok
    mov r14d, 4096
.cnt_ok:
    mov rdi, rbx
    mov rsi, r12
    mov edx, r14d
    call audio_render_block
    mov rdx, r14
    shl rdx, 3              ; frames * 2 ch * 4 bytes
    mov edi, 1
    mov rsi, r12
    call write_all
    test eax, eax
    jnz .fail_buf
    sub r13d, r14d
    jmp .loop
.ok:
    mov rdi, r12
    call free wrt ..plt
    mov rdi, rbx
    call audio_destroy
    xor eax, eax
    jmp .ret
.fail_buf:
    mov rdi, r12
    call free wrt ..plt
.fail_st:
    mov rdi, rbx
    call audio_destroy
.fail:
    mov eax, 1
.ret:
    add rsp, 8
    pop r14
    pop r13
    pop r12
    pop rbx
    ret

; int run_headless(int target_frame, int w, int h)
; target_frame == -1 streams 0..4319
run_headless:
    push rbx
    push r12
    push r13
    push r14
    push r15
    push rbp
    sub rsp, 200
    ; [rsp + 0..127]   Pipeline pl
    ; [rsp + 128]      dpy
    ; [rsp + 136]      ctx
    ; [rsp + 144]      surf
    ; [rsp + 152]      cfg
    ; [rsp + 160]      num_cfg (dd)
    ; [rsp + 164]      end_frame (dd)
    ; [rsp + 168..175] scratch
    ; [rsp + 176]      row_bytes (dq)
    ; [rsp + 184]      img_bytes (dq)
    ; [rsp + 192]      raw (dq)

    mov r12d, edi           ; target_frame
    mov r13d, esi           ; w
    mov r14d, edx           ; h

    mov rdi, rsp
    xor eax, eax
    mov ecx, 25
    rep stosq

    ; EGL init: prefer surfaceless platform display, fallback default display
    lea rdi, [rel s_eglGetPlatformDisplayEXT]
    call eglGetProcAddress wrt ..plt
    xor r15d, r15d
    test rax, rax
    jz .try_default_dpy
    mov edi, EGL_PLATFORM_SURFACELESS_MESA
    xor esi, esi
    xor edx, edx
    call rax
    mov r15, rax
    test r15, r15
    jz .try_default_dpy
    mov rdi, r15
    xor esi, esi
    xor edx, edx
    call eglInitialize wrt ..plt
    test eax, eax
    jnz .egl_inited

.try_default_dpy:
    xor edi, edi
    call eglGetDisplay wrt ..plt
    mov r15, rax
    test r15, r15
    jz .egl_err
    mov rdi, r15
    xor esi, esi
    xor edx, edx
    call eglInitialize wrt ..plt
    test eax, eax
    jz .egl_err

.egl_inited:
    mov [rsp + 128], r15
    mov edi, EGL_OPENGL_API
    call eglBindAPI wrt ..plt
    test eax, eax
    jz .egl_err

    mov rdi, r15
    lea rsi, [rel egl_cfg_pb]
    lea rdx, [rsp + 152]
    mov ecx, 1
    lea r8, [rsp + 160]
    call eglChooseConfig wrt ..plt
    test eax, eax
    jz .try_min_cfg
    cmp dword [rsp + 160], 1
    jge .cfg_ok
.try_min_cfg:
    mov rdi, r15
    lea rsi, [rel egl_cfg_min]
    lea rdx, [rsp + 152]
    mov ecx, 1
    lea r8, [rsp + 160]
    call eglChooseConfig wrt ..plt
    test eax, eax
    jz .egl_err
    cmp dword [rsp + 160], 1
    jl .egl_err
.cfg_ok:
    mov rdi, r15
    mov rsi, [rsp + 152]
    xor edx, edx
    lea rcx, [rel egl_ctx_attrs]
    call eglCreateContext wrt ..plt
    test rax, rax
    jz .egl_err
    mov [rsp + 136], rax

    ; Try surfaceless MakeCurrent first; fallback 16x16 pbuffer
    mov rdi, r15
    xor esi, esi
    xor edx, edx
    mov rcx, rax
    call eglMakeCurrent wrt ..plt
    test eax, eax
    jnz .egl_ready

    mov rdi, r15
    mov rsi, [rsp + 152]
    lea rdx, [rel egl_pb_attrs]
    call eglCreatePbufferSurface wrt ..plt
    test rax, rax
    jz .egl_err
    mov [rsp + 144], rax
    mov rdi, r15
    mov rsi, rax
    mov rdx, rax
    mov rcx, [rsp + 136]
    call eglMakeCurrent wrt ..plt
    test eax, eax
    jz .egl_err

.egl_ready:
    xor edi, edi
    call load_gl_procs

    mov rdi, rsp
    mov esi, r13d
    mov edx, r14d
    mov ecx, 1
    call init_pipeline

    mov edi, GL_PACK_ALIGNMENT
    mov esi, 1
    call glPixelStorei wrt ..plt

    mov eax, r13d
    shl rax, 2
    mov [rsp + 176], rax    ; row_bytes
    imul rax, r14
    mov [rsp + 184], rax    ; img_bytes
    mov rdi, rax
    call malloc wrt ..plt
    test rax, rax
    jz .egl_err
    mov rbp, rax
    mov [rsp + 192], rax

    test r12d, r12d
    js .stream_all
    mov ebx, r12d
    mov [rsp + 164], r12d
    jmp .frame_loop
.stream_all:
    xor ebx, ebx
    mov dword [rsp + 164], TOTAL_FRAMES - 1

.frame_loop:
    mov rdi, rsp
    mov esi, ebx
    call render_frame
    call glFinish wrt ..plt

    sub rsp, 16
    mov [rsp], rbp
    xor edi, edi
    xor esi, esi
    mov edx, r13d
    mov ecx, r14d
    mov r8d, GL_RGBA
    mov r9d, GL_UNSIGNED_BYTE
    call glReadPixels wrt ..plt
    add rsp, 16

    ; Vertical Y-flip in-place (row_bytes is multiple of 8 bytes)
    mov ecx, r14d
    shr ecx, 1
    test ecx, ecx
    jz .write_frame
    mov r8, [rsp + 176]     ; row_bytes
    mov rsi, rbp            ; top row
    mov eax, r14d
    dec eax
    imul rax, r8
    lea rdi, [rbp + rax]    ; bottom row
.flip_y:
    xor r9, r9
.flip_x:
    mov rax, [rsi + r9]
    mov r10, [rdi + r9]
    mov [rdi + r9], rax
    mov [rsi + r9], r10
    add r9, 8
    cmp r9, r8
    jl .flip_x
    add rsi, r8
    sub rdi, r8
    dec ecx
    jnz .flip_y

.write_frame:
    mov edi, 1
    mov rsi, rbp
    mov rdx, [rsp + 184]
    call write_all
    test eax, eax
    jnz .rw_err

    inc ebx
    cmp ebx, [rsp + 164]
    jle .frame_loop

    mov rdi, rbp
    call free wrt ..plt
    xor r12d, r12d          ; exit status 0
    jmp .cleanup

.egl_err:
    mov edi, 2
    lea rsi, [rel err_egl]
    mov edx, err_egl_len
    call write wrt ..plt
.rw_err:
    mov rdi, [rsp + 192]
    test rdi, rdi
    jz .no_free_raw
    call free wrt ..plt
.no_free_raw:
    mov r12d, 1

.cleanup:
    mov r15, [rsp + 128]
    test r15, r15
    jz .ret
    mov rdi, r15
    xor esi, esi
    xor edx, edx
    xor ecx, ecx
    call eglMakeCurrent wrt ..plt
    mov rsi, [rsp + 144]
    test rsi, rsi
    jz .no_surf
    mov rdi, r15
    call eglDestroySurface wrt ..plt
.no_surf:
    mov rsi, [rsp + 136]
    test rsi, rsi
    jz .no_ctx
    mov rdi, r15
    call eglDestroyContext wrt ..plt
.no_ctx:
    mov rdi, r15
    call eglTerminate wrt ..plt
.ret:
    mov eax, r12d
    add rsp, 200
    pop rbp
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbx
    ret

; int run_live(void)
run_live:
    push rbx
    push r12
    push r13
    push r14
    push r15
    push rbp
    sub rsp, 264
    ; [rsp + 0..127]   Pipeline pl
    ; [rsp + 128..159] SDL_AudioSpec want
    ; [rsp + 160..223] SDL_Event ev
    ; [rsp + 224]      win
    ; [rsp + 232]      glctx
    ; [rsp + 240]      ast
    ; [rsp + 248]      abuf
    ; [rsp + 256]      adev (dd)
    ; [rsp + 260]      t0 (dd)

    mov rdi, rsp
    xor eax, eax
    mov ecx, 33
    rep stosq

    mov edi, SDL_INIT_VIDEO | SDL_INIT_AUDIO
    call SDL_Init wrt ..plt
    test eax, eax
    js .fail

    mov edi, SDL_GL_DOUBLEBUFFER
    mov esi, 1
    call SDL_GL_SetAttribute wrt ..plt
    mov edi, SDL_GL_CONTEXT_MAJOR_VERSION
    mov esi, 4
    call SDL_GL_SetAttribute wrt ..plt
    mov edi, SDL_GL_CONTEXT_MINOR_VERSION
    mov esi, 5
    call SDL_GL_SetAttribute wrt ..plt
    mov edi, SDL_GL_CONTEXT_PROFILE_MASK
    mov esi, SDL_GL_CONTEXT_PROFILE_CORE
    call SDL_GL_SetAttribute wrt ..plt

    lea rdi, [rel s_title]
    mov esi, SDL_WINDOWPOS_CENTERED
    mov edx, SDL_WINDOWPOS_CENTERED
    mov ecx, 1280
    mov r8d, 720
    mov r9d, SDL_WINDOW_OPENGL | SDL_WINDOW_SHOWN
    call SDL_CreateWindow wrt ..plt
    test rax, rax
    jz .fail_sdl
    mov [rsp + 224], rax

    mov rdi, rax
    call SDL_GL_CreateContext wrt ..plt
    test rax, rax
    jz .fail_win
    mov [rsp + 232], rax

    mov edi, 1
    call SDL_GL_SetSwapInterval wrt ..plt

    mov edi, 1
    call load_gl_procs

    mov rdi, rsp
    mov esi, 1280
    mov edx, 720
    xor ecx, ecx
    call init_pipeline

    mov edi, 1
    call audio_create
    mov [rsp + 240], rax

    mov dword [rsp + 128], AUDIO_SR
    mov word  [rsp + 132], AUDIO_F32LSB
    mov byte  [rsp + 134], 2
    mov word  [rsp + 136], 1024

    xor edi, edi
    xor esi, esi
    lea rdx, [rsp + 128]
    xor ecx, ecx
    xor r8d, r8d
    call SDL_OpenAudioDevice wrt ..plt
    mov [rsp + 256], eax

    mov r14d, AUDIO_TOTAL_FRAMES
    test eax, eax
    jz .start_clock
    cmp qword [rsp + 240], 0
    jz .start_clock

    mov edi, 4096 * 8
    call malloc wrt ..plt
    mov [rsp + 248], rax
    test rax, rax
    jz .start_clock

    mov ebx, 4
.prefill:
    mov rdi, [rsp + 240]
    mov rsi, [rsp + 248]
    mov edx, 4096
    call audio_render_block
    mov edi, [rsp + 256]
    mov rsi, [rsp + 248]
    mov edx, 4096 * 8
    call SDL_QueueAudio wrt ..plt
    sub r14d, 4096
    dec ebx
    jnz .prefill

    mov edi, [rsp + 256]
    xor esi, esi
    call SDL_PauseAudioDevice wrt ..plt

.start_clock:
    call SDL_GetTicks wrt ..plt
    mov [rsp + 260], eax

.live_loop:
    lea rdi, [rsp + 160]
    call SDL_PollEvent wrt ..plt
    test eax, eax
    jz .events_done
    mov eax, [rsp + 160]
    cmp eax, SDL_QUIT
    je .quit
    cmp eax, SDL_KEYDOWN
    jne .live_loop
    mov eax, [rsp + 160 + 20]
    cmp eax, SDLK_ESCAPE
    je .quit
    cmp eax, SDLK_q
    je .quit
    jmp .live_loop

.events_done:
    call SDL_GetTicks wrt ..plt
    sub eax, [rsp + 260]
    imul rax, rax, 60
    xor edx, edx
    mov ecx, 1000
    div rcx
    cmp rax, TOTAL_FRAMES
    jae .quit
    mov r15d, eax

    cmp dword [rsp + 256], 0
    je .draw_live
    cmp qword [rsp + 248], 0
    je .draw_live
.feed_audio:
    test r14d, r14d
    jle .draw_live
    mov edi, [rsp + 256]
    call SDL_GetQueuedAudioSize wrt ..plt
    cmp eax, 96000
    jae .draw_live
    mov ebx, r14d
    cmp ebx, 2048
    jle .cnt_ok
    mov ebx, 2048
.cnt_ok:
    mov rdi, [rsp + 240]
    mov rsi, [rsp + 248]
    mov edx, ebx
    call audio_render_block
    mov edi, [rsp + 256]
    mov rsi, [rsp + 248]
    mov edx, ebx
    shl edx, 3
    call SDL_QueueAudio wrt ..plt
    sub r14d, ebx
    jmp .feed_audio

.draw_live:
    mov rdi, rsp
    mov esi, r15d
    call render_frame
    mov rdi, [rsp + 224]
    call SDL_GL_SwapWindow wrt ..plt
    jmp .live_loop

.quit:
    xor r12d, r12d
    jmp .cleanup

.fail_win:
    mov rdi, [rsp + 224]
    call SDL_DestroyWindow wrt ..plt
.fail_sdl:
    call SDL_Quit wrt ..plt
.fail:
    mov eax, 1
    jmp .done

.cleanup:
    mov edi, [rsp + 256]
    test edi, edi
    jz .no_adev
    call SDL_CloseAudioDevice wrt ..plt
.no_adev:
    mov rdi, [rsp + 248]
    test rdi, rdi
    jz .no_abuf
    call free wrt ..plt
.no_abuf:
    mov rdi, [rsp + 240]
    test rdi, rdi
    jz .no_ast
    call audio_destroy
.no_ast:
    mov rdi, [rsp + 232]
    test rdi, rdi
    jz .no_ctx
    call SDL_GL_DeleteContext wrt ..plt
.no_ctx:
    mov rdi, [rsp + 224]
    test rdi, rdi
    jz .no_win
    call SDL_DestroyWindow wrt ..plt
.no_win:
    call SDL_Quit wrt ..plt
    mov eax, r12d
.done:
    add rsp, 264
    pop rbp
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbx
    ret

; int main(int argc, char **argv)
main:
    push rbx
    push r12
    sub rsp, 8
    mov ebx, edi
    mov r12, rsi

    cmp ebx, 1
    jne .chk_2
    call run_live
    jmp .ret

.chk_2:
    cmp ebx, 2
    jne .chk_3

    mov rdi, [r12 + 8]
    lea rsi, [rel s_video]
    call streq
    test eax, eax
    jz .not_vid2
    mov edi, -1
    mov esi, 1280
    mov edx, 720
    call run_headless
    jmp .ret

.not_vid2:
    mov rdi, [r12 + 8]
    lea rsi, [rel s_audio]
    call streq
    test eax, eax
    jz .not_aud2
    mov edi, 1
    call run_audio_stdout
    jmp .ret

.not_aud2:
    mov rdi, [r12 + 8]
    lea rsi, [rel s_music]
    call streq
    test eax, eax
    jz .frame2
    xor edi, edi
    call run_audio_stdout
    jmp .ret

.frame2:
    mov rdi, [r12 + 8]
    call parse_frame
    test eax, eax
    js .usage
    mov edi, eax
    mov esi, 1280
    mov edx, 720
    call run_headless
    jmp .ret

.chk_3:
    cmp ebx, 3
    jne .usage
    mov rdi, [r12 + 16]
    lea rsi, [rel s_4k]
    call streq
    test eax, eax
    jz .usage

    mov rdi, [r12 + 8]
    lea rsi, [rel s_video]
    call streq
    test eax, eax
    jz .frame3
    mov edi, -1
    mov esi, 3840
    mov edx, 2160
    call run_headless
    jmp .ret

.frame3:
    mov rdi, [r12 + 8]
    call parse_frame
    test eax, eax
    js .usage
    mov edi, eax
    mov esi, 3840
    mov edx, 2160
    call run_headless
    jmp .ret

.usage:
    mov edi, 2
    lea rsi, [rel err_usage]
    mov edx, err_usage_len
    call write wrt ..plt
    mov eax, 1

.ret:
    add rsp, 8
    pop r12
    pop rbx
    ret

%include "score.asm"
%include "gpu.asm"

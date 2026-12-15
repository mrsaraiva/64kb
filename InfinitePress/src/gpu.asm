; InfinitePress - Pure NASM x86-64 EGL + SDL2 + OpenGL 4.5 Core Renderer

%define TOTAL_FRAMES 3840
%define W_HD 1280
%define H_HD 720
%define W_4K 3840
%define H_4K 2160

%define GL_VERTEX_SHADER          0x8B31
%define GL_FRAGMENT_SHADER        0x8B30
%define GL_COMPILE_STATUS         0x8B81
%define GL_LINK_STATUS            0x8B82
%define GL_TRIANGLES              4
%define GL_FRAMEBUFFER            0x8D40
%define GL_RENDERBUFFER           0x8D41
%define GL_COLOR_ATTACHMENT0      0x8CE0
%define GL_FRAMEBUFFER_COMPLETE   0x8CD5
%define GL_RGBA8                  0x8058
%define GL_RGBA                   0x1908
%define GL_UNSIGNED_BYTE          0x1401
%define GL_PACK_ALIGNMENT         0x0D05

%define EGL_PLATFORM_SURFACELESS_MESA 0x31DD
%define EGL_PLATFORM_DEVICE_EXT       0x313F
%define EGL_OPENGL_API                0x30A2
%define EGL_RENDERABLE_TYPE           0x3040
%define EGL_OPENGL_BIT                0x0008
%define EGL_NONE                      0x3038
%define EGL_CONTEXT_MAJOR_VERSION     0x3098
%define EGL_CONTEXT_MINOR_VERSION     0x30FB
%define EGL_CONTEXT_OPENGL_PROFILE_MASK 0x30FD
%define EGL_CONTEXT_OPENGL_CORE_PROFILE_BIT 1

%define SDL_INIT_VIDEO              0x20
%define SDL_INIT_AUDIO              0x10
%define SDL_WINDOWPOS_CENTERED      0x2FFF0000
%define SDL_WINDOW_OPENGL           0x02
%define SDL_GL_DOUBLEBUFFER         5
%define SDL_GL_CONTEXT_MAJOR        17
%define SDL_GL_CONTEXT_MINOR        18
%define SDL_GL_CONTEXT_PROFILE      21
%define SDL_GL_PROFILE_CORE         1
%define AUDIO_F32LSB                0x8120
%define SDL_QUIT                    0x100
%define SDL_KEYDOWN                 0x300
%define SDLK_ESCAPE                 27
%define SDLK_q                      113

extern malloc, free, strlen
extern eglGetPlatformDisplay, eglInitialize, eglBindAPI, eglChooseConfig
extern eglCreateContext, eglMakeCurrent, eglGetProcAddress, eglDestroyContext, eglTerminate, eglGetDisplay
extern glViewport, glDrawArrays, glReadPixels, glFinish, glPixelStorei
extern SDL_Init, SDL_Quit, SDL_CreateWindow, SDL_DestroyWindow
extern SDL_GL_SetAttribute, SDL_GL_CreateContext, SDL_GL_DeleteContext
extern SDL_GL_SetSwapInterval, SDL_GL_SwapWindow, SDL_GL_GetProcAddress
extern SDL_OpenAudioDevice, SDL_CloseAudioDevice, SDL_PauseAudioDevice
extern SDL_QueueAudio, SDL_GetQueuedAudioSize, SDL_PollEvent, SDL_Delay, SDL_ShowCursor

section .rodata
gl_names:
    db "glCreateShader", 0
    db "glShaderSource", 0
    db "glCompileShader", 0
    db "glGetShaderiv", 0
    db "glGetShaderInfoLog", 0
    db "glCreateProgram", 0
    db "glAttachShader", 0
    db "glLinkProgram", 0
    db "glGetProgramiv", 0
    db "glGetProgramInfoLog", 0
    db "glUseProgram", 0
    db "glGetUniformLocation", 0
    db "glUniform1i", 0
    db "glUniform2f", 0
    db "glGenVertexArrays", 0
    db "glBindVertexArray", 0
    db "glGenFramebuffers", 0
    db "glBindFramebuffer", 0
    db "glGenRenderbuffers", 0
    db "glBindRenderbuffer", 0
    db "glRenderbufferStorage", 0
    db "glFramebufferRenderbuffer", 0
    db "glCheckFramebufferStatus", 0

str_eglQueryDevicesEXT: db "eglQueryDevicesEXT", 0
str_uFrame:             db "uFrame", 0
str_uRes:               db "uRes", 0
str_title:              db "INFINITE PRESS", 0

err_gl_proc:   db "Missing GL proc", 10, 0
err_shader:    db "Shader compile error:", 10, 0
err_link:      db "Program link error:", 10, 0
err_egl:       db "Failed to init headless EGL", 10, 0
err_fbo:       db "Incomplete FBO", 10, 0
err_sdl:       db "SDL init/window error", 10, 0
err_nl:        db 10, 0

align 4
egl_cfg_attr:
    dd EGL_RENDERABLE_TYPE, EGL_OPENGL_BIT, EGL_NONE

egl_ctx_attr:
    dd EGL_CONTEXT_MAJOR_VERSION, 4
    dd EGL_CONTEXT_MINOR_VERSION, 5
    dd EGL_CONTEXT_OPENGL_PROFILE_MASK, EGL_CONTEXT_OPENGL_CORE_PROFILE_BIT
    dd EGL_NONE

c_60_f64: dq 60.0
c_pcm_bps_f64: dq 384000.0 ; 48000 * 2 * 4 bytes/sec

section .bss
alignb 8
gl_ptrs: resq 23

%define GL_CreateShader            qword [rel gl_ptrs + 0*8]
%define GL_ShaderSource            qword [rel gl_ptrs + 1*8]
%define GL_CompileShader           qword [rel gl_ptrs + 2*8]
%define GL_GetShaderiv             qword [rel gl_ptrs + 3*8]
%define GL_GetShaderInfoLog        qword [rel gl_ptrs + 4*8]
%define GL_CreateProgram           qword [rel gl_ptrs + 5*8]
%define GL_AttachShader            qword [rel gl_ptrs + 6*8]
%define GL_LinkProgram             qword [rel gl_ptrs + 7*8]
%define GL_GetProgramiv            qword [rel gl_ptrs + 8*8]
%define GL_GetProgramInfoLog       qword [rel gl_ptrs + 9*8]
%define GL_UseProgram              qword [rel gl_ptrs + 10*8]
%define GL_GetUniformLocation      qword [rel gl_ptrs + 11*8]
%define GL_Uniform1i               qword [rel gl_ptrs + 12*8]
%define GL_Uniform2f               qword [rel gl_ptrs + 13*8]
%define GL_GenVertexArrays         qword [rel gl_ptrs + 14*8]
%define GL_BindVertexArray         qword [rel gl_ptrs + 15*8]
%define GL_GenFramebuffers         qword [rel gl_ptrs + 16*8]
%define GL_BindFramebuffer         qword [rel gl_ptrs + 17*8]
%define GL_GenRenderbuffers        qword [rel gl_ptrs + 18*8]
%define GL_BindRenderbuffer        qword [rel gl_ptrs + 19*8]
%define GL_RenderbufferStorage     qword [rel gl_ptrs + 20*8]
%define GL_FramebufferRenderbuffer qword [rel gl_ptrs + 21*8]
%define GL_CheckFramebufferStatus  qword [rel gl_ptrs + 22*8]

section .text

; int load_gl(void *(*loader)(const char *)) -> eax (0 ok, -1 err)
load_gl:
    push rbx
    push r12
    push r13
    push r14
    sub rsp, 8             ; 4 pushes (32) + ret (8) + 8 = 48 -> rsp % 16 == 0
    mov rbx, rdi           ; loader
    lea r12, [rel gl_names]
    lea r13, [rel gl_ptrs]
    xor r14d, r14d
.loop:
    mov rdi, r12
    call rbx
    test rax, rax
    jz .fail
    mov [r13 + r14 * 8], rax
    mov rdi, r12
    call strlen wrt ..plt
    lea r12, [r12 + rax + 1]
    inc r14d
    cmp r14d, 23
    jb .loop
    xor eax, eax
    jmp .out
.fail:
    lea rdi, [rel err_gl_proc]
    call print_err
    mov eax, -1
.out:
    add rsp, 8
    pop r14
    pop r13
    pop r12
    pop rbx
    ret

egl_loader_cb:
    jmp eglGetProcAddress wrt ..plt

sdl_loader_cb:
    jmp SDL_GL_GetProcAddress wrt ..plt

; GLuint compile_shader(edi = type, rsi = src) -> eax
compile_shader:
    push rbx
    push r12
    sub rsp, 1048          ; 2 pushes (16) + ret (8) + 1048 = 1072 (divisible by 16!)
    mov [rsp], rsi         ; src ptr for glShaderSource
    call GL_CreateShader
    mov ebx, eax           ; shader handle
    mov edi, ebx
    mov esi, 1
    mov rdx, rsp
    xor ecx, ecx
    call GL_ShaderSource
    mov edi, ebx
    call GL_CompileShader
    mov dword [rsp + 8], 0
    mov edi, ebx
    mov esi, GL_COMPILE_STATUS
    lea rdx, [rsp + 8]
    call GL_GetShaderiv
    cmp dword [rsp + 8], 0
    jne .ok
    lea rdi, [rel err_shader]
    call print_err
    mov edi, ebx
    mov esi, 1024
    lea rdx, [rsp + 8]
    lea rcx, [rsp + 16]
    call GL_GetShaderInfoLog
    mov eax, [rsp + 8]
    test eax, eax
    jle .fail
    mov edi, 2
    lea rsi, [rsp + 16]
    mov edx, eax
    call write_all
    lea rdi, [rel err_nl]
    call print_err
.fail:
    xor eax, eax
    jmp .done
.ok:
    mov eax, ebx
.done:
    add rsp, 1048
    pop r12
    pop rbx
    ret

; GLuint build_program(void) -> eax
build_program:
    push rbx
    push r12
    push r13
    sub rsp, 1040          ; 3 pushes (24) + ret (8) + 1040 = 1072
    mov edi, GL_VERTEX_SHADER
    lea rsi, [rel vert_src]
    call compile_shader
    test eax, eax
    jz .fail
    mov ebx, eax           ; vs
    mov edi, GL_FRAGMENT_SHADER
    lea rsi, [rel frag_src]
    call compile_shader
    test eax, eax
    jz .fail
    mov r12d, eax          ; fs
    call GL_CreateProgram
    mov r13d, eax          ; prog
    mov edi, r13d
    mov esi, ebx
    call GL_AttachShader
    mov edi, r13d
    mov esi, r12d
    call GL_AttachShader
    mov edi, r13d
    call GL_LinkProgram
    mov dword [rsp], 0
    mov edi, r13d
    mov esi, GL_LINK_STATUS
    mov rdx, rsp
    call GL_GetProgramiv
    cmp dword [rsp], 0
    jne .ok
    lea rdi, [rel err_link]
    call print_err
    mov edi, r13d
    mov esi, 1024
    mov rdx, rsp
    lea rcx, [rsp + 8]
    call GL_GetProgramInfoLog
    mov eax, [rsp]
    test eax, eax
    jle .fail
    mov edi, 2
    lea rsi, [rsp + 8]
    mov edx, eax
    call write_all
.fail:
    xor eax, eax
    jmp .done
.ok:
    mov eax, r13d
.done:
    add rsp, 1040
    pop r13
    pop r12
    pop rbx
    ret

; EGLDisplay init_headless_egl(void) -> rax
init_headless_egl:
    push rbx
    push r12
    push r13
    sub rsp, 80            ; 3 pushes (24) + ret (8) + 80 = 112
    mov edi, EGL_PLATFORM_SURFACELESS_MESA
    xor esi, esi
    xor edx, edx
    call eglGetPlatformDisplay wrt ..plt
    test rax, rax
    jz .try_devs
    mov rbx, rax
    mov rdi, rbx
    xor esi, esi
    xor edx, edx
    call eglInitialize wrt ..plt
    test eax, eax
    jnz .ret_dpy
.try_devs:
    lea rdi, [rel str_eglQueryDevicesEXT]
    call eglGetProcAddress wrt ..plt
    test rax, rax
    jz .try_def
    mov edi, 8
    mov rsi, rsp
    lea rdx, [rsp + 64]
    call rax
    test eax, eax
    jz .try_def
    xor r12d, r12d
    mov r13d, [rsp + 64]
.dev_loop:
    cmp r12d, r13d
    jge .try_def
    mov edi, EGL_PLATFORM_DEVICE_EXT
    mov rsi, [rsp + r12 * 8]
    xor edx, edx
    call eglGetPlatformDisplay wrt ..plt
    test rax, rax
    jz .next_dev
    mov rbx, rax
    mov rdi, rbx
    xor esi, esi
    xor edx, edx
    call eglInitialize wrt ..plt
    test eax, eax
    jnz .ret_dpy
.next_dev:
    inc r12d
    jmp .dev_loop
.try_def:
    xor edi, edi
    call eglGetDisplay wrt ..plt
    test rax, rax
    jz .fail
    mov rbx, rax
    mov rdi, rbx
    xor esi, esi
    xor edx, edx
    call eglInitialize wrt ..plt
    test eax, eax
    jnz .ret_dpy
.fail:
    xor eax, eax
    jmp .done
.ret_dpy:
    mov rax, rbx
.done:
    add rsp, 80
    pop r13
    pop r12
    pop rbx
    ret

; int run_headless(edi = start_f, esi = end_f, edx = w, ecx = h) -> eax
run_headless:
    push rbx
    push rbp
    push r12
    push r13
    push r14
    push r15
    sub rsp, 88            ; 6 pushes (48) + ret (8) + 88 = 144 -> rsp % 16 == 0
    mov [rsp + 0], edi     ; start_f
    mov [rsp + 4], esi     ; end_f
    mov [rsp + 8], edx     ; w
    mov [rsp + 12], ecx    ; h

    call init_headless_egl
    test rax, rax
    jnz .egl_ok
    lea rdi, [rel err_egl]
    call print_err
    mov eax, 1
    jmp .exit_no_dpy
.egl_ok:
    mov r12, rax           ; dpy
    mov edi, EGL_OPENGL_API
    call eglBindAPI wrt ..plt
    test eax, eax
    jz .fail_dpy

    mov dword [rsp + 24], 0
    mov qword [rsp + 16], 0
    mov rdi, r12
    lea rsi, [rel egl_cfg_attr]
    lea rdx, [rsp + 16]
    mov ecx, 1
    lea r8, [rsp + 24]
    call eglChooseConfig wrt ..plt

    mov rdi, r12
    xor esi, esi
    cmp dword [rsp + 24], 0
    je .no_cfg
    mov rsi, [rsp + 16]
.no_cfg:
    xor edx, edx
    lea rcx, [rel egl_ctx_attr]
    call eglCreateContext wrt ..plt
    test rax, rax
    jz .fail_dpy
    mov r13, rax           ; ctx

    mov rdi, r12
    xor esi, esi
    xor edx, edx
    mov rcx, r13
    call eglMakeCurrent wrt ..plt
    test eax, eax
    jz .fail_ctx

    lea rdi, [rel egl_loader_cb]
    call load_gl
    test eax, eax
    jnz .fail_ctx

    ; FBO + RBO
    mov edi, 1
    lea rsi, [rsp + 28]    ; fbo
    call GL_GenFramebuffers
    mov edi, GL_FRAMEBUFFER
    mov esi, [rsp + 28]
    call GL_BindFramebuffer

    mov edi, 1
    lea rsi, [rsp + 32]    ; rbo
    call GL_GenRenderbuffers
    mov edi, GL_RENDERBUFFER
    mov esi, [rsp + 32]
    call GL_BindRenderbuffer

    mov edi, GL_RENDERBUFFER
    mov esi, GL_RGBA8
    mov edx, [rsp + 8]     ; w
    mov ecx, [rsp + 12]    ; h
    call GL_RenderbufferStorage

    mov edi, GL_FRAMEBUFFER
    mov esi, GL_COLOR_ATTACHMENT0
    mov edx, GL_RENDERBUFFER
    mov ecx, [rsp + 32]
    call GL_FramebufferRenderbuffer

    mov edi, GL_FRAMEBUFFER
    call GL_CheckFramebufferStatus
    cmp eax, GL_FRAMEBUFFER_COMPLETE
    je .fbo_ok
    lea rdi, [rel err_fbo]
    call print_err
    jmp .fail_ctx
.fbo_ok:

    call build_program
    test eax, eax
    jz .fail_ctx
    mov ebx, eax           ; prog

    mov edi, 1
    lea rsi, [rsp + 36]    ; vao
    call GL_GenVertexArrays
    mov edi, [rsp + 36]
    call GL_BindVertexArray

    mov edi, ebx
    call GL_UseProgram

    mov edi, ebx
    lea rsi, [rel str_uFrame]
    call GL_GetUniformLocation
    mov [rsp + 40], eax    ; locFrame

    mov edi, ebx
    lea rsi, [rel str_uRes]
    call GL_GetUniformLocation
    mov [rsp + 44], eax    ; locRes

    ; Allocate w * h * 4 bytes
    mov eax, [rsp + 8]
    imul eax, 4
    mov [rsp + 48], eax    ; row_bytes
    mov rdi, rax
    mov ecx, [rsp + 12]
    imul rdi, rcx
    call malloc wrt ..plt
    test rax, rax
    jz .fail_ctx
    mov r14, rax           ; buf

    xor edi, edi
    xor esi, esi
    mov edx, [rsp + 8]
    mov ecx, [rsp + 12]
    call glViewport wrt ..plt

    mov edi, GL_PACK_ALIGNMENT
    mov esi, 1
    call glPixelStorei wrt ..plt

    mov r15d, [rsp + 0]    ; f = start_f
    mov dword [rsp + 52], 0 ; rc = 0
.frame_loop:
    cmp r15d, [rsp + 4]
    jg .frame_done

    mov edi, [rsp + 44]
    cvtsi2ss xmm0, dword [rsp + 8]
    cvtsi2ss xmm1, dword [rsp + 12]
    call GL_Uniform2f

    mov edi, [rsp + 40]
    mov esi, r15d
    call GL_Uniform1i

    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    call glFinish wrt ..plt

    ; glReadPixels(0, 0, w, h, GL_RGBA, GL_UNSIGNED_BYTE, buf) -> 7th arg on stack!
    sub rsp, 16
    mov [rsp], r14
    xor edi, edi
    xor esi, esi
    mov edx, [rsp + 16 + 8]
    mov ecx, [rsp + 16 + 12]
    mov r8d, GL_RGBA
    mov r9d, GL_UNSIGNED_BYTE
    call glReadPixels wrt ..plt
    add rsp, 16

    ; Flip rows top-to-bottom to stdout
    mov ebx, [rsp + 12]
    dec ebx                ; y = h - 1
.row_loop:
    test ebx, ebx
    js .row_done
    mov edi, 1
    mov eax, [rsp + 48]    ; row_bytes
    mov rdx, rax           ; len
    imul rax, rbx
    lea rsi, [r14 + rax]
    call write_all
    test eax, eax
    jnz .write_err
    dec ebx
    jmp .row_loop
.write_err:
    mov dword [rsp + 52], 1
    jmp .frame_done
.row_done:
    inc r15d
    jmp .frame_loop

.frame_done:
    mov rdi, r14
    call free wrt ..plt
    mov rdi, r12
    xor esi, esi
    xor edx, edx
    xor ecx, ecx
    call eglMakeCurrent wrt ..plt
    mov rdi, r12
    mov rsi, r13
    call eglDestroyContext wrt ..plt
    mov rdi, r12
    call eglTerminate wrt ..plt
    mov eax, [rsp + 52]
    jmp .exit_no_dpy

.fail_ctx:
    mov rdi, r12
    xor esi, esi
    xor edx, edx
    xor ecx, ecx
    call eglMakeCurrent wrt ..plt
    mov rdi, r12
    mov rsi, r13
    call eglDestroyContext wrt ..plt
.fail_dpy:
    mov rdi, r12
    call eglTerminate wrt ..plt
    mov eax, 1
.exit_no_dpy:
    add rsp, 88
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbp
    pop rbx
    ret

; int run_live(void) -> eax
run_live:
    push rbx
    push rbp
    push r12
    push r13
    push r14
    push r15
    sub rsp, 136           ; 6 pushes (48) + ret (8) + 136 = 192 -> rsp % 16 == 0
    ; Locals:
    ; [rsp+0..31]: SDL_AudioSpec want (32B)
    ; [rsp+32..95]: SDL_Event ev (64B)
    ; [rsp+96]: vao, [rsp+100]: locFrame, [rsp+104]: locRes, [rsp+108]: dev
    ; [rsp+112]: frame, [rsp+116]: running, [rsp+120]: prog

    mov edi, SDL_INIT_VIDEO | SDL_INIT_AUDIO
    call SDL_Init wrt ..plt
    test eax, eax
    jz .sdl_ok
    lea rdi, [rel err_sdl]
    call print_err
    mov eax, 1
    jmp .out
.sdl_ok:
    mov edi, SDL_GL_DOUBLEBUFFER
    mov esi, 1
    call SDL_GL_SetAttribute wrt ..plt
    mov edi, SDL_GL_CONTEXT_MAJOR
    mov esi, 4
    call SDL_GL_SetAttribute wrt ..plt
    mov edi, SDL_GL_CONTEXT_MINOR
    mov esi, 5
    call SDL_GL_SetAttribute wrt ..plt
    mov edi, SDL_GL_CONTEXT_PROFILE
    mov esi, SDL_GL_PROFILE_CORE
    call SDL_GL_SetAttribute wrt ..plt

    lea rdi, [rel str_title]
    mov esi, SDL_WINDOWPOS_CENTERED
    mov edx, SDL_WINDOWPOS_CENTERED
    mov ecx, W_HD
    mov r8d, H_HD
    mov r9d, SDL_WINDOW_OPENGL
    call SDL_CreateWindow wrt ..plt
    test rax, rax
    jz .fail_sdl
    mov r12, rax           ; win

    mov rdi, r12
    call SDL_GL_CreateContext wrt ..plt
    test rax, rax
    jz .fail_win
    mov r13, rax           ; ctx

    mov edi, 1
    call SDL_GL_SetSwapInterval wrt ..plt
    xor edi, edi
    call SDL_ShowCursor wrt ..plt

    lea rdi, [rel sdl_loader_cb]
    call load_gl
    test eax, eax
    jnz .fail_ctx

    call build_program
    test eax, eax
    jz .fail_ctx
    mov [rsp + 120], eax   ; prog

    mov edi, 1
    lea rsi, [rsp + 96]
    call GL_GenVertexArrays
    mov edi, [rsp + 96]
    call GL_BindVertexArray
    mov edi, [rsp + 120]
    call GL_UseProgram

    mov edi, [rsp + 120]
    lea rsi, [rel str_uFrame]
    call GL_GetUniformLocation
    mov [rsp + 100], eax
    mov edi, [rsp + 120]
    lea rsi, [rel str_uRes]
    call GL_GetUniformLocation
    mov [rsp + 104], eax

    mov rdi, AUDIO_FLOATS * 4
    call malloc wrt ..plt
    test rax, rax
    jz .fail_ctx
    mov r14, rax           ; pcm

    mov rdi, r14
    mov esi, 1
    call synth_infinite_press_audio

    ; Zero SDL_AudioSpec want[32]
    xor eax, eax
    mov [rsp + 0], rax
    mov [rsp + 8], rax
    mov [rsp + 16], rax
    mov [rsp + 24], rax
    mov dword [rsp + 0], AUDIO_SR
    mov word [rsp + 4], AUDIO_F32LSB
    mov byte [rsp + 6], AUDIO_CH
    mov word [rsp + 8], 1024

    xor edi, edi
    xor esi, esi
    mov rdx, rsp
    xor ecx, ecx
    xor r8d, r8d
    call SDL_OpenAudioDevice wrt ..plt
    mov [rsp + 108], eax   ; dev
    test eax, eax
    jz .no_audio

    mov edi, eax
    mov rsi, r14
    mov edx, AUDIO_FLOATS * 4
    call SDL_QueueAudio wrt ..plt
    mov edi, [rsp + 108]
    xor esi, esi
    call SDL_PauseAudioDevice wrt ..plt

.no_audio:
    mov dword [rsp + 116], 1 ; running = 1
    mov dword [rsp + 112], 0 ; frame = 0

.live_loop:
    cmp dword [rsp + 116], 0
    je .live_done
    cmp dword [rsp + 112], TOTAL_FRAMES
    jge .live_done

.ev_loop:
    lea rdi, [rsp + 32]
    call SDL_PollEvent wrt ..plt
    test eax, eax
    jz .ev_done
    mov eax, [rsp + 32]
    cmp eax, SDL_QUIT
    je .stop_live
    cmp eax, SDL_KEYDOWN
    jne .ev_loop
    mov eax, [rsp + 32 + 20] ; key.sym
    cmp eax, SDLK_ESCAPE
    je .stop_live
    cmp eax, SDLK_q
    je .stop_live
    jmp .ev_loop
.stop_live:
    mov dword [rsp + 116], 0
    jmp .ev_loop
.ev_done:
    cmp dword [rsp + 116], 0
    je .live_done

    mov edi, [rsp + 108]
    test edi, edi
    jz .draw_live
    call SDL_GetQueuedAudioSize wrt ..plt
    test eax, eax
    jz .live_done
    mov edx, AUDIO_FLOATS * 4
    sub edx, eax           ; played bytes
    cvtsi2sd xmm0, rdx
    divsd xmm0, [rel c_pcm_bps_f64]
    mulsd xmm0, [rel c_60_f64]
    cvttsd2si eax, xmm0
    cmp eax, TOTAL_FRAMES
    jl .f_ok
    mov eax, TOTAL_FRAMES - 1
.f_ok:
    mov [rsp + 112], eax

.draw_live:
    xor edi, edi
    xor esi, esi
    mov edx, W_HD
    mov ecx, H_HD
    call glViewport wrt ..plt

    mov edi, [rsp + 104]
    cvtsi2ss xmm0, dword [rel c_w_hd]
    cvtsi2ss xmm1, dword [rel c_h_hd]
    call GL_Uniform2f

    mov edi, [rsp + 100]
    mov esi, [rsp + 112]
    call GL_Uniform1i

    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    mov rdi, r12
    call SDL_GL_SwapWindow wrt ..plt

    cmp dword [rsp + 108], 0
    jne .live_loop
    inc dword [rsp + 112]
    mov edi, 16
    call SDL_Delay wrt ..plt
    jmp .live_loop

.live_done:
    mov edi, [rsp + 108]
    test edi, edi
    jz .skip_close_aud
    call SDL_CloseAudioDevice wrt ..plt
.skip_close_aud:
    mov rdi, r14
    call free wrt ..plt
    mov rdi, r13
    call SDL_GL_DeleteContext wrt ..plt
    mov rdi, r12
    call SDL_DestroyWindow wrt ..plt
    call SDL_Quit wrt ..plt
    xor eax, eax
    jmp .out

.fail_ctx:
    mov rdi, r13
    call SDL_GL_DeleteContext wrt ..plt
.fail_win:
    mov rdi, r12
    call SDL_DestroyWindow wrt ..plt
.fail_sdl:
    call SDL_Quit wrt ..plt
    mov eax, 1
.out:
    add rsp, 136
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbp
    pop rbx
    ret

section .rodata
c_w_hd: dd W_HD
c_h_hd: dd H_HD

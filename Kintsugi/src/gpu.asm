; Pure NASM x86-64 OpenGL 4.5 + EGL (headless) + SDL2 (live playback) host

extern malloc, free, strlen, exit
extern eglGetProcAddress, eglGetDisplay, eglInitialize, eglBindAPI
extern eglChooseConfig, eglCreateContext, eglCreatePbufferSurface
extern eglMakeCurrent, eglDestroySurface, eglDestroyContext, eglTerminate
extern glGenTextures, glBindTexture, glTexImage2D, glTexParameteri
extern glViewport, glEnable, glDisable, glBlendFunc
extern glDrawArrays, glReadPixels, glFinish
extern SDL_Init, SDL_Quit, SDL_GL_SetAttribute, SDL_CreateWindow
extern SDL_DestroyWindow, SDL_GL_CreateContext, SDL_GL_DeleteContext
extern SDL_GL_SwapWindow, SDL_GL_SetSwapInterval, SDL_GL_GetProcAddress
extern SDL_PollEvent, SDL_OpenAudioDevice, SDL_PauseAudioDevice
extern SDL_CloseAudioDevice, SDL_GetTicks

; OpenGL constants
%define GL_TRIANGLES           0x0004
%define GL_TRIANGLE_STRIP      0x0005
%define GL_ONE                 1
%define GL_ONE_MINUS_SRC_ALPHA 0x0303
%define GL_BLEND               0x0BE2
%define GL_TEXTURE_2D          0x0DE1
%define GL_UNSIGNED_BYTE       0x1401
%define GL_FLOAT               0x1406
%define GL_RED                 0x1903
%define GL_RGBA                0x1908
%define GL_NEAREST             0x2600
%define GL_LINEAR              0x2601
%define GL_TEXTURE_MAG_FILTER  0x2800
%define GL_TEXTURE_MIN_FILTER  0x2801
%define GL_TEXTURE_WRAP_S      0x2802
%define GL_TEXTURE_WRAP_T      0x2803
%define GL_CLAMP_TO_EDGE       0x812F
%define GL_TEXTURE0            0x84C0
%define GL_TEXTURE1            0x84C1
%define GL_TEXTURE2            0x84C2
%define GL_RGBA8               0x8058
%define GL_RGBA16F             0x881A
%define GL_R32F                0x822E
%define GL_DYNAMIC_DRAW        0x88E8
%define GL_UNIFORM_BUFFER      0x8A11
%define GL_FRAGMENT_SHADER     0x8B30
%define GL_VERTEX_SHADER       0x8B31
%define GL_COMPILE_STATUS      0x8B81
%define GL_LINK_STATUS         0x8B82
%define GL_COLOR_ATTACHMENT0   0x8CE0
%define GL_COLOR_ATTACHMENT1   0x8CE1
%define GL_FRAMEBUFFER         0x8D40

; EGL constants
%define EGL_NONE               0x3038
%define EGL_RED_SIZE           0x3024
%define EGL_GREEN_SIZE         0x3023
%define EGL_BLUE_SIZE          0x3022
%define EGL_ALPHA_SIZE         0x3021
%define EGL_SURFACE_TYPE       0x3033
%define EGL_PBUFFER_BIT        0x0001
%define EGL_WIDTH              0x3057
%define EGL_HEIGHT             0x3056
%define EGL_RENDERABLE_TYPE    0x3040
%define EGL_OPENGL_BIT         0x0008
%define EGL_OPENGL_API         0x30A2
%define EGL_DONT_CARE          -1
%define EGL_PLATFORM_SURFACELESS_MESA 0x31DD
%define EGL_CONTEXT_MAJOR_VERSION 0x3098
%define EGL_CONTEXT_MINOR_VERSION 0x30FB
%define EGL_CONTEXT_OPENGL_PROFILE_MASK 0x30FD
%define EGL_CONTEXT_OPENGL_CORE_PROFILE_BIT 0x00000001

; SDL2 constants
%define SDL_INIT_AUDIO         0x10
%define SDL_INIT_VIDEO         0x20
%define SDL_WINDOWPOS_CENTERED 0x2FFF0000
%define SDL_WINDOW_OPENGL      0x02
%define SDL_WINDOW_SHOWN       0x04
%define SDL_GL_DOUBLEBUFFER    5
%define SDL_GL_CONTEXT_MAJOR_VERSION 17
%define SDL_GL_CONTEXT_MINOR_VERSION 18
%define SDL_GL_CONTEXT_PROFILE_MASK  21
%define SDL_GL_CONTEXT_PROFILE_CORE  1
%define SDL_QUIT               0x100
%define SDL_KEYDOWN            0x300
%define SDLK_ESCAPE            27
%define AUDIO_F32LSB           0x8120

section .rodata
gl_proc_names:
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
    db "glGenVertexArrays", 0
    db "glBindVertexArray", 0
    db "glGenBuffers", 0
    db "glBindBuffer", 0
    db "glBufferData", 0
    db "glBufferSubData", 0
    db "glBindBufferBase", 0
    db "glGenFramebuffers", 0
    db "glBindFramebuffer", 0
    db "glFramebufferTexture2D", 0
    db "glDrawBuffers", 0
    db "glActiveTexture", 0
    db "glDrawArraysInstanced", 0
    db "glUniform1i", 0
%define NUM_GL_PROCS 25

str_eglGetPlat: db "eglGetPlatformDisplayEXT", 0
str_win_title:  db "Kintsugi", 0
str_shader_err: db "Shader error", 10, 0
str_egl_err:    db "EGL init failed", 10, 0
str_sdl_err:    db "SDL init failed", 10, 0

align 4
bufs2: dd GL_COLOR_ATTACHMENT0, GL_COLOR_ATTACHMENT1
bufs1: dd GL_COLOR_ATTACHMENT0
cfgAttrsPb:
    dd EGL_SURFACE_TYPE, EGL_PBUFFER_BIT
    dd EGL_RENDERABLE_TYPE, EGL_OPENGL_BIT
    dd EGL_RED_SIZE, 8, EGL_GREEN_SIZE, 8, EGL_BLUE_SIZE, 8, EGL_ALPHA_SIZE, 8
    dd EGL_NONE
cfgAttrsAny:
    dd EGL_SURFACE_TYPE, EGL_DONT_CARE
    dd EGL_RENDERABLE_TYPE, EGL_OPENGL_BIT
    dd EGL_NONE
ctxAttrs:
    dd EGL_CONTEXT_MAJOR_VERSION, 4
    dd EGL_CONTEXT_MINOR_VERSION, 5
    dd EGL_CONTEXT_OPENGL_PROFILE_MASK, EGL_CONTEXT_OPENGL_CORE_PROFILE_BIT
    dd EGL_NONE
pbAttrs:
    dd EGL_WIDTH, 1, EGL_HEIGHT, 1, EGL_NONE
cg_fps_scale: dq 60.0
cg_fs_inv:    dq 0.00002083333333333333 ; 1/48000
cg_ms_to_sec: dq 0.001

section .bss
alignb 16
gl_procs:
p_glCreateShader:         resq 1
p_glShaderSource:         resq 1
p_glCompileShader:        resq 1
p_glGetShaderiv:          resq 1
p_glGetShaderInfoLog:     resq 1
p_glCreateProgram:        resq 1
p_glAttachShader:         resq 1
p_glLinkProgram:          resq 1
p_glGetProgramiv:         resq 1
p_glGetProgramInfoLog:    resq 1
p_glUseProgram:           resq 1
p_glGenVertexArrays:      resq 1
p_glBindVertexArray:      resq 1
p_glGenBuffers:           resq 1
p_glBindBuffer:           resq 1
p_glBufferData:           resq 1
p_glBufferSubData:        resq 1
p_glBindBufferBase:       resq 1
p_glGenFramebuffers:      resq 1
p_glBindFramebuffer:      resq 1
p_glFramebufferTexture2D: resq 1
p_glDrawBuffers:          resq 1
p_glActiveTexture:        resq 1
p_glDrawArraysInstanced:  resq 1
p_glUniform1i:            resq 1

; GfxState fields
gfx_vao:       resd 1
gfx_ubo:       resd 1
gfx_progRay:   resd 1
gfx_progPart:  resd 1
gfx_progBloom: resd 1
gfx_progPost:  resd 1
gfx_fboHdr:    resd 1
gfx_texHdr:    resd 1
gfx_texDepth:  resd 1
gfx_fboBloomA: resd 1
gfx_texBloomA: resd 1
gfx_fboBloomB: resd 1
gfx_texBloomB: resd 1
gfx_fboOut:    resd 1
gfx_texOut:    resd 1
gfx_width:     resd 1
gfx_height:    resd 1

alignb 16
scene_ubo:     resb UBO_SIZE

; AudioStreamState: { pcm (8), total_frames (8), cursor (8) }
audio_ast:
ast_pcm:       resq 1
ast_total:     resq 1
ast_cursor:    resq 1

section .text

; void write_all(edi=fd, rsi=buf, rdx=len)
write_all:
    push rbx
    push r12
    push r13
    mov ebx, edi
    mov r12, rsi
    mov r13, rdx
.loop:
    test r13, r13
    jz .done
    mov eax, 1               ; SYS_write
    mov edi, ebx
    mov rsi, r12
    mov rdx, r13
    syscall
    cmp rax, -4              ; EINTR
    je .loop
    test rax, rax
    jle .done
    add r12, rax
    sub r13, rax
    jmp .loop
.done:
    pop r13
    pop r12
    pop rbx
    ret

; void die_msg(rdi=msg, esi=code)
die_msg:
    push rbx
    push r12
    sub rsp, 8
    mov ebx, esi
    mov r12, rdi
    call strlen wrt ..plt
    mov rdx, rax
    mov rsi, r12
    mov edi, 2
    call write_all
    mov edi, ebx
    call exit wrt ..plt

egl_loader:
    jmp eglGetProcAddress wrt ..plt

sdl_loader:
    jmp SDL_GL_GetProcAddress wrt ..plt

; void load_gl_procs(rdi=loader_fn)
load_gl_procs:
    push rbx
    push r12
    push r13
    push r14
    sub rsp, 8
    mov r12, rdi             ; loader
    lea r13, [rel gl_proc_names]
    lea r14, [rel gl_procs]
    xor ebx, ebx
.loop:
    cmp ebx, NUM_GL_PROCS
    jge .done
    mov rdi, r13
    call r12
    mov [r14 + rbx*8], rax
    mov rdi, r13
    call strlen wrt ..plt
    lea r13, [r13 + rax + 1]
    inc ebx
    jmp .loop
.done:
    add rsp, 8
    pop r14
    pop r13
    pop r12
    pop rbx
    ret

; GLuint compile_shader(edi=type, rsi=src)
compile_shader:
    push rbx
    push r12
    sub rsp, 24
    mov [rsp], rsi           ; &src
    call [rel p_glCreateShader]
    mov ebx, eax
    mov edi, ebx
    mov esi, 1
    mov rdx, rsp
    xor ecx, ecx
    call [rel p_glShaderSource]
    mov edi, ebx
    call [rel p_glCompileShader]
    mov edi, ebx
    mov esi, GL_COMPILE_STATUS
    lea rdx, [rsp+8]
    call [rel p_glGetShaderiv]
    cmp dword [rsp+8], 0
    jne .ok
    lea rdi, [rel str_shader_err]
    mov esi, 2
    call die_msg
.ok:
    mov eax, ebx
    add rsp, 24
    pop r12
    pop rbx
    ret

; GLuint link_program(rdi=vs, rsi=fs)
link_program:
    push rbx
    push r12
    push r13
    sub rsp, 16
    mov r12, rdi             ; vs
    mov r13, rsi             ; fs
    mov edi, GL_VERTEX_SHADER
    mov rsi, r12
    call compile_shader
    mov ebx, eax             ; v
    mov edi, GL_FRAGMENT_SHADER
    mov rsi, r13
    call compile_shader
    mov r12d, eax            ; f
    call [rel p_glCreateProgram]
    mov r13d, eax            ; p
    mov edi, r13d
    mov esi, ebx
    call [rel p_glAttachShader]
    mov edi, r13d
    mov esi, r12d
    call [rel p_glAttachShader]
    mov edi, r13d
    call [rel p_glLinkProgram]
    mov edi, r13d
    mov esi, GL_LINK_STATUS
    mov rdx, rsp
    call [rel p_glGetProgramiv]
    cmp dword [rsp], 0
    jne .ok
    lea rdi, [rel str_shader_err]
    mov esi, 2
    call die_msg
.ok:
    mov eax, r13d
    add rsp, 16
    pop r13
    pop r12
    pop rbx
    ret

; GLuint make_tex(edi=w, esi=h, edx=intFmt, ecx=fmt, r8d=type, r9d=filter)
make_tex:
    push rbx
    push r12
    push r13
    push r14
    push r15
    sub rsp, 48
    mov r12d, edi            ; w
    mov r13d, esi            ; h
    mov r14d, edx            ; intFmt
    mov r15d, ecx            ; fmt
    mov [rsp+24], r8d        ; type
    mov [rsp+28], r9d        ; filter

    mov edi, 1
    lea rsi, [rsp+32]
    call glGenTextures wrt ..plt
    mov ebx, [rsp+32]

    mov edi, GL_TEXTURE_2D
    mov esi, ebx
    call glBindTexture wrt ..plt

    mov edi, GL_TEXTURE_2D
    xor esi, esi
    mov edx, r14d
    mov ecx, r12d
    mov r8d, r13d
    xor r9d, r9d
    mov [rsp], r15d          ; arg7 = fmt
    mov eax, [rsp+24]
    mov [rsp+8], eax         ; arg8 = type
    mov qword [rsp+16], 0    ; arg9 = NULL
    call glTexImage2D wrt ..plt

    mov edi, GL_TEXTURE_2D
    mov esi, GL_TEXTURE_MIN_FILTER
    mov edx, [rsp+28]
    call glTexParameteri wrt ..plt

    mov edi, GL_TEXTURE_2D
    mov esi, GL_TEXTURE_MAG_FILTER
    mov edx, [rsp+28]
    call glTexParameteri wrt ..plt

    mov edi, GL_TEXTURE_2D
    mov esi, GL_TEXTURE_WRAP_S
    mov edx, GL_CLAMP_TO_EDGE
    call glTexParameteri wrt ..plt

    mov edi, GL_TEXTURE_2D
    mov esi, GL_TEXTURE_WRAP_T
    mov edx, GL_CLAMP_TO_EDGE
    call glTexParameteri wrt ..plt

    mov eax, ebx
    add rsp, 48
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbx
    ret

; void gfx_init(edi=w, esi=h, edx=need_out_fbo)
gfx_init:
    push rbx
    push r12
    push r13
    sub rsp, 16
    mov [rel gfx_width], edi
    mov [rel gfx_height], esi
    mov r12d, edi            ; w
    mov r13d, esi            ; h
    mov ebx, edx             ; need_out_fbo

    mov edi, 1
    lea rsi, [rel gfx_vao]
    call [rel p_glGenVertexArrays]
    mov edi, [rel gfx_vao]
    call [rel p_glBindVertexArray]

    mov edi, 1
    lea rsi, [rel gfx_ubo]
    call [rel p_glGenBuffers]
    mov edi, GL_UNIFORM_BUFFER
    mov esi, [rel gfx_ubo]
    call [rel p_glBindBuffer]
    mov edi, GL_UNIFORM_BUFFER
    mov esi, UBO_SIZE
    xor edx, edx
    mov ecx, GL_DYNAMIC_DRAW
    call [rel p_glBufferData]
    mov edi, GL_UNIFORM_BUFFER
    xor esi, esi
    mov edx, [rel gfx_ubo]
    call [rel p_glBindBufferBase]

    lea rdi, [rel sh_quad_vert]
    lea rsi, [rel sh_raymarch_frag]
    call link_program
    mov [rel gfx_progRay], eax

    lea rdi, [rel sh_particles_vert]
    lea rsi, [rel sh_particles_frag]
    call link_program
    mov [rel gfx_progPart], eax

    lea rdi, [rel sh_quad_vert]
    lea rsi, [rel sh_bloom_frag]
    call link_program
    mov [rel gfx_progBloom], eax

    lea rdi, [rel sh_quad_vert]
    lea rsi, [rel sh_post_frag]
    call link_program
    mov [rel gfx_progPost], eax

    ; hdr textures & fbo
    mov edi, r12d
    mov esi, r13d
    mov edx, GL_RGBA16F
    mov ecx, GL_RGBA
    mov r8d, GL_FLOAT
    mov r9d, GL_LINEAR
    call make_tex
    mov [rel gfx_texHdr], eax

    mov edi, r12d
    mov esi, r13d
    mov edx, GL_R32F
    mov ecx, GL_RED
    mov r8d, GL_FLOAT
    mov r9d, GL_NEAREST
    call make_tex
    mov [rel gfx_texDepth], eax

    mov edi, 1
    lea rsi, [rel gfx_fboHdr]
    call [rel p_glGenFramebuffers]
    mov edi, GL_FRAMEBUFFER
    mov esi, [rel gfx_fboHdr]
    call [rel p_glBindFramebuffer]
    mov edi, GL_FRAMEBUFFER
    mov esi, GL_COLOR_ATTACHMENT0
    mov edx, GL_TEXTURE_2D
    mov ecx, [rel gfx_texHdr]
    xor r8d, r8d
    call [rel p_glFramebufferTexture2D]
    mov edi, GL_FRAMEBUFFER
    mov esi, GL_COLOR_ATTACHMENT1
    mov edx, GL_TEXTURE_2D
    mov ecx, [rel gfx_texDepth]
    xor r8d, r8d
    call [rel p_glFramebufferTexture2D]

    ; bloom textures & fbos (w/2, h/2)
    shr r12d, 1
    shr r13d, 1
    mov edi, r12d
    mov esi, r13d
    mov edx, GL_RGBA16F
    mov ecx, GL_RGBA
    mov r8d, GL_FLOAT
    mov r9d, GL_LINEAR
    call make_tex
    mov [rel gfx_texBloomA], eax

    mov edi, 1
    lea rsi, [rel gfx_fboBloomA]
    call [rel p_glGenFramebuffers]
    mov edi, GL_FRAMEBUFFER
    mov esi, [rel gfx_fboBloomA]
    call [rel p_glBindFramebuffer]
    mov edi, GL_FRAMEBUFFER
    mov esi, GL_COLOR_ATTACHMENT0
    mov edx, GL_TEXTURE_2D
    mov ecx, [rel gfx_texBloomA]
    xor r8d, r8d
    call [rel p_glFramebufferTexture2D]

    mov edi, r12d
    mov esi, r13d
    mov edx, GL_RGBA16F
    mov ecx, GL_RGBA
    mov r8d, GL_FLOAT
    mov r9d, GL_LINEAR
    call make_tex
    mov [rel gfx_texBloomB], eax

    mov edi, 1
    lea rsi, [rel gfx_fboBloomB]
    call [rel p_glGenFramebuffers]
    mov edi, GL_FRAMEBUFFER
    mov esi, [rel gfx_fboBloomB]
    call [rel p_glBindFramebuffer]
    mov edi, GL_FRAMEBUFFER
    mov esi, GL_COLOR_ATTACHMENT0
    mov edx, GL_TEXTURE_2D
    mov ecx, [rel gfx_texBloomB]
    xor r8d, r8d
    call [rel p_glFramebufferTexture2D]

    test ebx, ebx
    jz .done
    mov edi, [rel gfx_width]
    mov esi, [rel gfx_height]
    mov edx, GL_RGBA8
    mov ecx, GL_RGBA
    mov r8d, GL_UNSIGNED_BYTE
    mov r9d, GL_NEAREST
    call make_tex
    mov [rel gfx_texOut], eax

    mov edi, 1
    lea rsi, [rel gfx_fboOut]
    call [rel p_glGenFramebuffers]
    mov edi, GL_FRAMEBUFFER
    mov esi, [rel gfx_fboOut]
    call [rel p_glBindFramebuffer]
    mov edi, GL_FRAMEBUFFER
    mov esi, GL_COLOR_ATTACHMENT0
    mov edx, GL_TEXTURE_2D
    mov ecx, [rel gfx_texOut]
    xor r8d, r8d
    call [rel p_glFramebufferTexture2D]

.done:
    add rsp, 16
    pop r13
    pop r12
    pop rbx
    ret

; void gfx_render_frame(edi=frame, esi=target_fbo)
gfx_render_frame:
    push rbx
    sub rsp, 16
    mov ebx, esi             ; target_fbo

    mov esi, [rel gfx_width]
    mov edx, [rel gfx_height]
    lea rcx, [rel scene_ubo]
    call kintsugi_scene_eval

    mov edi, GL_UNIFORM_BUFFER
    mov esi, [rel gfx_ubo]
    call [rel p_glBindBuffer]
    mov edi, GL_UNIFORM_BUFFER
    xor esi, esi
    mov edx, UBO_SIZE
    lea rcx, [rel scene_ubo]
    call [rel p_glBufferSubData]

    mov edi, [rel gfx_vao]
    call [rel p_glBindVertexArray]

    ; Pass 1: Raymarch
    mov edi, GL_FRAMEBUFFER
    mov esi, [rel gfx_fboHdr]
    call [rel p_glBindFramebuffer]
    mov edi, 2
    lea rsi, [rel bufs2]
    call [rel p_glDrawBuffers]
    xor edi, edi
    xor esi, esi
    mov edx, [rel gfx_width]
    mov ecx, [rel gfx_height]
    call glViewport wrt ..plt
    mov edi, GL_BLEND
    call glDisable wrt ..plt
    mov edi, [rel gfx_progRay]
    call [rel p_glUseProgram]
    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    ; Pass 2: Occluded 3D particles
    mov edi, 1
    lea rsi, [rel bufs1]
    call [rel p_glDrawBuffers]
    mov edi, GL_BLEND
    call glEnable wrt ..plt
    mov edi, GL_ONE
    mov esi, GL_ONE_MINUS_SRC_ALPHA
    call glBlendFunc wrt ..plt
    mov edi, GL_TEXTURE0
    call [rel p_glActiveTexture]
    mov edi, GL_TEXTURE_2D
    mov esi, [rel gfx_texDepth]
    call glBindTexture wrt ..plt
    mov edi, [rel gfx_progPart]
    call [rel p_glUseProgram]
    mov edi, GL_TRIANGLE_STRIP
    xor esi, esi
    mov edx, 4
    mov ecx, 900
    call [rel p_glDrawArraysInstanced]
    mov edi, GL_BLEND
    call glDisable wrt ..plt

    ; Pass 3: Bloom
    mov edx, [rel gfx_width]
    mov ecx, [rel gfx_height]
    shr edx, 1
    shr ecx, 1
    xor edi, edi
    xor esi, esi
    call glViewport wrt ..plt
    mov edi, [rel gfx_progBloom]
    call [rel p_glUseProgram]

    mov edi, GL_FRAMEBUFFER
    mov esi, [rel gfx_fboBloomA]
    call [rel p_glBindFramebuffer]
    mov edi, GL_TEXTURE_2D
    mov esi, [rel gfx_texHdr]
    call glBindTexture wrt ..plt
    xor edi, edi
    xor esi, esi
    call [rel p_glUniform1i]
    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    mov edi, GL_FRAMEBUFFER
    mov esi, [rel gfx_fboBloomB]
    call [rel p_glBindFramebuffer]
    mov edi, GL_TEXTURE_2D
    mov esi, [rel gfx_texBloomA]
    call glBindTexture wrt ..plt
    xor edi, edi
    mov esi, 1
    call [rel p_glUniform1i]
    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    mov edi, GL_FRAMEBUFFER
    mov esi, [rel gfx_fboBloomA]
    call [rel p_glBindFramebuffer]
    mov edi, GL_TEXTURE_2D
    mov esi, [rel gfx_texBloomB]
    call glBindTexture wrt ..plt
    xor edi, edi
    mov esi, 2
    call [rel p_glUniform1i]
    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    ; Pass 4: Post
    mov edi, GL_FRAMEBUFFER
    mov esi, ebx
    call [rel p_glBindFramebuffer]
    xor edi, edi
    xor esi, esi
    mov edx, [rel gfx_width]
    mov ecx, [rel gfx_height]
    call glViewport wrt ..plt
    mov edi, [rel gfx_progPost]
    call [rel p_glUseProgram]

    mov edi, GL_TEXTURE0
    call [rel p_glActiveTexture]
    mov edi, GL_TEXTURE_2D
    mov esi, [rel gfx_texHdr]
    call glBindTexture wrt ..plt

    mov edi, GL_TEXTURE1
    call [rel p_glActiveTexture]
    mov edi, GL_TEXTURE_2D
    mov esi, [rel gfx_texBloomA]
    call glBindTexture wrt ..plt

    mov edi, GL_TEXTURE2
    call [rel p_glActiveTexture]
    mov edi, GL_TEXTURE_2D
    mov esi, [rel gfx_texDepth]
    call glBindTexture wrt ..plt

    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    add rsp, 16
    pop rbx
    ret

; void flip_and_write_rgba(rdi=buf, esi=w, edx=h)
flip_and_write_rgba:
    push rbx
    push r12
    push r13
    push r14
    push r15
    mov r12, rdi             ; buf
    mov r13d, edx            ; h
    imul r14d, esi, 4        ; rowBytes (uint32/64)
    mov rdi, r14
    call malloc wrt ..plt
    mov r15, rax             ; tmp

    ; swap y = 0 .. h/2 - 1
    xor ebx, ebx
    mov r8d, r13d
    shr r8d, 1               ; h/2
.swap_loop:
    cmp ebx, r8d
    jge .swap_done
    mov eax, ebx
    imul rax, r14
    lea r9, [r12 + rax]      ; top
    mov eax, r13d
    sub eax, 1
    sub eax, ebx
    imul rax, r14
    lea r10, [r12 + rax]     ; bot

    ; memcpy(tmp, top, rowBytes), memcpy(top, bot, rowBytes), memcpy(bot, tmp, rowBytes) using rep movsq/movsb!
    mov rdi, r15
    mov rsi, r9
    mov rcx, r14
    rep movsb

    mov rdi, r9
    mov rsi, r10
    mov rcx, r14
    rep movsb

    mov rdi, r10
    mov rsi, r15
    mov rcx, r14
    rep movsb

    inc ebx
    jmp .swap_loop
.swap_done:
    mov rdi, r15
    call free wrt ..plt

    mov edi, 1
    mov rsi, r12
    mov eax, r13d
    imul rdx, rax, 1
    imul rdx, r14            ; h * rowBytes
    call write_all

    pop r15
    pop r14
    pop r13
    pop r12
    pop rbx
    ret

; int run_headless(edi=start_frame, esi=end_frame, edx=w, ecx=h)
run_headless:
    push rbx
    push rbp
    push r12
    push r13
    push r14
    push r15
    sub rsp, 56
    mov [rsp], edi           ; start
    mov [rsp+4], esi         ; end
    mov r12d, edx            ; w
    mov r13d, ecx            ; h

    lea rdi, [rel str_eglGetPlat]
    call eglGetProcAddress wrt ..plt
    xor rbx, rbx             ; dpy = NULL
    test rax, rax
    jz .try_def_dpy
    mov edi, EGL_PLATFORM_SURFACELESS_MESA
    xor esi, esi
    xor edx, edx
    call rax
    mov rbx, rax
.try_def_dpy:
    test rbx, rbx
    jnz .have_dpy
    xor edi, edi
    call eglGetDisplay wrt ..plt
    mov rbx, rax
.have_dpy:
    test rbx, rbx
    jz .egl_fail
    mov [rsp+40], rbx        ; save dpy
    mov rdi, rbx
    xor esi, esi
    xor edx, edx
    call eglInitialize wrt ..plt
    test eax, eax
    jz .egl_fail
    mov edi, EGL_OPENGL_API
    call eglBindAPI wrt ..plt
    test eax, eax
    jz .egl_fail

    mov qword [rsp+16], 0    ; cfg = NULL
    mov dword [rsp+24], 0    ; nCfg = 0
    mov rdi, rbx
    lea rsi, [rel cfgAttrsPb]
    lea rdx, [rsp+16]
    mov ecx, 1
    lea r8, [rsp+24]
    call eglChooseConfig wrt ..plt
    test eax, eax
    jz .try_any_cfg
    cmp dword [rsp+24], 0
    jne .cfg_ok
.try_any_cfg:
    mov rdi, rbx
    lea rsi, [rel cfgAttrsAny]
    lea rdx, [rsp+16]
    mov ecx, 1
    lea r8, [rsp+24]
    call eglChooseConfig wrt ..plt
    test eax, eax
    jz .cfg_null
    cmp dword [rsp+24], 0
    jne .cfg_ok
.cfg_null:
    mov qword [rsp+16], 0
.cfg_ok:
    mov rdi, rbx
    mov rsi, [rsp+16]
    xor edx, edx
    lea rcx, [rel ctxAttrs]
    call eglCreateContext wrt ..plt
    mov r14, rax             ; ctx
    test r14, r14
    jz .egl_fail

    xor r15d, r15d           ; surf = EGL_NO_SURFACE
    mov rdi, rbx
    xor esi, esi
    xor edx, edx
    mov rcx, r14
    call eglMakeCurrent wrt ..plt
    test eax, eax
    jnz .cur_ok
    mov rdi, rbx
    mov rsi, [rsp+16]
    lea rdx, [rel pbAttrs]
    call eglCreatePbufferSurface wrt ..plt
    mov r15, rax
    test r15, r15
    jz .egl_fail
    mov rdi, rbx
    mov rsi, r15
    mov rdx, r15
    mov rcx, r14
    call eglMakeCurrent wrt ..plt
    test eax, eax
    jz .egl_fail

.cur_ok:
    lea rdi, [rel egl_loader]
    call load_gl_procs
    call kintsugi_scene_init
    mov edi, r12d
    mov esi, r13d
    mov edx, 1
    call gfx_init

    mov eax, r12d
    imul eax, r13d
    shl rax, 2
    mov rdi, rax
    call malloc wrt ..plt
    mov rbp, rax             ; pixels

    mov ebx, [rsp]           ; f = start
.frame_loop:
    cmp ebx, [rsp+4]
    jg .frames_done
    mov [rsp+8], rbx         ; save f
    mov edi, ebx
    mov esi, [rel gfx_fboOut]
    call gfx_render_frame
    call glFinish wrt ..plt
    sub rsp, 16
    mov [rsp], rbp           ; arg7 = pixels
    xor edi, edi
    xor esi, esi
    mov edx, r12d
    mov ecx, r13d
    mov r8d, GL_RGBA
    mov r9d, GL_UNSIGNED_BYTE
    call glReadPixels wrt ..plt
    add rsp, 16
    mov rbx, [rsp+8]

    mov rdi, rbp
    mov esi, r12d
    mov edx, r13d
    call flip_and_write_rgba

    inc ebx
    jmp .frame_loop

.frames_done:
    mov rdi, rbp
    call free wrt ..plt
    mov rbx, [rsp+40]        ; dpy
    mov rdi, rbx
    xor esi, esi
    xor edx, edx
    xor ecx, ecx
    call eglMakeCurrent wrt ..plt
    test r15, r15
    jz .no_surf
    mov rdi, rbx
    mov rsi, r15
    call eglDestroySurface wrt ..plt
.no_surf:
    mov rdi, rbx
    mov rsi, r14
    call eglDestroyContext wrt ..plt
    mov rdi, rbx
    call eglTerminate wrt ..plt
    xor eax, eax
    add rsp, 56
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbp
    pop rbx
    ret

.egl_fail:
    lea rdi, [rel str_egl_err]
    mov esi, 1
    call die_msg

; void sdl_audio_cb(rdi=userdata, rsi=stream, edx=len)
sdl_audio_cb:
    mov r8, [rdi]            ; pcm
    mov r9, [rdi+8]          ; total_frames
    mov r10, [rdi+16]        ; cursor
    mov ecx, edx
    shr ecx, 3               ; frames = len / 8
    xor eax, eax
.cb_loop:
    cmp eax, ecx
    jge .cb_done
    cmp r10, r9
    jae .cb_zero
    mov qword r11, [r8 + r10*8]
    mov [rsi + rax*8], r11
    inc r10
    jmp .cb_next
.cb_zero:
    mov qword [rsi + rax*8], 0
.cb_next:
    inc eax
    jmp .cb_loop
.cb_done:
    mov [rdi+16], r10
    ret

; int run_live(void)
run_live:
    push rbx
    push rbp
    push r12
    push r13
    push r14
    push r15
    sub rsp, 120

    mov edi, SDL_INIT_VIDEO | SDL_INIT_AUDIO
    call SDL_Init wrt ..plt
    test eax, eax
    jz .sdl_ok
    lea rdi, [rel str_sdl_err]
    mov esi, 1
    call die_msg
.sdl_ok:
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

    lea rdi, [rel str_win_title]
    mov esi, SDL_WINDOWPOS_CENTERED
    mov edx, SDL_WINDOWPOS_CENTERED
    mov ecx, 1280
    mov r8d, 720
    mov r9d, SDL_WINDOW_OPENGL | SDL_WINDOW_SHOWN
    call SDL_CreateWindow wrt ..plt
    mov r12, rax             ; win
    test r12, r12
    jz .quit_err

    mov rdi, r12
    call SDL_GL_CreateContext wrt ..plt
    mov r13, rax             ; glCtx
    test r13, r13
    jz .quit_win

    mov edi, 1
    call SDL_GL_SetSwapInterval wrt ..plt

    lea rdi, [rel sdl_loader]
    call load_gl_procs
    call kintsugi_scene_init
    mov edi, 1280
    mov esi, 720
    xor edx, edx
    call gfx_init

    mov rdi, KINTSUGI_AUDIO_SAMPLES * 8
    call malloc wrt ..plt
    mov r14, rax             ; pcm
    mov rdi, r14
    mov esi, KINTSUGI_AUDIO_SAMPLES
    mov edx, 1
    call kintsugi_audio_render

    mov [rel ast_pcm], r14
    mov qword [rel ast_total], KINTSUGI_AUDIO_SAMPLES
    mov qword [rel ast_cursor], 0

    ; SDL_AudioSpec want at [rsp], have at [rsp+32]
    lea rdi, [rsp]
    xor eax, eax
    mov ecx, 16
    rep stosd
    mov dword [rsp], KINTSUGI_AUDIO_RATE
    mov word [rsp+4], AUDIO_F32LSB
    mov byte [rsp+6], 2
    mov word [rsp+8], 1024
    lea rax, [rel sdl_audio_cb]
    mov [rsp+16], rax
    lea rax, [rel audio_ast]
    mov [rsp+24], rax

    xor edi, edi
    xor esi, esi
    lea rdx, [rsp]
    lea rcx, [rsp+32]
    xor r8d, r8d
    call SDL_OpenAudioDevice wrt ..plt
    mov r15d, eax            ; dev
    test r15d, r15d
    jz .no_aud
    mov edi, r15d
    xor esi, esi
    call SDL_PauseAudioDevice wrt ..plt
.no_aud:
    call SDL_GetTicks wrt ..plt
    mov ebx, eax             ; t0

.live_loop:
    lea rdi, [rsp+64]        ; SDL_Event (56 bytes)
    call SDL_PollEvent wrt ..plt
    test eax, eax
    jz .events_done
    mov eax, [rsp+64]
    cmp eax, SDL_QUIT
    je .live_end
    cmp eax, SDL_KEYDOWN
    jne .live_loop
    cmp dword [rsp+64+20], SDLK_ESCAPE
    je .live_end
    jmp .live_loop

.events_done:
    test r15d, r15d
    jz .use_ticks
    mov rax, [rel ast_cursor]
    cvtsi2sd xmm0, rax
    mulsd xmm0, [rel cg_fs_inv]
    jmp .calc_frame
.use_ticks:
    call SDL_GetTicks wrt ..plt
    sub eax, ebx
    cvtsi2sd xmm0, eax
    mulsd xmm0, [rel cg_ms_to_sec]
.calc_frame:
    mulsd xmm0, [rel cg_fps_scale]
    cvttsd2si edi, xmm0
    cmp edi, KINTSUGI_FRAMES
    jge .live_end

    xor esi, esi
    call gfx_render_frame
    mov rdi, r12
    call SDL_GL_SwapWindow wrt ..plt
    jmp .live_loop

.live_end:
    test r15d, r15d
    jz .no_close_dev
    mov edi, r15d
    call SDL_CloseAudioDevice wrt ..plt
.no_close_dev:
    mov rdi, r14
    call free wrt ..plt
    mov rdi, r13
    call SDL_GL_DeleteContext wrt ..plt
.quit_win:
    mov rdi, r12
    call SDL_DestroyWindow wrt ..plt
.quit_err:
    call SDL_Quit wrt ..plt
    xor eax, eax
    add rsp, 120
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbp
    pop rbx
    ret

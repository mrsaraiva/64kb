; Pure NASM x86-64 OpenGL 4.5 + EGL 1.5 Renderer for SOLARIS

extern eglGetPlatformDisplay, eglGetDisplay, eglInitialize, eglBindAPI
extern eglChooseConfig, eglCreateContext, eglCreatePbufferSurface, eglMakeCurrent
extern eglDestroyContext, eglDestroySurface, eglTerminate, eglGetProcAddress

extern glGenVertexArrays, glBindVertexArray
extern glCreateShader, glShaderSource, glCompileShader, glGetShaderiv, glGetShaderInfoLog
extern glCreateProgram, glAttachShader, glLinkProgram, glGetProgramiv, glGetProgramInfoLog
extern glDeleteShader
extern glGenTextures, glBindTexture, glTexImage2D, glTexParameteri
extern glGenFramebuffers, glBindFramebuffer, glFramebufferTexture2D, glDrawBuffers
extern glDeleteFramebuffers, glDeleteTextures
extern glViewport, glUseProgram, glGetUniformLocation
extern glUniform1i, glUniform1f, glUniform2f
extern glActiveTexture, glDrawArrays, glPixelStorei, glReadPixels

section .rodata
s_egl_qdev:         db "eglQueryDevicesEXT", 0
s_err_shader:       db "Shader error", 10, 0
s_err_link:         db "Link error", 10, 0
s_uRes:             db "uRes", 0
s_uTime:            db "uTime", 0
s_uTex0:            db "uTex0", 0
s_uTex1:            db "uTex1", 0
s_uPass:            db "uPass", 0
s_uFrame:           db "uFrame", 0
s_uFlipY:           db "uFlipY", 0

align 4
gl_draw_bufs:       dd GL_COLOR_ATTACHMENT0, GL_COLOR_ATTACHMENT1
egl_cfg_attr:       dd EGL_RENDERABLE_TYPE, EGL_OPENGL_BIT, EGL_SURFACE_TYPE, EGL_PBUFFER_BIT, EGL_NONE
egl_sl_attr:        dd EGL_RENDERABLE_TYPE, EGL_OPENGL_BIT, EGL_NONE
egl_ctx_attr:       dd EGL_CONTEXT_MAJOR_VERSION, 4, EGL_CONTEXT_MINOR_VERSION, 5
                    dd EGL_CONTEXT_OPENGL_PROFILE_MASK, EGL_CONTEXT_OPENGL_CORE_BIT, EGL_NONE
egl_pb_attr:        dd EGL_WIDTH, 1, EGL_HEIGHT, 1, EGL_NONE

f_60:               dd 60.0
f_0:                dd 0.0
f_1:                dd 1.0

section .bss align=16
egl_dpy:            resq 1
egl_ctx:            resq 1
egl_surf:           resq 1

r_w:                resd 1
r_h:                resd 1
r_vao:              resd 1
r_prog_scene:       resd 1
r_prog_resolve:     resd 1
r_prog_bloom:       resd 1
r_prog_post:        resd 1

r_fbo_scene:        resd 1
r_fbo_comp:         resd 1
r_fbo_bloom:        resd 2
r_fbo_out:          resd 1

r_tex_color:        resd 1
r_tex_vol:          resd 1
r_tex_comp:         resd 1
r_tex_bloom:        resd 2
r_tex_out:          resd 1

; Cached uniform locations
loc_sc_res:         resd 1
loc_sc_time:        resd 1
loc_rs_t0:          resd 1
loc_rs_t1:          resd 1
loc_rs_res:         resd 1
loc_bl_t0:          resd 1
loc_bl_res:         resd 1
loc_bl_pass:        resd 1
loc_po_t0:          resd 1
loc_po_t1:          resd 1
loc_po_res:         resd 1
loc_po_time:        resd 1
loc_po_frame:       resd 1
loc_po_flipy:       resd 1

sh_log_buf:         resb 1024

section .text

; GLuint compile_shader(GLenum type [edi], const char *src [rsi])
compile_shader:
    push rbp
    mov rbp, rsp
    push rbx
    push r12
    sub rsp, 16

    mov r12, rsi            ; src
    call glCreateShader
    mov ebx, eax            ; shader id

    mov [rsp], r12          ; const char *arr[1] = {src}
    mov edi, ebx
    mov esi, 1
    mov rdx, rsp
    xor ecx, ecx
    call glShaderSource

    mov edi, ebx
    call glCompileShader

    mov dword [rsp + 8], 0
    mov edi, ebx
    mov esi, GL_COMPILE_STATUS
    lea rdx, [rsp + 8]
    call glGetShaderiv
    cmp dword [rsp + 8], 0
    jne .ok

    mov edi, ebx
    mov esi, 1024
    lea rdx, [rsp + 12]
    lea rcx, [rel sh_log_buf]
    call glGetShaderInfoLog

    lea rdi, [rel s_err_shader]
    call print_err
    lea rdi, [rel sh_log_buf]
    call print_err
    mov edi, 1
    call die_exit

.ok:
    mov eax, ebx
    add rsp, 16
    pop r12
    pop rbx
    pop rbp
    ret

; GLuint link_program(const char *vsrc [rdi], const char *fsrc [rsi])
link_program:
    push rbp
    mov rbp, rsp
    push rbx
    push r12
    push r13
    push r14
    sub rsp, 16

    mov r12, rsi            ; fsrc
    mov rsi, rdi            ; vsrc
    mov edi, GL_VERTEX_SHADER
    call compile_shader
    mov r13d, eax           ; vs

    mov edi, GL_FRAGMENT_SHADER
    mov rsi, r12
    call compile_shader
    mov r14d, eax           ; fs

    call glCreateProgram
    mov ebx, eax            ; prog

    mov edi, ebx
    mov esi, r13d
    call glAttachShader

    mov edi, ebx
    mov esi, r14d
    call glAttachShader

    mov edi, ebx
    call glLinkProgram

    mov dword [rsp], 0
    mov edi, ebx
    mov esi, GL_LINK_STATUS
    mov rdx, rsp
    call glGetProgramiv
    cmp dword [rsp], 0
    jne .ok

    mov edi, ebx
    mov esi, 1024
    lea rdx, [rsp + 4]
    lea rcx, [rel sh_log_buf]
    call glGetProgramInfoLog

    lea rdi, [rel s_err_link]
    call print_err
    lea rdi, [rel sh_log_buf]
    call print_err
    mov edi, 1
    call die_exit

.ok:
    mov edi, r13d
    call glDeleteShader
    mov edi, r14d
    call glDeleteShader

    mov eax, ebx
    add rsp, 16
    pop r14
    pop r13
    pop r12
    pop rbx
    pop rbp
    ret

; GLuint make_tex(int w [edi], int h [esi], int int_fmt [edx], int type [ecx])
make_tex:
    push rbp
    mov rbp, rsp
    push rbx
    push r12
    push r13
    push r14
    sub rsp, 48

    mov ebx, edi            ; w
    mov r12d, esi           ; h
    mov r13d, edx           ; int_fmt
    mov r14d, ecx           ; type

    mov edi, 1
    lea rsi, [rsp + 32]
    call glGenTextures
    mov eax, [rsp + 32]
    mov [rsp + 36], eax     ; tid

    mov edi, GL_TEXTURE_2D
    mov esi, eax
    call glBindTexture

    mov dword [rsp], GL_RGBA
    mov [rsp + 8], r14d
    mov qword [rsp + 16], 0
    mov edi, GL_TEXTURE_2D
    xor esi, esi
    mov edx, r13d
    mov ecx, ebx
    mov r8d, r12d
    xor r9d, r9d
    call glTexImage2D

    mov edi, GL_TEXTURE_2D
    mov esi, GL_TEXTURE_MIN_FILTER
    mov edx, GL_LINEAR
    call glTexParameteri

    mov edi, GL_TEXTURE_2D
    mov esi, GL_TEXTURE_MAG_FILTER
    mov edx, GL_LINEAR
    call glTexParameteri

    mov edi, GL_TEXTURE_2D
    mov esi, GL_TEXTURE_WRAP_S
    mov edx, GL_CLAMP_TO_EDGE
    call glTexParameteri

    mov edi, GL_TEXTURE_2D
    mov esi, GL_TEXTURE_WRAP_T
    mov edx, GL_CLAMP_TO_EDGE
    call glTexParameteri

    mov eax, [rsp + 36]
    add rsp, 48
    pop r14
    pop r13
    pop r12
    pop rbx
    pop rbp
    ret

; void renderer_resize(int w [edi], int h [esi], int headless [edx])
renderer_resize:
    push rbp
    mov rbp, rsp
    push rbx
    push r12
    push r13
    sub rsp, 8

    cmp edi, [rel r_w]
    jne .do_resize
    cmp esi, [rel r_h]
    je .done

.do_resize:
    mov ebx, edi            ; w
    mov r12d, esi           ; h
    mov r13d, edx           ; headless
    mov [rel r_w], ebx
    mov [rel r_h], r12d

    cmp dword [rel r_fbo_scene], 0
    je .alloc
    mov edi, 1
    lea rsi, [rel r_fbo_scene]
    call glDeleteFramebuffers
    mov edi, 1
    lea rsi, [rel r_fbo_comp]
    call glDeleteFramebuffers
    mov edi, 2
    lea rsi, [rel r_fbo_bloom]
    call glDeleteFramebuffers
    mov edi, 1
    lea rsi, [rel r_tex_color]
    call glDeleteTextures
    mov edi, 1
    lea rsi, [rel r_tex_vol]
    call glDeleteTextures
    mov edi, 1
    lea rsi, [rel r_tex_comp]
    call glDeleteTextures
    mov edi, 2
    lea rsi, [rel r_tex_bloom]
    call glDeleteTextures
    cmp dword [rel r_fbo_out], 0
    je .alloc
    mov edi, 1
    lea rsi, [rel r_fbo_out]
    call glDeleteFramebuffers
    mov edi, 1
    lea rsi, [rel r_tex_out]
    call glDeleteTextures

.alloc:
    ; Scene MRT (color + vol)
    mov edi, ebx
    mov esi, r12d
    mov edx, GL_RGBA16F
    mov ecx, GL_HALF_FLOAT
    call make_tex
    mov [rel r_tex_color], eax

    mov edi, ebx
    mov esi, r12d
    mov edx, GL_RGBA16F
    mov ecx, GL_HALF_FLOAT
    call make_tex
    mov [rel r_tex_vol], eax

    mov edi, 1
    lea rsi, [rel r_fbo_scene]
    call glGenFramebuffers
    mov edi, GL_FRAMEBUFFER
    mov esi, [rel r_fbo_scene]
    call glBindFramebuffer

    mov edi, GL_FRAMEBUFFER
    mov esi, GL_COLOR_ATTACHMENT0
    mov edx, GL_TEXTURE_2D
    mov ecx, [rel r_tex_color]
    xor r8d, r8d
    call glFramebufferTexture2D

    mov edi, GL_FRAMEBUFFER
    mov esi, GL_COLOR_ATTACHMENT1
    mov edx, GL_TEXTURE_2D
    mov ecx, [rel r_tex_vol]
    xor r8d, r8d
    call glFramebufferTexture2D

    mov edi, 2
    lea rsi, [rel gl_draw_bufs]
    call glDrawBuffers

    ; Comp FBO
    mov edi, ebx
    mov esi, r12d
    mov edx, GL_RGBA16F
    mov ecx, GL_HALF_FLOAT
    call make_tex
    mov [rel r_tex_comp], eax

    mov edi, 1
    lea rsi, [rel r_fbo_comp]
    call glGenFramebuffers
    mov edi, GL_FRAMEBUFFER
    mov esi, [rel r_fbo_comp]
    call glBindFramebuffer

    mov edi, GL_FRAMEBUFFER
    mov esi, GL_COLOR_ATTACHMENT0
    mov edx, GL_TEXTURE_2D
    mov ecx, [rel r_tex_comp]
    xor r8d, r8d
    call glFramebufferTexture2D

    ; Bloom FBO[0..1] at w/2 x h/2
    mov edi, 2
    lea rsi, [rel r_fbo_bloom]
    call glGenFramebuffers

    mov eax, ebx
    shr eax, 1
    mov ecx, r12d
    shr ecx, 1
    push rcx
    push rax                ; [rsp]=bw, [rsp+8]=bh (wait: keep stack 16B aligned!)
    ; Note: currently rsp was 16-aligned before 2 pushes -> still 16-aligned!

    mov edi, [rsp]
    mov esi, [rsp + 8]
    mov edx, GL_RGBA16F
    mov ecx, GL_HALF_FLOAT
    call make_tex
    mov [rel r_tex_bloom], eax
    mov edi, GL_FRAMEBUFFER
    mov esi, [rel r_fbo_bloom]
    call glBindFramebuffer
    mov edi, GL_FRAMEBUFFER
    mov esi, GL_COLOR_ATTACHMENT0
    mov edx, GL_TEXTURE_2D
    mov ecx, [rel r_tex_bloom]
    xor r8d, r8d
    call glFramebufferTexture2D

    mov edi, [rsp]
    mov esi, [rsp + 8]
    mov edx, GL_RGBA16F
    mov ecx, GL_HALF_FLOAT
    call make_tex
    mov [rel r_tex_bloom + 4], eax
    mov edi, GL_FRAMEBUFFER
    mov esi, [rel r_fbo_bloom + 4]
    call glBindFramebuffer
    mov edi, GL_FRAMEBUFFER
    mov esi, GL_COLOR_ATTACHMENT0
    mov edx, GL_TEXTURE_2D
    mov ecx, [rel r_tex_bloom + 4]
    xor r8d, r8d
    call glFramebufferTexture2D

    add rsp, 16

    test r13d, r13d
    jz .done

    ; Headless RGBA8 output FBO
    mov edi, ebx
    mov esi, r12d
    mov edx, GL_RGBA8
    mov ecx, GL_UNSIGNED_BYTE
    call make_tex
    mov [rel r_tex_out], eax

    mov edi, 1
    lea rsi, [rel r_fbo_out]
    call glGenFramebuffers
    mov edi, GL_FRAMEBUFFER
    mov esi, [rel r_fbo_out]
    call glBindFramebuffer
    mov edi, GL_FRAMEBUFFER
    mov esi, GL_COLOR_ATTACHMENT0
    mov edx, GL_TEXTURE_2D
    mov ecx, [rel r_tex_out]
    xor r8d, r8d
    call glFramebufferTexture2D

.done:
    add rsp, 8
    pop r13
    pop r12
    pop rbx
    pop rbp
    ret

; void renderer_init(int w [edi], int h [esi], int headless [edx])
renderer_init:
    push rbp
    mov rbp, rsp
    push rbx
    push r12
    push r13
    sub rsp, 8

    mov ebx, edi
    mov r12d, esi
    mov r13d, edx

    xor eax, eax
    mov [rel r_w], eax
    mov [rel r_h], eax
    mov [rel r_fbo_scene], eax
    mov [rel r_fbo_out], eax

    mov edi, 1
    lea rsi, [rel r_vao]
    call glGenVertexArrays
    mov edi, [rel r_vao]
    call glBindVertexArray

    lea rdi, [rel sh_quad_vert]
    lea rsi, [rel sh_scene_frag]
    call link_program
    mov [rel r_prog_scene], eax
    mov edi, eax
    lea rsi, [rel s_uRes]
    call glGetUniformLocation
    mov [rel loc_sc_res], eax
    mov edi, [rel r_prog_scene]
    lea rsi, [rel s_uTime]
    call glGetUniformLocation
    mov [rel loc_sc_time], eax

    lea rdi, [rel sh_quad_vert]
    lea rsi, [rel sh_resolve_frag]
    call link_program
    mov [rel r_prog_resolve], eax
    mov edi, eax
    lea rsi, [rel s_uTex0]
    call glGetUniformLocation
    mov [rel loc_rs_t0], eax
    mov edi, [rel r_prog_resolve]
    lea rsi, [rel s_uTex1]
    call glGetUniformLocation
    mov [rel loc_rs_t1], eax
    mov edi, [rel r_prog_resolve]
    lea rsi, [rel s_uRes]
    call glGetUniformLocation
    mov [rel loc_rs_res], eax

    lea rdi, [rel sh_quad_vert]
    lea rsi, [rel sh_bloom_frag]
    call link_program
    mov [rel r_prog_bloom], eax
    mov edi, eax
    lea rsi, [rel s_uTex0]
    call glGetUniformLocation
    mov [rel loc_bl_t0], eax
    mov edi, [rel r_prog_bloom]
    lea rsi, [rel s_uRes]
    call glGetUniformLocation
    mov [rel loc_bl_res], eax
    mov edi, [rel r_prog_bloom]
    lea rsi, [rel s_uPass]
    call glGetUniformLocation
    mov [rel loc_bl_pass], eax

    lea rdi, [rel sh_quad_vert]
    lea rsi, [rel sh_post_frag]
    call link_program
    mov [rel r_prog_post], eax
    mov edi, eax
    lea rsi, [rel s_uTex0]
    call glGetUniformLocation
    mov [rel loc_po_t0], eax
    mov edi, [rel r_prog_post]
    lea rsi, [rel s_uTex1]
    call glGetUniformLocation
    mov [rel loc_po_t1], eax
    mov edi, [rel r_prog_post]
    lea rsi, [rel s_uRes]
    call glGetUniformLocation
    mov [rel loc_po_res], eax
    mov edi, [rel r_prog_post]
    lea rsi, [rel s_uTime]
    call glGetUniformLocation
    mov [rel loc_po_time], eax
    mov edi, [rel r_prog_post]
    lea rsi, [rel s_uFrame]
    call glGetUniformLocation
    mov [rel loc_po_frame], eax
    mov edi, [rel r_prog_post]
    lea rsi, [rel s_uFlipY]
    call glGetUniformLocation
    mov [rel loc_po_flipy], eax

    mov edi, ebx
    mov esi, r12d
    mov edx, r13d
    call renderer_resize

    add rsp, 8
    pop r13
    pop r12
    pop rbx
    pop rbp
    ret

; void renderer_draw(int frame [edi], int headless [esi])
renderer_draw:
    push rbp
    mov rbp, rsp
    push rbx
    push r12
    push r13
    sub rsp, 24

    mov ebx, edi            ; frame
    mov r12d, esi           ; headless
    cvtsi2ss xmm0, ebx
    divss xmm0, [rel f_60]
    movss [rsp], xmm0       ; t

    mov edi, [rel r_vao]
    call glBindVertexArray

    ; Pass 1: Scene
    mov edi, GL_FRAMEBUFFER
    mov esi, [rel r_fbo_scene]
    call glBindFramebuffer
    xor edi, edi
    xor esi, esi
    mov edx, [rel r_w]
    mov ecx, [rel r_h]
    call glViewport
    mov edi, [rel r_prog_scene]
    call glUseProgram
    mov edi, [rel loc_sc_res]
    cvtsi2ss xmm0, dword [rel r_w]
    cvtsi2ss xmm1, dword [rel r_h]
    call glUniform2f
    mov edi, [rel loc_sc_time]
    movss xmm0, [rsp]
    call glUniform1f
    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays

    ; Pass 2: Resolve
    mov edi, GL_FRAMEBUFFER
    mov esi, [rel r_fbo_comp]
    call glBindFramebuffer
    mov edi, [rel r_prog_resolve]
    call glUseProgram
    mov edi, GL_TEXTURE0
    call glActiveTexture
    mov edi, GL_TEXTURE_2D
    mov esi, [rel r_tex_color]
    call glBindTexture
    mov edi, GL_TEXTURE1
    call glActiveTexture
    mov edi, GL_TEXTURE_2D
    mov esi, [rel r_tex_vol]
    call glBindTexture
    mov edi, [rel loc_rs_t0]
    xor esi, esi
    call glUniform1i
    mov edi, [rel loc_rs_t1]
    mov esi, 1
    call glUniform1i
    mov edi, [rel loc_rs_res]
    cvtsi2ss xmm0, dword [rel r_w]
    cvtsi2ss xmm1, dword [rel r_h]
    call glUniform2f
    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays

    ; Pass 3: Half-res 4-pass bloom
    mov eax, [rel r_w]
    shr eax, 1
    mov [rsp + 4], eax      ; bw
    mov ecx, [rel r_h]
    shr ecx, 1
    mov [rsp + 8], ecx      ; bh
    xor edi, edi
    xor esi, esi
    mov edx, eax
    call glViewport
    mov edi, [rel r_prog_bloom]
    call glUseProgram
    mov edi, [rel loc_bl_res]
    cvtsi2ss xmm0, dword [rsp + 4]
    cvtsi2ss xmm1, dword [rsp + 8]
    call glUniform2f
    mov edi, [rel loc_bl_t0]
    xor esi, esi
    call glUniform1i

    xor r13d, r13d          ; p = 0..3
.bloom_loop:
    mov eax, r13d
    and eax, 1
    lea rcx, [rel r_fbo_bloom]
    mov esi, [rcx + rax * 4]
    mov edi, GL_FRAMEBUFFER
    call glBindFramebuffer

    mov edi, GL_TEXTURE0
    call glActiveTexture
    test r13d, r13d
    jnz .bl_prev
    mov esi, [rel r_tex_comp]
    jmp .bl_bind
.bl_prev:
    lea eax, [r13d - 1]
    and eax, 1
    lea rcx, [rel r_tex_bloom]
    mov esi, [rcx + rax * 4]
.bl_bind:
    mov edi, GL_TEXTURE_2D
    call glBindTexture

    xor esi, esi
    test r13d, r13d
    jz .bl_set_pass
    mov esi, 2
    test r13d, 1
    jz .bl_set_pass
    mov esi, 1
.bl_set_pass:
    mov edi, [rel loc_bl_pass]
    call glUniform1i

    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays

    inc r13d
    cmp r13d, 4
    jl .bloom_loop

    ; Pass 4: Post
    xor esi, esi
    test r12d, r12d
    jz .post_fb
    mov esi, [rel r_fbo_out]
.post_fb:
    mov edi, GL_FRAMEBUFFER
    call glBindFramebuffer
    xor edi, edi
    xor esi, esi
    mov edx, [rel r_w]
    mov ecx, [rel r_h]
    call glViewport
    mov edi, [rel r_prog_post]
    call glUseProgram

    mov edi, GL_TEXTURE0
    call glActiveTexture
    mov edi, GL_TEXTURE_2D
    mov esi, [rel r_tex_comp]
    call glBindTexture

    mov edi, GL_TEXTURE1
    call glActiveTexture
    mov edi, GL_TEXTURE_2D
    mov esi, [rel r_tex_bloom + 4]
    call glBindTexture

    mov edi, [rel loc_po_t0]
    xor esi, esi
    call glUniform1i
    mov edi, [rel loc_po_t1]
    mov esi, 1
    call glUniform1i
    mov edi, [rel loc_po_res]
    cvtsi2ss xmm0, dword [rel r_w]
    cvtsi2ss xmm1, dword [rel r_h]
    call glUniform2f
    mov edi, [rel loc_po_time]
    movss xmm0, [rsp]
    call glUniform1f
    mov edi, [rel loc_po_frame]
    mov esi, ebx
    call glUniform1i
    mov edi, [rel loc_po_flipy]
    movss xmm0, [rel f_0]
    test r12d, r12d
    jz .flipy_ok
    movss xmm0, [rel f_1]
.flipy_ok:
    call glUniform1f

    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays

    add rsp, 24
    pop r13
    pop r12
    pop rbx
    pop rbp
    ret

; int init_egl(void) -> eax = 1 ok, 0 fail
init_egl:
    push rbp
    mov rbp, rsp
    push rbx
    push r12
    sub rsp, 80

    ; [rsp+0..3] = maj, [rsp+4..7] = min, [rsp+8..15] = cfg, [rsp+16..19] = ncfg
    ; [rsp+24..55] = devs[4], [rsp+56..59] = ndev

    mov edi, EGL_PLATFORM_SURFACELESS_MESA
    xor esi, esi
    xor edx, edx
    call eglGetPlatformDisplay
    mov rbx, rax
    test rbx, rbx
    jz .try_default
    mov rdi, rbx
    lea rsi, [rsp]
    lea rdx, [rsp + 4]
    call eglInitialize
    test eax, eax
    jnz .have_dpy

.try_default:
    xor edi, edi
    call eglGetDisplay
    mov rbx, rax
    test rbx, rbx
    jz .try_device
    mov rdi, rbx
    lea rsi, [rsp]
    lea rdx, [rsp + 4]
    call eglInitialize
    test eax, eax
    jnz .have_dpy

.try_device:
    lea rdi, [rel s_egl_qdev]
    call eglGetProcAddress
    test rax, rax
    jz .fail
    mov edi, 4
    lea rsi, [rsp + 24]
    lea rdx, [rsp + 56]
    call rax
    test eax, eax
    jz .fail
    cmp dword [rsp + 56], 0
    jle .fail
    mov edi, EGL_PLATFORM_DEVICE_EXT
    mov rsi, [rsp + 24]
    xor edx, edx
    call eglGetPlatformDisplay
    mov rbx, rax
    test rbx, rbx
    jz .fail
    mov rdi, rbx
    lea rsi, [rsp]
    lea rdx, [rsp + 4]
    call eglInitialize
    test eax, eax
    jz .fail

.have_dpy:
    mov [rel egl_dpy], rbx
    mov edi, EGL_OPENGL_API
    call eglBindAPI
    test eax, eax
    jz .fail

    mov rdi, rbx
    lea rsi, [rel egl_cfg_attr]
    lea rdx, [rsp + 8]
    mov ecx, 1
    lea r8, [rsp + 16]
    call eglChooseConfig
    test eax, eax
    jz .try_sl_cfg
    cmp dword [rsp + 16], 0
    jne .have_cfg

.try_sl_cfg:
    mov rdi, rbx
    lea rsi, [rel egl_sl_attr]
    lea rdx, [rsp + 8]
    mov ecx, 1
    lea r8, [rsp + 16]
    call eglChooseConfig
    test eax, eax
    jz .fail
    cmp dword [rsp + 16], 0
    je .fail

.have_cfg:
    mov rdi, rbx
    mov rsi, [rsp + 8]
    xor edx, edx
    lea rcx, [rel egl_ctx_attr]
    call eglCreateContext
    mov r12, rax
    test r12, r12
    jz .fail
    mov [rel egl_ctx], r12

    mov qword [rel egl_surf], 0
    mov rdi, rbx
    xor esi, esi
    xor edx, edx
    mov rcx, r12
    call eglMakeCurrent
    test eax, eax
    jnz .ok

    mov rdi, rbx
    mov rsi, [rsp + 8]
    lea rdx, [rel egl_pb_attr]
    call eglCreatePbufferSurface
    mov [rel egl_surf], rax
    test rax, rax
    jz .fail
    mov rdi, rbx
    mov rsi, rax
    mov rdx, rax
    mov rcx, r12
    call eglMakeCurrent
    test eax, eax
    jz .fail

.ok:
    mov eax, 1
    jmp .out
.fail:
    xor eax, eax
.out:
    add rsp, 80
    pop r12
    pop rbx
    pop rbp
    ret

; void cleanup_egl(void)
cleanup_egl:
    push rbp
    mov rbp, rsp
    mov rdi, [rel egl_dpy]
    xor esi, esi
    xor edx, edx
    xor ecx, ecx
    call eglMakeCurrent
    mov rsi, [rel egl_surf]
    test rsi, rsi
    jz .no_surf
    mov rdi, [rel egl_dpy]
    call eglDestroySurface
.no_surf:
    mov rdi, [rel egl_dpy]
    mov rsi, [rel egl_ctx]
    call eglDestroyContext
    mov rdi, [rel egl_dpy]
    call eglTerminate
    pop rbp
    ret

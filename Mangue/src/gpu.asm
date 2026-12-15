; ============================================================================
; Mangue/src/gpu.asm — Pure x86-64 NASM OpenGL 4.5 Pipeline & LZSS Unpacker
; ============================================================================

%include "shaders.inc"

; GL / EGL constants
%define GL_TRIANGLES                0x0004
%define GL_TEXTURE_2D               0x0DE1
%define GL_UNSIGNED_BYTE            0x1401
%define GL_FLOAT                    0x1406
%define GL_RGBA                     0x1908
%define GL_NEAREST                  0x2600
%define GL_LINEAR                   0x2601
%define GL_TEXTURE_MAG_FILTER       0x2800
%define GL_TEXTURE_MIN_FILTER       0x2801
%define GL_TEXTURE_WRAP_S           0x2802
%define GL_TEXTURE_WRAP_T           0x2803
%define GL_CLAMP_TO_EDGE            0x812F
%define GL_TEXTURE0                 0x84C0
%define GL_RGBA16F                  0x881A
%define GL_RGBA8                    0x8058
%define GL_FRAGMENT_SHADER          0x8B30
%define GL_VERTEX_SHADER            0x8B31
%define GL_COMPILE_STATUS           0x8B81
%define GL_LINK_STATUS              0x8B82
%define GL_FRAMEBUFFER              0x8D40
%define GL_COLOR_ATTACHMENT0        0x8CE0
%define GL_FRAMEBUFFER_COMPLETE     0x8CD5
%define GL_PACK_ALIGNMENT           0x0D05

; GL proc table indices
%define FN_glCreateShader           0
%define FN_glShaderSource           1
%define FN_glCompileShader          2
%define FN_glGetShaderiv            3
%define FN_glGetShaderInfoLog       4
%define FN_glCreateProgram          5
%define FN_glAttachShader           6
%define FN_glLinkProgram            7
%define FN_glGetProgramiv           8
%define FN_glGetProgramInfoLog      9
%define FN_glDeleteShader           10
%define FN_glUseProgram             11
%define FN_glGetUniformLocation     12
%define FN_glUniform1i              13
%define FN_glUniform1f              14
%define FN_glUniform2f              15
%define FN_glUniform3f              16
%define FN_glGenVertexArrays        17
%define FN_glBindVertexArray        18
%define FN_glGenFramebuffers        19
%define FN_glBindFramebuffer        20
%define FN_glFramebufferTexture2D   21
%define FN_glCheckFramebufferStatus 22
%define FN_glActiveTexture          23
%define FN_COUNT                    24

; Pipeline struct offsets (128 bytes)
%define PL_VAO      0
%define PL_PSCENE   4
%define PL_PVOL     8
%define PL_PBLUR    12
%define PL_PPOST    16
%define PL_FSCENE   20      ; RenderTarget (16B: fbo, tex, w, h)
%define PL_FVOLA    36
%define PL_FVOLB    52
%define PL_FBLOOMA  68
%define PL_FBLOOMB  84
%define PL_FOUT     100
%define PL_W        116
%define PL_H        120
%define PL_HEADLESS 124
%define PL_SIZE     128

%define RT_FBO      0
%define RT_TEX      4
%define RT_W        8
%define RT_H        12

section .bss
align 8
gl_fn:      resq FN_COUNT

section .rodata
sh_blob:
    incbin "shaders.bin"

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
    db "glDeleteShader", 0
    db "glUseProgram", 0
    db "glGetUniformLocation", 0
    db "glUniform1i", 0
    db "glUniform1f", 0
    db "glUniform2f", 0
    db "glUniform3f", 0
    db "glGenVertexArrays", 0
    db "glBindVertexArray", 0
    db "glGenFramebuffers", 0
    db "glBindFramebuffer", 0
    db "glFramebufferTexture2D", 0
    db "glCheckFramebufferStatus", 0
    db "glActiveTexture", 0

u_uRes:         db "uRes", 0
u_uTime:        db "uTime", 0
u_uFrame:       db "uFrame", 0
u_uCamPos:      db "uCamPos", 0
u_uCamTarget:   db "uCamTarget", 0
u_uFocal:       db "uFocal", 0
u_uWaterY:      db "uWaterY", 0
u_uSunDir:      db "uSunDir", 0
u_uSunElev:     db "uSunElev", 0
u_uFocusDist:   db "uFocusDist", 0
u_uCocScale:    db "uCocScale", 0
u_uSceneTex:    db "uSceneTex", 0
u_uVolTex:      db "uVolTex", 0
u_uBloomTex:    db "uBloomTex", 0
u_uTex:         db "uTex", 0
u_uDir:         db "uDir", 0
u_uExtract:     db "uExtract", 0

err_sh:     db "Shader compile/link failed", 10, 0
err_fbo:    db "Incomplete FBO", 10, 0

align 4
f_60:       dd 60.0
f_deg2rad:  dd 0.0174532925 ; PI / 180.0
f_4_0:      dd 4.0

; 10 Keyframes * 13 floats (t, cam[3], tgt[3], focal, waterY, sunElev, sunAzim, focusDist, cocScale)
KEYS:
    dd  0.0, -0.84, 0.23, -4.35, -0.45, 0.16, -1.50, 1.65, -0.17,  7.5, 0.14, 2.20, 0.000
    dd 10.5, -0.72, 0.25, -3.72, -0.42, 0.17, -1.55, 1.68, -0.14,  6.0, 0.12, 2.00, 0.001
    dd 18.0, -0.52, 0.34, -2.95, -0.12, 0.36,  0.20, 1.75, -0.04,  4.4, 0.10, 2.60, 0.002
    dd 27.0, -0.38, 0.50, -1.65,  0.02, 0.50,  2.20, 1.85,  0.16,  2.4, 0.08, 3.50, 0.003
    dd 36.0, -0.18, 0.54,  0.25,  1.12, 0.60,  3.35, 2.40,  0.28,  0.2, 0.08, 3.30, 0.008
    dd 46.0, -0.05, 0.53,  0.78,  1.14, 0.58,  3.35, 2.65,  0.31, -1.3, 0.07, 2.85, 0.010
    dd 53.5,  0.02, 0.58,  1.25,  1.05, 0.60,  4.10, 2.25,  0.33, -2.4, 0.06, 3.20, 0.006
    dd 57.5,  0.05, 0.68,  3.60,  0.45, 0.60, 12.00, 1.80,  0.35, -3.5, 0.05, 5.50, 0.002
    dd 64.0,  0.24, 0.78,  5.15,  0.48, 0.58, 16.50, 1.65,  0.37, -4.3, 0.04, 7.00, 0.000
    dd 72.0,  0.42, 0.88,  6.20,  0.45, 0.56, 18.00, 1.62,  0.38, -4.9, 0.04, 7.50, 0.000

section .text

; load_gl_procs(edi use_sdl)
load_gl_procs:
    push rbx
    push r12
    push r13
    mov r12d, edi           ; use_sdl
    lea rbx, [rel gl_names]
    xor r13d, r13d
.loop:
    mov rdi, rbx
    test r12d, r12d
    jz .egl
    call SDL_GL_GetProcAddress wrt ..plt
    jmp .store
.egl:
    call eglGetProcAddress wrt ..plt
.store:
    lea rcx, [rel gl_fn]
    mov [rcx + r13 * 8], rax
.skip:
    mov al, [rbx]
    inc rbx
    test al, al
    jnz .skip
    inc r13d
    cmp r13d, FN_COUNT
    jl .loop
    pop r13
    pop r12
    pop rbx
    ret

; compile_shader2(edi type, rsi s1, rdx s2) -> eax shader
compile_shader2:
    push rbx
    push r12
    sub rsp, 40             ; [rsp+0]=srcs[2], [rsp+16]=ok
    mov [rsp + 0], rsi
    mov [rsp + 8], rdx
    mov r12d, edx           ; check s2 != 0 -> use rdx! Wait: keep flag
    xor r12d, r12d
    test rdx, rdx
    setnz r12b
    inc r12d                ; count = 1 or 2

    lea rax, [rel gl_fn]
    call [rax + FN_glCreateShader * 8]
    mov ebx, eax            ; s

    mov edi, ebx
    mov esi, r12d
    lea rdx, [rsp + 0]
    xor ecx, ecx
    lea rax, [rel gl_fn]
    call [rax + FN_glShaderSource * 8]

    mov edi, ebx
    lea rax, [rel gl_fn]
    call [rax + FN_glCompileShader * 8]

    mov dword [rsp + 16], 0
    mov edi, ebx
    mov esi, GL_COMPILE_STATUS
    lea rdx, [rsp + 16]
    lea rax, [rel gl_fn]
    call [rax + FN_glGetShaderiv * 8]

    cmp dword [rsp + 16], 0
    jne .ok

    mov edi, 2
    lea rsi, [rel err_sh]
    mov edx, 27
    call write wrt ..plt
    mov edi, 1
    call exit wrt ..plt
.ok:
    mov eax, ebx
    add rsp, 40
    pop r12
    pop rbx
    ret

; link_program(rdi vs_src, rsi fs1, rdx fs2) -> eax prog
link_program:
    push rbx
    push r12
    push r13
    push r14
    sub rsp, 24             ; [rsp+0]=ok
    mov r12, rsi            ; fs1
    mov r13, rdx            ; fs2

    mov rsi, rdi
    mov edi, GL_VERTEX_SHADER
    xor edx, edx
    call compile_shader2
    mov ebx, eax            ; vs

    mov edi, GL_FRAGMENT_SHADER
    mov rsi, r12
    mov rdx, r13
    call compile_shader2
    mov r14d, eax           ; fs

    lea rax, [rel gl_fn]
    call [rax + FN_glCreateProgram * 8]
    mov r12d, eax           ; prog

    mov edi, r12d
    mov esi, ebx
    lea rax, [rel gl_fn]
    call [rax + FN_glAttachShader * 8]

    mov edi, r12d
    mov esi, r14d
    lea rax, [rel gl_fn]
    call [rax + FN_glAttachShader * 8]

    mov edi, r12d
    lea rax, [rel gl_fn]
    call [rax + FN_glLinkProgram * 8]

    mov dword [rsp], 0
    mov edi, r12d
    mov esi, GL_LINK_STATUS
    lea rdx, [rsp]
    lea rax, [rel gl_fn]
    call [rax + FN_glGetProgramiv * 8]
    cmp dword [rsp], 0
    jne .ok

    mov edi, 2
    lea rsi, [rel err_sh]
    mov edx, 27
    call write wrt ..plt
    mov edi, 1
    call exit wrt ..plt
.ok:
    mov edi, ebx
    lea rax, [rel gl_fn]
    call [rax + FN_glDeleteShader * 8]
    mov edi, r14d
    lea rax, [rel gl_fn]
    call [rax + FN_glDeleteShader * 8]

    mov eax, r12d
    add rsp, 24
    pop r14
    pop r13
    pop r12
    pop rbx
    ret

; make_target(edi w, esi h, edx int_fmt, ecx type, r8d filter, r9 ptr_rt)
make_target:
    push rbx
    push r12
    push r13
    push r14
    push r15
    sub rsp, 16             ; 5 pushes + ret + 16 = 64 -> 16-aligned!
    mov ebx, edi            ; w
    mov r12d, esi           ; h
    mov r13d, edx           ; int_fmt
    mov r14d, ecx           ; type
    mov r15d, r8d           ; filter
    mov [rsp], r9           ; ptr_rt

    mov [r9 + RT_W], ebx
    mov [r9 + RT_H], r12d
    mov edi, 1
    lea rsi, [r9 + RT_TEX]
    call glGenTextures wrt ..plt

    mov rax, [rsp]
    mov esi, [rax + RT_TEX]
    mov edi, GL_TEXTURE_2D
    call glBindTexture wrt ..plt

    mov edi, GL_TEXTURE_2D
    xor esi, esi
    mov edx, r13d
    mov ecx, ebx
    mov r8d, r12d
    xor r9d, r9d
    sub rsp, 32             ; keep 16-aligned: 3 stack args -> pad 8 + 24 = 32
    mov dword [rsp + 0], GL_RGBA
    mov dword [rsp + 8], r14d
    mov qword [rsp + 16], 0
    call glTexImage2D wrt ..plt
    add rsp, 32

    mov edi, GL_TEXTURE_2D
    mov esi, GL_TEXTURE_MIN_FILTER
    mov edx, r15d
    call glTexParameteri wrt ..plt

    mov edi, GL_TEXTURE_2D
    mov esi, GL_TEXTURE_MAG_FILTER
    mov edx, r15d
    call glTexParameteri wrt ..plt

    mov edi, GL_TEXTURE_2D
    mov esi, GL_TEXTURE_WRAP_S
    mov edx, GL_CLAMP_TO_EDGE
    call glTexParameteri wrt ..plt

    mov edi, GL_TEXTURE_2D
    mov esi, GL_TEXTURE_WRAP_T
    mov edx, GL_CLAMP_TO_EDGE
    call glTexParameteri wrt ..plt

    mov r9, [rsp]
    mov edi, 1
    lea rsi, [r9 + RT_FBO]
    lea rax, [rel gl_fn]
    call [rax + FN_glGenFramebuffers * 8]

    mov r9, [rsp]
    mov esi, [r9 + RT_FBO]
    mov edi, GL_FRAMEBUFFER
    lea rax, [rel gl_fn]
    call [rax + FN_glBindFramebuffer * 8]

    mov r9, [rsp]
    mov edi, GL_FRAMEBUFFER
    mov esi, GL_COLOR_ATTACHMENT0
    mov edx, GL_TEXTURE_2D
    mov ecx, [r9 + RT_TEX]
    xor r8d, r8d
    lea rax, [rel gl_fn]
    call [rax + FN_glFramebufferTexture2D * 8]

    mov edi, GL_FRAMEBUFFER
    lea rax, [rel gl_fn]
    call [rax + FN_glCheckFramebufferStatus * 8]
    cmp eax, GL_FRAMEBUFFER_COMPLETE
    je .ok

    mov edi, 2
    lea rsi, [rel err_fbo]
    mov edx, 15
    call write wrt ..plt
    mov edi, 1
    call exit wrt ..plt
.ok:
    add rsp, 16
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbx
    ret

; --- Uniform & Texture Helpers ---
; bind_tex(edi prog, rsi name, edx unit, ecx tex)
bind_tex:
    push rbx
    push r12
    push r13
    mov ebx, edi
    mov r12d, edx
    mov r13d, ecx
    lea edi, [edx + GL_TEXTURE0]
    lea rax, [rel gl_fn]
    call [rax + FN_glActiveTexture * 8]
    mov edi, GL_TEXTURE_2D
    mov esi, r13d
    call glBindTexture wrt ..plt
    mov edi, ebx
    ; rsi still name? No, glActiveTexture/glBindTexture clobbers rsi! Pass name in rbp? Better save in stack!
    pop r13
    pop r12
    pop rbx
    ret

; Wait — clean version saving rsi (name) properly!
bind_tex2:
    push rbx
    push r12
    push r13
    push r14
    sub rsp, 8
    mov ebx, edi            ; prog
    mov r14, rsi            ; name
    mov r12d, edx           ; unit
    mov r13d, ecx           ; tex
    lea edi, [edx + GL_TEXTURE0]
    lea rax, [rel gl_fn]
    call [rax + FN_glActiveTexture * 8]
    mov edi, GL_TEXTURE_2D
    mov esi, r13d
    call glBindTexture wrt ..plt
    mov edi, ebx
    mov rsi, r14
    lea rax, [rel gl_fn]
    call [rax + FN_glGetUniformLocation * 8]
    test eax, eax
    js .done
    mov edi, eax
    mov esi, r12d
    lea rax, [rel gl_fn]
    call [rax + FN_glUniform1i * 8]
.done:
    add rsp, 8
    pop r14
    pop r13
    pop r12
    pop rbx
    ret

; u1i(edi prog, rsi name, edx val)
u1i:
    push rbx
    mov ebx, edx
    lea rax, [rel gl_fn]
    call [rax + FN_glGetUniformLocation * 8]
    test eax, eax
    js .done
    mov edi, eax
    mov esi, ebx
    lea rax, [rel gl_fn]
    call [rax + FN_glUniform1i * 8]
.done:
    pop rbx
    ret

; u1f(edi prog, rsi name, xmm0 val)
u1f:
    sub rsp, 24
    movss [rsp], xmm0
    lea rax, [rel gl_fn]
    call [rax + FN_glGetUniformLocation * 8]
    test eax, eax
    js .done
    mov edi, eax
    movss xmm0, [rsp]
    lea rax, [rel gl_fn]
    call [rax + FN_glUniform1f * 8]
.done:
    add rsp, 24
    ret

; u2f(edi prog, rsi name, xmm0 x, xmm1 y)
u2f:
    sub rsp, 24
    movss [rsp], xmm0
    movss [rsp + 4], xmm1
    lea rax, [rel gl_fn]
    call [rax + FN_glGetUniformLocation * 8]
    test eax, eax
    js .done
    mov edi, eax
    movss xmm0, [rsp]
    movss xmm1, [rsp + 4]
    lea rax, [rel gl_fn]
    call [rax + FN_glUniform2f * 8]
.done:
    add rsp, 24
    ret

; u3f(edi prog, rsi name, xmm0 x, xmm1 y, xmm2 z)
u3f:
    sub rsp, 24
    movss [rsp], xmm0
    movss [rsp + 4], xmm1
    movss [rsp + 8], xmm2
    lea rax, [rel gl_fn]
    call [rax + FN_glGetUniformLocation * 8]
    test eax, eax
    js .done
    mov edi, eax
    movss xmm0, [rsp]
    movss xmm1, [rsp + 4]
    movss xmm2, [rsp + 8]
    lea rax, [rel gl_fn]
    call [rax + FN_glUniform3f * 8]
.done:
    add rsp, 24
    ret

; eval_scene_state(xmm0 t, rdi out_kf[13])
eval_scene_state:
    push rbx
    push r12
    sub rsp, 8
    movss [rdi + 0], xmm0   ; out->t = t
    lea rbx, [rel KEYS]
    xor ecx, ecx            ; i = 0
.find:
    cmp ecx, 9
    jge .found
    mov eax, ecx
    inc eax
    imul eax, eax, 52
    ucomiss xmm0, [rbx + rax]
    jbe .found
    inc ecx
    jmp .find
.found:
    cmp ecx, 9
    jl .i_ok
    mov ecx, 8
.i_ok:
    mov eax, ecx
    test eax, eax
    jz .i0_ok
    dec eax                 ; i0
.i0_ok:
    lea edx, [ecx + 1]      ; i2
    lea esi, [ecx + 2]
    cmp esi, 10
    jl .i3_ok
    mov esi, 9              ; i3
.i3_ok:
    imul eax, eax, 52       ; off0
    imul ecx, ecx, 52       ; off1
    imul edx, edx, 52       ; off2
    imul esi, esi, 52       ; off3

    movss xmm1, [rbx + rcx] ; t1
    movss xmm2, [rbx + rdx] ; t2
    movaps xmm3, xmm2
    subss xmm3, xmm1        ; dt = t2 - t1

    cmp eax, ecx
    jne .t0_norm
    movaps xmm4, xmm1
    subss xmm4, xmm3        ; t0 = t1 - dt
    jmp .t0_ok
.t0_norm:
    movss xmm4, [rbx + rax] ; t0
.t0_ok:
    cmp esi, edx
    jne .t3_norm
    movaps xmm5, xmm2
    addss xmm5, xmm3        ; t3 = t2 + dt
    jmp .t3_ok
.t3_norm:
    movss xmm5, [rbx + rsi] ; t3
.t3_ok:
    ; u = clamp((t - t1) / dt, 0, 1)
    movaps xmm6, xmm0
    subss xmm6, xmm1
    divss xmm6, xmm3
    maxss xmm6, [rel f_zero]
    minss xmm6, [rel f_one]

    subss xmm2, xmm4        ; t2 - t0
    subss xmm5, xmm1        ; t3 - t1
    movaps xmm7, xmm6
    mulss xmm7, xmm6        ; u2
    movaps xmm8, xmm7
    mulss xmm8, xmm6        ; u3

    ; h00 = 2*u3 - 3*u2 + 1
    movaps xmm9, xmm8
    addss xmm9, xmm8
    movaps xmm10, xmm7
    mulss xmm10, [rel f_3]
    subss xmm9, xmm10
    addss xmm9, [rel f_one] ; h00

    ; h10 = u3 - 2*u2 + u
    movaps xmm10, xmm8
    subss xmm10, xmm7
    subss xmm10, xmm7
    addss xmm10, xmm6       ; h10

    ; h01 = -2*u3 + 3*u2
    movaps xmm11, xmm7
    mulss xmm11, [rel f_3]
    subss xmm11, xmm8
    subss xmm11, xmm8       ; h01

    ; h11 = u3 - u2
    movaps xmm12, xmm8
    subss xmm12, xmm7       ; h11

    add rax, rbx
    add rcx, rbx
    add rdx, rbx
    add rsi, rbx
    mov r8d, 1
.kloop:
    cmp r8d, 13
    jge .done
    movss xmm0, [rax + r8 * 4] ; p0
    movss xmm1, [rcx + r8 * 4] ; p1
    movss xmm13, [rdx + r8 * 4] ; p2
    movss xmm14, [rsi + r8 * 4] ; p3

    ; m1 = ((p2 - p0) / (t2 - t0)) * dt
    movaps xmm15, xmm13
    subss xmm15, xmm0
    divss xmm15, xmm2
    mulss xmm15, xmm3

    ; m2 = ((p3 - p1) / (t3 - t1)) * dt
    subss xmm14, xmm1
    divss xmm14, xmm5
    mulss xmm14, xmm3

    mulss xmm1, xmm9        ; h00 * p1
    mulss xmm15, xmm10      ; h10 * m1
    addss xmm1, xmm15
    mulss xmm13, xmm11      ; h01 * p2
    addss xmm1, xmm13
    mulss xmm14, xmm12      ; h11 * m2
    addss xmm1, xmm14
    movss [rdi + r8 * 4], xmm1
    inc r8d
    jmp .kloop
.done:
    add rsp, 8
    pop r12
    pop rbx
    ret

; init_pipeline(rdi pl, esi w, edx h, ecx headless)
init_pipeline:
    push rbx
    push r12
    push r13
    push r14
    push r15
    sub rsp, 8              ; 5 pushes + ret + 8 = 56? Wait: 40 + 8 + 8 = 56 = 16N+8! Wait: 40+8=48 (already 16-aligned!) -> sub rsp, 16!
    add rsp, 8
    sub rsp, 16
    mov rbx, rdi            ; pl
    mov [rbx + PL_W], esi
    mov [rbx + PL_H], edx
    mov [rbx + PL_HEADLESS], ecx

    mov edi, 1
    lea rsi, [rbx + PL_VAO]
    lea rax, [rel gl_fn]
    call [rax + FN_glGenVertexArrays * 8]

    mov edi, [rbx + PL_VAO]
    lea rax, [rel gl_fn]
    call [rax + FN_glBindVertexArray * 8]

    ; Unpack LZSS shaders
    mov edi, SH_RAW_SIZE
    call malloc wrt ..plt
    mov r12, rax            ; sh

    lea rsi, [rel sh_blob]
    xor ecx, ecx            ; op = 0
    mov r8d, SH_RAW_SIZE
.lz_outer:
    cmp rcx, r8
    jae .lz_done
    movzx eax, byte [rsi]
    inc rsi
    xor edx, edx            ; bit b = 0..7
.lz_bit:
    cmp rcx, r8
    jae .lz_done
    bt eax, edx
    jnc .lz_lit
    movzx r9d, word [rsi]
    add rsi, 2
    mov r10d, r9d
    and r10d, 15
    add r10d, 3             ; len
    shr r9d, 4
    inc r9d                 ; dist
    mov r11, rcx
    sub r11, r9             ; op - dist
.lz_copy:
    mov r13b, [r12 + r11]
    mov [r12 + rcx], r13b
    inc r11
    inc rcx
    dec r10d
    jnz .lz_copy
    jmp .lz_nextbit
.lz_lit:
    mov r13b, [rsi]
    mov [r12 + rcx], r13b
    inc rsi
    inc rcx
.lz_nextbit:
    inc edx
    cmp edx, 8
    jl .lz_bit
    jmp .lz_outer
.lz_done:

    lea r13, [r12 + OFF_common_glsl]
    lea r14, [r12 + OFF_quad_vert]

    mov rdi, r14
    mov rsi, r13
    lea rdx, [r12 + OFF_scene_frag]
    call link_program
    mov [rbx + PL_PSCENE], eax

    mov rdi, r14
    mov rsi, r13
    lea rdx, [r12 + OFF_volumetric_frag]
    call link_program
    mov [rbx + PL_PVOL], eax

    mov rdi, r14
    lea rsi, [r12 + OFF_blur_frag]
    xor edx, edx
    call link_program
    mov [rbx + PL_PBLUR], eax

    mov rdi, r14
    lea rsi, [r12 + OFF_post_frag]
    xor edx, edx
    call link_program
    mov [rbx + PL_PPOST], eax

    mov rdi, r12
    call free wrt ..plt

    ; Make RenderTargets
    mov r12d, [rbx + PL_W]
    mov r13d, [rbx + PL_H]

    mov edi, r12d
    mov esi, r13d
    mov edx, GL_RGBA16F
    mov ecx, GL_FLOAT
    mov r8d, GL_LINEAR
    lea r9, [rbx + PL_FSCENE]
    call make_target

    mov edi, r12d
    shr edi, 1
    mov esi, r13d
    shr esi, 1
    mov edx, GL_RGBA16F
    mov ecx, GL_FLOAT
    mov r8d, GL_LINEAR
    lea r9, [rbx + PL_FVOLA]
    call make_target

    mov edi, r12d
    shr edi, 1
    mov esi, r13d
    shr esi, 1
    mov edx, GL_RGBA16F
    mov ecx, GL_FLOAT
    mov r8d, GL_LINEAR
    lea r9, [rbx + PL_FVOLB]
    call make_target

    mov edi, r12d
    shr edi, 2
    mov esi, r13d
    shr esi, 2
    mov edx, GL_RGBA16F
    mov ecx, GL_FLOAT
    mov r8d, GL_LINEAR
    lea r9, [rbx + PL_FBLOOMA]
    call make_target

    mov edi, r12d
    shr edi, 2
    mov esi, r13d
    shr esi, 2
    mov edx, GL_RGBA16F
    mov ecx, GL_FLOAT
    mov r8d, GL_LINEAR
    lea r9, [rbx + PL_FBLOOMB]
    call make_target

    cmp dword [rbx + PL_HEADLESS], 0
    je .done
    mov edi, r12d
    mov esi, r13d
    mov edx, GL_RGBA8
    mov ecx, GL_UNSIGNED_BYTE
    mov r8d, GL_NEAREST
    lea r9, [rbx + PL_FOUT]
    call make_target

.done:
    add rsp, 16
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbx
    ret

; render_frame(rdi pl, esi frame)
; Stack: 5 pushes (40) + ret (8) = 48 (16-aligned). Sub 80 -> 16-aligned!
; [rsp+0..51]: Keyframe kf (52 bytes)
; [rsp+52]: float t
; [rsp+56]: float sx
; [rsp+60]: float sy
; [rsp+64]: float sz
; [rsp+68]: float cos_elev
render_frame:
    push rbx
    push r12
    push r13
    push r14
    push r15
    sub rsp, 80
    mov rbx, rdi            ; pl
    mov r12d, esi           ; frame

    cvtsi2ss xmm0, r12d
    divss xmm0, [rel f_60]
    movss [rsp + 52], xmm0  ; t
    mov rdi, rsp
    call eval_scene_state

    movss xmm0, [rsp + 36]  ; kf.sunElev
    mulss xmm0, [rel f_deg2rad]
    movss [rsp + 68], xmm0  ; elevRad
    call sinf_x
    movss [rsp + 60], xmm0  ; sy
    movss xmm0, [rsp + 68]
    call cosf_x
    movss [rsp + 68], xmm0  ; cos(elevRad)
    movss xmm0, [rsp + 40]  ; kf.sunAzim
    call sinf_x
    mulss xmm0, [rsp + 68]
    movss [rsp + 56], xmm0  ; sx
    movss xmm0, [rsp + 40]
    call cosf_x
    mulss xmm0, [rsp + 68]
    movss [rsp + 64], xmm0  ; sz

    mov edi, [rbx + PL_VAO]
    lea rax, [rel gl_fn]
    call [rax + FN_glBindVertexArray * 8]

    mov r13d, [rbx + PL_W]
    mov r14d, [rbx + PL_H]

    ; --- 1. Scene Pass ---
    mov edi, GL_FRAMEBUFFER
    mov esi, [rbx + PL_FSCENE + RT_FBO]
    lea rax, [rel gl_fn]
    call [rax + FN_glBindFramebuffer * 8]
    xor edi, edi
    xor esi, esi
    mov edx, r13d
    mov ecx, r14d
    call glViewport wrt ..plt

    mov r15d, [rbx + PL_PSCENE]
    mov edi, r15d
    lea rax, [rel gl_fn]
    call [rax + FN_glUseProgram * 8]

    mov edi, r15d
    lea rsi, [rel u_uRes]
    cvtsi2ss xmm0, r13d
    cvtsi2ss xmm1, r14d
    call u2f

    mov edi, r15d
    lea rsi, [rel u_uTime]
    movss xmm0, [rsp + 52]
    call u1f

    mov edi, r15d
    lea rsi, [rel u_uFrame]
    mov edx, r12d
    call u1i

    mov edi, r15d
    lea rsi, [rel u_uCamPos]
    movss xmm0, [rsp + 4]
    movss xmm1, [rsp + 8]
    movss xmm2, [rsp + 12]
    call u3f

    mov edi, r15d
    lea rsi, [rel u_uCamTarget]
    movss xmm0, [rsp + 16]
    movss xmm1, [rsp + 20]
    movss xmm2, [rsp + 24]
    call u3f

    mov edi, r15d
    lea rsi, [rel u_uFocal]
    movss xmm0, [rsp + 28]
    call u1f

    mov edi, r15d
    lea rsi, [rel u_uWaterY]
    movss xmm0, [rsp + 32]
    call u1f

    mov edi, r15d
    lea rsi, [rel u_uSunDir]
    movss xmm0, [rsp + 56]
    movss xmm1, [rsp + 60]
    movss xmm2, [rsp + 64]
    call u3f

    mov edi, r15d
    lea rsi, [rel u_uSunElev]
    movss xmm0, [rsp + 36]
    call u1f

    mov edi, r15d
    lea rsi, [rel u_uFocusDist]
    movss xmm0, [rsp + 44]
    call u1f

    mov edi, r15d
    lea rsi, [rel u_uCocScale]
    movss xmm0, [rsp + 48]
    call u1f

    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    ; --- 2. Volumetric Pass ---
    mov edi, GL_FRAMEBUFFER
    mov esi, [rbx + PL_FVOLA + RT_FBO]
    lea rax, [rel gl_fn]
    call [rax + FN_glBindFramebuffer * 8]
    xor edi, edi
    xor esi, esi
    mov edx, r13d
    shr edx, 1
    mov ecx, r14d
    shr ecx, 1
    call glViewport wrt ..plt

    mov r15d, [rbx + PL_PVOL]
    mov edi, r15d
    lea rax, [rel gl_fn]
    call [rax + FN_glUseProgram * 8]

    mov edi, r15d
    lea rsi, [rel u_uSceneTex]
    xor edx, edx
    mov ecx, [rbx + PL_FSCENE + RT_TEX]
    call bind_tex2

    mov edi, r15d
    lea rsi, [rel u_uRes]
    cvtsi2ss xmm0, r13d
    cvtsi2ss xmm1, r14d
    call u2f

    mov edi, r15d
    lea rsi, [rel u_uTime]
    movss xmm0, [rsp + 52]
    call u1f

    mov edi, r15d
    lea rsi, [rel u_uFrame]
    mov edx, r12d
    call u1i

    mov edi, r15d
    lea rsi, [rel u_uCamPos]
    movss xmm0, [rsp + 4]
    movss xmm1, [rsp + 8]
    movss xmm2, [rsp + 12]
    call u3f

    mov edi, r15d
    lea rsi, [rel u_uCamTarget]
    movss xmm0, [rsp + 16]
    movss xmm1, [rsp + 20]
    movss xmm2, [rsp + 24]
    call u3f

    mov edi, r15d
    lea rsi, [rel u_uFocal]
    movss xmm0, [rsp + 28]
    call u1f

    mov edi, r15d
    lea rsi, [rel u_uWaterY]
    movss xmm0, [rsp + 32]
    call u1f

    mov edi, r15d
    lea rsi, [rel u_uSunDir]
    movss xmm0, [rsp + 56]
    movss xmm1, [rsp + 60]
    movss xmm2, [rsp + 64]
    call u3f

    mov edi, r15d
    lea rsi, [rel u_uSunElev]
    movss xmm0, [rsp + 36]
    call u1f

    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    ; --- 3. Blur Volumetric Buffer (H then V) ---
    mov r15d, [rbx + PL_PBLUR]
    mov edi, r15d
    lea rax, [rel gl_fn]
    call [rax + FN_glUseProgram * 8]

    mov edi, r15d
    lea rsi, [rel u_uExtract]
    xor edx, edx
    call u1i

    mov edi, GL_FRAMEBUFFER
    mov esi, [rbx + PL_FVOLB + RT_FBO]
    lea rax, [rel gl_fn]
    call [rax + FN_glBindFramebuffer * 8]
    mov edi, r15d
    lea rsi, [rel u_uTex]
    xor edx, edx
    mov ecx, [rbx + PL_FVOLA + RT_TEX]
    call bind_tex2
    mov edi, r15d
    lea rsi, [rel u_uDir]
    movss xmm0, [rel f_two]
    cvtsi2ss xmm1, r13d
    divss xmm0, xmm1
    xorps xmm1, xmm1
    call u2f
    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    mov edi, GL_FRAMEBUFFER
    mov esi, [rbx + PL_FVOLA + RT_FBO]
    lea rax, [rel gl_fn]
    call [rax + FN_glBindFramebuffer * 8]
    mov edi, r15d
    lea rsi, [rel u_uTex]
    xor edx, edx
    mov ecx, [rbx + PL_FVOLB + RT_TEX]
    call bind_tex2
    mov edi, r15d
    lea rsi, [rel u_uDir]
    xorps xmm0, xmm0
    movss xmm1, [rel f_two]
    cvtsi2ss xmm2, r14d
    divss xmm1, xmm2
    call u2f
    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    ; --- 4. Bloom Extract + Separable Blur ---
    xor edi, edi
    xor esi, esi
    mov edx, r13d
    shr edx, 2
    mov ecx, r14d
    shr ecx, 2
    call glViewport wrt ..plt

    mov edi, GL_FRAMEBUFFER
    mov esi, [rbx + PL_FBLOOMA + RT_FBO]
    lea rax, [rel gl_fn]
    call [rax + FN_glBindFramebuffer * 8]
    mov edi, r15d
    lea rsi, [rel u_uTex]
    xor edx, edx
    mov ecx, [rbx + PL_FSCENE + RT_TEX]
    call bind_tex2
    mov edi, r15d
    lea rsi, [rel u_uExtract]
    mov edx, 1
    call u1i
    mov edi, r15d
    lea rsi, [rel u_uDir]
    movss xmm0, [rel f_one]
    cvtsi2ss xmm2, r13d
    divss xmm0, xmm2
    movss xmm1, [rel f_one]
    cvtsi2ss xmm2, r14d
    divss xmm1, xmm2
    call u2f
    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    mov edi, r15d
    lea rsi, [rel u_uExtract]
    xor edx, edx
    call u1i

    mov edi, GL_FRAMEBUFFER
    mov esi, [rbx + PL_FBLOOMB + RT_FBO]
    lea rax, [rel gl_fn]
    call [rax + FN_glBindFramebuffer * 8]
    mov edi, r15d
    lea rsi, [rel u_uTex]
    xor edx, edx
    mov ecx, [rbx + PL_FBLOOMA + RT_TEX]
    call bind_tex2
    mov edi, r15d
    lea rsi, [rel u_uDir]
    movss xmm0, [rel f_4_0]
    cvtsi2ss xmm2, r13d
    divss xmm0, xmm2
    xorps xmm1, xmm1
    call u2f
    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    mov edi, GL_FRAMEBUFFER
    mov esi, [rbx + PL_FBLOOMA + RT_FBO]
    lea rax, [rel gl_fn]
    call [rax + FN_glBindFramebuffer * 8]
    mov edi, r15d
    lea rsi, [rel u_uTex]
    xor edx, edx
    mov ecx, [rbx + PL_FBLOOMB + RT_TEX]
    call bind_tex2
    mov edi, r15d
    lea rsi, [rel u_uDir]
    xorps xmm0, xmm0
    movss xmm1, [rel f_4_0]
    cvtsi2ss xmm2, r14d
    divss xmm1, xmm2
    call u2f
    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    ; --- 5. Post-process Composite ---
    xor esi, esi
    cmp dword [rbx + PL_HEADLESS], 0
    je .post_fb_ok
    mov esi, [rbx + PL_FOUT + RT_FBO]
.post_fb_ok:
    mov edi, GL_FRAMEBUFFER
    lea rax, [rel gl_fn]
    call [rax + FN_glBindFramebuffer * 8]
    xor edi, edi
    xor esi, esi
    mov edx, r13d
    mov ecx, r14d
    call glViewport wrt ..plt

    mov r15d, [rbx + PL_PPOST]
    mov edi, r15d
    lea rax, [rel gl_fn]
    call [rax + FN_glUseProgram * 8]

    mov edi, r15d
    lea rsi, [rel u_uSceneTex]
    xor edx, edx
    mov ecx, [rbx + PL_FSCENE + RT_TEX]
    call bind_tex2

    mov edi, r15d
    lea rsi, [rel u_uVolTex]
    mov edx, 1
    mov ecx, [rbx + PL_FVOLA + RT_TEX]
    call bind_tex2

    mov edi, r15d
    lea rsi, [rel u_uBloomTex]
    mov edx, 2
    mov ecx, [rbx + PL_FBLOOMA + RT_TEX]
    call bind_tex2

    mov edi, r15d
    lea rsi, [rel u_uRes]
    cvtsi2ss xmm0, r13d
    cvtsi2ss xmm1, r14d
    call u2f

    mov edi, r15d
    lea rsi, [rel u_uTime]
    movss xmm0, [rsp + 52]
    call u1f

    mov edi, r15d
    lea rsi, [rel u_uFrame]
    mov edx, r12d
    call u1i

    mov edi, r15d
    lea rsi, [rel u_uFocusDist]
    movss xmm0, [rsp + 44]
    call u1f

    mov edi, r15d
    lea rsi, [rel u_uCocScale]
    movss xmm0, [rsp + 48]
    call u1f

    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    add rsp, 80
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbx
    ret

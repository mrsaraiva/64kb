; Pure x86-64 NASM OpenGL 4.5 pipeline & LZSS shader unpacker for Glassworks

%include "shaders.inc"

%define DEMO_W       1280
%define DEMO_H       720
%define UHD_W        3840
%define UHD_H        2160
%define FPS          60
%define TOTAL_FRAMES 4320
%define CAUSTIC_RES  1024
%define PHOTON_DIM   256

%define GL_TRIANGLES                      0x0004
%define GL_ONE                            1
%define GL_BLEND                          0x0BE2
%define GL_PACK_ALIGNMENT                 0x0D05
%define GL_TEXTURE_2D                     0x0DE1
%define GL_TEXTURE_2D_ARRAY               0x8C1A
%define GL_UNSIGNED_BYTE                  0x1401
%define GL_RGBA                           0x1908
%define GL_NEAREST                        0x2600
%define GL_LINEAR                         0x2601
%define GL_TEXTURE_MAG_FILTER             0x2800
%define GL_TEXTURE_MIN_FILTER             0x2801
%define GL_TEXTURE_WRAP_S                 0x2802
%define GL_TEXTURE_WRAP_T                 0x2803
%define GL_COLOR_BUFFER_BIT               0x4000
%define GL_CLAMP_TO_EDGE                  0x812F
%define GL_TEXTURE0                       0x84C0
%define GL_TEXTURE1                       0x84C1
%define GL_RGBA32F                        0x8814
%define GL_RGBA16F                        0x881A
%define GL_RGBA8                          0x8058
%define GL_WRITE_ONLY                     0x88B9
%define GL_FRAGMENT_SHADER                0x8B30
%define GL_VERTEX_SHADER                  0x8B31
%define GL_COMPILE_STATUS                 0x8B81
%define GL_LINK_STATUS                    0x8B82
%define GL_FRAMEBUFFER                    0x8D40
%define GL_COLOR_ATTACHMENT0              0x8CE0
%define GL_COMPUTE_SHADER                 0x91B9
%define GL_SHADER_IMAGE_ACCESS_BARRIER    0x0020
%define GL_TEXTURE_FETCH_BARRIER          0x0008

extern SDL_GL_GetProcAddress
extern eglGetProcAddress
extern exit
extern glGenTextures
extern glBindTexture
extern glTexParameteri
extern glViewport
extern glDrawArrays
extern glPixelStorei
extern glEnable
extern glDisable
extern glBlendFunc
extern glClearColor
extern glClear

section .rodata
sh_packed:
    incbin "shaders.bin"

sh_hdr:         db "#version 450 core", 10, 0
err_shader:     db "Shader compile/link error", 10, 0
err_shader_len: equ $ - err_shader

f_fps:          dd 60.0
f_one_g:        dd 1.0

gl_names:
    db "glCreateShader", 0          ; 0
    db "glShaderSource", 0          ; 1
    db "glCompileShader", 0         ; 2
    db "glGetShaderiv", 0           ; 3
    db "glGetShaderInfoLog", 0      ; 4
    db "glCreateProgram", 0         ; 5
    db "glAttachShader", 0          ; 6
    db "glLinkProgram", 0           ; 7
    db "glGetProgramiv", 0          ; 8
    db "glUseProgram", 0            ; 9
    db "glGetUniformLocation", 0    ; 10
    db "glUniform1i", 0             ; 11
    db "glUniform1f", 0             ; 12
    db "glUniform2f", 0             ; 13
    db "glGenVertexArrays", 0       ; 14
    db "glBindVertexArray", 0       ; 15
    db "glGenFramebuffers", 0       ; 16
    db "glBindFramebuffer", 0       ; 17
    db "glFramebufferTexture2D", 0  ; 18
    db "glTexStorage2D", 0          ; 19
    db "glTexStorage3D", 0          ; 20
    db "glDrawArraysInstanced", 0   ; 21
    db "glBindImageTexture", 0      ; 22
    db "glDispatchCompute", 0       ; 23
    db "glMemoryBarrier", 0         ; 24
    db "glActiveTexture", 0         ; 25
    db "glGetProgramInfoLog", 0     ; 26

u_time:         db "uTime", 0
u_res:          db "uResolution", 0
u_mode:         db "uMode", 0
u_texel:        db "uTexelSize", 0
u_frame:        db "uFrame", 0
u_flipy:        db "uFlipY", 0

section .bss
align 8
gl_fn:          resq 27
sh_unpacked:    resb SH_UNPACKED_LEN
sh_chunks:      resq SH_NUM_CHUNKS

gfx_w:          resd 1
gfx_h:          resd 1
progCaustics:   resd 1
progSplat:      resd 1
progResolve:    resd 1
progScene:      resd 1
progBloom:      resd 1
progPost:       resd 1
vao_id:         resd 1
photonGridTex:  resd 1
causticRawTex:  resd 1
causticRawFbo:  resd 1
causticTex:     resd 1
causticFbo:     resd 1
sceneTex:       resd 1
sceneFbo:       resd 1
bloomTexA:      resd 1
bloomFboA:      resd 1
bloomTexB:      resd 1
bloomFboB:      resd 1
outTex:         resd 1
outFbo:         resd 1
locCausTime:    resd 1
locSplatTime:   resd 1
locSceneTime:   resd 1
locSceneRes:    resd 1
locBloomMode:   resd 1
locBloomTexel:  resd 1
locPostTime:    resd 1
locPostFrame:   resd 1
locPostFlipY:   resd 1
locPostRes:     resd 1

section .text

; load_gl_procs(edi=use_sdl)
global load_gl_procs
load_gl_procs:
    push rbx
    push rbp
    push r12
    push r13
    sub rsp, 8

    mov r12d, edi            ; use_sdl
    lea rbx, [rel gl_names]
    lea rbp, [rel gl_fn]
    xor r13d, r13d
.gl_loop:
    mov rdi, rbx
    test r12d, r12d
    jz .use_egl
    call SDL_GL_GetProcAddress wrt ..plt
    jmp .got_proc
.use_egl:
    call eglGetProcAddress wrt ..plt
.got_proc:
    mov [rbp + r13*8], rax
    ; Advance rbx past NUL terminator
.skip_str:
    mov al, [rbx]
    inc rbx
    test al, al
    jnz .skip_str
    inc r13d
    cmp r13d, 27
    jl .gl_loop

    add rsp, 8
    pop r13
    pop r12
    pop rbp
    pop rbx
    ret

; unpack_shaders(void)
unpack_shaders:
    lea rsi, [rel sh_packed]
    lea rdx, [rsi + SH_PACKED_LEN]
    lea rdi, [rel sh_unpacked]
.lz_loop:
    cmp rsi, rdx
    jae .lz_done
    movzx eax, byte [rsi]
    inc rsi
    test al, 0x80
    jnz .lz_match
    stosb
    jmp .lz_loop
.lz_match:
    mov ecx, eax
    shr ecx, 3
    and ecx, 0x0F
    add ecx, 3               ; len = 3..18
    and eax, 0x07
    shl eax, 8
    movzx r8d, byte [rsi]
    inc rsi
    or eax, r8d              ; dist
    mov r8, rdi
    sub r8, rax
    dec r8                   ; src = rdi - dist - 1
.lz_copy:
    mov al, [r8]
    inc r8
    stosb
    dec ecx
    jnz .lz_copy
    jmp .lz_loop

.lz_done:
    lea rsi, [rel sh_unpacked]
    lea rdi, [rel sh_chunks]
    xor ecx, ecx
.scan_chunks:
    mov [rdi + rcx*8], rsi
.find_nul:
    mov al, [rsi]
    inc rsi
    test al, al
    jnz .find_nul
    inc ecx
    cmp ecx, SH_NUM_CHUNKS
    jl .scan_chunks
    ret

; fail_shader_msg(void)
fail_shader_msg:
    mov eax, 1               ; sys_write
    mov edi, 2               ; stderr
    lea rsi, [rel err_shader]
    mov edx, err_shader_len
    syscall
    mov edi, 2
    call exit wrt ..plt

; compile_shader(edi=type, esi=idx) -> eax (shader id)
compile_shader:
    push rbx
    push rbp
    sub rsp, 40              ; [rsp+0..23]=srcs[3], [rsp+28]=ok

    mov ebp, edi             ; type
    lea rdx, [rel sh_chunks]
    mov rbx, [rdx + rsi*8]   ; body

    lea rax, [rel sh_hdr]
    mov [rsp + 0], rax
    cmp byte [rbx], '1'
    jne .no_common
    mov rax, [rdx + SH_IDX_COMMON*8]
    mov [rsp + 8], rax
    lea rax, [rbx + 1]
    mov [rsp + 16], rax
    mov ebx, 3
    jmp .do_compile
.no_common:
    lea rax, [rbx + 1]
    mov [rsp + 8], rax
    mov ebx, 2
.do_compile:
    mov edi, ebp
    call [rel gl_fn + 0*8]   ; glCreateShader
    mov ebp, eax             ; sh

    mov edi, ebp
    mov esi, ebx
    lea rdx, [rsp + 0]
    xor ecx, ecx
    call [rel gl_fn + 1*8]   ; glShaderSource

    mov edi, ebp
    call [rel gl_fn + 2*8]   ; glCompileShader

    mov edi, ebp
    mov esi, GL_COMPILE_STATUS
    lea rdx, [rsp + 28]
    call [rel gl_fn + 3*8]   ; glGetShaderiv
    cmp dword [rsp + 28], 0
    je fail_shader_msg

    mov eax, ebp
    add rsp, 40
    pop rbp
    pop rbx
    ret

; link_program(edi=a, esi=b) -> eax (prog id)
link_program:
    push rbx
    push rbp
    push r12
    sub rsp, 16              ; [rsp+0]=ok

    mov ebp, edi             ; a
    mov r12d, esi            ; b
    call [rel gl_fn + 5*8]   ; glCreateProgram
    mov ebx, eax             ; prog

    mov edi, ebx
    mov esi, ebp
    call [rel gl_fn + 6*8]   ; glAttachShader
    test r12d, r12d
    jz .do_link
    mov edi, ebx
    mov esi, r12d
    call [rel gl_fn + 6*8]
.do_link:
    mov edi, ebx
    call [rel gl_fn + 7*8]   ; glLinkProgram

    mov edi, ebx
    mov esi, GL_LINK_STATUS
    lea rdx, [rsp + 0]
    call [rel gl_fn + 8*8]   ; glGetProgramiv
    cmp dword [rsp + 0], 0
    je fail_shader_msg

    mov eax, ebx
    add rsp, 16
    pop r12
    pop rbp
    pop rbx
    ret

; create_fbo_tex(edi=w, esi=h, edx=fmt, rcx=&tex, r8=&fbo)
create_fbo_tex:
    push rbx
    push rbp
    push r12
    push r13
    push r14
    mov r12d, edi            ; w
    mov r13d, esi            ; h
    mov r14d, edx            ; fmt
    mov rbx, rcx             ; &tex
    mov rbp, r8              ; &fbo

    mov edi, 1
    mov rsi, rbx
    call glGenTextures wrt ..plt
    mov edi, GL_TEXTURE_2D
    mov esi, [rbx]
    call glBindTexture wrt ..plt

    mov edi, GL_TEXTURE_2D
    mov esi, 1
    mov edx, r14d
    mov ecx, r12d
    mov r8d, r13d
    call [rel gl_fn + 19*8]  ; glTexStorage2D

    mov edi, GL_TEXTURE_2D
    mov esi, GL_TEXTURE_MIN_FILTER
    mov edx, GL_LINEAR
    call glTexParameteri wrt ..plt
    mov edi, GL_TEXTURE_2D
    mov esi, GL_TEXTURE_MAG_FILTER
    mov edx, GL_LINEAR
    call glTexParameteri wrt ..plt
    mov edi, GL_TEXTURE_2D
    mov esi, GL_TEXTURE_WRAP_S
    mov edx, GL_CLAMP_TO_EDGE
    call glTexParameteri wrt ..plt
    mov edi, GL_TEXTURE_2D
    mov esi, GL_TEXTURE_WRAP_T
    mov edx, GL_CLAMP_TO_EDGE
    call glTexParameteri wrt ..plt

    mov edi, 1
    mov rsi, rbp
    call [rel gl_fn + 16*8]  ; glGenFramebuffers
    mov edi, GL_FRAMEBUFFER
    mov esi, [rbp]
    call [rel gl_fn + 17*8]  ; glBindFramebuffer

    mov edi, GL_FRAMEBUFFER
    mov esi, GL_COLOR_ATTACHMENT0
    mov edx, GL_TEXTURE_2D
    mov ecx, [rbx]
    xor r8d, r8d
    call [rel gl_fn + 18*8]  ; glFramebufferTexture2D

    pop r14
    pop r13
    pop r12
    pop rbp
    pop rbx
    ret

; init_pipeline(edi=w, esi=h, edx=headless)
global init_pipeline
init_pipeline:
    push rbx
    push rbp
    push r12
    push r13
    push r14
    sub rsp, 32
    ; [rsp+0]=qv, [rsp+4]=cc, [rsp+8]=sv, [rsp+12]=sf_splat
    ; [rsp+16]=rf, [rsp+20]=sf, [rsp+24]=bf, [rsp+28]=pf

    mov [rel gfx_w], edi
    mov [rel gfx_h], esi
    mov r12d, edx            ; headless

    call unpack_shaders

    mov edi, GL_VERTEX_SHADER
    mov esi, SH_IDX_QUAD_VERT
    call compile_shader
    mov [rsp + 0], eax

    mov edi, GL_COMPUTE_SHADER
    mov esi, SH_IDX_CAUSTICS_COMP
    call compile_shader
    mov [rsp + 4], eax

    mov edi, GL_VERTEX_SHADER
    mov esi, SH_IDX_CAUSTICS_SPLAT_VERT
    call compile_shader
    mov [rsp + 8], eax

    mov edi, GL_FRAGMENT_SHADER
    mov esi, SH_IDX_CAUSTICS_SPLAT_FRAG
    call compile_shader
    mov [rsp + 12], eax

    mov edi, GL_FRAGMENT_SHADER
    mov esi, SH_IDX_CAUSTICS_RESOLVE_FRAG
    call compile_shader
    mov [rsp + 16], eax

    mov edi, GL_FRAGMENT_SHADER
    mov esi, SH_IDX_SCENE_FRAG
    call compile_shader
    mov [rsp + 20], eax

    mov edi, GL_FRAGMENT_SHADER
    mov esi, SH_IDX_BLOOM_FRAG
    call compile_shader
    mov [rsp + 24], eax

    mov edi, GL_FRAGMENT_SHADER
    mov esi, SH_IDX_POST_FRAG
    call compile_shader
    mov [rsp + 28], eax

    mov edi, [rsp + 4]
    xor esi, esi
    call link_program
    mov [rel progCaustics], eax

    mov edi, [rsp + 8]
    mov esi, [rsp + 12]
    call link_program
    mov [rel progSplat], eax

    mov edi, [rsp + 0]
    mov esi, [rsp + 16]
    call link_program
    mov [rel progResolve], eax

    mov edi, [rsp + 0]
    mov esi, [rsp + 20]
    call link_program
    mov [rel progScene], eax

    mov edi, [rsp + 0]
    mov esi, [rsp + 24]
    call link_program
    mov [rel progBloom], eax

    mov edi, [rsp + 0]
    mov esi, [rsp + 28]
    call link_program
    mov [rel progPost], eax

    ; Uniform locations
    mov edi, [rel progCaustics]
    lea rsi, [rel u_time]
    call [rel gl_fn + 10*8]
    mov [rel locCausTime], eax

    mov edi, [rel progSplat]
    lea rsi, [rel u_time]
    call [rel gl_fn + 10*8]
    mov [rel locSplatTime], eax

    mov edi, [rel progScene]
    lea rsi, [rel u_time]
    call [rel gl_fn + 10*8]
    mov [rel locSceneTime], eax

    mov edi, [rel progScene]
    lea rsi, [rel u_res]
    call [rel gl_fn + 10*8]
    mov [rel locSceneRes], eax

    mov edi, [rel progBloom]
    lea rsi, [rel u_mode]
    call [rel gl_fn + 10*8]
    mov [rel locBloomMode], eax

    mov edi, [rel progBloom]
    lea rsi, [rel u_texel]
    call [rel gl_fn + 10*8]
    mov [rel locBloomTexel], eax

    mov edi, [rel progPost]
    lea rsi, [rel u_time]
    call [rel gl_fn + 10*8]
    mov [rel locPostTime], eax

    mov edi, [rel progPost]
    lea rsi, [rel u_frame]
    call [rel gl_fn + 10*8]
    mov [rel locPostFrame], eax

    mov edi, [rel progPost]
    lea rsi, [rel u_flipy]
    call [rel gl_fn + 10*8]
    mov [rel locPostFlipY], eax

    mov edi, [rel progPost]
    lea rsi, [rel u_res]
    call [rel gl_fn + 10*8]
    mov [rel locPostRes], eax

    ; VAO
    mov edi, 1
    lea rsi, [rel vao_id]
    call [rel gl_fn + 14*8]  ; glGenVertexArrays
    mov edi, [rel vao_id]
    call [rel gl_fn + 15*8]  ; glBindVertexArray

    ; photonGridTex 256x256x6 RGBA32F
    mov edi, 1
    lea rsi, [rel photonGridTex]
    call glGenTextures wrt ..plt
    mov edi, GL_TEXTURE_2D_ARRAY
    mov esi, [rel photonGridTex]
    call glBindTexture wrt ..plt

    ; glTexStorage3D(target, levels=1, fmt=RGBA32F, w=256, h=256, depth=6) -> 6 args (in regs!)
    mov edi, GL_TEXTURE_2D_ARRAY
    mov esi, 1
    mov edx, GL_RGBA32F
    mov ecx, PHOTON_DIM
    mov r8d, PHOTON_DIM
    mov r9d, 6
    call [rel gl_fn + 20*8]  ; glTexStorage3D

    mov edi, GL_TEXTURE_2D_ARRAY
    mov esi, GL_TEXTURE_MIN_FILTER
    mov edx, GL_NEAREST
    call glTexParameteri wrt ..plt
    mov edi, GL_TEXTURE_2D_ARRAY
    mov esi, GL_TEXTURE_MAG_FILTER
    mov edx, GL_NEAREST
    call glTexParameteri wrt ..plt

    ; FBOs
    mov edi, CAUSTIC_RES
    mov esi, CAUSTIC_RES
    mov edx, GL_RGBA16F
    lea rcx, [rel causticRawTex]
    lea r8, [rel causticRawFbo]
    call create_fbo_tex

    mov edi, CAUSTIC_RES
    mov esi, CAUSTIC_RES
    mov edx, GL_RGBA16F
    lea rcx, [rel causticTex]
    lea r8, [rel causticFbo]
    call create_fbo_tex

    mov edi, [rel gfx_w]
    mov esi, [rel gfx_h]
    mov edx, GL_RGBA16F
    lea rcx, [rel sceneTex]
    lea r8, [rel sceneFbo]
    call create_fbo_tex

    mov r13d, [rel gfx_w]
    shr r13d, 1              ; bw
    mov r14d, [rel gfx_h]
    shr r14d, 1              ; bh

    mov edi, r13d
    mov esi, r14d
    mov edx, GL_RGBA16F
    lea rcx, [rel bloomTexA]
    lea r8, [rel bloomFboA]
    call create_fbo_tex

    mov edi, r13d
    mov esi, r14d
    mov edx, GL_RGBA16F
    lea rcx, [rel bloomTexB]
    lea r8, [rel bloomFboB]
    call create_fbo_tex

    test r12d, r12d
    jz .no_out_fbo
    mov edi, [rel gfx_w]
    mov esi, [rel gfx_h]
    mov edx, GL_RGBA8
    lea rcx, [rel outTex]
    lea r8, [rel outFbo]
    call create_fbo_tex
.no_out_fbo:
    mov edi, GL_PACK_ALIGNMENT
    mov esi, 1
    call glPixelStorei wrt ..plt

    add rsp, 32
    pop r14
    pop r13
    pop r12
    pop rbp
    pop rbx
    ret

; render_frame(edi=frame, esi=headless)
global render_frame
render_frame:
    push rbx
    push rbp
    push r12
    push r13
    push r14
    sub rsp, 32              ; stack aligned 16B! [rsp+0] for 7th arg, [rsp+16] t(float)

    mov r12d, edi            ; frame
    mov r13d, esi            ; headless
    cvtsi2ss xmm0, r12d
    divss xmm0, [rel f_fps]
    movss [rsp + 16], xmm0   ; t

    mov ebx, [rel gfx_w]
    shr ebx, 1               ; bw
    mov ebp, [rel gfx_h]
    shr ebp, 1               ; bh

    test r12d, r12d
    jle .skip_scene
    cmp r12d, TOTAL_FRAMES - 1
    jge .skip_scene

    ; 1. Compute photon grid
    mov edi, [rel progCaustics]
    call [rel gl_fn + 9*8]   ; glUseProgram
    mov edi, [rel locCausTime]
    movss xmm0, [rsp + 16]
    call [rel gl_fn + 12*8]  ; glUniform1f

    ; glBindImageTexture(0, photonGridTex, 0, GL_TRUE, 0, GL_WRITE_ONLY, GL_RGBA32F)
    xor edi, edi
    mov esi, [rel photonGridTex]
    xor edx, edx
    mov ecx, 1
    xor r8d, r8d
    mov r9d, GL_WRITE_ONLY
    mov dword [rsp + 0], GL_RGBA32F
    call [rel gl_fn + 22*8]

    mov edi, PHOTON_DIM / 16
    mov esi, PHOTON_DIM / 16
    mov edx, 6
    call [rel gl_fn + 23*8]  ; glDispatchCompute

    mov edi, GL_SHADER_IMAGE_ACCESS_BARRIER | GL_TEXTURE_FETCH_BARRIER
    call [rel gl_fn + 24*8]  ; glMemoryBarrier

    ; 2. Additive Jacobian mesh splat
    mov edi, GL_FRAMEBUFFER
    mov esi, [rel causticRawFbo]
    call [rel gl_fn + 17*8]
    xor edi, edi
    xor esi, esi
    mov edx, CAUSTIC_RES
    mov ecx, CAUSTIC_RES
    call glViewport wrt ..plt
    xorps xmm0, xmm0
    xorps xmm1, xmm1
    xorps xmm2, xmm2
    xorps xmm3, xmm3
    call glClearColor wrt ..plt
    mov edi, GL_COLOR_BUFFER_BIT
    call glClear wrt ..plt
    mov edi, GL_BLEND
    call glEnable wrt ..plt
    mov edi, GL_ONE
    mov esi, GL_ONE
    call glBlendFunc wrt ..plt

    mov edi, [rel progSplat]
    call [rel gl_fn + 9*8]
    mov edi, [rel locSplatTime]
    movss xmm0, [rsp + 16]
    call [rel gl_fn + 12*8]
    mov edi, GL_TEXTURE0
    call [rel gl_fn + 25*8]
    mov edi, GL_TEXTURE_2D_ARRAY
    mov esi, [rel photonGridTex]
    call glBindTexture wrt ..plt
    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 255 * 255 * 6
    mov ecx, 6
    call [rel gl_fn + 21*8]  ; glDrawArraysInstanced
    mov edi, GL_BLEND
    call glDisable wrt ..plt

    ; 3. Caustic resolve
    mov edi, GL_FRAMEBUFFER
    mov esi, [rel causticFbo]
    call [rel gl_fn + 17*8]
    xor edi, edi
    xor esi, esi
    mov edx, CAUSTIC_RES
    mov ecx, CAUSTIC_RES
    call glViewport wrt ..plt
    mov edi, [rel progResolve]
    call [rel gl_fn + 9*8]
    mov edi, GL_TEXTURE0
    call [rel gl_fn + 25*8]
    mov edi, GL_TEXTURE_2D
    mov esi, [rel causticRawTex]
    call glBindTexture wrt ..plt
    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    ; 4. Scene pass
    mov edi, GL_FRAMEBUFFER
    mov esi, [rel sceneFbo]
    call [rel gl_fn + 17*8]
    xor edi, edi
    xor esi, esi
    mov edx, [rel gfx_w]
    mov ecx, [rel gfx_h]
    call glViewport wrt ..plt
    mov edi, [rel progScene]
    call [rel gl_fn + 9*8]
    mov edi, [rel locSceneTime]
    movss xmm0, [rsp + 16]
    call [rel gl_fn + 12*8]
    mov edi, [rel locSceneRes]
    cvtsi2ss xmm0, dword [rel gfx_w]
    cvtsi2ss xmm1, dword [rel gfx_h]
    call [rel gl_fn + 13*8]  ; glUniform2f
    mov edi, GL_TEXTURE0
    call [rel gl_fn + 25*8]
    mov edi, GL_TEXTURE_2D
    mov esi, [rel causticTex]
    call glBindTexture wrt ..plt
    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    ; 5. Bloom passes
    mov edi, [rel progBloom]
    call [rel gl_fn + 9*8]
    xor edi, edi
    xor esi, esi
    mov edx, ebx
    mov ecx, ebp
    call glViewport wrt ..plt

    mov edi, GL_FRAMEBUFFER
    mov esi, [rel bloomFboA]
    call [rel gl_fn + 17*8]
    mov edi, [rel locBloomMode]
    xor esi, esi
    call [rel gl_fn + 11*8]
    mov edi, [rel locBloomTexel]
    movss xmm0, [rel f_one_g]
    cvtsi2ss xmm2, dword [rel gfx_w]
    divss xmm0, xmm2
    movss xmm1, [rel f_one_g]
    cvtsi2ss xmm3, dword [rel gfx_h]
    divss xmm1, xmm3
    call [rel gl_fn + 13*8]
    mov edi, GL_TEXTURE0
    call [rel gl_fn + 25*8]
    mov edi, GL_TEXTURE_2D
    mov esi, [rel sceneTex]
    call glBindTexture wrt ..plt
    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    mov r14d, 2              ; 2 H+V passes
.bloom_loop:
    mov edi, GL_FRAMEBUFFER
    mov esi, [rel bloomFboB]
    call [rel gl_fn + 17*8]
    mov edi, [rel locBloomMode]
    mov esi, 1
    call [rel gl_fn + 11*8]
    mov edi, [rel locBloomTexel]
    movss xmm0, [rel f_one_g]
    cvtsi2ss xmm2, ebx
    divss xmm0, xmm2
    movss xmm1, [rel f_one_g]
    cvtsi2ss xmm3, ebp
    divss xmm1, xmm3
    call [rel gl_fn + 13*8]
    mov edi, GL_TEXTURE_2D
    mov esi, [rel bloomTexA]
    call glBindTexture wrt ..plt
    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    mov edi, GL_FRAMEBUFFER
    mov esi, [rel bloomFboA]
    call [rel gl_fn + 17*8]
    mov edi, [rel locBloomMode]
    mov esi, 2
    call [rel gl_fn + 11*8]
    mov edi, GL_TEXTURE_2D
    mov esi, [rel bloomTexB]
    call glBindTexture wrt ..plt
    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    dec r14d
    jnz .bloom_loop

.skip_scene:
    ; 6. Final Post Pass
    xor esi, esi
    test r13d, r13d
    jz .bind_post_fbo
    mov esi, [rel outFbo]
.bind_post_fbo:
    mov edi, GL_FRAMEBUFFER
    call [rel gl_fn + 17*8]
    xor edi, edi
    xor esi, esi
    mov edx, [rel gfx_w]
    mov ecx, [rel gfx_h]
    call glViewport wrt ..plt

    mov edi, [rel progPost]
    call [rel gl_fn + 9*8]
    mov edi, [rel locPostTime]
    movss xmm0, [rsp + 16]
    call [rel gl_fn + 12*8]
    mov edi, [rel locPostFrame]
    mov esi, r12d
    call [rel gl_fn + 11*8]
    mov edi, [rel locPostFlipY]
    mov esi, r13d
    call [rel gl_fn + 11*8]
    mov edi, [rel locPostRes]
    cvtsi2ss xmm0, dword [rel gfx_w]
    cvtsi2ss xmm1, dword [rel gfx_h]
    call [rel gl_fn + 13*8]

    mov edi, GL_TEXTURE0
    call [rel gl_fn + 25*8]
    mov edi, GL_TEXTURE_2D
    mov esi, [rel sceneTex]
    call glBindTexture wrt ..plt
    mov edi, GL_TEXTURE1
    call [rel gl_fn + 25*8]
    mov edi, GL_TEXTURE_2D
    mov esi, [rel bloomTexA]
    call glBindTexture wrt ..plt

    mov edi, GL_TRIANGLES
    xor esi, esi
    mov edx, 3
    call glDrawArrays wrt ..plt

    add rsp, 32
    pop r14
    pop r13
    pop r12
    pop rbp
    pop rbx
    ret

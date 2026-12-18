; Pure x86-64 NASM OpenGL 4.5 Renderer & 3D Compute Noise Pipeline

extern glGenTextures
extern glBindTexture
extern glTexParameteri
extern glViewport
extern glDrawArrays
extern glReadPixels
extern glPixelStorei
extern write

%define GL_TRIANGLES                        0x0004
%define GL_UNSIGNED_BYTE                    0x1401
%define GL_RGBA                             0x1908
%define GL_PACK_ALIGNMENT                   0x0D05
%define GL_TEXTURE_2D                       0x0DE1
%define GL_TEXTURE_2D_ARRAY                 0x8C1A
%define GL_READ_WRITE                       0x88BA
%define GL_TEXTURE_WRAP_S                   0x2802
%define GL_TEXTURE_WRAP_T                   0x2803
%define GL_TEXTURE_MAG_FILTER               0x2800
%define GL_TEXTURE_MIN_FILTER               0x2801
%define GL_NEAREST                          0x2600
%define GL_LINEAR                           0x2601
%define GL_REPEAT                           0x2901
%define GL_RGBA8                            0x8058
%define GL_CLAMP_TO_EDGE                    0x812F
%define GL_TEXTURE_3D                       0x806F
%define GL_TEXTURE_WRAP_R                   0x8072
%define GL_TEXTURE0                         0x84C0
%define GL_TEXTURE1                         0x84C1
%define GL_WRITE_ONLY                       0x88B9
%define GL_FRAGMENT_SHADER                  0x8B30
%define GL_VERTEX_SHADER                    0x8B31
%define GL_COMPILE_STATUS                   0x8B81
%define GL_LINK_STATUS                      0x8B82
%define GL_RGBA16F                          0x881A
%define GL_COLOR_ATTACHMENT0                0x8CE0
%define GL_COLOR_ATTACHMENT1                0x8CE1
%define GL_FRAMEBUFFER                      0x8D40
%define GL_TEXTURE_FETCH_BARRIER_BIT        0x00000008
%define GL_SHADER_IMAGE_ACCESS_BARRIER_BIT  0x00000020
%define GL_COMPUTE_SHADER                   0x91B9

%define GL_glCreateShader           0*8
%define GL_glShaderSource           1*8
%define GL_glCompileShader          2*8
%define GL_glGetShaderiv            3*8
%define GL_glGetShaderInfoLog       4*8
%define GL_glCreateProgram          5*8
%define GL_glAttachShader           6*8
%define GL_glLinkProgram            7*8
%define GL_glGetProgramiv           8*8
%define GL_glGetProgramInfoLog      9*8
%define GL_glDeleteShader           10*8
%define GL_glUseProgram             11*8
%define GL_glGetUniformLocation     12*8
%define GL_glUniform1f              13*8
%define GL_glUniform1i              14*8
%define GL_glUniform2f              15*8
%define GL_glDispatchCompute        16*8
%define GL_glMemoryBarrier          17*8
%define GL_glActiveTexture          18*8
%define GL_glTexStorage2D           19*8
%define GL_glTexStorage3D           20*8
%define GL_glBindImageTexture       21*8
%define GL_glGenFramebuffers        22*8
%define GL_glBindFramebuffer        23*8
%define GL_glFramebufferTexture2D   24*8
%define GL_glGenVertexArrays        25*8
%define GL_glBindVertexArray        26*8
%define GL_glDrawBuffers            27*8
%define GL_PROC_COUNT               28

section .bss
r_sea: resd 1
r_surface: resd 1
    g_gl:           resq GL_PROC_COUNT
    r_vao:          resd 1
    r_prog_cloud:   resd 1
    r_prog_main:    resd 1
    r_prog_post:    resd 1
    r_tex_base3d:   resd 1
    r_tex_detail3d: resd 1
    r_fbo_cloud:    resd 1
    r_tex_cloud:    resd 1
    r_tex_cdepth:   resd 1
    r_fbo_scene:    resd 1
    r_tex_scene:    resd 1
    r_fbo_out:      resd 1
    r_tex_out:      resd 1
    r_u_res_cloud:  resd 1
    r_u_time_cloud: resd 1
    r_u_base_cloud: resd 1
    r_u_det_cloud:  resd 1
    r_u_res_main:   resd 1
    r_u_time_main:  resd 1
    r_u_cld_main:   resd 1
    r_u_cdp_main:   resd 1
    r_u_scn_post:   resd 1
    r_u_res_post:   resd 1
    r_u_time_post:  resd 1
    r_u_flip_post:  resd 1
    r_w:            resd 1
    r_h:            resd 1
    r_cw:           resd 1
    r_ch:           resd 1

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
        db "glDeleteShader", 0
        db "glUseProgram", 0
        db "glGetUniformLocation", 0
        db "glUniform1f", 0
        db "glUniform1i", 0
        db "glUniform2f", 0
        db "glDispatchCompute", 0
        db "glMemoryBarrier", 0
        db "glActiveTexture", 0
        db "glTexStorage2D", 0
        db "glTexStorage3D", 0
        db "glBindImageTexture", 0
        db "glGenFramebuffers", 0
        db "glBindFramebuffer", 0
        db "glFramebufferTexture2D", 0
        db "glGenVertexArrays", 0
        db "glBindVertexArray", 0
        db "glDrawBuffers", 0

    align 4
    draw_bufs_2:      dd GL_COLOR_ATTACHMENT0, GL_COLOR_ATTACHMENT1
    str_u_mode:       db "u_mode", 0
    str_u_res:        db "u_res", 0
    str_u_time:       db "u_time", 0
    str_u_baseNoise:  db "u_baseNoise", 0
    str_u_detailNoise:db "u_detailNoise", 0
    str_u_cloud:      db "u_cloud", 0
    str_u_cloudDepth: db "u_cloudDepth", 0
    str_u_scene:      db "u_scene", 0
    str_u_flip:       db "u_flip", 0

section .text

; int load_gl_procs(void *(*loader)(const char *) = rdi) -> eax (1=ok, 0=fail)
load_gl_procs:
    push    rbx
    push    r12
    push    r13
    push    r14
    sub     rsp, 8
    mov     r12, rdi
    lea     r13, [rel gl_proc_names]
    xor     ebx, ebx
    lea     r14, [rel g_gl]
.loop:
    cmp     ebx, GL_PROC_COUNT
    jge     .ok
    mov     rdi, r13
    call    r12
    test    rax, rax
    jz      .fail
    mov     [r14 + rbx*8], rax
.skip:
    mov     al, [r13]
    inc     r13
    test    al, al
    jnz     .skip
    inc     ebx
    jmp     .loop
.ok:
    mov     eax, 1
    jmp     .ret
.fail:
    xor     eax, eax
.ret:
    add     rsp, 8
    pop     r14
    pop     r13
    pop     r12
    pop     rbx
    ret

; GLuint compile_shader(GLenum type = edi, const char *src = rsi) -> eax
compile_shader:
    push    rbx
    push    r12
    sub     rsp, 1048               ; align: 8 + 16 + 1048 = 1072 = 67*16
    mov     [rsp + 8], rsi          ; const char *src pointer for glShaderSource
    call    [rel g_gl + GL_glCreateShader]
    mov     ebx, eax                ; sh
    mov     edi, ebx
    mov     esi, 1
    lea     rdx, [rsp + 8]
    xor     ecx, ecx
    call    [rel g_gl + GL_glShaderSource]
    mov     edi, ebx
    call    [rel g_gl + GL_glCompileShader]
    mov     edi, ebx
    mov     esi, GL_COMPILE_STATUS
    lea     rdx, [rsp + 16]
    call    [rel g_gl + GL_glGetShaderiv]
    cmp     dword [rsp + 16], 0
    jnz     .ok
    mov     edi, ebx
    mov     esi, 1024
    xor     edx, edx
    lea     rcx, [rsp + 20]
    call    [rel g_gl + GL_glGetShaderInfoLog]
    lea     rsi, [rsp + 20]
    call    print_err_z
    mov     edi, 1
    call    exit
.ok:
    mov     eax, ebx
    add     rsp, 1048
    pop     r12
    pop     rbx
    ret

; GLuint link_program2(GLuint s1 = edi, GLuint s2 = esi) -> eax
link_program2:
    push    rbx
    push    r12
    push    r13
    sub     rsp, 1040               ; 8 + 24 + 1040 = 1072 = 67*16
    mov     r12d, edi
    mov     r13d, esi
    call    [rel g_gl + GL_glCreateProgram]
    mov     ebx, eax
    mov     edi, ebx
    mov     esi, r12d
    call    [rel g_gl + GL_glAttachShader]
    test    r13d, r13d
    jz      .no_s2
    mov     edi, ebx
    mov     esi, r13d
    call    [rel g_gl + GL_glAttachShader]
.no_s2:
    mov     edi, ebx
    call    [rel g_gl + GL_glLinkProgram]
    mov     edi, ebx
    mov     esi, GL_LINK_STATUS
    lea     rdx, [rsp]
    call    [rel g_gl + GL_glGetProgramiv]
    cmp     dword [rsp], 0
    jnz     .ok
    mov     edi, ebx
    mov     esi, 1024
    xor     edx, edx
    lea     rcx, [rsp + 4]
    call    [rel g_gl + GL_glGetProgramInfoLog]
    lea     rsi, [rsp + 4]
    call    print_err_z
    mov     edi, 1
    call    exit
.ok:
    mov     edi, r12d
    call    [rel g_gl + GL_glDeleteShader]
    test    r13d, r13d
    jz      .done
    mov     edi, r13d
    call    [rel g_gl + GL_glDeleteShader]
.done:
    mov     eax, ebx
    add     rsp, 1040
    pop     r13
    pop     r12
    pop     rbx
    ret

print_err_z:
    push    rsi
    mov     rdi, rsi
    xor     edx, edx
.len:
    cmp     byte [rdi + rdx], 0
    je      .go
    inc     edx
    jmp     .len
.go:
    mov     edi, 2
    pop     rsi
    call    write
    ret

; Helper: setup 3D texture parameters (tex=edi)
setup_tex3d_params:
    push    rbx
    mov     ebx, edi
    mov     edi, GL_TEXTURE_3D
    mov     esi, GL_TEXTURE_MIN_FILTER
    mov     edx, GL_LINEAR
    call    glTexParameteri
    mov     edi, GL_TEXTURE_3D
    mov     esi, GL_TEXTURE_MAG_FILTER
    mov     edx, GL_LINEAR
    call    glTexParameteri
    mov     edi, GL_TEXTURE_3D
    mov     esi, GL_TEXTURE_WRAP_S
    mov     edx, GL_REPEAT
    call    glTexParameteri
    mov     edi, GL_TEXTURE_3D
    mov     esi, GL_TEXTURE_WRAP_T
    mov     edx, GL_REPEAT
    call    glTexParameteri
    mov     edi, GL_TEXTURE_3D
    mov     esi, GL_TEXTURE_WRAP_R
    mov     edx, GL_REPEAT
    call    glTexParameteri
    pop     rbx
    ret

; Helper: create 2D texture (w=edi, h=esi, fmt=edx, filter=ecx) -> eax
create_tex2d:
    push    rbx
    push    r12
    push    r13
    push    r14
    push    r15
    sub     rsp, 16
    mov     r12d, edi
    mov     r13d, esi
    mov     r14d, edx
    mov     r15d, ecx
    mov     edi, 1
    mov     rsi, rsp
    call    glGenTextures
    mov     ebx, [rsp]
    mov     edi, GL_TEXTURE_2D
    mov     esi, ebx
    call    glBindTexture
    mov     edi, GL_TEXTURE_2D
    mov     esi, 1
    mov     edx, r14d
    mov     ecx, r12d
    mov     r8d, r13d
    call    [rel g_gl + GL_glTexStorage2D]
    mov     edi, GL_TEXTURE_2D
    mov     esi, GL_TEXTURE_MIN_FILTER
    mov     edx, r15d
    call    glTexParameteri
    mov     edi, GL_TEXTURE_2D
    mov     esi, GL_TEXTURE_MAG_FILTER
    mov     edx, r15d
    call    glTexParameteri
    mov     edi, GL_TEXTURE_2D
    mov     esi, GL_TEXTURE_WRAP_S
    mov     edx, GL_CLAMP_TO_EDGE
    call    glTexParameteri
    mov     edi, GL_TEXTURE_2D
    mov     esi, GL_TEXTURE_WRAP_T
    mov     edx, GL_CLAMP_TO_EDGE
    call    glTexParameteri
    mov     eax, ebx
    add     rsp, 16
    pop     r15
    pop     r14
    pop     r13
    pop     r12
    pop     rbx
    ret

; void init_renderer(int w = edi, int h = esi, int create_out_fbo = edx)
init_renderer:
    push    rbx
    push    r12
    push    r13
    push    r14
    push    r15
    sub     rsp, 16                 ; 8 + 40 + 16 = 64 (16-byte aligned)

    mov     [rel r_w], edi
    mov     [rel r_h], esi
    mov     eax, edi
    shr     eax, 1
    cmp     eax, 1
    adc     eax, 0
    mov     [rel r_cw], eax
    mov     eax, esi
    shr     eax, 1
    cmp     eax, 1
    adc     eax, 0
    mov     [rel r_ch], eax
    mov     r12d, edx               ; create_out_fbo
    mov     dword [rel r_fbo_out], 0

    mov     edi, 1
    lea     rsi, [rel r_vao]
    call    [rel g_gl + GL_glGenVertexArrays]
    mov     edi, [rel r_vao]
    call    [rel g_gl + GL_glBindVertexArray]

    ; Compile & dispatch 3D noise compute shader
    mov     edi, GL_COMPUTE_SHADER
    lea     rsi, [rel SHADER_NOISE_COMP]
    call    compile_shader
    mov     edi, eax
    xor     esi, esi
    call    link_program2
    mov     r13d, eax               ; prog_cs

    ; Base 128^3 3D texture
    mov     edi, 1
    lea     rsi, [rel r_tex_base3d]
    call    glGenTextures
    mov     edi, GL_TEXTURE_3D
    mov     esi, [rel r_tex_base3d]
    call    glBindTexture
    mov     edi, GL_TEXTURE_3D
    mov     esi, 1
    mov     edx, GL_RGBA8
    mov     ecx, 128
    mov     r8d, 128
    mov     r9d, 128
    call    [rel g_gl + GL_glTexStorage3D]
    call    setup_tex3d_params

    ; Detail 64^3 3D texture
    mov     edi, 1
    lea     rsi, [rel r_tex_detail3d]
    call    glGenTextures
    mov     edi, GL_TEXTURE_3D
    mov     esi, [rel r_tex_detail3d]
    call    glBindTexture
    mov     edi, GL_TEXTURE_3D
    mov     esi, 1
    mov     edx, GL_RGBA8
    mov     ecx, 64
    mov     r8d, 64
    mov     r9d, 64
    call    [rel g_gl + GL_glTexStorage3D]
    call    setup_tex3d_params

    mov     edi, r13d
    call    [rel g_gl + GL_glUseProgram]
    mov     edi, r13d
    lea     rsi, [rel str_u_mode]
    call    [rel g_gl + GL_glGetUniformLocation]
    mov     r14d, eax               ; u_mode

    ; glBindImageTexture(0, tex_base3d, 0, GL_TRUE, 0, GL_WRITE_ONLY, GL_RGBA8)
    xor     edi, edi
    mov     esi, [rel r_tex_base3d]
    xor     edx, edx
    mov     ecx, 1
    xor     r8d, r8d
    mov     r9d, GL_WRITE_ONLY
    sub     rsp, 16
    mov     dword [rsp], GL_RGBA8
    call    [rel g_gl + GL_glBindImageTexture]
    add     rsp, 16

    ; glBindImageTexture(1, tex_detail3d, 0, GL_TRUE, 0, GL_WRITE_ONLY, GL_RGBA8)
    mov     edi, 1
    mov     esi, [rel r_tex_detail3d]
    xor     edx, edx
    mov     ecx, 1
    xor     r8d, r8d
    mov     r9d, GL_WRITE_ONLY
    sub     rsp, 16
    mov     dword [rsp], GL_RGBA8
    call    [rel g_gl + GL_glBindImageTexture]
    add     rsp, 16

    mov     edi, r14d
    xor     esi, esi
    call    [rel g_gl + GL_glUniform1i]
    mov     edi, 16
    mov     esi, 16
    mov     edx, 16
    call    [rel g_gl + GL_glDispatchCompute]

    mov     edi, r14d
    mov     esi, 1
    call    [rel g_gl + GL_glUniform1i]
    mov     edi, 8
    mov     esi, 8
    mov     edx, 8
    call    [rel g_gl + GL_glDispatchCompute]

    mov     edi, GL_SHADER_IMAGE_ACCESS_BARRIER_BIT | GL_TEXTURE_FETCH_BARRIER_BIT
    call    [rel g_gl + GL_glMemoryBarrier]

    ; prog_cloud (half-res volumetric cloud pass)
    ; Periodic, three-layer displacement field. Texture and image unit 2.
    mov edi,GL_COMPUTE_SHADER
    lea rsi,[rel SHADER_SEA]
    call compile_shader
    mov edi,eax
    xor esi,esi
    call link_program2
    mov [rel r_sea],eax
    mov edi,1
    lea rsi,[rel r_surface]
    call glGenTextures
    mov edi,GL_TEXTURE0+2
    call [rel g_gl + GL_glActiveTexture]
    mov edi,GL_TEXTURE_2D_ARRAY
    mov esi,[rel r_surface]
    call glBindTexture
    mov edi,GL_TEXTURE_2D_ARRAY
    mov esi,1
    mov edx,GL_RGBA16F
    mov ecx,256
    mov r8d,256
    mov r9d,12
    call [rel g_gl + GL_glTexStorage3D]
    mov edi,GL_TEXTURE_2D_ARRAY
    mov esi,GL_TEXTURE_MIN_FILTER
    mov edx,GL_LINEAR
    call glTexParameteri
    mov edi,2
    mov esi,[rel r_surface]
    xor edx,edx
    mov ecx,1
    xor r8d,r8d
    mov r9d,GL_READ_WRITE
    sub rsp,16
    mov dword [rsp],GL_RGBA16F
    call [rel g_gl + GL_glBindImageTexture]
    add rsp,16
    mov edi,GL_TEXTURE0
    call [rel g_gl + GL_glActiveTexture]
    mov     edi, GL_VERTEX_SHADER
    lea     rsi, [rel SHADER_QUAD_VERT]
    call    compile_shader
    mov     ebx, eax
    mov     edi, GL_FRAGMENT_SHADER
    lea     rsi, [rel SHADER_CLOUDS_FRAG]
    call    compile_shader
    mov     edi, ebx
    mov     esi, eax
    call    link_program2
    mov     [rel r_prog_cloud], eax
    mov     r15d, eax

    ; prog_main (full-res ocean/sky/stars/lightning/composite)
    mov     edi, GL_VERTEX_SHADER
    lea     rsi, [rel SHADER_QUAD_VERT]
    call    compile_shader
    mov     r13d, eax
    mov     edi, GL_FRAGMENT_SHADER
    lea     rsi, [rel SHADER_MAIN_FRAG]
    call    compile_shader
    mov     edi, r13d
    mov     esi, eax
    call    link_program2
    mov     [rel r_prog_main], eax
    mov     r13d, eax

    ; prog_post
    mov     edi, GL_VERTEX_SHADER
    lea     rsi, [rel SHADER_QUAD_VERT]
    call    compile_shader
    mov     r14d, eax
    mov     edi, GL_FRAGMENT_SHADER
    lea     rsi, [rel SHADER_POST_FRAG]
    call    compile_shader
    mov     edi, r14d
    mov     esi, eax
    call    link_program2
    mov     [rel r_prog_post], eax
    mov     r14d, eax

    ; Uniform locations for prog_cloud
    mov     edi, r15d
    lea     rsi, [rel str_u_res]
    call    [rel g_gl + GL_glGetUniformLocation]
    mov     [rel r_u_res_cloud], eax
    mov     edi, r15d
    lea     rsi, [rel str_u_time]
    call    [rel g_gl + GL_glGetUniformLocation]
    mov     [rel r_u_time_cloud], eax
    mov     edi, r15d
    lea     rsi, [rel str_u_baseNoise]
    call    [rel g_gl + GL_glGetUniformLocation]
    mov     [rel r_u_base_cloud], eax
    mov     edi, r15d
    lea     rsi, [rel str_u_detailNoise]
    call    [rel g_gl + GL_glGetUniformLocation]
    mov     [rel r_u_det_cloud], eax

    ; Uniform locations for prog_main
    mov     edi, r13d
    lea     rsi, [rel str_u_res]
    call    [rel g_gl + GL_glGetUniformLocation]
    mov     [rel r_u_res_main], eax
    mov     edi, r13d
    lea     rsi, [rel str_u_time]
    call    [rel g_gl + GL_glGetUniformLocation]
    mov     [rel r_u_time_main], eax
    mov     edi, r13d
    lea     rsi, [rel str_u_cloud]
    call    [rel g_gl + GL_glGetUniformLocation]
    mov     [rel r_u_cld_main], eax
    mov     edi, r13d
    lea     rsi, [rel str_u_cloudDepth]
    call    [rel g_gl + GL_glGetUniformLocation]
    mov     [rel r_u_cdp_main], eax

    ; Uniform locations for prog_post
    mov     edi, r14d
    lea     rsi, [rel str_u_scene]
    call    [rel g_gl + GL_glGetUniformLocation]
    mov     [rel r_u_scn_post], eax
    mov     edi, r14d
    lea     rsi, [rel str_u_res]
    call    [rel g_gl + GL_glGetUniformLocation]
    mov     [rel r_u_res_post], eax
    mov     edi, r14d
    lea     rsi, [rel str_u_time]
    call    [rel g_gl + GL_glGetUniformLocation]
    mov     [rel r_u_time_post], eax
    mov     edi, r14d
    lea     rsi, [rel str_u_flip]
    call    [rel g_gl + GL_glGetUniformLocation]
    mov     [rel r_u_flip_post], eax

    ; Half-res volumetric cloud MRT FBO (RGBA16F color + premultiplied depth)
    mov     edi, [rel r_cw]
    mov     esi, [rel r_ch]
    mov     edx, GL_RGBA16F
    mov     ecx, GL_LINEAR
    call    create_tex2d
    mov     [rel r_tex_cloud], eax

    mov     edi, [rel r_cw]
    mov     esi, [rel r_ch]
    mov     edx, GL_RGBA16F
    mov     ecx, GL_LINEAR
    call    create_tex2d
    mov     [rel r_tex_cdepth], eax

    mov     edi, 1
    lea     rsi, [rel r_fbo_cloud]
    call    [rel g_gl + GL_glGenFramebuffers]
    mov     edi, GL_FRAMEBUFFER
    mov     esi, [rel r_fbo_cloud]
    call    [rel g_gl + GL_glBindFramebuffer]
    mov     edi, GL_FRAMEBUFFER
    mov     esi, GL_COLOR_ATTACHMENT0
    mov     edx, GL_TEXTURE_2D
    mov     ecx, [rel r_tex_cloud]
    xor     r8d, r8d
    call    [rel g_gl + GL_glFramebufferTexture2D]
    mov     edi, GL_FRAMEBUFFER
    mov     esi, GL_COLOR_ATTACHMENT1
    mov     edx, GL_TEXTURE_2D
    mov     ecx, [rel r_tex_cdepth]
    xor     r8d, r8d
    call    [rel g_gl + GL_glFramebufferTexture2D]
    mov     edi, 2
    lea     rsi, [rel draw_bufs_2]
    call    [rel g_gl + GL_glDrawBuffers]

    ; HDR scene FBO (RGBA16F full-res)
    mov     edi, [rel r_w]
    mov     esi, [rel r_h]
    mov     edx, GL_RGBA16F
    mov     ecx, GL_LINEAR
    call    create_tex2d
    mov     [rel r_tex_scene], eax

    mov     edi, 1
    lea     rsi, [rel r_fbo_scene]
    call    [rel g_gl + GL_glGenFramebuffers]
    mov     edi, GL_FRAMEBUFFER
    mov     esi, [rel r_fbo_scene]
    call    [rel g_gl + GL_glBindFramebuffer]
    mov     edi, GL_FRAMEBUFFER
    mov     esi, GL_COLOR_ATTACHMENT0
    mov     edx, GL_TEXTURE_2D
    mov     ecx, [rel r_tex_scene]
    xor     r8d, r8d
    call    [rel g_gl + GL_glFramebufferTexture2D]

    test    r12d, r12d
    jz      .no_out_fbo

    ; RGBA8 output FBO for headless glReadPixels
    mov     edi, [rel r_w]
    mov     esi, [rel r_h]
    mov     edx, GL_RGBA8
    mov     ecx, GL_NEAREST
    call    create_tex2d
    mov     [rel r_tex_out], eax

    mov     edi, 1
    lea     rsi, [rel r_fbo_out]
    call    [rel g_gl + GL_glGenFramebuffers]
    mov     edi, GL_FRAMEBUFFER
    mov     esi, [rel r_fbo_out]
    call    [rel g_gl + GL_glBindFramebuffer]
    mov     edi, GL_FRAMEBUFFER
    mov     esi, GL_COLOR_ATTACHMENT0
    mov     edx, GL_TEXTURE_2D
    mov     ecx, [rel r_tex_out]
    xor     r8d, r8d
    call    [rel g_gl + GL_glFramebufferTexture2D]

.no_out_fbo:
    mov     edi, GL_FRAMEBUFFER
    xor     esi, esi
    call    [rel g_gl + GL_glBindFramebuffer]

    add     rsp, 16
    pop     r15
    pop     r14
    pop     r13
    pop     r12
    pop     rbx
    ret

; void render_frame(float t = xmm0, int flip = edi)
render_frame:
    push    rbx
    push    r12
    sub     rsp, 24                 ; 8 + 16 + 24 = 48 (16-byte aligned)
    movss   [rsp], xmm0             ; save t
    mov     r12d, edi               ; save flip

    ; Pass 1: Half-res volumetric clouds & rain
    ; Finish sampler reads before writing the next frame into the same array.
    mov edi,GL_SHADER_IMAGE_ACCESS_BARRIER_BIT
    call [rel g_gl + GL_glMemoryBarrier]
    mov edi,[rel r_sea]
    call [rel g_gl + GL_glUseProgram]
    xor edi,edi
    movss xmm0,[rsp]
    call [rel g_gl + GL_glUniform1f]
    xor ebx,ebx
.sea_pass:
    mov edi,1
    mov esi,ebx
    call [rel g_gl + GL_glUniform1i]
    mov edi,256
    mov esi,11
    cmp ebx,2
    jne .dispatch
    mov esi,1
.dispatch:
    mov edx,1
    call [rel g_gl + GL_glDispatchCompute]
    mov edi,GL_SHADER_IMAGE_ACCESS_BARRIER_BIT | GL_TEXTURE_FETCH_BARRIER_BIT
    call [rel g_gl + GL_glMemoryBarrier]
    inc ebx
    cmp ebx,3
    jl .sea_pass
    xor     edi, edi
    xor     esi, esi
    mov     edx, [rel r_cw]
    mov     ecx, [rel r_ch]
    call    glViewport

    mov     edi, GL_FRAMEBUFFER
    mov     esi, [rel r_fbo_cloud]
    call    [rel g_gl + GL_glBindFramebuffer]
    mov     edi, [rel r_prog_cloud]
    call    [rel g_gl + GL_glUseProgram]

    mov     edi, [rel r_u_res_cloud]
    cvtsi2ss xmm0, dword [rel r_w]
    cvtsi2ss xmm1, dword [rel r_h]
    call    [rel g_gl + GL_glUniform2f]

    mov     edi, [rel r_u_time_cloud]
    movss   xmm0, [rsp]
    call    [rel g_gl + GL_glUniform1f]

    mov     edi, GL_TEXTURE0
    call    [rel g_gl + GL_glActiveTexture]
    mov     edi, GL_TEXTURE_3D
    mov     esi, [rel r_tex_base3d]
    call    glBindTexture
    mov     edi, [rel r_u_base_cloud]
    xor     esi, esi
    call    [rel g_gl + GL_glUniform1i]

    mov     edi, GL_TEXTURE1
    call    [rel g_gl + GL_glActiveTexture]
    mov     edi, GL_TEXTURE_3D
    mov     esi, [rel r_tex_detail3d]
    call    glBindTexture
    mov     edi, [rel r_u_det_cloud]
    mov     esi, 1
    call    [rel g_gl + GL_glUniform1i]

    mov     edi, GL_TRIANGLES
    xor     esi, esi
    mov     edx, 3
    call    glDrawArrays

    ; Pass 2: Full-res sky, stars, ocean, lightning & cloud composite
    xor     edi, edi
    xor     esi, esi
    mov     edx, [rel r_w]
    mov     ecx, [rel r_h]
    call    glViewport

    mov     edi, GL_FRAMEBUFFER
    mov     esi, [rel r_fbo_scene]
    call    [rel g_gl + GL_glBindFramebuffer]
    mov     edi, [rel r_prog_main]
    call    [rel g_gl + GL_glUseProgram]

    mov     edi, [rel r_u_res_main]
    cvtsi2ss xmm0, dword [rel r_w]
    cvtsi2ss xmm1, dword [rel r_h]
    call    [rel g_gl + GL_glUniform2f]

    mov     edi, [rel r_u_time_main]
    movss   xmm0, [rsp]
    call    [rel g_gl + GL_glUniform1f]

    mov     edi, GL_TEXTURE0
    call    [rel g_gl + GL_glActiveTexture]
    mov     edi, GL_TEXTURE_2D
    mov     esi, [rel r_tex_cloud]
    call    glBindTexture
    mov     edi, [rel r_u_cld_main]
    xor     esi, esi
    call    [rel g_gl + GL_glUniform1i]

    mov     edi, GL_TEXTURE1
    call    [rel g_gl + GL_glActiveTexture]
    mov     edi, GL_TEXTURE_2D
    mov     esi, [rel r_tex_cdepth]
    call    glBindTexture
    mov     edi, [rel r_u_cdp_main]
    mov     esi, 1
    call    [rel g_gl + GL_glUniform1i]

    mov     edi, GL_TRIANGLES
    xor     esi, esi
    mov     edx, 3
    call    glDrawArrays

    ; Pass 3: Bloom + ACES + SDF title + fade
    mov     edi, GL_FRAMEBUFFER
    mov     esi, [rel r_fbo_out]
    call    [rel g_gl + GL_glBindFramebuffer]
    mov     edi, [rel r_prog_post]
    call    [rel g_gl + GL_glUseProgram]

    mov     edi, GL_TEXTURE0
    call    [rel g_gl + GL_glActiveTexture]
    mov     edi, GL_TEXTURE_2D
    mov     esi, [rel r_tex_scene]
    call    glBindTexture
    mov     edi, [rel r_u_scn_post]
    xor     esi, esi
    call    [rel g_gl + GL_glUniform1i]

    mov     edi, [rel r_u_res_post]
    cvtsi2ss xmm0, dword [rel r_w]
    cvtsi2ss xmm1, dword [rel r_h]
    call    [rel g_gl + GL_glUniform2f]

    mov     edi, [rel r_u_time_post]
    movss   xmm0, [rsp]
    call    [rel g_gl + GL_glUniform1f]

    mov     edi, [rel r_u_flip_post]
    mov     esi, r12d
    call    [rel g_gl + GL_glUniform1i]

    mov     edi, GL_TRIANGLES
    xor     esi, esi
    mov     edx, 3
    call    glDrawArrays

    add     rsp, 24
    pop     r12
    pop     rbx
    ret

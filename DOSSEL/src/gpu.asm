; OpenGL 4.5 renderer for Demo 40: DOSSEL.
; Bakes 128^3 RGBA8 tiling noise (unit 0) and 64^3 R8 canopy density volume (unit 1) once at startup,
; then executes the 5-pass frame pipeline (scene -> droplets -> half-res mist -> composite+mip -> finish).

extern glViewport
extern glDrawArrays
extern glEnable
extern glDisable
extern glBlendFunc
extern glReadPixels
extern glPixelStorei
extern write

%define GL_TRIANGLES                0x0004
%define GL_ONE                      1
%define GL_ONE_MINUS_SRC_ALPHA      0x0303
%define GL_BLEND                    0x0BE2
%define GL_TEXTURE_2D               0x0DE1
%define GL_LINEAR                   0x2601
%define GL_LINEAR_MIPMAP_LINEAR     0x2703
%define GL_TEXTURE_MAG_FILTER       0x2800
%define GL_TEXTURE_MIN_FILTER       0x2801
%define GL_TEXTURE_WRAP_S           0x2802
%define GL_TEXTURE_WRAP_T           0x2803
%define GL_RGBA8                    0x8058
%define GL_TEXTURE_3D               0x806F
%define GL_TEXTURE_WRAP_R           0x8072
%define GL_CLAMP_TO_EDGE            0x812F
%define GL_R8                       0x8229
%define GL_RG16F                    0x822F
%define GL_RGBA16F                  0x881A
%define GL_FRAGMENT_SHADER          0x8B30
%define GL_VERTEX_SHADER            0x8B31
%define GL_COMPILE_STATUS           0x8B81
%define GL_LINK_STATUS              0x8B82
%define GL_COLOR_ATTACHMENT0        0x8CE0
%define GL_FRAMEBUFFER              0x8D40

%define NOISE_SIZE                  128
%define NOISE_LEVELS                6
%define CANOPY_SIZE                 64
%define CANOPY_LEVELS               7
%define PARTICLES                   65536

%macro procs 1-*
    %assign %%i 0
    %rep %0
        %xdefine GL_%1 (g_gl + %%i * 8)
        %assign %%i %%i + 1
        %rotate 1
    %endrep
    %assign GL_COUNT %%i
    section .rodata
    gl_names:
    %rep %0
        %defstr %%s %1
        db "gl", %%s, 0
        %rotate 1
    %endrep
%endmacro
%macro gl 1
    call    [rel GL_%1]
%endmacro

procs CreateShader, ShaderSource, CompileShader, GetShaderiv, GetShaderInfoLog, \
      CreateProgram, AttachShader, LinkProgram, GetProgramiv, GetProgramInfoLog, \
      UseProgram, Uniform4f, GenVertexArrays, BindVertexArray, BindFramebuffer, \
      CreateTextures, TextureStorage2D, TextureStorage3D, TextureParameteri, \
      BindTextureUnit, GenerateTextureMipmap, CreateFramebuffers, \
      NamedFramebufferTexture, NamedFramebufferTextureLayer, NamedFramebufferDrawBuffers

section .rodata
    align 8
    program_table:
        dq SHADER_QUAD,       SHADER_NOISE      ; 0: 128^3 RGBA8 noise bake
        dq SHADER_QUAD,       SHADER_CANOPY     ; 1: 64^3  R8 canopy volume bake
        dq SHADER_QUAD,       SHADER_SCENE      ; 2: full-res DDA canopy + Morpho + floor
        dq SHADER_DROPLETS_V, SHADER_DROPLETS   ; 3: 65,536 raindrops & sunbeam bokeh
        dq SHADER_QUAD,       SHADER_MIST       ; 4: half-res volumetric god rays
        dq SHADER_QUAD,       SHADER_COMPOSITE  ; 5: bilateral upsample + puddle ripples
        dq SHADER_QUAD,       SHADER_FINISH     ; 6: bloom + AgX + DOSSEL title + dither
        dq SHADER_QUAD,       SHADER_RELIEF    ; 7: log-depth coastal relief
        dq SHADER_QUAD,       SHADER_SHOOTS    ; 8: branch adjacency
    %define PROGRAMS 9

    ; 2D render-target textures bound to units 2..8: format, sizeKind (0=full, 1=half), levels
    texture_table:
        dd GL_RGBA16F, 0, 1         ; unit 2: t_scene
        dd GL_RG16F,   0, 1         ; unit 3: t_dist
        dd GL_RGBA16F, 1, 1         ; unit 4: t_mist
        dd GL_RG16F,   1, 1         ; unit 5: t_mdist
        dd GL_RGBA16F, 0, 8         ; unit 6: t_comp (mipmapped for bloom)
        dd GL_RGBA8,   0, 1         ; unit 7: headless read-back target
        dd GL_RGBA8,   2, 1         ; unit 8: t_relief
    %define TEX2D_COUNT 7

    ; Framebuffers 1..5: color attachment texture units (0 = none)
    target_table:
        db 2, 3                     ; FBO 1: t_scene + t_dist
        db 2, 0                     ; FBO 2: t_scene (blended droplets)
        db 4, 5                     ; FBO 3: t_mist + t_mdist
        db 6, 0                     ; FBO 4: t_comp
        db 7, 0                     ; FBO 5: readback (overwritten with 0 in live window mode)
    %define TARGETS 5

    ; Frame passes: programIdx, fboIdx, sizeKind (0=full, 1=half), mipUnitAfter
    edits: db 9,16,25,34,41,52,0
    align 4
    blend_window: dd 0.375
    pass_table:
        db 2, 1, 0, 0               ; Pass 1: scene
        db 3, 2, 0, 0               ; Pass 2: droplets
        db 4, 3, 1, 0               ; Pass 3: mist & god rays
        db 5, 4, 0, 6               ; Pass 4: composite + mipmap t_comp (unit 6)
        db 6, 5, 0, 0               ; Pass 5: finish
    %define PASSES 5

    align 4
    draw_buffers: dd GL_COLOR_ATTACHMENT0, GL_COLOR_ATTACHMENT0 + 1

section .bss
    alignb 8
    g_gl:       resq GL_COUNT
    r_tex:      resd 10             ; units 0..9
    r_fbo:      resd TARGETS + 1    ; FBO 0 = scratch 3D slice bake, FBOs 1..5 = frame targets
    r_prog:     resd PROGRAMS
    r_vao:      resd 1
    r_size:     resd 6              ; full, half, relief atlas dimensions

section .text

; int load_gl_procs(void *(*loader)(const char *) = rdi) -> eax (1=ok, 0=fail)
load_gl_procs:
    push    rbx
    push    r12
    push    r13
    mov     r12, rdi
    lea     r13, [rel gl_names]
    xor     ebx, ebx
.loop:
    mov     rdi, r13
    call    r12
    lea     rcx, [rel g_gl]
    mov     [rcx + rbx*8], rax
    test    rax, rax
    jz      .ret
.skip:
    inc     r13
    cmp     byte [r13 - 1], 0
    jne     .skip
    inc     ebx
    cmp     ebx, GL_COUNT
    jb      .loop
    mov     eax, 1
.ret:
    pop     r13
    pop     r12
    pop     rbx
    ret

shader_error:
    and     rsp, -16
    xor     edx, edx
.len:
    inc     edx
    cmp     byte [rsi + rdx], 0
    jne     .len
    mov     edi, 2
    call    write
    mov     edi, 1
    call    exit

compile_shader:
    push    rbx
    sub     rsp, 1040
    mov     [rsp], rsi
    gl      CreateShader
    mov     ebx, eax
    mov     edi, eax
    mov     esi, 1
    mov     rdx, rsp
    xor     ecx, ecx
    gl      ShaderSource
    mov     edi, ebx
    gl      CompileShader
    mov     edi, ebx
    mov     esi, GL_COMPILE_STATUS
    lea     rdx, [rsp + 8]
    gl      GetShaderiv
    cmp     dword [rsp + 8], 0
    jne     .ok
    mov     edi, ebx
    mov     esi, 1024
    xor     edx, edx
    lea     rcx, [rsp + 16]
    gl      GetShaderInfoLog
    lea     rsi, [rsp + 16]
    jmp     shader_error
.ok:
    mov     eax, ebx
    add     rsp, 1040
    pop     rbx
    ret

size_of:
    lea     rcx, [rel r_size]
    mov     eax, [rcx + rdi*8]
    mov     edx, [rcx + rdi*8 + 4]
    ret

%macro tex_param 3
    mov     edi, %1
    mov     esi, %2
    mov     edx, %3
    gl      TextureParameteri
%endmacro

; void bake_3d_slices(int unit = edi, int prog_idx = esi, int size = edx, int levels = ecx, int format = r8d)
bake_3d_slices:
    push    rbp
    push    rbx
    push    r12
    push    r13
    push    r14
    sub     rsp, 16                 ; 8 + 40 + 16 = 64 (16-byte aligned)

    mov     r12d, edi               ; unit
    mov     r13d, esi               ; prog_idx
    mov     r14d, edx               ; size
    mov     ebp, ecx                ; levels
    mov     [rsp], r8d              ; format

    lea     rcx, [rel r_tex]
    lea     rdx, [rcx + r12*4]
    mov     edi, GL_TEXTURE_3D
    mov     esi, 1
    gl      CreateTextures

    lea     rcx, [rel r_tex]
    mov     ebx, [rcx + r12*4]      ; tex handle
    mov     edi, ebx
    mov     esi, ebp
    mov     edx, [rsp]
    mov     ecx, r14d
    mov     r8d, r14d
    mov     r9d, r14d
    gl      TextureStorage3D

    tex_param ebx, GL_TEXTURE_MIN_FILTER, GL_LINEAR_MIPMAP_LINEAR
    tex_param ebx, GL_TEXTURE_MAG_FILTER, GL_LINEAR
    test    r12d, r12d
    jz      .wrap_ok                ; unit 0 (t_noise) keeps default GL_REPEAT!
    tex_param ebx, GL_TEXTURE_WRAP_S, GL_CLAMP_TO_EDGE
    tex_param ebx, GL_TEXTURE_WRAP_T, GL_CLAMP_TO_EDGE
    tex_param ebx, GL_TEXTURE_WRAP_R, GL_CLAMP_TO_EDGE
.wrap_ok:

    mov     edi, GL_FRAMEBUFFER
    mov     esi, [rel r_fbo]
    gl      BindFramebuffer
    xor     edi, edi
    xor     esi, esi
    mov     edx, r14d
    mov     ecx, r14d
    call    glViewport

    lea     rcx, [rel r_prog]
    mov     edi, [rcx + r13*4]
    gl      UseProgram

    xor     ebp, ebp                ; z = 0
.slice_loop:
    mov     edi, [rel r_fbo]
    mov     esi, GL_COLOR_ATTACHMENT0
    mov     edx, ebx
    xor     ecx, ecx
    mov     r8d, ebp
    gl      NamedFramebufferTextureLayer

    xorps   xmm0, xmm0
    xorps   xmm1, xmm1
    xorps   xmm2, xmm2
    cvtsi2ss xmm2, ebp
    xorps   xmm3, xmm3
    xor     edi, edi
    gl      Uniform4f

    mov     edi, GL_TRIANGLES
    xor     esi, esi
    mov     edx, 3
    call    glDrawArrays

    inc     ebp
    cmp     ebp, r14d
    jb      .slice_loop

    mov     edi, ebx
    gl      GenerateTextureMipmap
    mov     edi, r12d
    mov     esi, ebx
    gl      BindTextureUnit

    add     rsp, 16
    pop     r14
    pop     r13
    pop     r12
    pop     rbx
    pop     rbp
    ret

; void init_renderer(int w = edi, int h = esi, int create_out_fbo = edx)
init_renderer:
    push    rbp
    push    rbx
    push    r12
    push    r13
    push    r14
    push    r15
    sub     rsp, 1048
    mov     r15d, edx
    lea     rcx, [rel r_size]
    mov     [rcx], edi
    mov     [rcx + 4], esi
    shr     edi, 1
    shr     esi, 1
    mov     [rcx + 8], edi
    mov     [rcx + 12], esi
    mov     dword [rcx + 16], 3072
    mov     dword [rcx + 20], 4096

    mov     edi, 1
    lea     rsi, [rel r_vao]
    gl      GenVertexArrays
    mov     edi, [rel r_vao]
    gl      BindVertexArray

    ; Compile & link programs 0..8
    xor     ebx, ebx
.program:
    gl      CreateProgram
    mov     r12d, eax
    lea     rcx, [rel r_prog]
    mov     [rcx + rbx*4], eax
    xor     ebp, ebp
.stage:
    mov     ecx, ebx
    add     ecx, ecx
    add     ecx, ebp
    lea     rsi, [rel program_table]
    mov     rsi, [rsi + rcx*8]
    mov     edi, GL_VERTEX_SHADER
    sub     edi, ebp
    call    compile_shader
    mov     edi, r12d
    mov     esi, eax
    gl      AttachShader
    inc     ebp
    cmp     ebp, 2
    jb      .stage
    mov     edi, r12d
    gl      LinkProgram
    mov     edi, r12d
    mov     esi, GL_LINK_STATUS
    mov     rdx, rsp
    gl      GetProgramiv
    cmp     dword [rsp], 0
    jne     .linked
    mov     edi, r12d
    mov     esi, 1024
    xor     edx, edx
    lea     rcx, [rsp + 16]
    gl      GetProgramInfoLog
    lea     rsi, [rsp + 16]
    jmp     shader_error
.linked:
    inc     ebx
    cmp     ebx, PROGRAMS
    jb      .program

    ; Allocate 2D textures on units 2..8
    lea     r13, [rel texture_table]
    lea     r14, [rel r_tex]
    mov     ebx, 2
.texture:
    mov     edi, GL_TEXTURE_2D
    mov     esi, 1
    lea     rdx, [r14 + rbx*4]
    gl      CreateTextures
    mov     r12d, [r14 + rbx*4]
    mov     edi, [r13 + 4]
    call    size_of
    mov     ecx, eax
    mov     r8d, edx
    mov     edi, r12d
    mov     esi, [r13 + 8]
    mov     edx, [r13]
    gl      TextureStorage2D
    tex_param r12d, GL_TEXTURE_WRAP_S, GL_CLAMP_TO_EDGE
    tex_param r12d, GL_TEXTURE_WRAP_T, GL_CLAMP_TO_EDGE
    tex_param r12d, GL_TEXTURE_MAG_FILTER, GL_LINEAR
    mov     ebp, GL_LINEAR
    cmp     dword [r13 + 8], 1
    je      .flat
    mov     ebp, GL_LINEAR_MIPMAP_LINEAR
.flat:
    tex_param r12d, GL_TEXTURE_MIN_FILTER, ebp
    mov     edi, ebx
    mov     esi, r12d
    gl      BindTextureUnit
    add     r13, 12
    inc     ebx
    cmp     ebx, 2 + TEX2D_COUNT
    jb      .texture

    ; Create FBO 0 (3D slice baker) and FBOs 1..5
    lea     r13, [rel target_table]
    lea     r14, [rel r_fbo]
    mov     edi, TARGETS + 1
    mov     rsi, r14
    gl      CreateFramebuffers
    mov     ebx, 1
.target:
    xor     ebp, ebp
.attachment:
    movzx   eax, byte [r13]
    inc     r13
    test    eax, eax
    jz      .no_attachment
    lea     rcx, [rel r_tex]
    mov     edx, [rcx + rax*4]
    mov     edi, [r14 + rbx*4]
    lea     esi, [rbp + GL_COLOR_ATTACHMENT0]
    xor     ecx, ecx
    gl      NamedFramebufferTexture
.no_attachment:
    inc     ebp
    cmp     ebp, 2
    jb      .attachment
    mov     edi, [r14 + rbx*4]
    mov     esi, 1
    cmp     byte [r13 - 1], 1
    sbb     esi, -1
    lea     rdx, [rel draw_buffers]
    gl      NamedFramebufferDrawBuffers
    inc     ebx
    cmp     ebx, TARGETS
    jbe     .target

    ; Bake 0: 128^3 RGBA8 tiling Worley/value noise -> unit 0
    xor     edi, edi
    xor     esi, esi
    mov     edx, NOISE_SIZE
    mov     ecx, NOISE_LEVELS
    mov     r8d, GL_RGBA8
    call    bake_3d_slices

    ; Bake 1: 64^3 R8 canopy density volume (samples unit 0!) -> unit 1
    mov     edi, 1
    mov     esi, 1
    mov     edx, CANOPY_SIZE
    mov     ecx, CANOPY_LEVELS
    mov     r8d, GL_R8
    call    bake_3d_slices

    ; One byte per cell stores links through its six faces.
    mov     edi, 9
    mov     esi, 8
    mov     edx, 128
    mov     ecx, 1
    mov     r8d, GL_R8
    call    bake_3d_slices

    ; Reuse the bound slice FBO for the static coastal atlas.
    mov     edi, [rel r_fbo]
    mov     esi, GL_COLOR_ATTACHMENT0
    mov     edx, [rel r_tex + 8*4]
    xor     ecx, ecx
    gl      NamedFramebufferTexture
    mov     edi, [rel r_prog + 7*4]
    gl      UseProgram
    xor     edi, edi
    xor     esi, esi
    mov     edx, [rel r_size + 16]
    mov     ecx, [rel r_size + 20]
    call    glViewport
    mov     edi, GL_TRIANGLES
    xor     esi, esi
    mov     edx, 3
    call    glDrawArrays

    test    r15d, r15d
    jnz     .headless
    mov     [rel r_fbo + TARGETS*4], r15d
.headless:
    mov     edi, GL_ONE
    mov     esi, GL_ONE_MINUS_SRC_ALPHA
    call    glBlendFunc
    add     rsp, 1048
    pop     r15
    pop     r14
    pop     r13
    pop     r12
    pop     rbx
    pop     rbp
    ret

; void render_frame(float t = xmm0, int flip = edi)
render_frame:
    push    rbx
    push    r12
    push    r13
    sub     rsp, 16
    movss   [rsp], xmm0
    mov     [rsp + 4], edi
    ; U.w packs 4*edit second, incoming layer bit, and vertical flip.
    ; Render both views at the current clock so random seeks need no history.
    lea     rcx, [rel edits]
.edit:
    movzx   eax, byte [rcx]
    test    eax, eax
    jz      .layer
    inc     rcx
    cvtsi2ss xmm1, eax
    subss   xmm1, xmm0
    movd    edx, xmm1
    and     edx, 0x7fffffff
    cmp     edx, [rel blend_window]
    jae     .edit
    lea     eax, [rdi + rax*4]
    mov     [rsp + 4], eax
.layer:
    lea     r12, [rel pass_table]
    mov     r13d, PASSES
.pass:
    movzx   eax, byte [r12 + 1]
    lea     rcx, [rel r_fbo]
    mov     esi, [rcx + rax*4]
    mov     edi, GL_FRAMEBUFFER
    gl      BindFramebuffer
    movzx   edi, byte [r12 + 2]
    call    size_of
    mov     ecx, edx
    mov     edx, eax
    xor     edi, edi
    xor     esi, esi
    call    glViewport
    movzx   ebx, byte [r12]
    lea     rcx, [rel r_prog]
    mov     edi, [rcx + rbx*4]
    gl      UseProgram
    xor     edi, edi
    cvtsi2ss xmm0, dword [rel r_size]
    cvtsi2ss xmm1, dword [rel r_size + 4]
    movss   xmm2, [rsp]
    cvtsi2ss xmm3, dword [rsp + 4]
    gl      Uniform4f
    cmp     ebx, 3
    jne     .quad
    mov     edi, GL_BLEND
    call    glEnable
    mov     edx, PARTICLES * 6
    jmp     .draw
.quad:
    mov     edi, GL_BLEND
    cmp     ebx, 6
    jne     .opaque
    test    byte [rsp + 4], 2
    jz      .opaque
    call    glEnable
    jmp     .tri
.opaque:
    call    glDisable
.tri:
    mov     edx, 3
.draw:
    mov     edi, GL_TRIANGLES
    xor     esi, esi
    call    glDrawArrays
    movzx   eax, byte [r12 + 3]
    test    eax, eax
    jz      .next
    lea     rcx, [rel r_tex]
    mov     edi, [rcx + rax*4]
    gl      GenerateTextureMipmap
.next:
    add     r12, 4
    dec     r13d
    jnz     .pass
    cmp     dword [rsp + 4], 4
    jb      .done
    test    byte [rsp + 4], 2
    jnz     .done
    or      byte [rsp + 4], 2
    jmp     .layer
.done:
    add     rsp, 16
    pop     r13
    pop     r12
    pop     rbx
    ret

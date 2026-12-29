; OpenGL 4.5 table-driven renderer for #39 · FIRN.
; Texture n stays bound to unit n, and vec4 U (location 0) is the sole uniform.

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
%define GL_REPEAT                   0x2901
%define GL_RGBA8                    0x8058
%define GL_TEXTURE_3D               0x806F
%define GL_CLAMP_TO_EDGE            0x812F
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
%define CAUST_SIZE                  512
%define SKY_WIDTH                   1024
%define SKY_HEIGHT                  512
%define TERRAIN_SIZE                2048
%define PARTICLES                   48000

; Loaded entry points. gl(Name) is the slot of glName.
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
    ; vertex shader, fragment shader
    program_table:
        dq SHADER_QUAD,    SHADER_NOISE
        dq SHADER_QUAD,    SHADER_SKY
        dq SHADER_QUAD,    SHADER_CAUSTICS
        dq SHADER_QUAD,    SHADER_SCENE
        dq SHADER_DROPS_V, SHADER_DROPS
        dq SHADER_QUAD,    SHADER_MIST
        dq SHADER_QUAD,    SHADER_COMPOSITE
        dq SHADER_QUAD,    SHADER_FINISH
        dq SHADER_QUAD,    SHADER_TERRAIN
    %define PROGRAMS 9

    ; Textures 1..9: format, size (0 caustics 512^2, 1 full, 2 half, 3 sky 1024x512), levels
    texture_table:
        dd GL_RGBA16F, 3, 9         ; 1 equirectangular sky & volumetric striated aurora
        dd GL_RGBA16F, 0, 9         ; 2 meltwater wave slope, drop rings & projected caustics
        dd GL_RGBA16F, 1, 1         ; 3 primary scene radiance
        dd GL_RG16F,   1, 1         ; 4 primary hit distance, water reflectivity
        dd GL_RGBA16F, 2, 1         ; 5 half-res volumetric mist & light shafts
        dd GL_RG16F,   2, 1         ; 6 mist distance
        dd GL_RGBA16F, 1, 8         ; 7 full composite + title, mipmapped for bloom
        dd GL_RGBA8,   1, 1         ; 8 headless read-back target
        dd GL_RGBA16F, 4, 1         ; 9 static firn and bed heights
    %define TEXTURES 9

    ; Framebuffers 1..7: colour textures 0 and 1
    target_table:
        db 1, 0,  2, 0,  3, 4,  3, 0,  5, 6,  7, 0,  8, 0
    %define TARGETS 7

    ; program, framebuffer, size, texture to mipmap afterwards
    pass_table:
        db 1, 1, 3, 1               ; sky & aurora dome -> mipmap unit 1
        db 2, 2, 0, 2               ; meltwater & caustics -> mipmap unit 2
        db 3, 3, 1, 0               ; glacier scene raymarch
        db 4, 4, 1, 0               ; spindrift, spray & falling drops
        db 5, 5, 2, 0               ; half-res volumetric mist & shafts
        db 6, 6, 1, 7               ; composite, reflections & FIRN title -> mipmap unit 7
        db 7, 7, 1, 0               ; bloom, AgX, grade & dither
    %define PASSES 7

    align 4
    draw_buffers: dd GL_COLOR_ATTACHMENT0, GL_COLOR_ATTACHMENT0 + 1

section .bss
    alignb 8
    g_gl:       resq GL_COUNT
    r_tex:      resd TEXTURES + 1
    r_fbo:      resd TARGETS + 1
    r_prog:     resd PROGRAMS
    r_vao:      resd 1
    r_size:     resd 10              ; width, height of caustics, full, half, sky and terrain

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
    jz      .ret                    ; eax = 0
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

; Print the log at rsi and leave.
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

; GLuint compile_shader(GLenum type = edi, const char *source = rsi) -> eax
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

; void size_of(int kind = edi) -> eax width, edx height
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

; void init_renderer(int w = edi, int h = esi, int create_out_fbo = edx)
init_renderer:
    push    rbp
    push    rbx
    push    r12
    push    r13
    push    r14
    push    r15
    sub     rsp, 1048               ; 8 + 48 + 1048 = 69 * 16
    mov     r15d, edx
    lea     rcx, [rel r_size]
    mov     dword [rcx], CAUST_SIZE
    mov     dword [rcx + 4], CAUST_SIZE
    mov     [rcx + 8], edi
    mov     [rcx + 12], esi
    shr     edi, 1
    shr     esi, 1
    mov     [rcx + 16], edi
    mov     [rcx + 20], esi
    mov     dword [rcx + 24], SKY_WIDTH
    mov     dword [rcx + 28], SKY_HEIGHT
    mov     dword [rcx + 32], TERRAIN_SIZE
    mov     dword [rcx + 36], TERRAIN_SIZE

    mov     edi, 1
    lea     rsi, [rel r_vao]
    gl      GenVertexArrays
    mov     edi, [rel r_vao]
    gl      BindVertexArray

    ; Programs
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
    sub     edi, ebp                ; GL_FRAGMENT_SHADER is one below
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

    ; Textures 1..9
    lea     r13, [rel texture_table]
    lea     r14, [rel r_tex]
    mov     ebx, 1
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
    mov     ebp, GL_CLAMP_TO_EDGE
    cmp     ebx, 1                  ; unit 1 (t_sky) wraps horizontally around 360 deg azimuth
    jne     .wrap_s_set
    mov     ebp, GL_REPEAT
.wrap_s_set:
    tex_param r12d, GL_TEXTURE_WRAP_S, ebp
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
    cmp     ebx, TEXTURES
    jbe     .texture

    ; Framebuffers 1..7. Live playback finishes in default window FBO 0 instead.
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
    sbb     esi, -1                 ; one buffer, or two with a second texture
    lea     rdx, [rel draw_buffers]
    gl      NamedFramebufferDrawBuffers
    inc     ebx
    cmp     ebx, TARGETS
    jbe     .target

    ; Bake the tiling 3D noise one slice at a time -> texture unit 0.
    lea     r14, [rel r_tex]
    mov     edi, GL_TEXTURE_3D
    mov     esi, 1
    mov     rdx, r14
    gl      CreateTextures
    mov     edi, [r14]
    mov     esi, NOISE_LEVELS
    mov     edx, GL_RGBA8
    mov     ecx, NOISE_SIZE
    mov     r8d, ecx
    mov     r9d, ecx
    gl      TextureStorage3D
    tex_param [r14], GL_TEXTURE_MIN_FILTER, GL_LINEAR_MIPMAP_LINEAR
    mov     edi, GL_FRAMEBUFFER
    mov     esi, [rel r_fbo]
    gl      BindFramebuffer
    xor     edi, edi
    xor     esi, esi
    mov     edx, NOISE_SIZE
    mov     ecx, edx
    call    glViewport
    mov     edi, [rel r_prog]
    gl      UseProgram
    xor     ebx, ebx
.slice:
    mov     edi, [rel r_fbo]
    mov     esi, GL_COLOR_ATTACHMENT0
    mov     edx, [r14]
    xor     ecx, ecx
    mov     r8d, ebx
    gl      NamedFramebufferTextureLayer
    cvtsi2ss xmm2, ebx
    xorps   xmm0, xmm0
    xorps   xmm1, xmm1
    xorps   xmm3, xmm3
    xor     edi, edi
    gl      Uniform4f
    mov     edi, GL_TRIANGLES
    xor     esi, esi
    mov     edx, 3
    call    glDrawArrays
    inc     ebx
    cmp     ebx, NOISE_SIZE
    jb      .slice
    mov     edi, [r14]
    gl      GenerateTextureMipmap
    xor     edi, edi
    mov     esi, [r14]
    gl      BindTextureUnit

    ; Reuse the startup FBO for the static height fields, once per context.
    mov     edi, [rel r_fbo]
    mov     esi, GL_COLOR_ATTACHMENT0
    mov     edx, [r14 + 9*4]
    xor     ecx, ecx
    gl      NamedFramebufferTexture
    xor     edi, edi
    xor     esi, esi
    mov     edx, TERRAIN_SIZE
    mov     ecx, edx
    call    glViewport
    mov     edi, [rel r_prog + 8*4]
    gl      UseProgram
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
    sub     rsp, 16                 ; 8 + 24 + 16 = 48
    movss   [rsp], xmm0
    mov     [rsp + 4], edi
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
    cvtsi2ss xmm0, dword [rel r_size + 8]
    cvtsi2ss xmm1, dword [rel r_size + 12]
    movss   xmm2, [rsp]
    cvtsi2ss xmm3, dword [rsp + 4]
    gl      Uniform4f
    cmp     ebx, 4
    jne     .quad
    mov     edi, GL_BLEND
    call    glEnable
    mov     edx, PARTICLES * 6
    jmp     .draw
.quad:
    mov     edi, GL_BLEND
    call    glDisable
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
    add     rsp, 16
    pop     r13
    pop     r12
    pop     rbx
    ret

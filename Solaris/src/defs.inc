; Solaris Linux x86-64 NASM constants & ABI definitions

%define SYS_WRITE       1
%define SYS_MMAP        9
%define SYS_MUNMAP      11
%define SYS_EXIT        60

%define PROT_READ       1
%define PROT_WRITE      2
%define MAP_PRIVATE     0x02
%define MAP_ANONYMOUS   0x20

%define SOLARIS_SR              48000
%define SOLARIS_DUR_SEC         72
%define SOLARIS_TOTAL_SAMPLES   3456000
%define TOTAL_FRAMES            4320

; OpenGL 4.5 constants
%define GL_TRIANGLES            0x0004
%define GL_VERTEX_SHADER        0x8B31
%define GL_FRAGMENT_SHADER      0x8B30
%define GL_COMPILE_STATUS       0x8B81
%define GL_LINK_STATUS          0x8B82
%define GL_TEXTURE_2D           0x0DE1
%define GL_RGBA                 0x1908
%define GL_RGBA8                0x8058
%define GL_RGBA16F              0x881A
%define GL_UNSIGNED_BYTE        0x1401
%define GL_HALF_FLOAT           0x140B
%define GL_TEXTURE_MIN_FILTER   0x2801
%define GL_TEXTURE_MAG_FILTER   0x2800
%define GL_TEXTURE_WRAP_S       0x2802
%define GL_TEXTURE_WRAP_T       0x2803
%define GL_LINEAR               0x2601
%define GL_CLAMP_TO_EDGE        0x812F
%define GL_FRAMEBUFFER          0x8D40
%define GL_COLOR_ATTACHMENT0    0x8CE0
%define GL_COLOR_ATTACHMENT1    0x8CE1
%define GL_TEXTURE0             0x84C0
%define GL_TEXTURE1             0x84C1
%define GL_PACK_ALIGNMENT       0x0D05

; EGL 1.5 constants
%define EGL_DEFAULT_DISPLAY             0
%define EGL_NO_DISPLAY                  0
%define EGL_NO_CONTEXT                  0
%define EGL_NO_SURFACE                  0
%define EGL_OPENGL_API                  0x30A2
%define EGL_RENDERABLE_TYPE             0x3040
%define EGL_OPENGL_BIT                  0x0008
%define EGL_SURFACE_TYPE                0x3033
%define EGL_PBUFFER_BIT                 0x0001
%define EGL_CONTEXT_MAJOR_VERSION       0x3098
%define EGL_CONTEXT_MINOR_VERSION       0x30FB
%define EGL_CONTEXT_OPENGL_PROFILE_MASK 0x30FD
%define EGL_CONTEXT_OPENGL_CORE_BIT     0x0001
%define EGL_WIDTH                       0x3057
%define EGL_HEIGHT                      0x3056
%define EGL_NONE                        0x3038
%define EGL_PLATFORM_SURFACELESS_MESA   0x31DD
%define EGL_PLATFORM_DEVICE_EXT         0x313F

; SDL2 x86-64 ABI constants
%define SDL_INIT_AUDIO                  0x00000010
%define SDL_INIT_VIDEO                  0x00000020
%define SDL_WINDOW_OPENGL               0x00000002
%define SDL_WINDOW_SHOWN                0x00000004
%define SDL_WINDOW_RESIZABLE            0x00002000
%define SDL_WINDOWPOS_CENTERED          0x2FFF0000
%define SDL_GL_DOUBLEBUFFER             5
%define SDL_GL_CONTEXT_MAJOR_VERSION    17
%define SDL_GL_CONTEXT_MINOR_VERSION    18
%define SDL_GL_CONTEXT_PROFILE_MASK     21
%define SDL_GL_CONTEXT_PROFILE_CORE     1
%define SDL_QUIT                        0x100
%define SDL_KEYDOWN                     0x300
%define SDLK_ESCAPE                     27
%define SDLK_SPACE                      32
%define SDLK_Q                          113
%define AUDIO_F32LSB                    0x8120

; Pure NASM x86-64 Entry, CLI & Host (EGL Headless + SDL2 Live) for SOLARIS
; Build: nasm -Isrc/ -felf64 src/main.asm -o build/solaris.o
; Link:  ld -s -z noexecstack --hash-style=gnu -dynamic-linker /lib64/ld-linux-x86-64.so.2 ...

default rel
%include "defs.inc"
%include "build/shaders.inc"
%include "score.asm"
%include "gpu.asm"

extern SDL_Init, SDL_Quit, SDL_CreateWindow, SDL_DestroyWindow
extern SDL_GL_SetAttribute, SDL_GL_CreateContext, SDL_GL_DeleteContext
extern SDL_GL_SetSwapInterval, SDL_GL_SwapWindow, SDL_GL_GetDrawableSize
extern SDL_PollEvent, SDL_OpenAudioDevice, SDL_PauseAudioDevice
extern SDL_QueueAudio, SDL_GetQueuedAudioSize, SDL_CloseAudioDevice
extern SDL_GetTicks, SDL_Delay

global _start

section .rodata
s_title:        db "SOLARIS", 0
s_audio:        db "audio", 0
s_music:        db "music", 0
s_video:        db "video", 0
s_4k:           db "4k", 0
s_err_egl:      db "Failed to initialize headless EGL OpenGL 4.5 context", 10, 0
s_err_sdl:      db "SDL_Init failed", 10, 0
s_err_arg:      db "Invalid arguments", 10, 0

section .bss align=16
live_abuf:      resd 2048 * 2
live_ev:        resb 64
live_spec:      resb 32

section .text

_start:
    mov rdi, [rsp]          ; argc
    lea rsi, [rsp + 8]      ; argv
    and rsp, -16
    call main_entry
    mov edi, eax
die_exit:
    mov eax, SYS_EXIT
    syscall

; size_t str_len(const char *s [rdi]) -> rax
str_len:
    xor eax, eax
.lp:
    cmp byte [rdi + rax], 0
    je .done
    inc rax
    jmp .lp
.done:
    ret

; int str_eq(const char *a [rdi], const char *b [rsi]) -> eax (1 if equal, 0 else)
str_eq:
    xor ecx, ecx
.lp:
    mov al, [rdi + rcx]
    mov dl, [rsi + rcx]
    cmp al, dl
    jne .ne
    test al, al
    jz .eq
    inc rcx
    jmp .lp
.eq:
    mov eax, 1
    ret
.ne:
    xor eax, eax
    ret

; void print_err(const char *s [rdi])
print_err:
    push rbp
    mov rbp, rsp
    push rbx
    sub rsp, 8
    mov rbx, rdi
    call str_len
    mov rdx, rax
    mov rsi, rbx
    mov edi, 2
    call write_all
    add rsp, 8
    pop rbx
    pop rbp
    ret

; int write_all(int fd [edi], const void *buf [rsi], size_t len [rdx]) -> eax (0 ok, -1 err)
write_all:
    push rbx
    push r12
    push r13
    mov ebx, edi
    mov r12, rsi
    mov r13, rdx
.lp:
    test r13, r13
    jz .ok
    mov eax, SYS_WRITE
    mov edi, ebx
    mov rsi, r12
    mov rdx, r13
    syscall
    cmp rax, -4             ; EINTR
    je .lp
    test rax, rax
    jle .err
    add r12, rax
    sub r13, rax
    jmp .lp
.ok:
    xor eax, eax
    jmp .out
.err:
    mov eax, -1
.out:
    pop r13
    pop r12
    pop rbx
    ret

; void *alloc_mem(size_t sz [rdi]) -> rax (0 on fail)
alloc_mem:
    mov rsi, rdi
    xor edi, edi
    mov edx, PROT_READ | PROT_WRITE
    mov r10d, MAP_PRIVATE | MAP_ANONYMOUS
    mov r8, -1
    xor r9d, r9d
    mov eax, SYS_MMAP
    syscall
    cmp rax, -4096
    jb .ok
    xor eax, eax
.ok:
    ret

; void free_mem(void *p [rdi], size_t sz [rsi])
free_mem:
    mov eax, SYS_MUNMAP
    syscall
    ret

; int parse_frame(const char *s [rdi], int *out [rsi]) -> eax (1 ok, 0 invalid)
parse_frame:
    test rdi, rdi
    jz .bad
    movzx eax, byte [rdi]
    test al, al
    jz .bad
    xor rcx, rcx            ; accum
    xor rdx, rdx            ; idx
.lp:
    movzx eax, byte [rdi + rdx]
    test al, al
    jz .ok
    sub al, '0'
    cmp al, 9
    ja .bad
    imul rcx, rcx, 10
    movzx eax, al
    add rcx, rax
    cmp rcx, TOTAL_FRAMES
    jge .bad
    inc rdx
    jmp .lp
.ok:
    mov [rsi], ecx
    mov eax, 1
    ret
.bad:
    xor eax, eax
    ret

; int run_audio_stdout(int music_only [edi]) -> eax
run_audio_stdout:
    push rbp
    mov rbp, rsp
    push rbx
    push r12
    push r13
    push r14
    sub rsp, 8

    mov ebx, edi            ; music_only
    call solaris_audio_init

    mov rdi, 4096 * 2 * 4
    call alloc_mem
    test rax, rax
    jz .fail_no_free
    mov r12, rax            ; buf
    xor r13d, r13d          ; pos = 0

.lp:
    cmp r13d, SOLARIS_TOTAL_SAMPLES
    jge .done
    mov r14d, SOLARIS_TOTAL_SAMPLES
    sub r14d, r13d
    cmp r14d, 4096
    jle .n_ok
    mov r14d, 4096
.n_ok:
    mov rdi, r12
    mov esi, r14d
    mov edx, r13d
    mov ecx, ebx
    call solaris_audio_render

    mov edi, 1
    mov rsi, r12
    mov eax, r14d
    shl rax, 3              ; n * 8 bytes (2 floats * 4B)
    mov rdx, rax
    call write_all
    test eax, eax
    jnz .fail_free

    add r13d, r14d
    jmp .lp

.done:
    mov rdi, r12
    mov rsi, 4096 * 2 * 4
    call free_mem
    xor eax, eax
    jmp .out
.fail_free:
    mov rdi, r12
    mov rsi, 4096 * 2 * 4
    call free_mem
.fail_no_free:
    mov eax, 1
.out:
    add rsp, 8
    pop r14
    pop r13
    pop r12
    pop rbx
    pop rbp
    ret

; int run_headless(int frame_start [edi], int frame_count [esi], int w [edx], int h [ecx])
run_headless:
    push rbp
    mov rbp, rsp
    push rbx
    push r12
    push r13
    push r14
    push r15
    sub rsp, 24

    mov ebx, edi            ; frame_start
    mov r12d, esi           ; frame_count
    mov r13d, edx           ; w
    mov r14d, ecx           ; h

    call init_egl
    test eax, eax
    jnz .egl_ok
    lea rdi, [rel s_err_egl]
    call print_err
    mov eax, 1
    jmp .out

.egl_ok:
    mov edi, r13d
    mov esi, r14d
    mov edx, 1
    call renderer_init

    ; sz = w * h * 4
    mov eax, r13d
    imul rax, r14
    shl rax, 2
    mov [rsp], rax          ; sz
    mov rdi, rax
    call alloc_mem
    test rax, rax
    jz .fail_egl
    mov r15, rax            ; pix

    mov edi, GL_PACK_ALIGNMENT
    mov esi, 1
    call glPixelStorei

    xor eax, eax
    mov [rsp + 8], eax      ; i = 0
.lp:
    mov eax, [rsp + 8]
    cmp eax, r12d
    jge .done

    lea edi, [ebx + eax]
    mov esi, 1
    call renderer_draw

    mov edi, GL_FRAMEBUFFER
    mov esi, [rel r_fbo_out]
    call glBindFramebuffer

    sub rsp, 16
    mov [rsp], r15
    xor edi, edi
    xor esi, esi
    mov edx, r13d
    mov ecx, r14d
    mov r8d, GL_RGBA
    mov r9d, GL_UNSIGNED_BYTE
    call glReadPixels
    add rsp, 16

    mov edi, 1
    mov rsi, r15
    mov rdx, [rsp]
    call write_all
    test eax, eax
    jnz .fail_free

    inc dword [rsp + 8]
    jmp .lp

.done:
    mov rdi, r15
    mov rsi, [rsp]
    call free_mem
    call cleanup_egl
    xor eax, eax
    jmp .out

.fail_free:
    mov rdi, r15
    mov rsi, [rsp]
    call free_mem
.fail_egl:
    call cleanup_egl
    mov eax, 1
.out:
    add rsp, 24
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbx
    pop rbp
    ret

; int run_live(void)
run_live:
    push rbp
    mov rbp, rsp
    push rbx
    push r12
    push r13
    push r14
    push r15
    sub rsp, 40

    ; Locals:
    ; [rsp+0]  = win
    ; [rsp+8]  = gl_ctx
    ; [rsp+16] = dev (dword)
    ; [rsp+20] = audio_pos (dword)
    ; [rsp+24] = paused (dword)
    ; [rsp+28] = t0 (dword)
    ; [rsp+32] = pause_acc (dword)
    ; [rsp+36] = pause_start (dword)

    mov edi, SDL_INIT_VIDEO | SDL_INIT_AUDIO
    call SDL_Init
    test eax, eax
    jz .sdl_ok
    lea rdi, [rel s_err_sdl]
    call print_err
    mov eax, 1
    jmp .out

.sdl_ok:
    mov edi, SDL_GL_CONTEXT_MAJOR_VERSION
    mov esi, 4
    call SDL_GL_SetAttribute
    mov edi, SDL_GL_CONTEXT_MINOR_VERSION
    mov esi, 5
    call SDL_GL_SetAttribute
    mov edi, SDL_GL_CONTEXT_PROFILE_MASK
    mov esi, SDL_GL_CONTEXT_PROFILE_CORE
    call SDL_GL_SetAttribute
    mov edi, SDL_GL_DOUBLEBUFFER
    mov esi, 1
    call SDL_GL_SetAttribute

    lea rdi, [rel s_title]
    mov esi, SDL_WINDOWPOS_CENTERED
    mov edx, SDL_WINDOWPOS_CENTERED
    mov ecx, 1280
    mov r8d, 720
    mov r9d, SDL_WINDOW_OPENGL | SDL_WINDOW_SHOWN | SDL_WINDOW_RESIZABLE
    call SDL_CreateWindow
    test rax, rax
    jz .fail_sdl
    mov [rsp], rax          ; win

    mov rdi, rax
    call SDL_GL_CreateContext
    test rax, rax
    jz .fail_win
    mov [rsp + 8], rax      ; gl_ctx

    mov edi, 1
    call SDL_GL_SetSwapInterval

    mov edi, 1280
    mov esi, 720
    xor edx, edx
    call renderer_init

    ; Zero SDL_AudioSpec (32B) and fill fields
    lea rdi, [rel live_spec]
    xor eax, eax
    mov [rdi], rax
    mov [rdi + 8], rax
    mov [rdi + 16], rax
    mov [rdi + 24], rax
    mov dword [rdi], SOLARIS_SR
    mov word [rdi + 4], AUDIO_F32LSB
    mov byte [rdi + 6], 2
    mov word [rdi + 8], 1024

    xor edi, edi
    xor esi, esi
    lea rdx, [rel live_spec]
    xor ecx, ecx
    xor r8d, r8d
    call SDL_OpenAudioDevice
    mov [rsp + 16], eax     ; dev

    call solaris_audio_init
    xor eax, eax
    mov [rsp + 20], eax     ; audio_pos = 0
    mov [rsp + 24], eax     ; paused = 0
    mov [rsp + 32], eax     ; pause_acc = 0
    mov [rsp + 36], eax     ; pause_start = 0

    mov edi, [rsp + 16]
    test edi, edi
    jz .no_audio_start
    xor esi, esi
    call SDL_PauseAudioDevice
.no_audio_start:

    call SDL_GetTicks
    mov [rsp + 28], eax     ; t0
    mov r12d, 1             ; running = 1

.main_loop:
    test r12d, r12d
    jz .cleanup_live

.poll_loop:
    lea rdi, [rel live_ev]
    call SDL_PollEvent
    test eax, eax
    jz .after_poll

    mov eax, [rel live_ev]
    cmp eax, SDL_QUIT
    jne .chk_key
    xor r12d, r12d
    jmp .poll_loop

.chk_key:
    cmp eax, SDL_KEYDOWN
    jne .poll_loop
    mov eax, [rel live_ev + 20] ; keysym.sym
    cmp eax, SDLK_ESCAPE
    je .quit_key
    cmp eax, SDLK_Q
    je .quit_key
    cmp eax, SDLK_SPACE
    jne .poll_loop

    mov ecx, [rsp + 24]
    xor ecx, 1
    mov [rsp + 24], ecx
    test ecx, ecx
    jz .unpause
    call SDL_GetTicks
    mov [rsp + 36], eax
    mov edi, [rsp + 16]
    test edi, edi
    jz .poll_loop
    mov esi, 1
    call SDL_PauseAudioDevice
    jmp .poll_loop

.unpause:
    call SDL_GetTicks
    sub eax, [rsp + 36]
    add [rsp + 32], eax
    mov edi, [rsp + 16]
    test edi, edi
    jz .poll_loop
    xor esi, esi
    call SDL_PauseAudioDevice
    jmp .poll_loop

.quit_key:
    xor r12d, r12d
    jmp .poll_loop

.after_poll:
    cmp dword [rsp + 24], 0
    jne .after_audio
    cmp dword [rsp + 16], 0
    je .after_audio

.queue_loop:
    mov edi, [rsp + 16]
    call SDL_GetQueuedAudioSize
    cmp eax, (SOLARIS_SR / 4) * 8
    jae .after_audio

    mov eax, SOLARIS_TOTAL_SAMPLES
    sub eax, [rsp + 20]
    cmp eax, 2048
    jle .an_ok
    mov eax, 2048
.an_ok:
    mov r13d, eax           ; n
    lea rdi, [rel live_abuf]
    mov esi, r13d
    mov edx, [rsp + 20]
    xor ecx, ecx
    call solaris_audio_render

    mov edi, [rsp + 16]
    lea rsi, [rel live_abuf]
    mov edx, r13d
    shl edx, 3
    call SDL_QueueAudio

    mov eax, [rsp + 20]
    add eax, r13d
    cmp eax, SOLARIS_TOTAL_SAMPLES
    jl .apos_ok
    call solaris_audio_init
    xor eax, eax
.apos_ok:
    mov [rsp + 20], eax
    jmp .queue_loop

.after_audio:
    sub rsp, 16
    mov dword [rsp], 1280
    mov dword [rsp + 4], 720
    mov rdi, [rsp + 16]
    lea rsi, [rsp]
    lea rdx, [rsp + 4]
    call SDL_GL_GetDrawableSize
    mov edi, [rsp]
    mov esi, [rsp + 4]
    add rsp, 16
    test edi, edi
    jle .skip_resize
    test esi, esi
    jle .skip_resize
    xor edx, edx
    call renderer_resize
.skip_resize:

    mov eax, [rsp + 36]
    cmp dword [rsp + 24], 0
    jne .have_now
    call SDL_GetTicks
.have_now:
    sub eax, [rsp + 28]
    sub eax, [rsp + 32]
    ; frame = (elapsed_ms * 60 / 1000) % TOTAL_FRAMES
    mov eax, eax
    imul rax, rax, 60
    xor edx, edx
    mov ecx, 1000
    div rcx
    xor edx, edx
    mov ecx, TOTAL_FRAMES
    div rcx
    mov edi, edx
    xor esi, esi
    call renderer_draw

    mov rdi, [rsp]
    call SDL_GL_SwapWindow
    cmp dword [rsp + 24], 0
    je .main_loop
    mov edi, 16
    call SDL_Delay
    jmp .main_loop

.cleanup_live:
    mov edi, [rsp + 16]
    test edi, edi
    jz .no_close_aud
    call SDL_CloseAudioDevice
.no_close_aud:
    mov rdi, [rsp + 8]
    call SDL_GL_DeleteContext
    mov rdi, [rsp]
    call SDL_DestroyWindow
    call SDL_Quit
    xor eax, eax
    jmp .out

.fail_win:
    mov rdi, [rsp]
    call SDL_DestroyWindow
.fail_sdl:
    call SDL_Quit
    mov eax, 1
.out:
    add rsp, 40
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbx
    pop rbp
    ret

; int main_entry(int argc [rdi], char **argv [rsi]) -> eax
main_entry:
    push rbp
    mov rbp, rsp
    push rbx
    push r12
    push r13
    sub rsp, 24

    mov ebx, edi            ; argc
    mov r12, rsi            ; argv

    cmp ebx, 1
    jne .not_live
    call run_live
    jmp .out

.not_live:
    cmp ebx, 2
    jne .chk_3

    mov rdi, [r12 + 8]
    lea rsi, [rel s_audio]
    call str_eq
    test eax, eax
    jz .not_audio
    xor edi, edi
    call run_audio_stdout
    jmp .out

.not_audio:
    mov rdi, [r12 + 8]
    lea rsi, [rel s_music]
    call str_eq
    test eax, eax
    jz .chk_3
    mov edi, 1
    call run_audio_stdout
    jmp .out

.chk_3:
    cmp ebx, 3
    jg .bad_arg

    mov r13d, 1280          ; w
    mov dword [rsp + 8], 720 ; h
    cmp ebx, 3
    jne .res_ok
    mov rdi, [r12 + 16]
    lea rsi, [rel s_4k]
    call str_eq
    test eax, eax
    jz .bad_arg
    mov r13d, 3840
    mov dword [rsp + 8], 2160

.res_ok:
    mov rdi, [r12 + 8]
    lea rsi, [rel s_video]
    call str_eq
    test eax, eax
    jz .chk_frame
    xor edi, edi
    mov esi, TOTAL_FRAMES
    mov edx, r13d
    mov ecx, [rsp + 8]
    call run_headless
    jmp .out

.chk_frame:
    mov rdi, [r12 + 8]
    lea rsi, [rsp + 12]
    call parse_frame
    test eax, eax
    jz .bad_arg
    mov edi, [rsp + 12]
    mov esi, 1
    mov edx, r13d
    mov ecx, [rsp + 8]
    call run_headless
    jmp .out

.bad_arg:
    lea rdi, [rel s_err_arg]
    call print_err
    mov eax, 1

.out:
    add rsp, 24
    pop r13
    pop r12
    pop rbx
    pop rbp
    ret

; InfinitePress - 100% Pure NASM x86-64 Entry, CLI & Syscall I/O
; Linked purely with ld against libSDL2-2.0.so.0, libEGL.so.1, libGL.so.1, libc.so.6 (no gcc, no libm)

section .note.GNU-stack noalloc noexec nowrite progbits

default rel
global _start

extern __libc_start_main, strcmp

%include "shaders.inc"
%include "score.asm"
%include "gpu.asm"

section .rodata
str_audio: db "audio", 0
str_music: db "music", 0
str_video: db "video", 0
str_4k:    db "4k", 0
str_usage: db "Usage: infinitepress [<frame 0..3839> [4k] | video [4k] | audio | music]", 10, 0

section .text

_start:
    xor ebp, ebp
    mov r9, rdx
    pop rsi
    mov rdx, rsp
    and rsp, -16
    push rax
    push rsp
    xor r8d, r8d
    xor ecx, ecx
    lea rdi, [rel main]
    call __libc_start_main wrt ..plt
    hlt

; int write_all(edi = fd, rsi = buf, rdx = len) -> eax (0 ok, -1 err)
write_all:
    push rbx
    push r12
    push r13
    mov ebx, edi           ; fd
    mov r12, rsi           ; buf
    mov r13, rdx           ; rem
.wloop:
    test r13, r13
    jz .wok
    mov eax, 1             ; sys_write
    mov edi, ebx
    mov rsi, r12
    mov rdx, r13
    syscall
    cmp rax, -4            ; EINTR
    je .wloop
    test rax, rax
    jle .wfail
    add r12, rax
    sub r13, rax
    jmp .wloop
.wok:
    xor eax, eax
    jmp .wout
.wfail:
    mov eax, -1
.wout:
    pop r13
    pop r12
    pop rbx
    ret

; void print_err(rdi = const char *msg)
print_err:
    push rbx
    mov rbx, rdi
    call strlen wrt ..plt
    mov edi, 2
    mov rsi, rbx
    mov rdx, rax
    call write_all
    pop rbx
    ret

; int parse_frame(rdi = const char *s, rsi = int *out) -> eax (0 ok, -1 err)
parse_frame:
    test rdi, rdi
    jz .bad
    movzx eax, byte [rdi]
    test al, al
    jz .bad
    xor ecx, ecx           ; v = 0
.ploop:
    movzx eax, byte [rdi]
    test al, al
    jz .pok
    sub eax, '0'
    cmp eax, 9
    ja .bad
    imul rcx, rcx, 10
    add rcx, rax
    cmp rcx, TOTAL_FRAMES
    jae .bad
    inc rdi
    jmp .ploop
.pok:
    mov [rsi], ecx
    xor eax, eax
    ret
.bad:
    mov eax, -1
    ret

; int run_audio(edi = with_sfx) -> eax
run_audio:
    push rbx
    push r12
    sub rsp, 8             ; 2 pushes (16) + ret (8) + 8 = 32
    mov r12d, edi
    mov rdi, AUDIO_FLOATS * 4
    call malloc wrt ..plt
    test rax, rax
    jz .afail
    mov rbx, rax
    mov rdi, rbx
    mov esi, r12d
    call synth_infinite_press_audio
    mov edi, 1
    mov rsi, rbx
    mov rdx, AUDIO_FLOATS * 4
    call write_all
    mov r12d, eax
    mov rdi, rbx
    call free wrt ..plt
    xor eax, eax
    test r12d, r12d
    jz .aout
.afail:
    mov eax, 1
.aout:
    add rsp, 8
    pop r12
    pop rbx
    ret

; int main(edi = argc, rsi = argv) -> eax
main:
    push rbx
    push r12
    sub rsp, 24            ; 2 pushes (16) + ret (8) + 24 = 48 -> rsp % 16 == 0
    mov ebx, edi           ; argc
    mov r12, rsi           ; argv

    cmp ebx, 1
    jne .chk_argc2
    call run_live
    jmp .done

.chk_argc2:
    cmp ebx, 2
    jne .chk_argc3
    mov rdi, [r12 + 8]
    lea rsi, [rel str_audio]
    call strcmp wrt ..plt
    test eax, eax
    jnz .not_audio
    mov edi, 1
    call run_audio
    jmp .done
.not_audio:
    mov rdi, [r12 + 8]
    lea rsi, [rel str_music]
    call strcmp wrt ..plt
    test eax, eax
    jnz .not_music
    xor edi, edi
    call run_audio
    jmp .done
.not_music:
    mov rdi, [r12 + 8]
    lea rsi, [rel str_video]
    call strcmp wrt ..plt
    test eax, eax
    jnz .try_frame_hd
    xor edi, edi
    mov esi, TOTAL_FRAMES - 1
    mov edx, W_HD
    mov ecx, H_HD
    call run_headless
    jmp .done
.try_frame_hd:
    mov rdi, [r12 + 8]
    mov rsi, rsp           ; int frame
    call parse_frame
    test eax, eax
    jnz .usage
    mov edi, [rsp]
    mov esi, edi
    mov edx, W_HD
    mov ecx, H_HD
    call run_headless
    jmp .done

.chk_argc3:
    cmp ebx, 3
    jne .usage
    mov rdi, [r12 + 16]
    lea rsi, [rel str_4k]
    call strcmp wrt ..plt
    test eax, eax
    jnz .usage
    mov rdi, [r12 + 8]
    lea rsi, [rel str_video]
    call strcmp wrt ..plt
    test eax, eax
    jnz .try_frame_4k
    xor edi, edi
    mov esi, TOTAL_FRAMES - 1
    mov edx, W_4K
    mov ecx, H_4K
    call run_headless
    jmp .done
.try_frame_4k:
    mov rdi, [r12 + 8]
    mov rsi, rsp
    call parse_frame
    test eax, eax
    jnz .usage
    mov edi, [rsp]
    mov esi, edi
    mov edx, W_4K
    mov ecx, H_4K
    call run_headless
    jmp .done

.usage:
    lea rdi, [rel str_usage]
    call print_err
    mov eax, 1

.done:
    add rsp, 24
    pop r12
    pop rbx
    ret

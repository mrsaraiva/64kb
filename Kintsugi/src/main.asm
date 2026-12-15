; Kintsugi — Ceramic Fracture & Liquid Gold
; 100% pure NASM x86-64 ELF entry, CLI parser, and module assembly

BITS 64
DEFAULT REL

global _start, main
extern __libc_start_main, strcmp, strtol

%include "shaders.inc"
%include "math.asm"
%include "scene.asm"
%include "score.asm"
%include "gpu.asm"

section .rodata
str_audio: db "audio", 0
str_music: db "music", 0
str_video: db "video", 0
str_4k:    db "4k", 0
str_usage: db "Usage: kintsugi [frame|video [4k]|audio|music]", 10, 0

section .text

_start:
    xor ebp, ebp
    mov r9, rdx              ; rtld_fini
    pop rsi                  ; argc
    mov rdx, rsp             ; argv
    and rsp, -16
    push rax                 ; align stack
    push rsp                 ; 7th arg: stack_end
    lea rdi, [rel main]
    xor ecx, ecx             ; init = NULL
    xor r8d, r8d             ; fini = NULL
    call __libc_start_main wrt ..plt
    hlt

; int parse_frame(rdi=str, rsi=*out) -> eax (1 ok, 0 bad)
parse_frame:
    push rbx
    push r12
    sub rsp, 24
    test rdi, rdi
    jz .bad
    cmp byte [rdi], 0
    je .bad
    mov r12, rsi
    mov rsi, rsp             ; &end
    mov edx, 10
    call strtol wrt ..plt
    mov rcx, [rsp]
    cmp byte [rcx], 0
    jne .bad
    test rax, rax
    jl .bad
    cmp rax, KINTSUGI_FRAMES
    jge .bad
    mov [r12], eax
    mov eax, 1
    jmp .ret
.bad:
    xor eax, eax
.ret:
    add rsp, 24
    pop r12
    pop rbx
    ret

; int main(edi=argc, rsi=argv)
main:
    push rbx
    push r12
    push r13
    sub rsp, 16
    mov r12d, edi            ; argc
    mov r13, rsi             ; argv

    cmp r12d, 1
    jne .chk_2
    call run_live
    jmp .ret

.chk_2:
    cmp r12d, 2
    jne .chk_3
    mov rbx, [r13+8]         ; argv[1]

    mov rdi, rbx
    lea rsi, [rel str_audio]
    call strcmp wrt ..plt
    test eax, eax
    jnz .chk_music
    mov r12d, 1              ; sfx = 1
    jmp .do_audio

.chk_music:
    mov rdi, rbx
    lea rsi, [rel str_music]
    call strcmp wrt ..plt
    test eax, eax
    jnz .chk_video2
    xor r12d, r12d           ; sfx = 0

.do_audio:
    mov rdi, KINTSUGI_AUDIO_SAMPLES * 8
    call malloc wrt ..plt
    test rax, rax
    jz .fail
    mov rbx, rax
    mov rdi, rbx
    mov esi, KINTSUGI_AUDIO_SAMPLES
    mov edx, r12d
    call kintsugi_audio_render
    mov edi, 1
    mov rsi, rbx
    mov rdx, KINTSUGI_AUDIO_SAMPLES * 8
    call write_all
    mov rdi, rbx
    call free wrt ..plt
    xor eax, eax
    jmp .ret

.chk_video2:
    mov rdi, rbx
    lea rsi, [rel str_video]
    call strcmp wrt ..plt
    test eax, eax
    jnz .chk_frame2
    xor edi, edi
    mov esi, KINTSUGI_FRAMES - 1
    mov edx, 1280
    mov ecx, 720
    call run_headless
    jmp .ret

.chk_frame2:
    mov rdi, rbx
    mov rsi, rsp
    call parse_frame
    test eax, eax
    jz .fail
    mov edi, [rsp]
    mov esi, edi
    mov edx, 1280
    mov ecx, 720
    call run_headless
    jmp .ret

.chk_3:
    cmp r12d, 3
    jne .fail
    mov rdi, [r13+16]        ; argv[2]
    lea rsi, [rel str_4k]
    call strcmp wrt ..plt
    test eax, eax
    jnz .fail

    mov rbx, [r13+8]         ; argv[1]
    mov rdi, rbx
    lea rsi, [rel str_video]
    call strcmp wrt ..plt
    test eax, eax
    jnz .chk_frame3
    xor edi, edi
    mov esi, KINTSUGI_FRAMES - 1
    mov edx, 3840
    mov ecx, 2160
    call run_headless
    jmp .ret

.chk_frame3:
    mov rdi, rbx
    mov rsi, rsp
    call parse_frame
    test eax, eax
    jz .fail
    mov edi, [rsp]
    mov esi, edi
    mov edx, 3840
    mov ecx, 2160
    call run_headless
    jmp .ret

.fail:
    lea rdi, [rel str_usage]
    mov esi, 1
    call die_msg
    mov eax, 1

.ret:
    add rsp, 16
    pop r13
    pop r12
    pop rbx
    ret

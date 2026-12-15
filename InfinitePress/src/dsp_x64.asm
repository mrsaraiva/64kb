; InfinitePress - NASM x86-64 DSP helpers (System V AMD64 ABI)
; Non-executable stack note for clean ELF linking
section .note.GNU-stack noalloc noexec nowrite progbits

section .rodata
align 16
abs_mask:   dd 0x7FFFFFFF, 0x7FFFFFFF, 0x7FFFFFFF, 0x7FFFFFFF
one_vec:    dd 1.0, 1.0, 1.0, 1.0
c_27:       dd 27.0, 27.0, 27.0, 27.0
c_9:        dd 9.0, 9.0, 9.0, 9.0
c_clamp_hi: dd 0.995, 0.995, 0.995, 0.995
c_clamp_lo: dd -0.995, -0.995, -0.995, -0.995
c_3:        dd 3.0, 3.0, 3.0, 3.0

section .text
global xorshift32_asm
global master_soft_limit_asm

; uint32_t xorshift32_asm(uint32_t *state)
; rdi = pointer to uint32_t state
xorshift32_asm:
    mov eax, [rdi]
    test eax, eax
    jnz .nonzero
    mov eax, 0x6D2B79F5
.nonzero:
    mov ecx, eax
    shl ecx, 13
    xor eax, ecx
    mov ecx, eax
    shr ecx, 17
    xor eax, ecx
    mov ecx, eax
    shl ecx, 5
    xor eax, ecx
    mov [rdi], eax
    ret

; void master_soft_limit_asm(float *buf, size_t float_count)
; rdi = float *buf (interleaved stereo), rsi = total float count (must be multiple of 4)
; Applies fast rational tanh approximation: x * (27 + x^2) / (27 + 9 * x^2)
; clamped cleanly to [-0.995, 0.995] in 4-wide SSE2.
master_soft_limit_asm:
    test rsi, rsi
    jz .done
    movaps xmm4, [rel c_27]
    movaps xmm5, [rel c_9]
    movaps xmm6, [rel c_clamp_hi]
    movaps xmm7, [rel c_clamp_lo]
    movaps xmm3, [rel c_3]
.loop4:
    cmp rsi, 4
    jb .tail
    movups xmm0, [rdi]
    ; clamp input to [-3.0, 3.0] before rational Pade tanh(x)
    minps xmm0, xmm3
    pxor xmm1, xmm1
    subps xmm1, xmm3
    maxps xmm0, xmm1

    movaps xmm1, xmm0
    mulps xmm1, xmm1        ; x^2
    movaps xmm2, xmm4       ; 27
    addps xmm2, xmm1        ; 27 + x^2
    mulps xmm0, xmm2        ; x * (27 + x^2)

    mulps xmm1, xmm5        ; 9 * x^2
    addps xmm1, xmm4        ; 27 + 9 * x^2
    divps xmm0, xmm1        ; approx tanh(x)

    minps xmm0, xmm6
    maxps xmm0, xmm7
    movups [rdi], xmm0
    add rdi, 16
    sub rsi, 4
    jmp .loop4
.tail:
    test rsi, rsi
    jz .done
.tail_loop:
    movss xmm0, [rdi]
    minss xmm0, [rel c_clamp_hi]
    maxss xmm0, [rel c_clamp_lo]
    movss [rdi], xmm0
    add rdi, 4
    dec rsi
    jnz .tail_loop
.done:
    ret

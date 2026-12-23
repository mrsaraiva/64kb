; Context-mixing decoder for streams written by pack.py. About 900 bytes linked.
;
;   call cm_unpack    fills cm_out with CM_LEN bytes, once
;
; Preserves the callee-saved registers and MXCSR. Clobbers the rest.
; Needs a non-PIE link: tables use 32-bit absolute addresses.
; Call it before the first GL call. Works on ~17 MB of .bss at CM_BITS 18.
; Uses integers and SSE2 + - * / only. No libm, no x87, same bits on every CPU.

%define CM_N     6
%define CM_MUL   0x2F0B4C47
%define CM_LIMIT 16

section .rodata
align 8
cm_4096:  dq 4096.0
cm_half:  dq 0.5
cm_one:   dq 1.0
cm_w0:    dq 0.3
cm_prior: dq 1.4
cm_rate:  dq 0.004
cm_gain:  dq 0.25
cm_logit: dq -9.0
cm_65534: dq 65534.0
cm_mxcsr: dd 0x1F80
cm_masks: db 0, 1, 3, 7, 15, 63

section .bss
align 16
cm_table:   resq 4096
cm_weights: resq CM_N + 1
cm_inputs:  resq CM_N + 1
cm_cells:   resd CM_N
cm_hashes:  resd CM_N
cm_last:    resd 1 << CM_BITS
cm_probs:   resq CM_N << CM_BITS
cm_seen:    resd CM_N << CM_BITS
            resq 1                  ; Zero history before the first byte.
cm_out:     resb CM_LEN + 8

section .text
cm_unpack:
    push    rbx
    push    rbp
    push    r13
    push    r14
    push    rax
    ; Library constructors can leave flush-to-zero set.
    stmxcsr [rsp]
    ldmxcsr [cm_mxcsr]
    movsd   xmm8, [cm_one]
    movsd   xmm9, [cm_4096]
    movsd   xmm10, [cm_half]

    ; table[i] = logit((i + .5) / 4096), summed from its derivative.
    movsd   xmm0, [cm_logit]
    xor     ecx, ecx
.table:
    movsd   [cm_table + rcx*8], xmm0
    cvtsi2sd xmm1, ecx
    addsd   xmm1, xmm10
    divsd   xmm1, xmm9
    movapd  xmm2, xmm8
    subsd   xmm2, xmm1
    mulsd   xmm1, xmm9
    mulsd   xmm1, xmm2
    movapd  xmm2, xmm8
    divsd   xmm2, xmm1
    addsd   xmm0, xmm2
    inc     ecx
    cmp     ecx, 4096
    jb      .table
    movsd   xmm1, [cm_table + 2048*8]
.centre:
    movsd   xmm0, [cm_table - 8 + rcx*8]
    subsd   xmm0, xmm1
    movsd   [cm_table - 8 + rcx*8], xmm0
    loop    .centre
    mov     cl, CM_N + 1
    mov     rax, [cm_w0]
    mov     edi, cm_weights
    rep     stosq

    mov     esi, cm_packed
    mov     edi, cm_out
    lodsd
    bswap   eax
    mov     r10d, eax               ; code
    xor     r8d, r8d                ; low
    or      r9d, -1                 ; high
    xor     r14d, r14d              ; match length, r13 = match pointer

.byte:
    xor     ebx, ebx
.hash:
    mov     eax, ebx
    movzx   ecx, byte [cm_masks + rbx]
    mov     edx, edi
.history:
    dec     edx
    shr     ecx, 1
    jnc     .skip
    movzx   r11d, byte [rdx]
    lea     eax, [rax + r11 + 1]
    imul    eax, eax, CM_MUL
.skip:
    test    ecx, ecx
    jnz     .history
    mov     [cm_hashes + rbx*4], eax
    inc     ebx
    cmp     bl, CM_N
    jb      .hash
    shr     eax, 32 - CM_BITS       ; Longest context finds the match.
    test    r14d, r14d
    jnz     .matched
    mov     r13d, [cm_last + rax*4]
    test    r13d, r13d
    setnz   r14b
.matched:
    mov     [cm_last + rax*4], edi
    push    1
    pop     rbx                     ; Bits of this byte behind a leading one.

.bit:
    xor     ebp, ebp
    test    r14d, r14d
    jz      .match_input
    movzx   eax, byte [r13]
    inc     ah
    bsr     edx, ebx
    push    7
    pop     rcx
    sub     ecx, edx
    shr     eax, cl
    mov     edx, eax
    shr     edx, 1
    cmp     edx, ebx
    jne     .match_input
    and     eax, 1
    push    24
    pop     rbp
    cmp     r14d, ebp
    cmovb   ebp, r14d
    dec     eax                     ; Negate when the match predicts zero.
    xor     ebp, eax
    sub     ebp, eax
.match_input:
    cvtsi2sd xmm0, ebp
    mulsd   xmm0, [cm_gain]
    movsd   [cm_inputs + CM_N*8], xmm0

    xor     ecx, ecx
.predict:
    mov     eax, [cm_hashes + rcx*4]
    add     eax, ebx
    imul    eax, eax, CM_MUL
    shr     eax, 32 - CM_BITS
    mov     edx, ecx
    shl     edx, CM_BITS
    add     eax, edx
    mov     [cm_cells + rcx*4], eax
    movsd   xmm0, [cm_probs + rax*8]
    addsd   xmm0, xmm10
    mulsd   xmm0, xmm9
    cvttsd2si eax, xmm0
    mov     rax, [cm_table + rax*8]
    mov     [cm_inputs + rcx*8], rax
    inc     ecx
    cmp     cl, CM_N
    jb      .predict

    xor     ecx, ecx
    xorpd   xmm7, xmm7
.dot:
    movsd   xmm0, [cm_inputs + rcx*8]
    mulsd   xmm0, [cm_weights + rcx*8]
    addsd   xmm7, xmm0
    inc     ecx
    cmp     cl, CM_N
    jbe     .dot

    ; q = 1 / (1 + (1 - dot/4096)^4096)
    divsd   xmm7, xmm9
    movapd  xmm6, xmm8
    subsd   xmm6, xmm7
    mov     cl, 12
.power:
    mulsd   xmm6, xmm6
    loop    .power
    addsd   xmm6, xmm8
    movapd  xmm5, xmm8
    divsd   xmm5, xmm6

    movsd   xmm0, [cm_65534]
    mulsd   xmm0, xmm5
    cvttsd2si eax, xmm0
    inc     eax
    mov     edx, r9d
    sub     edx, r8d
    imul    rax, rdx
    shr     rax, 16
    add     eax, r8d                ; split
    xor     ebp, ebp                ; bit
    cmp     r10d, eax
    ja      .zero
    inc     ebp
    mov     r9d, eax
    jmp     .renormalize
.zero:
    lea     r8d, [rax + 1]
.renormalize:
    mov     eax, r8d
    xor     eax, r9d
    shr     eax, 24
    jnz     .update
    shl     r10d, 8
    lodsb
    mov     r10b, al
    shl     r8d, 8
    shl     r9d, 8
    mov     r9b, 255
    jmp     .renormalize

.update:
    cvtsi2sd xmm4, ebp
    movapd  xmm3, xmm4
    subsd   xmm3, xmm5
    mulsd   xmm3, [cm_rate]
    subsd   xmm4, xmm10
.learn:                             ; ecx = 0 from .power
    movsd   xmm0, [cm_inputs + rcx*8]
    mulsd   xmm0, xmm3
    addsd   xmm0, [cm_weights + rcx*8]
    movsd   [cm_weights + rcx*8], xmm0
    cmp     cl, CM_N
    je      .learned
    mov     eax, [cm_cells + rcx*4]
    cvtsi2sd xmm1, [cm_seen + rax*4]
    addsd   xmm1, [cm_prior]
    movapd  xmm0, xmm4
    subsd   xmm0, [cm_probs + rax*8]
    divsd   xmm0, xmm1
    addsd   xmm0, [cm_probs + rax*8]
    movsd   [cm_probs + rax*8], xmm0
    cmp     dword [cm_seen + rax*4], CM_LIMIT
    adc     dword [cm_seen + rax*4], 0
.learned:
    inc     ecx
    cmp     cl, CM_N
    jbe     .learn
    lea     ebx, [rbx*2 + rbp]
    test    bh, bh
    jz      .bit

    mov     al, bl
    test    r14d, r14d
    jz      .store
    cmp     al, [r13]
    jne     .miss
    inc     r14d
    inc     r13d
    jmp     .store
.miss:
    xor     r14d, r14d
.store:
    stosb
    cmp     edi, cm_out + CM_LEN
    jb      .byte

    ldmxcsr [rsp]
    pop     rax
    pop     r14
    pop     r13
    pop     rbp
    pop     rbx
    ret

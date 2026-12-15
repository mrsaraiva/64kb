; Pure x86-64 NASM audio synthesizer for Glassworks (zero libm, x87 + SSE2)

%define GW_SAMPLE_RATE   48000
%define GW_DURATION_SEC  72
%define GW_TOTAL_FRAMES  3456000
%define GW_TOTAL_SAMPLES 6912000

section .rodata
align 16
f_zero:       dd 0.0
f_half:       dd 0.5
f_one:        dd 1.0
f_two:        dd 2.0
f_three:      dd 3.0
f_48k:        dd 48000.0
f_neg88:      dd -88.0
f_pos88:      dd 88.0
f_neg10:      dd -10.0
f_pos10:      dd 10.0
f_neg1:       dd -1.0
f_2_8:        dd 2.8
f_3_6:        dd 3.6
f_4_8:        dd 4.8
f_1_35:       dd 1.35
f_0_06:       dd 0.06
f_0_25:       dd 0.25
f_0_9:        dd 0.9
f_260:        dd 260.0
f_1_15:       dd 1.15
f_2_5:        dd 2.5
f_0_4:        dd 0.4
f_0_2:        dd 0.2
f_3_0:        dd 3.0
f_64_0:       dd 64.0
f_69_5:       dd 69.5
f_eps_fade:   dd 0.0001
f_33_0:       dd 33.0
f_39_0:       dd 39.0
f_4_0:        dd 4.0
f_12_0:       dd 12.0
f_6_0:        dd 6.0
f_14_0:       dd 14.0
f_31_0:       dd 31.0
f_36_5:       dd 36.5
f_22_0:       dd 22.0
f_34_0:       dd 34.0
f_w0:         dd 0.11
f_w0_sub:     dd 0.35
f_w1:         dd 0.09
f_w2:         dd 0.08
f_w3:         dd 0.06
f_w4:         dd 0.055
f_w5:         dd 0.065
f_inv2p31:    dd 4.656612873e-10
f_26_0:       dd 26.0
f_40_0:       dd 40.0
f_0_72:       dd 0.72
f_0_3:        dd 0.3
f_66_5:       dd 66.5
f_70_5:       dd 70.5
f_0_75:       dd 0.75
f_1_45:       dd 1.45
f_0_62:       dd 0.62
f_0_985:      dd 0.985
f_0_015:      dd 0.015
f_0_992:      dd 0.992
f_0_008:      dd 0.008
f_3_8:        dd 3.8
f_0_8:        dd 0.8
f_0_95:       dd 0.95
f_18_5:       dd 18.5
f_20_5:       dd 20.5
f_27_0:       dd 27.0
f_30_0:       dd 30.0
f_0_88:       dd 0.88
f_0_12:       dd 0.12
f_0_96:       dd 0.96
f_0_04:       dd 0.04
f_0_22:       dd 0.22
f_0_65:       dd 0.65
f_0_993:      dd 0.993
f_0_6:        dd 0.6
f_0_38:       dd 0.38
f_scale_hh:   dd 0.333333343
f_fb:         dd 0.77
f_0_45:       dd 0.45
f_0_15:       dd 0.15
f_0_84:       dd 0.84
f_wet_out:    dd 0.1368          ; 0.36 * 0.38
f_dc_r:       dd 0.9993
f_67_8:       dd 67.8
f_71_4:       dd 71.4

align 8
d_tau:        dq 6.28318530717958647692
d_48k:        dq 48000.0
d_1_0:        dq 1.0
d_vib_f:      dq 4.35
d_detune:     dq 2.002

ratios_f:     dd 1.0, 2.0, 3.0, 2.756
pamps_f:      dd 1.0, 0.22, 0.08, 0.12
pad_freqs:    dd 73.416, 110.0, 146.832, 174.614, 329.628, 369.994
pad_pans:     dd -0.15, 0.18, -0.28, 0.32, -0.40, 0.38
reverb_del:   dd 1559, 1787, 2029, 2281, 2551, 2837

ping_ev:      dd 35.35, 0.25, 1174.66, 0.085, 0.08, 1.0

; NoteEvent score[36]: {t0, dur, freq, amp, pan, kind}
score_events:
    ; Act I (0-18s)
    dd  2.8, 3.4,  293.66, 0.15, -0.22, 0.0
    dd  5.6, 3.2,  440.00, 0.14,  0.24, 0.0
    dd  9.2, 3.0,  349.23, 0.13, -0.15, 0.0
    dd 12.4, 3.4,  329.63, 0.13,  0.18, 0.0
    dd 15.4, 2.8,  440.00, 0.13, -0.10, 0.0
    ; Act II (18-36s)
    dd 18.4, 1.8,  293.66, 0.14, -0.35, 0.0
    dd 19.6, 1.8,  349.23, 0.13,  0.32, 0.0
    dd 20.8, 2.0,  440.00, 0.14, -0.25, 0.0
    dd 22.2, 2.2,  523.25, 0.13,  0.28, 0.0
    dd 23.8, 2.2,  440.00, 0.13, -0.18, 0.0
    dd 25.4, 2.6,  392.00, 0.12,  0.22, 0.0
    dd 27.6, 2.4,  329.63, 0.13, -0.30, 0.0
    dd 29.6, 2.8,  440.00, 0.14,  0.26, 0.0
    dd 31.8, 3.2,  587.33, 0.14, -0.12, 0.0
    dd 33.8, 3.0,  659.25, 0.12,  0.18, 0.0
    ; Act III (36-56s)
    dd 36.2, 3.2,  739.99, 0.13, -0.32, 0.0
    dd 36.4, 0.4, 1174.66, 0.11,  0.42, 1.0
    dd 37.8, 0.4, 1479.98, 0.09, -0.38, 1.0
    dd 39.2, 3.0,  880.00, 0.12,  0.28, 0.0
    dd 40.6, 0.4, 1318.51, 0.10,  0.34, 1.0
    dd 42.0, 3.2,  659.25, 0.13, -0.22, 0.0
    dd 43.5, 0.4, 1108.73, 0.09, -0.44, 1.0
    dd 45.0, 3.4,  587.33, 0.14,  0.14, 0.0
    dd 46.6, 0.4, 1479.98, 0.09,  0.36, 1.0
    dd 48.2, 3.2,  739.99, 0.13, -0.28, 0.0
    dd 49.8, 0.4, 1760.00, 0.075, 0.25, 1.0
    dd 51.4, 3.4,  880.00, 0.12,  0.30, 0.0
    dd 53.0, 0.4, 1318.51, 0.09, -0.32, 1.0
    dd 54.4, 3.6,  659.25, 0.12, -0.10, 0.0
    ; Act IV (56-72s)
    dd 56.8, 4.2,  587.33, 0.13, -0.24, 0.0
    dd 57.2, 4.0,  739.99, 0.11,  0.24, 0.0
    dd 58.8, 0.4, 1174.66, 0.08,  0.38, 1.0
    dd 61.2, 4.2,  440.00, 0.13, -0.18, 0.0
    dd 61.6, 3.8,  659.25, 0.11,  0.22, 0.0
    dd 63.4, 0.4, 1479.98, 0.065,-0.25, 1.0
    dd 64.8, 2.8,  293.66, 0.12,  0.00, 0.0
%define NUM_SCORE_EVENTS 36

section .bss
align 16
rev_dline: resd 6 * 2840
rev_lp:    resd 6

section .text

; double x in xmm0 -> sin(x) in xmm0, cos(x) in xmm1
sincos_f64:
    movsd [rsp - 8], xmm0
    fld qword [rsp - 8]
    fsincos
    fstp qword [rsp - 8]
    fstp qword [rsp - 16]
    movsd xmm0, [rsp - 16]
    movsd xmm1, [rsp - 8]
    ret

; float x in xmm0 -> expf(x) in xmm0 (using x87 fldl2e + f2xm1 + fscale)
exp_f32:
    ucomiss xmm0, [rel f_neg88]
    ja .not_under
    xorps xmm0, xmm0
    ret
.not_under:
    minss xmm0, [rel f_pos88]
    movss [rsp - 4], xmm0
    fld dword [rsp - 4]
    fldl2e
    fmulp st1, st0
    fld st0
    frndint
    fxch st1
    fsub st0, st1
    f2xm1
    fld1
    faddp st1, st0
    fscale
    fstp st1
    fstp dword [rsp - 4]
    movss xmm0, [rsp - 4]
    ret

; float x in xmm0 -> tanhf(x) in xmm0
tanh_f32:
    ucomiss xmm0, [rel f_pos10]
    jbe .not_hi
    movss xmm0, [rel f_one]
    ret
.not_hi:
    ucomiss xmm0, [rel f_neg10]
    jae .in_rng
    movss xmm0, [rel f_neg1]
    ret
.in_rng:
    mulss xmm0, [rel f_two]
    call exp_f32
    movss xmm1, xmm0
    subss xmm0, [rel f_one]
    addss xmm1, [rel f_one]
    divss xmm0, xmm1
    ret

; smoothstep_f32(xmm0=a, xmm1=b, xmm2=x) -> xmm0
smoothstep_f32:
    subss xmm2, xmm0
    subss xmm1, xmm0
    divss xmm2, xmm1
    maxss xmm2, [rel f_zero]
    minss xmm2, [rel f_one]
    movss xmm0, xmm2
    mulss xmm0, xmm0         ; t^2
    mulss xmm2, [rel f_two]  ; 2t
    movss xmm1, [rel f_three]
    subss xmm1, xmm2         ; 3 - 2t
    mulss xmm0, xmm1
    ret

; xorshift32(rdi=&state) -> eax (new state)
xorshift32:
    mov eax, [rdi]
    mov edx, eax
    shl edx, 13
    xor eax, edx
    mov edx, eax
    shr edx, 17
    xor eax, edx
    mov edx, eax
    shl edx, 5
    xor eax, edx
    mov [rdi], eax
    ret

; add_note(rdi=lr, rsi=NoteEvent*)
; NoteEvent: +0 t0, +4 dur, +8 freq, +12 amp, +16 pan, +20 kind
add_note:
    push rbx
    push rbp
    push r12
    push r13
    push r14
    push r15
    sub rsp, 216
    ; Stack layout:
    ; [rsp+0..31]    c[4] (double)
    ; [rsp+32..63]   s[4] (double)
    ; [rsp+64..95]   re[4] (double)
    ; [rsp+96..127]  im[4] (double)
    ; [rsp+128]      vibC (double)
    ; [rsp+136]      vibS (double)
    ; [rsp+144]      vRe (double)
    ; [rsp+152]      vIm (double)
    ; [rsp+160]      panL (float)
    ; [rsp+164]      panR (float)
    ; [rsp+168]      dt (float)
    ; [rsp+172]      env (float)
    ; [rsp+176]      sig (float)

    mov r12, rdi             ; lr
    mov r13, rsi             ; ev

    ; tail = (kind < 0.5) ? 2.8 : 3.6
    movss xmm0, [r13 + 20]
    ucomiss xmm0, [rel f_half]
    jae .chime_tail
    movss xmm1, [rel f_2_8]
    jmp .got_tail
.chime_tail:
    movss xmm1, [rel f_3_6]
.got_tail:
    movss xmm0, [r13 + 0]    ; t0
    movss xmm2, xmm0
    mulss xmm2, [rel f_48k]
    cvttss2si r14d, xmm2     ; s0
    addss xmm0, [r13 + 4]    ; t0 + dur
    addss xmm0, xmm1         ; + tail
    mulss xmm0, [rel f_48k]
    cvttss2si r15d, xmm0     ; s1
    test r14d, r14d
    jns .s0_ok
    xor r14d, r14d
.s0_ok:
    cmp r15d, GW_TOTAL_FRAMES
    jle .s1_ok
    mov r15d, GW_TOTAL_FRAMES
.s1_ok:
    cmp r15d, r14d
    jle .done_note

    ; panL = sqrt(0.5*(1-pan)), panR = sqrt(0.5*(1+pan))
    movss xmm0, [rel f_one]
    subss xmm0, [r13 + 16]
    mulss xmm0, [rel f_half]
    sqrtss xmm0, xmm0
    movss [rsp + 160], xmm0

    movss xmm0, [rel f_one]
    addss xmm0, [r13 + 16]
    mulss xmm0, [rel f_half]
    sqrtss xmm0, xmm0
    movss [rsp + 164], xmm0

    ; Init 4 phasors
    xor ebx, ebx
    lea rbp, [rel ratios_f]
.init_ph:
    movss xmm0, [r13 + 8]    ; freq
    mulss xmm0, [rbp + rbx*4]
    cvtss2sd xmm0, xmm0
    mulsd xmm0, [rel d_tau]
    divsd xmm0, [rel d_48k]
    call sincos_f64
    movsd [rsp + 32 + rbx*8], xmm0 ; s[k]
    movsd [rsp + 0 + rbx*8], xmm1  ; c[k]
    movsd xmm2, [rel d_1_0]
    movsd [rsp + 64 + rbx*8], xmm2 ; re[k] = 1.0
    xorpd xmm2, xmm2
    movsd [rsp + 96 + rbx*8], xmm2 ; im[k] = 0.0
    inc ebx
    cmp ebx, 4
    jl .init_ph

    ; Vibrato phasor
    movsd xmm0, [rel d_tau]
    mulsd xmm0, [rel d_vib_f]
    divsd xmm0, [rel d_48k]
    call sincos_f64
    movsd [rsp + 136], xmm0  ; vibS
    movsd [rsp + 128], xmm1  ; vibC
    movsd xmm2, [rel d_1_0]
    movsd [rsp + 144], xmm2  ; vRe = 1.0
    xorpd xmm2, xmm2
    movsd [rsp + 152], xmm2  ; vIm = 0.0

    mov ebx, r14d            ; i = s0
.sample_loop:
    mov eax, ebx
    sub eax, r14d
    cvtsi2ss xmm0, eax
    divss xmm0, [rel f_48k]
    movss [rsp + 168], xmm0  ; dt

    movss xmm1, [r13 + 20]   ; kind
    ucomiss xmm1, [rel f_half]
    jae .chime_env

    ; Bowed env: atk = 1 - exp(-dt * 4.8)
    mulss xmm0, [rel f_4_8]
    xorps xmm0, [rel sign_mask]
    call exp_f32
    movss xmm1, [rel f_one]
    subss xmm1, xmm0
    movss [rsp + 172], xmm1  ; atk

    movss xmm0, [rsp + 168]  ; dt
    ucomiss xmm0, [r13 + 4]  ; dt > dur
    jbe .no_rel
    subss xmm0, [r13 + 4]
    mulss xmm0, [rel f_1_35]
    xorps xmm0, [rel sign_mask]
    call exp_f32
    mulss xmm0, [rsp + 172]
    movss [rsp + 172], xmm0
.no_rel:
    movss xmm0, [rel f_0_25]
    movss xmm1, [rel f_0_9]
    movss xmm2, [rsp + 168]
    call smoothstep_f32
    cvtsd2ss xmm1, [rsp + 152] ; vIm
    mulss xmm0, xmm1
    mulss xmm0, [rel f_0_06]
    addss xmm0, [rel f_one]
    mulss xmm0, [rsp + 172]
    movss [rsp + 172], xmm0  ; env
    jmp .got_env

.chime_env:
    mulss xmm0, [rel f_260]
    xorps xmm0, [rel sign_mask]
    call exp_f32
    movss xmm1, [rel f_one]
    subss xmm1, xmm0
    movss [rsp + 172], xmm1  ; atk
    movss xmm0, [rsp + 168]
    mulss xmm0, [rel f_1_15]
    xorps xmm0, [rel sign_mask]
    call exp_f32
    mulss xmm0, [rsp + 172]
    movss [rsp + 172], xmm0

.got_env:
    xorps xmm0, xmm0
    movss [rsp + 176], xmm0  ; sig = 0.0
    xor ebp, ebp             ; k = 0
.harm_loop:
    movsd xmm0, [rsp + 64 + rbp*8] ; re
    movsd xmm1, [rsp + 96 + rbp*8] ; im
    movsd xmm2, [rsp + 0 + rbp*8]  ; c
    movsd xmm3, [rsp + 32 + rbp*8] ; s
    movsd xmm4, xmm0
    mulsd xmm4, xmm2         ; re*c
    movsd xmm5, xmm1
    mulsd xmm5, xmm3         ; im*s
    subsd xmm4, xmm5         ; nr
    mulsd xmm0, xmm3         ; re*s
    mulsd xmm1, xmm2         ; im*c
    addsd xmm0, xmm1         ; ni
    movsd [rsp + 64 + rbp*8], xmm4
    movsd [rsp + 96 + rbp*8], xmm0

    cvtsd2ss xmm6, xmm0      ; (float)ni
    lea rax, [rel pamps_f]
    mulss xmm6, [rax + rbp*4]

    movss xmm1, [r13 + 20]
    ucomiss xmm1, [rel f_half]
    jae .chime_decay
    cmp ebp, 3
    jne .add_harm
    movss xmm0, [rsp + 168]
    mulss xmm0, [rel f_2_5]
    xorps xmm0, [rel sign_mask]
    movss [rsp + 180], xmm6
    call exp_f32
    movss xmm6, [rsp + 180]
    mulss xmm6, xmm0
    jmp .add_harm
.chime_decay:
    test ebp, ebp
    jz .add_harm
    cvtsi2ss xmm0, ebp
    mulss xmm0, xmm0
    mulss xmm0, [rel f_0_4]
    mulss xmm0, [rsp + 168]
    xorps xmm0, [rel sign_mask]
    movss [rsp + 180], xmm6
    call exp_f32
    movss xmm6, [rsp + 180]
    mulss xmm6, xmm0
.add_harm:
    addss xmm6, [rsp + 176]
    movss [rsp + 176], xmm6
    inc ebp
    cmp ebp, 4
    jl .harm_loop

    ; Periodic normalization every 1024 samples
    test ebx, 1023
    jnz .skip_norm
    xor ebp, ebp
.norm_k:
    movsd xmm0, [rsp + 64 + rbp*8]
    movsd xmm1, [rsp + 96 + rbp*8]
    movsd xmm2, xmm0
    mulsd xmm2, xmm2
    movsd xmm3, xmm1
    mulsd xmm3, xmm3
    addsd xmm2, xmm3
    sqrtsd xmm2, xmm2
    movsd xmm3, [rel d_1_0]
    divsd xmm3, xmm2
    mulsd xmm0, xmm3
    mulsd xmm1, xmm3
    movsd [rsp + 64 + rbp*8], xmm0
    movsd [rsp + 96 + rbp*8], xmm1
    inc ebp
    cmp ebp, 4
    jl .norm_k

    movsd xmm0, [rsp + 144]
    movsd xmm1, [rsp + 152]
    movsd xmm2, xmm0
    mulsd xmm2, xmm2
    movsd xmm3, xmm1
    mulsd xmm3, xmm3
    addsd xmm2, xmm3
    sqrtsd xmm2, xmm2
    movsd xmm3, [rel d_1_0]
    divsd xmm3, xmm2
    mulsd xmm0, xmm3
    mulsd xmm1, xmm3
    movsd [rsp + 144], xmm0
    movsd [rsp + 152], xmm1
.skip_norm:
    ; Rotate vibrato phasor
    movsd xmm0, [rsp + 144]
    movsd xmm1, [rsp + 152]
    movsd xmm2, xmm0
    mulsd xmm2, [rsp + 128]
    movsd xmm3, xmm1
    mulsd xmm3, [rsp + 136]
    subsd xmm2, xmm3
    mulsd xmm0, [rsp + 136]
    mulsd xmm1, [rsp + 128]
    addsd xmm0, xmm1
    movsd [rsp + 144], xmm2
    movsd [rsp + 152], xmm0

    ; val = sig * env * amp
    movss xmm0, [rsp + 176]
    mulss xmm0, [rsp + 172]
    mulss xmm0, [r13 + 12]
    movss xmm1, xmm0
    mulss xmm0, [rsp + 160]
    mulss xmm1, [rsp + 164]
    movsxd rax, ebx
    addss xmm0, [r12 + rax*8]
    addss xmm1, [r12 + rax*8 + 4]
    movss [r12 + rax*8], xmm0
    movss [r12 + rax*8 + 4], xmm1

    inc ebx
    cmp ebx, r15d
    jl .sample_loop

.done_note:
    add rsp, 216
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbp
    pop rbx
    ret

; add_pad_bed(rdi=lr)
add_pad_bed:
    push rbx
    push rbp
    push r12
    push r13
    push r14
    sub rsp, 448
    ; Stack layout (6 voices * 8 doubles):
    ; [rsp+0..47]    c[6]
    ; [rsp+48..95]   s[6]
    ; [rsp+96..143]  re[6]
    ; [rsp+144..191] im[6]
    ; [rsp+192..239] c2[6]
    ; [rsp+240..287] s2[6]
    ; [rsp+288..335] re2[6]
    ; [rsp+336..383] im2[6]
    ; [rsp+384..407] weights[6] (float)
    ; [rsp+408]      t (float)
    ; [rsp+412]      masterFade (float)

    mov r12, rdi
    xor ebx, ebx
.pad_init:
    lea rax, [rel pad_freqs]
    movss xmm0, [rax + rbx*4]
    cvtss2sd xmm0, xmm0
    mulsd xmm0, [rel d_tau]
    divsd xmm0, [rel d_48k]
    movsd [rsp + 416], xmm0
    call sincos_f64
    movsd [rsp + 48 + rbx*8], xmm0 ; s
    movsd [rsp + 0 + rbx*8], xmm1  ; c
    movsd xmm2, [rel d_1_0]
    movsd [rsp + 96 + rbx*8], xmm2 ; re = 1
    xorpd xmm2, xmm2
    movsd [rsp + 144 + rbx*8], xmm2 ; im = 0

    movsd xmm0, [rsp + 416]
    mulsd xmm0, [rel d_detune]
    call sincos_f64
    movsd [rsp + 240 + rbx*8], xmm0 ; s2
    movsd [rsp + 192 + rbx*8], xmm1 ; c2
    xorpd xmm2, xmm2
    movsd [rsp + 288 + rbx*8], xmm2 ; re2 = 0
    movsd xmm2, [rel d_1_0]
    movsd [rsp + 336 + rbx*8], xmm2 ; im2 = 1

    inc ebx
    cmp ebx, 6
    jl .pad_init

    xor r13d, r13d           ; i = 0
.pad_loop:
    cvtsi2ss xmm0, r13d
    divss xmm0, [rel f_48k]
    movss [rsp + 408], xmm0  ; t

    movss xmm2, xmm0
    movss xmm0, [rel f_0_2]
    movss xmm1, [rel f_3_0]
    call smoothstep_f32
    movss [rsp + 412], xmm0

    movss xmm0, [rel f_64_0]
    movss xmm1, [rel f_69_5]
    movss xmm2, [rsp + 408]
    call smoothstep_f32
    movss xmm1, [rel f_one]
    subss xmm1, xmm0
    mulss xmm1, [rsp + 412]
    ucomiss xmm1, [rel f_eps_fade]
    jbe .pad_next
    movss [rsp + 412], xmm1  ; masterFade

    movss xmm0, [rel f_33_0]
    movss xmm1, [rel f_39_0]
    movss xmm2, [rsp + 408]
    call smoothstep_f32
    movss [rsp + 416], xmm0  ; actIII

    ; w0 = 0.11 * (1 - 0.35 * actIII)
    mulss xmm0, [rel f_w0_sub]
    movss xmm1, [rel f_one]
    subss xmm1, xmm0
    mulss xmm1, [rel f_w0]
    movss [rsp + 384], xmm1
    ; w1 = 0.09
    movss xmm1, [rel f_w1]
    movss [rsp + 388], xmm1
    ; w2 = 0.08 * smoothstep(4, 12, t)
    movss xmm0, [rel f_4_0]
    movss xmm1, [rel f_12_0]
    movss xmm2, [rsp + 408]
    call smoothstep_f32
    mulss xmm0, [rel f_w2]
    movss [rsp + 392], xmm0
    ; w3 = 0.06 * smoothstep(6, 14, t) * (1 - smoothstep(31, 36.5, t))
    movss xmm0, [rel f_6_0]
    movss xmm1, [rel f_14_0]
    movss xmm2, [rsp + 408]
    call smoothstep_f32
    movss [rsp + 420], xmm0
    movss xmm0, [rel f_31_0]
    movss xmm1, [rel f_36_5]
    movss xmm2, [rsp + 408]
    call smoothstep_f32
    movss xmm1, [rel f_one]
    subss xmm1, xmm0
    mulss xmm1, [rsp + 420]
    mulss xmm1, [rel f_w3]
    movss [rsp + 396], xmm1
    ; w4 = 0.055 * smoothstep(22, 34, t)
    movss xmm0, [rel f_22_0]
    movss xmm1, [rel f_34_0]
    movss xmm2, [rsp + 408]
    call smoothstep_f32
    mulss xmm0, [rel f_w4]
    movss [rsp + 400], xmm0
    ; w5 = 0.065 * actIII
    movss xmm0, [rsp + 416]
    mulss xmm0, [rel f_w5]
    movss [rsp + 404], xmm0

    xorps xmm6, xmm6         ; l = 0
    xorps xmm7, xmm7         ; r = 0
    xor ebx, ebx
    lea rbp, [rel pad_pans]
.pad_voices:
    movsd xmm0, [rsp + 96 + rbx*8]
    movsd xmm1, [rsp + 144 + rbx*8]
    movsd xmm2, [rsp + 0 + rbx*8]
    movsd xmm3, [rsp + 48 + rbx*8]
    movsd xmm4, xmm0
    mulsd xmm4, xmm2
    movsd xmm5, xmm1
    mulsd xmm5, xmm3
    subsd xmm4, xmm5
    mulsd xmm0, xmm3
    mulsd xmm1, xmm2
    addsd xmm0, xmm1
    movsd [rsp + 96 + rbx*8], xmm4
    movsd [rsp + 144 + rbx*8], xmm0
    cvtsd2ss xmm8, xmm0      ; ni

    movsd xmm0, [rsp + 288 + rbx*8]
    movsd xmm1, [rsp + 336 + rbx*8]
    movsd xmm2, [rsp + 192 + rbx*8]
    movsd xmm3, [rsp + 240 + rbx*8]
    movsd xmm4, xmm0
    mulsd xmm4, xmm2
    movsd xmm5, xmm1
    mulsd xmm5, xmm3
    subsd xmm4, xmm5
    mulsd xmm0, xmm3
    mulsd xmm1, xmm2
    addsd xmm0, xmm1
    movsd [rsp + 288 + rbx*8], xmm4
    movsd [rsp + 336 + rbx*8], xmm0
    cvtsd2ss xmm9, xmm0      ; ni2
    mulss xmm9, [rel f_0_25]
    addss xmm8, xmm9
    mulss xmm8, [rsp + 384 + rbx*4]
    mulss xmm8, [rsp + 412]  ; sig

    movss xmm10, [rbp + rbx*4]
    movss xmm11, [rel f_one]
    subss xmm11, xmm10
    mulss xmm11, [rel f_half]
    sqrtss xmm11, xmm11      ; pL
    mulss xmm11, xmm8
    addss xmm6, xmm11

    movss xmm11, [rel f_one]
    addss xmm11, xmm10
    mulss xmm11, [rel f_half]
    sqrtss xmm11, xmm11      ; pR
    mulss xmm11, xmm8
    addss xmm7, xmm11

    inc ebx
    cmp ebx, 6
    jl .pad_voices

    movsxd rax, r13d
    addss xmm6, [r12 + rax*8]
    addss xmm7, [r12 + rax*8 + 4]
    movss [r12 + rax*8], xmm6
    movss [r12 + rax*8 + 4], xmm7

    test r13d, 1023
    jnz .pad_next
    xor ebx, ebx
.pad_norm:
    movsd xmm0, [rsp + 96 + rbx*8]
    movsd xmm1, [rsp + 144 + rbx*8]
    movsd xmm2, xmm0
    mulsd xmm2, xmm2
    movsd xmm3, xmm1
    mulsd xmm3, xmm3
    addsd xmm2, xmm3
    sqrtsd xmm2, xmm2
    movsd xmm3, [rel d_1_0]
    divsd xmm3, xmm2
    mulsd xmm0, xmm3
    mulsd xmm1, xmm3
    movsd [rsp + 96 + rbx*8], xmm0
    movsd [rsp + 144 + rbx*8], xmm1

    movsd xmm0, [rsp + 288 + rbx*8]
    movsd xmm1, [rsp + 336 + rbx*8]
    movsd xmm2, xmm0
    mulsd xmm2, xmm2
    movsd xmm3, xmm1
    mulsd xmm3, xmm3
    addsd xmm2, xmm3
    sqrtsd xmm2, xmm2
    movsd xmm3, [rel d_1_0]
    divsd xmm3, xmm2
    mulsd xmm0, xmm3
    mulsd xmm1, xmm3
    movsd [rsp + 288 + rbx*8], xmm0
    movsd [rsp + 336 + rbx*8], xmm1
    inc ebx
    cmp ebx, 6
    jl .pad_norm

.pad_next:
    inc r13d
    cmp r13d, GW_TOTAL_FRAMES
    jl .pad_loop

    add rsp, 448
    pop r14
    pop r13
    pop r12
    pop rbp
    pop rbx
    ret

; add_workshop_ambience(rdi=lr)
add_workshop_ambience:
    push rbx
    push rbp
    push r12
    sub rsp, 64
    ; [rsp+0] rng (dword)
    ; [rsp+4] lpL1, [rsp+8] lpL2, [rsp+12] lpR1, [rsp+16] lpR2
    ; [rsp+20] bp1, [rsp+24] bp2, [rsp+28] crEnv, [rsp+32] crTone
    ; [rsp+36] t, [rsp+40] nL, [rsp+44] nR, [rsp+48] furnLevel

    mov r12, rdi
    mov dword [rsp + 0], 0x064B1A55
    xor eax, eax
    mov [rsp + 4], rax
    mov [rsp + 12], rax
    mov [rsp + 20], rax
    mov [rsp + 28], rax

    xor ebx, ebx
.amb_loop:
    cvtsi2ss xmm0, ebx
    divss xmm0, [rel f_48k]
    movss [rsp + 36], xmm0

    lea rdi, [rsp + 0]
    call xorshift32
    cvtsi2ss xmm0, eax
    mulss xmm0, [rel f_inv2p31]
    movss [rsp + 40], xmm0   ; nL

    lea rdi, [rsp + 0]
    call xorshift32
    cvtsi2ss xmm0, eax
    mulss xmm0, [rel f_inv2p31]
    movss [rsp + 44], xmm0   ; nR

    ; furnLevel = (1 - 0.72*ss(26,40,t)) * ss(0.3,2.5,t) * (1 - ss(66.5,70.5,t))
    movss xmm0, [rel f_26_0]
    movss xmm1, [rel f_40_0]
    movss xmm2, [rsp + 36]
    call smoothstep_f32
    mulss xmm0, [rel f_0_72]
    movss xmm1, [rel f_one]
    subss xmm1, xmm0
    movss [rsp + 48], xmm1

    movss xmm0, [rel f_0_3]
    movss xmm1, [rel f_2_5]
    movss xmm2, [rsp + 36]
    call smoothstep_f32
    mulss xmm0, [rsp + 48]
    movss [rsp + 48], xmm0

    movss xmm0, [rel f_66_5]
    movss xmm1, [rel f_70_5]
    movss xmm2, [rsp + 36]
    call smoothstep_f32
    movss xmm1, [rel f_one]
    subss xmm1, xmm0
    mulss xmm1, [rsp + 48]
    movss [rsp + 48], xmm1   ; furnLevel

    ; turb = 0.75 + 0.25 * sin(t*1.45) * cos(t*0.62)
    movss xmm0, [rsp + 36]
    mulss xmm0, [rel f_1_45]
    cvtss2sd xmm0, xmm0
    call sincos_f64
    cvtsd2ss xmm0, xmm0
    movss [rsp + 52], xmm0
    movss xmm0, [rsp + 36]
    mulss xmm0, [rel f_0_62]
    cvtss2sd xmm0, xmm0
    call sincos_f64
    cvtsd2ss xmm1, xmm1
    mulss xmm1, [rsp + 52]
    mulss xmm1, [rel f_0_25]
    addss xmm1, [rel f_0_75] ; turb

    ; lp updates
    movss xmm2, [rsp + 4]    ; lpL1
    mulss xmm2, [rel f_0_985]
    movss xmm3, [rsp + 40]
    mulss xmm3, [rel f_0_015]
    addss xmm2, xmm3
    movss [rsp + 4], xmm2

    movss xmm3, [rsp + 8]    ; lpL2
    mulss xmm3, [rel f_0_992]
    movss xmm4, xmm2
    mulss xmm4, [rel f_0_008]
    addss xmm3, xmm4
    movss [rsp + 8], xmm3

    movss xmm4, [rsp + 12]   ; lpR1
    mulss xmm4, [rel f_0_985]
    movss xmm5, [rsp + 44]
    mulss xmm5, [rel f_0_015]
    addss xmm4, xmm5
    movss [rsp + 12], xmm4

    movss xmm5, [rsp + 16]   ; lpR2
    mulss xmm5, [rel f_0_992]
    movss xmm6, xmm4
    mulss xmm6, [rel f_0_008]
    addss xmm5, xmm6
    movss [rsp + 16], xmm5

    mulss xmm3, [rel f_3_8]
    mulss xmm2, [rel f_0_8]
    addss xmm3, xmm2
    mulss xmm3, [rsp + 48]
    mulss xmm3, xmm1
    mulss xmm3, [rel f_0_95] ; roarL

    mulss xmm5, [rel f_3_8]
    mulss xmm4, [rel f_0_8]
    addss xmm5, xmm4
    mulss xmm5, [rsp + 48]
    mulss xmm5, xmm1
    mulss xmm5, [rel f_0_72] ; roarR
    movss [rsp + 52], xmm3
    movss [rsp + 56], xmm5

    ; breathEnv = ss(18.5,20.5,t)*(1-ss(27,30,t))
    movss xmm0, [rel f_18_5]
    movss xmm1, [rel f_20_5]
    movss xmm2, [rsp + 36]
    call smoothstep_f32
    movss [rsp + 60], xmm0
    movss xmm0, [rel f_27_0]
    movss xmm1, [rel f_30_0]
    movss xmm2, [rsp + 36]
    call smoothstep_f32
    movss xmm1, [rel f_one]
    subss xmm1, xmm0
    mulss xmm1, [rsp + 60]   ; breathEnv

    movss xmm2, [rsp + 40]
    addss xmm2, [rsp + 44]
    mulss xmm2, [rel f_half] ; nMid
    movss xmm3, [rsp + 20]
    mulss xmm3, [rel f_0_88]
    mulss xmm2, [rel f_0_12]
    addss xmm3, xmm2
    movss [rsp + 20], xmm3
    movss xmm4, [rsp + 24]
    mulss xmm4, [rel f_0_96]
    movss xmm5, xmm3
    mulss xmm5, [rel f_0_04]
    addss xmm4, xmm5
    movss [rsp + 24], xmm4
    subss xmm3, xmm4
    mulss xmm3, xmm1
    mulss xmm3, [rel f_0_22] ; breath

    ; crackle
    movss xmm0, [rsp + 36]
    ucomiss xmm0, [rel f_34_0]
    jae .no_crack
    lea rdi, [rsp + 0]
    call xorshift32
    test eax, 8191
    jnz .no_crack
    movss xmm0, [rel f_0_08] ; wait - reuse f_w2 (0.08)!
    mulss xmm0, [rsp + 48]
    movss [rsp + 28], xmm0
    xor eax, eax
    mov [rsp + 32], eax
.no_crack:
    movss xmm0, [rsp + 32]
    mulss xmm0, [rel f_0_65]
    movss xmm1, [rsp + 40]
    mulss xmm1, [rsp + 28]
    addss xmm0, xmm1
    movss [rsp + 32], xmm0
    movss xmm1, [rsp + 28]
    mulss xmm1, [rel f_0_993]
    movss [rsp + 28], xmm1

    movsxd rax, ebx
    movss xmm4, [rsp + 52]   ; roarL
    addss xmm4, xmm3         ; + breath
    addss xmm4, xmm0         ; + crackleTone
    addss xmm4, [r12 + rax*8]
    movss [r12 + rax*8], xmm4

    movss xmm5, [rsp + 56]   ; roarR
    mulss xmm3, [rel f_0_95]
    addss xmm5, xmm3
    mulss xmm0, [rel f_0_6]
    addss xmm5, xmm0
    addss xmm5, [r12 + rax*8 + 4]
    movss [r12 + rax*8 + 4], xmm5

    inc ebx
    cmp ebx, GW_TOTAL_FRAMES
    jl .amb_loop

    mov rdi, r12
    lea rsi, [rel ping_ev]
    call add_note

    add rsp, 64
    pop r12
    pop rbp
    pop rbx
    ret

; apply_hall_reverb(rdi=lr)
apply_hall_reverb:
    push rbx
    push rbp
    push r12
    sub rsp, 64
    ; [rsp+0..23] idx[6] (int)
    ; [rsp+24..47] tap[6] (float)
    mov r12, rdi

    lea rdi, [rel rev_dline]
    xor eax, eax
    mov ecx, (6 * 2840) / 2
    rep stosq
    lea rdi, [rel rev_lp]
    mov ecx, 6
    rep stosd
    xor eax, eax
    mov [rsp + 0], rax
    mov [rsp + 8], rax
    mov [rsp + 16], rax

    lea rbx, [rel rev_dline]
    lea rbp, [rel rev_lp]
    xor ecx, ecx             ; i = 0
.rev_loop:
    movss xmm0, [r12 + rcx*8]     ; inL
    movss xmm1, [r12 + rcx*8 + 4] ; inR
    movss xmm2, xmm0
    addss xmm2, xmm1
    mulss xmm2, [rel f_half]      ; inMono

    xorps xmm3, xmm3              ; sum = 0
    xor edx, edx                  ; k = 0
.tap_loop:
    imul r8d, edx, 2840
    add r8d, [rsp + rdx*4]
    movss xmm4, [rbx + r8*4]      ; raw
    movss xmm5, [rbp + rdx*4]     ; lp[k]
    mulss xmm5, [rel f_0_62]
    mulss xmm4, [rel f_0_38]
    addss xmm5, xmm4
    movss [rbp + rdx*4], xmm5
    movss [rsp + 24 + rdx*4], xmm5
    addss xmm3, xmm5
    inc edx
    cmp edx, 6
    jl .tap_loop

    mulss xmm3, [rel f_scale_hh]  ; scale = sum * (2/6)
    xorps xmm4, xmm4              ; outL
    xorps xmm5, xmm5              ; outR
    movss xmm6, xmm2
    mulss xmm6, [rel f_0_15]      ; inMono * 0.15

    xor edx, edx
    lea r9, [rel reverb_del]
.fb_loop:
    movss xmm7, [rsp + 24 + rdx*4]
    movss xmm8, xmm7
    subss xmm8, xmm3
    mulss xmm8, [rel f_fb]
    test edx, 1
    jz .even_k
    movss xmm9, xmm1              ; inR
    addss xmm5, xmm7              ; outR += tap
    jmp .mix_in
.even_k:
    movss xmm9, xmm0              ; inL
    addss xmm4, xmm7              ; outL += tap
.mix_in:
    mulss xmm9, [rel f_0_45]
    addss xmm8, xmm9
    addss xmm8, xmm6

    imul r8d, edx, 2840
    mov eax, [rsp + rdx*4]
    add r8d, eax
    movss [rbx + r8*4], xmm8
    inc eax
    cmp eax, [r9 + rdx*4]
    jl .idx_ok
    xor eax, eax
.idx_ok:
    mov [rsp + rdx*4], eax
    inc edx
    cmp edx, 6
    jl .fb_loop

    mulss xmm0, [rel f_0_84]
    mulss xmm4, [rel f_wet_out]
    addss xmm0, xmm4
    movss [r12 + rcx*8], xmm0

    mulss xmm1, [rel f_0_84]
    mulss xmm5, [rel f_wet_out]
    addss xmm1, xmm5
    movss [r12 + rcx*8 + 4], xmm1

    inc ecx
    cmp ecx, GW_TOTAL_FRAMES
    jl .rev_loop

    add rsp, 64
    pop r12
    pop rbp
    pop rbx
    ret

; gw_synth_audio(rdi=out_lr, esi=include_ambience)
global gw_synth_audio
gw_synth_audio:
    push rbx
    push rbp
    push r12
    push r13
    sub rsp, 40

    mov r12, rdi             ; out_lr
    mov r13d, esi            ; include_ambience

    ; Zero out_lr
    xor eax, eax
    mov ecx, GW_TOTAL_SAMPLES / 2
    rep stosq

    mov rdi, r12
    call add_pad_bed

    xor ebx, ebx
    lea rbp, [rel score_events]
.notes_loop:
    mov rdi, r12
    mov rsi, rbp
    call add_note
    add rbp, 24
    inc ebx
    cmp ebx, NUM_SCORE_EVENTS
    jl .notes_loop

    test r13d, r13d
    jz .no_amb
    mov rdi, r12
    call add_workshop_ambience
.no_amb:
    mov rdi, r12
    call apply_hall_reverb

    ; DC blocker + fade envelope + soft limiter
    xorps xmm0, xmm0
    movss [rsp + 0], xmm0    ; xPrevL
    movss [rsp + 4], xmm0    ; yPrevL
    movss [rsp + 8], xmm0    ; xPrevR
    movss [rsp + 12], xmm0   ; yPrevR

    xor ebx, ebx
.post_loop:
    cvtsi2ss xmm0, ebx
    divss xmm0, [rel f_48k]
    movss [rsp + 16], xmm0   ; t

    movss xmm2, xmm0
    xorps xmm0, xmm0
    movss xmm1, [rel f_0_45]
    call smoothstep_f32
    movss [rsp + 20], xmm0

    movss xmm0, [rel f_67_8]
    movss xmm1, [rel f_71_4]
    movss xmm2, [rsp + 16]
    call smoothstep_f32
    movss xmm1, [rel f_one]
    subss xmm1, xmm0
    mulss xmm1, [rsp + 20]
    movss [rsp + 20], xmm1   ; env

    ; Left DC block & tanh(dcL * 1.45) * env
    movss xmm0, [r12 + rbx*8]     ; xL
    movss xmm1, xmm0
    subss xmm1, [rsp + 0]         ; xL - xPrevL
    movss [rsp + 0], xmm0
    movss xmm2, [rsp + 4]
    mulss xmm2, [rel f_dc_r]
    addss xmm1, xmm2
    movss [rsp + 4], xmm1
    mulss xmm1, [rel f_1_45]
    movss xmm0, xmm1
    call tanh_f32
    mulss xmm0, [rsp + 20]
    movss [r12 + rbx*8], xmm0

    ; Right DC block & tanh(dcR * 1.45) * env
    movss xmm0, [r12 + rbx*8 + 4] ; xR
    movss xmm1, xmm0
    subss xmm1, [rsp + 8]
    movss [rsp + 8], xmm0
    movss xmm2, [rsp + 12]
    mulss xmm2, [rel f_dc_r]
    addss xmm1, xmm2
    movss [rsp + 12], xmm1
    mulss xmm1, [rel f_1_45]
    movss xmm0, xmm1
    call tanh_f32
    mulss xmm0, [rsp + 20]
    movss [r12 + rbx*8 + 4], xmm0

    inc ebx
    cmp ebx, GW_TOTAL_FRAMES
    jl .post_loop

    add rsp, 40
    pop r13
    pop r12
    pop rbp
    pop rbx
    ret

section .rodata
align 16
sign_mask:    dd 0x80000000, 0, 0, 0
f_0_08:       equ f_w2

; ============================================================================
; Mangue/src/score.asm — Pure x86-64 NASM Audio Synth (no libc math / no libm)
; Brazilian Coastal Chamber Score + Estuarine Ambience (48 kHz Stereo Float32)
; ============================================================================

%define AUDIO_SR            48000
%define AUDIO_SECONDS       72
%define AUDIO_TOTAL_FRAMES  (AUDIO_SR * AUDIO_SECONDS)
%define KS_CAP              1024
%define BIQUAD_SZ           36
%define KSVOICE_SZ          4120

; AudioState struct offsets
%define AS_AMB      0       ; int32
%define AS_SIDX     8       ; uint64
%define AS_RNG      16      ; uint32
%define AS_BASS_PH  20      ; float
%define AS_BASS_FR  24      ; float
%define AS_RAB_PH   28      ; float
%define AS_RAB_FR   32      ; float
%define AS_RAB_VPH  36      ; float
%define AS_RAB_B1   40      ; Biquad (36)
%define AS_RAB_B2   76      ; Biquad (36)
%define AS_RAB_LP   112     ; Biquad (36)
%define AS_RAB_RBP  148     ; Biquad (36)
%define AS_KS       184     ; KSVoice[4] (16480)
%define AS_KS_NEXT  16664   ; int32
%define AS_LAST_HB  16668   ; int32
%define AS_ALF_T    16672   ; float
%define AS_ALF_VEL  16676   ; float
%define AS_ALF_P1   16680   ; float
%define AS_ALF_P2   16684   ; float
%define AS_CLV_T    16688   ; float
%define AS_CLV_VEL  16692   ; float
%define AS_CLV_PAN  16696   ; float
%define AS_PINK0    16700   ; float
%define AS_PINK1    16704   ; float
%define AS_PINK2    16708   ; float
%define AS_WLP1     16712   ; float
%define AS_WLP2     16716   ; float
%define AS_BRZ_BP   16720   ; Biquad (36)
%define AS_FROG_T   16756   ; float
%define AS_DROP_T   16760   ; float
%define AS_DROP_PAN 16764   ; float
%define AS_REV0     16768   ; float[1487] (5948)
%define AS_REV1     22716   ; float[1901] (7604)
%define AS_REV2     30320   ; float[2371] (9484)
%define AS_REV3     39804   ; float[2857] (11428)
%define AS_R0       51232   ; int32
%define AS_R1       51236   ; int32
%define AS_R2       51240   ; int32
%define AS_R3       51244   ; int32
%define AS_RLP0     51248   ; float
%define AS_RLP1     51252   ; float
%define AS_RLP2     51256   ; float
%define AS_RLP3     51260   ; float
%define AS_DCX0     51264   ; float
%define AS_DCX1     51268   ; float
%define AS_DCY0     51272   ; float
%define AS_DCY1     51276   ; float
%define AS_SIZE     51280

; KSVoice internal offsets
%define KS_BUF      0
%define KS_IDX      4096
%define KS_PERIOD   4100
%define KS_PREV     4104
%define KS_DAMP     4108
%define KS_PAN      4112
%define KS_GAIN     4116

section .rodata
align 16
f_zero:     dd 0.0
f_one:      dd 1.0
f_two:      dd 2.0
f_half:     dd 0.5
f_pi:       dd 3.14159265
f_2pi:      dd 6.28318530
f_sr:       dd 48000.0
f_inv_sr:   dd 0.0000208333333
f_neg88:    dd -88.0
f_10:       dd 10.0
f_neg10:    dd -10.0
f_neg1:     dd -1.0
f_69:       dd 69.0
f_12:       dd 12.0
f_440:      dd 440.0
f_38:       dd 38.0
f_62:       dd 62.0
f_330:      dd 330.0
f_2_3:      dd 2.3
f_910:      dd 910.0
f_2_8:      dd 2.8
f_3400:     dd 3400.0
f_0_707:    dd 0.707
f_2100:     dd 2100.0
f_1_8:      dd 1.8
f_1050:     dd 1050.0
f_1_2:      dd 1.2
f_hashnorm: dd 0.000000059604644775390625 ; 1 / 16777216.0
f_randnorm: dd 0.000000000465661287307739 ; 1 / 2147483648.0
f_4:        dd 4.0
f_1020:     dd 1020.0
f_1024:     dd 1024.0
f_0_9965:   dd 0.9965
f_0_68:     dd 0.68
f_0_32:     dd 0.32
f_0_52:     dd 0.52
f_0_48:     dd 0.48
f_1em4:     dd 0.0001
f_3:        dd 3.0
f_0_4:      dd 0.4
f_67_5:     dd 67.5
f_38_0:     dd 38.0
f_54_0:     dd 54.0
f_56_0:     dd 56.0
f_0_45:     dd 0.45
f_0_55:     dd 0.55
f_0_14:     dd 0.14
f_0_05:     dd 0.05
f_0_35:     dd 0.35
f_0_7:      dd 0.7
f_3_5:      dd 3.5
f_62_5:     dd 62.5
f_18_0:     dd 18.0
f_36_0:     dd 36.0
f_0_92:     dd 0.92
f_0_58:     dd 0.58
f_6_5:      dd 6.5
f_16_0:     dd 16.0
f_40_0:     dd 40.0
f_0_02:     dd 0.02
f_0_62:     dd 0.62
f_5_0:      dd 5.0
f_60_0:     dd 60.0
f_0_16:     dd 0.16
f_0_09:     dd 0.09
f_0_28:     dd 0.28
f_neg0_28:  dd -0.28
f_66_0:     dd 66.0
f_1_4:      dd 1.4
f_34_0:     dd 34.0
f_69_0:     dd 69.0
f_2_5:      dd 2.5
f_3_0:      dd 3.0
f_65_0:     dd 65.0
f_70_8:     dd 70.8
f_0_36:     dd 0.36
f_0_22:     dd 0.22
f_22_0:     dd 22.0
f_5_25:     dd 5.25
f_0_0065:   dd 0.0065
f_0_65:     dd 0.65
f_1_15:     dd 1.15
f_0_85:     dd 0.85
f_0_56:     dd 0.56
f_0_44:     dd 0.44
f_0_82:     dd 0.82
f_47_0:     dd 47.0
f_neg32:    dd -32.0
f_75_0:     dd 75.0
f_78_0:     dd 78.0
f_neg38:    dd -38.0
f_neg95:    dd -95.0
f_0_25:     dd 0.25
f_neg5_2:   dd -5.2
f_neg11:    dd -11.0
f_0_38:     dd 0.38
f_860:      dd 860.0
f_2240:     dd 2240.0
f_neg46:    dd -46.0
f_0_997:    dd 0.997
f_0_029:    dd 0.029
f_0_985:    dd 0.985
f_0_032:    dd 0.032
f_0_950:    dd 0.950
f_0_048:    dd 0.048
f_neg0_012: dd -0.012
f_26_0:     dd 26.0
f_0_21:     dd 0.21
f_0_47:     dd 0.47
f_0_27:     dd 0.27
f_1_9:      dd 1.9
f_0_012:    dd 0.012
f_0_035:    dd 0.035
f_0_010:    dd 0.010
f_0_030:    dd 0.030
f_0_06:     dd 0.06
f_0_18:     dd 0.18
f_0_014:    dd 0.014
f_44_0:     dd 44.0
f_0_9:      dd 0.9
f_820:      dd 820.0
f_850:      dd 850.0
f_neg120:   dd -120.0
f_0_045:    dd 0.045
f_20_0:     dd 20.0
f_14_0:     dd 14.0
f_1_15f:    dd 1.15
f_24_0:     dd 24.0
f_4280:     dd 4280.0
f_0_018:    dd 0.018
f_0_8:      dd 0.8
f_0_41:     dd 0.41
f_21_0:     dd 21.0
f_4840:     dd 4840.0
f_0_015:    dd 0.015
f_520:      dd 520.0
f_160:      dd 160.0
f_0_75:     dd 0.75
f_0_40:     dd 0.40
f_0_15:     dd 0.15
f_0_72:     dd 0.72
f_0_3:      dd 0.3
f_0_24:     dd 0.24
f_0_20:     dd 0.20
f_71_75:    dd 71.75
f_2_75:     dd 2.75
f_0_9993:   dd 0.9993
f_71_80:    dd 71.80
f_0_90:     dd 0.90

; 22 Rabeca notes: start, dur, midi, vel
RABECA_NOTES:
    dd  7.0, 3.2, 62.0, 0.48
    dd 10.5, 2.4, 65.0, 0.55
    dd 13.0, 1.5, 64.0, 0.50
    dd 14.7, 2.8, 62.0, 0.52
    dd 18.0, 2.0, 69.0, 0.72
    dd 20.0, 1.4, 67.0, 0.68
    dd 21.5, 2.2, 65.0, 0.70
    dd 24.0, 1.8, 69.0, 0.78
    dd 25.8, 1.2, 72.0, 0.82
    dd 27.1, 1.8, 70.0, 0.78
    dd 29.0, 2.4, 69.0, 0.75
    dd 32.0, 1.6, 67.0, 0.68
    dd 33.7, 2.0, 64.0, 0.64
    dd 37.5, 2.6, 69.0, 0.72
    dd 40.3, 2.0, 72.0, 0.76
    dd 42.5, 2.8, 74.0, 0.80
    dd 45.6, 2.2, 70.0, 0.74
    dd 48.0, 2.4, 69.0, 0.70
    dd 50.6, 1.8, 67.0, 0.62
    dd 52.6, 2.8, 65.0, 0.58
    dd 57.0, 3.5, 64.0, 0.50
    dd 61.0, 5.5, 62.0, 0.45

BASS_ROOTS:
    dd 38.0, 38.0, 36.0, 36.0, 34.0, 34.0, 33.0, 38.0, 38.0
    dd 38.0, 36.0, 34.0, 33.0, 38.0, 36.0, 34.0, 33.0, 38.0
    dd 34.0, 34.0, 31.0, 31.0, 33.0, 33.0, 38.0, 38.0, 36.0, 33.0
    dd 38.0, 38.0, 34.0, 33.0, 38.0, 38.0, 38.0, 38.0

ARP_DEG:
    dd 0, 7, 12, 14, 15, 19

section .text

; --- Leaf x87/SSE2 Math Helpers (preserve all GPRs, operate on xmm0) ---
sinf_x:
    movss [rsp - 4], xmm0
    fld dword [rsp - 4]
    fsin
    fstp dword [rsp - 4]
    movss xmm0, [rsp - 4]
    ret

cosf_x:
    movss [rsp - 4], xmm0
    fld dword [rsp - 4]
    fcos
    fstp dword [rsp - 4]
    movss xmm0, [rsp - 4]
    ret

expf_x:
    ucomiss xmm0, [rel f_neg88]
    jae .ok
    xorps xmm0, xmm0
    ret
.ok:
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

exp2f_x:
    movss [rsp - 4], xmm0
    fld dword [rsp - 4]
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

floorf_x:
    push rax
    sub rsp, 8
    movss [rsp], xmm0
    fnstcw [rsp + 4]
    mov ax, [rsp + 4]
    and ah, 0xF3
    or ah, 0x04
    mov [rsp + 6], ax
    fldcw [rsp + 6]
    fld dword [rsp]
    frndint
    fstp dword [rsp]
    fldcw [rsp + 4]
    movss xmm0, [rsp]
    add rsp, 8
    pop rax
    ret

; fmodf_x(xmm0=x, xmm1=y) -> xmm0 (clobbers xmm2)
fmodf_x:
    movaps xmm2, xmm0
    divss xmm0, xmm1
    call floorf_x
    mulss xmm0, xmm1
    subss xmm2, xmm0
    movaps xmm0, xmm2
    ret

; tanhf_x(xmm0) -> xmm0 (clobbers xmm1)
tanhf_x:
    ucomiss xmm0, [rel f_10]
    jbe .chk_lo
    movss xmm0, [rel f_one]
    ret
.chk_lo:
    ucomiss xmm0, [rel f_neg10]
    jae .calc
    movss xmm0, [rel f_neg1]
    ret
.calc:
    mulss xmm0, [rel f_two]
    call expf_x
    movaps xmm1, xmm0
    subss xmm0, [rel f_one]
    addss xmm1, [rel f_one]
    divss xmm0, xmm1
    ret

midi_hz_x:
    subss xmm0, [rel f_69]
    divss xmm0, [rel f_12]
    call exp2f_x
    mulss xmm0, [rel f_440]
    ret

; hash_u(edi x) -> xmm0 in [0, 1)
hash_u_x:
    mov eax, edi
    shr eax, 16
    xor edi, eax
    imul edi, edi, 0x7feb352d
    mov eax, edi
    shr eax, 15
    xor edi, eax
    imul edi, edi, 0x846ca68b
    mov eax, edi
    shr eax, 16
    xor edi, eax
    and edi, 0xFFFFFF
    cvtsi2ss xmm0, edi
    mulss xmm0, [rel f_hashnorm]
    ret

; biquad_bp(rdi b, xmm0 freq, xmm1 q, xmm2 sr)
biquad_bp:
    push rbx
    sub rsp, 16
    mov rbx, rdi
    movss [rsp], xmm1       ; q
    mulss xmm0, [rel f_2pi]
    divss xmm0, xmm2
    movss [rsp + 4], xmm0   ; w0
    call sinf_x
    movss xmm1, [rsp]
    addss xmm1, xmm1
    divss xmm0, xmm1
    movss [rsp + 8], xmm0   ; alpha
    movss xmm0, [rsp + 4]
    call cosf_x             ; c
    movss xmm1, [rsp + 8]   ; alpha
    movss xmm2, [rel f_one]
    addss xmm2, xmm1        ; a0 = 1 + alpha
    movaps xmm3, xmm1
    divss xmm3, xmm2
    movss [rbx + 0], xmm3   ; b0 = alpha/a0
    xorps xmm4, xmm4
    movss [rbx + 4], xmm4   ; b1 = 0
    subss xmm4, xmm3
    movss [rbx + 8], xmm4   ; b2 = -alpha/a0
    mulss xmm0, [rel f_two]
    xorps xmm4, xmm4
    subss xmm4, xmm0
    divss xmm4, xmm2
    movss [rbx + 12], xmm4  ; a1 = -2c/a0
    movss xmm4, [rel f_one]
    subss xmm4, xmm1
    divss xmm4, xmm2
    movss [rbx + 16], xmm4  ; a2 = (1-alpha)/a0
    add rsp, 16
    pop rbx
    ret

; biquad_lp(rdi b, xmm0 freq, xmm1 q, xmm2 sr)
biquad_lp:
    push rbx
    sub rsp, 16
    mov rbx, rdi
    movss [rsp], xmm1       ; q
    mulss xmm0, [rel f_2pi]
    divss xmm0, xmm2
    movss [rsp + 4], xmm0   ; w0
    call sinf_x
    movss xmm1, [rsp]
    addss xmm1, xmm1
    divss xmm0, xmm1
    movss [rsp + 8], xmm0   ; alpha
    movss xmm0, [rsp + 4]
    call cosf_x             ; c
    movss xmm1, [rsp + 8]   ; alpha
    movss xmm2, [rel f_one]
    addss xmm2, xmm1        ; a0 = 1 + alpha
    movss xmm3, [rel f_one]
    subss xmm3, xmm0        ; 1 - c
    movaps xmm4, xmm3
    mulss xmm4, [rel f_half]
    divss xmm4, xmm2
    movss [rbx + 0], xmm4   ; b0
    movss [rbx + 8], xmm4   ; b2
    divss xmm3, xmm2
    movss [rbx + 4], xmm3   ; b1
    mulss xmm0, [rel f_two]
    xorps xmm4, xmm4
    subss xmm4, xmm0
    divss xmm4, xmm2
    movss [rbx + 12], xmm4  ; a1
    movss xmm4, [rel f_one]
    subss xmm4, xmm1
    divss xmm4, xmm2
    movss [rbx + 16], xmm4  ; a2
    add rsp, 16
    pop rbx
    ret

; biquad_tick(rdi b, xmm0 x) -> xmm0 y
biquad_tick:
    movss xmm1, [rdi + 0]
    mulss xmm1, xmm0
    movss xmm2, [rdi + 4]
    mulss xmm2, [rdi + 20]
    addss xmm1, xmm2
    movss xmm2, [rdi + 8]
    mulss xmm2, [rdi + 24]
    addss xmm1, xmm2
    movss xmm2, [rdi + 12]
    mulss xmm2, [rdi + 28]
    subss xmm1, xmm2
    movss xmm2, [rdi + 16]
    mulss xmm2, [rdi + 32]
    subss xmm1, xmm2
    mov eax, [rdi + 20]
    mov [rdi + 24], eax
    movss [rdi + 20], xmm0
    mov eax, [rdi + 28]
    mov [rdi + 32], eax
    movss [rdi + 28], xmm1
    movaps xmm0, xmm1
    ret

; ks_pluck(rdi v, xmm0 freq, xmm1 vel, xmm2 pan, esi seed)
ks_pluck:
    push rbx
    push r12
    push r13
    push r14
    sub rsp, 24
    mov rbx, rdi
    mov r12d, esi           ; seed
    movss [rsp], xmm1       ; vel
    movss [rsp + 4], xmm2   ; pan
    movss xmm3, [rel f_sr]
    divss xmm3, xmm0
    subss xmm3, [rel f_half]
    maxss xmm3, [rel f_4]
    minss xmm3, [rel f_1020]
    movss [rbx + KS_PERIOD], xmm3
    xor eax, eax
    mov [rbx + KS_IDX], eax
    mov [rbx + KS_PREV], eax
    mov eax, [rel f_0_9965]
    mov [rbx + KS_DAMP], eax
    movss [rbx + KS_PAN], xmm2
    movss [rbx + KS_GAIN], xmm1
    cvttss2si r13d, xmm3
    add r13d, 2             ; n = (int)p + 2
    ; zero buf
    xor ecx, ecx
.zloop:
    mov dword [rbx + rcx * 4], 0
    inc ecx
    cmp ecx, KS_CAP
    jl .zloop

    xor r14d, r14d          ; i = 0
    xorps xmm0, xmm0
    movss [rsp + 8], xmm0   ; lp = 0
.ploop:
    cmp r14d, r13d
    jge .done
    mov edi, r14d
    imul edi, edi, 747796405
    add edi, r12d
    call hash_u_x
    mulss xmm0, [rel f_two]
    subss xmm0, [rel f_one] ; w
    mulss xmm0, [rel f_0_32]
    movss xmm1, [rsp + 8]
    mulss xmm1, [rel f_0_68]
    addss xmm0, xmm1
    movss [rsp + 8], xmm0   ; lp
    cvtsi2ss xmm0, r14d
    cvtsi2ss xmm1, r13d
    divss xmm0, xmm1
    mulss xmm0, [rel f_pi]
    call sinf_x
    mulss xmm0, [rsp + 8]
    mulss xmm0, [rsp]
    movss [rbx + r14 * 4], xmm0
    inc r14d
    jmp .ploop
.done:
    add rsp, 24
    pop r14
    pop r13
    pop r12
    pop rbx
    ret

; ks_tick(rdi v) -> xmm0
ks_tick:
    movss xmm0, [rdi + KS_GAIN]
    ucomiss xmm0, [rel f_1em4]
    jae .active
    xorps xmm0, xmm0
    ret
.active:
    sub rsp, 8
    movss [rsp], xmm0       ; dummy align
    cvtsi2ss xmm0, dword [rdi + KS_IDX]
    subss xmm0, [rdi + KS_PERIOD]
.wrap:
    ucomiss xmm0, [rel f_zero]
    jae .ok
    addss xmm0, [rel f_1024]
    jmp .wrap
.ok:
    movss [rsp], xmm0       ; rp
    cvttss2si eax, xmm0
    and eax, 1023           ; i0
    lea ecx, [eax + 1]
    and ecx, 1023           ; i1
    call floorf_x
    movss xmm1, [rsp]
    subss xmm1, xmm0        ; frac
    movss xmm2, [rdi + rax * 4]
    movss xmm3, [rdi + rcx * 4]
    movss xmm4, [rel f_one]
    subss xmm4, xmm1
    mulss xmm2, xmm4
    mulss xmm3, xmm1
    addss xmm2, xmm3        ; s
    movaps xmm0, xmm2
    mulss xmm0, [rel f_0_52]
    movss xmm1, [rdi + KS_PREV]
    mulss xmm1, [rel f_0_48]
    addss xmm0, xmm1        ; filt
    movss [rdi + KS_PREV], xmm2
    mulss xmm0, [rdi + KS_DAMP]
    mov eax, [rdi + KS_IDX]
    movss [rdi + rax * 4], xmm0
    inc eax
    and eax, 1023
    mov [rdi + KS_IDX], eax
    add rsp, 8
    ret

rand_bi:
    mov eax, [rdi + AS_RNG]
    imul eax, eax, 1664525
    add eax, 1013904223
    mov [rdi + AS_RNG], eax
    cvtsi2ss xmm0, eax
    mulss xmm0, [rel f_randnorm]
    ret

; polyblep(xmm0=t, xmm1=dt) -> xmm0
polyblep:
    ucomiss xmm0, xmm1
    jae .chk_hi
    divss xmm0, xmm1
    movaps xmm2, xmm0
    addss xmm2, xmm0
    mulss xmm0, xmm0
    subss xmm2, xmm0
    subss xmm2, [rel f_one]
    movaps xmm0, xmm2
    ret
.chk_hi:
    movss xmm2, [rel f_one]
    subss xmm2, xmm1
    ucomiss xmm0, xmm2
    jbe .zero
    subss xmm0, [rel f_one]
    divss xmm0, xmm1
    movaps xmm2, xmm0
    mulss xmm2, xmm0
    addss xmm2, xmm0
    addss xmm2, xmm0
    addss xmm2, [rel f_one]
    movaps xmm0, xmm2
    ret
.zero:
    xorps xmm0, xmm0
    ret

; smoothstep_01(xmm0=x, xmm1=a, xmm2=b) -> xmm0
smoothstep_01:
    subss xmm0, xmm1
    subss xmm2, xmm1
    divss xmm0, xmm2
    ucomiss xmm0, [rel f_zero]
    ja .c1
    xorps xmm0, xmm0
    ret
.c1:
    ucomiss xmm0, [rel f_one]
    jb .c2
    movss xmm0, [rel f_one]
    ret
.c2:
    movss xmm1, [rel f_3]
    movaps xmm2, xmm0
    addss xmm2, xmm2
    subss xmm1, xmm2
    mulss xmm0, xmm0
    mulss xmm0, xmm1
    ret

; AudioState *audio_create(int include_ambience)
audio_create:
    push rbx
    push r12
    sub rsp, 8
    mov r12d, edi
    mov edi, 1
    mov esi, AS_SIZE
    call calloc wrt ..plt
    mov rbx, rax
    test rbx, rbx
    jz .ret
    mov [rbx + AS_AMB], r12d
    mov dword [rbx + AS_RNG], 0x51A9E26
    movss xmm0, [rel f_38]
    call midi_hz_x
    movss [rbx + AS_BASS_FR], xmm0
    movss xmm0, [rel f_62]
    call midi_hz_x
    movss [rbx + AS_RAB_FR], xmm0
    mov dword [rbx + AS_LAST_HB], -1
    mov eax, [rel f_10]
    mov [rbx + AS_ALF_T], eax
    mov [rbx + AS_CLV_T], eax
    mov [rbx + AS_FROG_T], eax
    mov [rbx + AS_DROP_T], eax

    lea rdi, [rbx + AS_RAB_B1]
    movss xmm0, [rel f_330]
    movss xmm1, [rel f_2_3]
    movss xmm2, [rel f_sr]
    call biquad_bp

    lea rdi, [rbx + AS_RAB_B2]
    movss xmm0, [rel f_910]
    movss xmm1, [rel f_2_8]
    movss xmm2, [rel f_sr]
    call biquad_bp

    lea rdi, [rbx + AS_RAB_LP]
    movss xmm0, [rel f_3400]
    movss xmm1, [rel f_0_707]
    movss xmm2, [rel f_sr]
    call biquad_lp

    lea rdi, [rbx + AS_RAB_RBP]
    movss xmm0, [rel f_2100]
    movss xmm1, [rel f_1_8]
    movss xmm2, [rel f_sr]
    call biquad_bp

    lea rdi, [rbx + AS_BRZ_BP]
    movss xmm0, [rel f_1050]
    movss xmm1, [rel f_1_2]
    movss xmm2, [rel f_sr]
    call biquad_bp

    mov rax, rbx
.ret:
    add rsp, 8
    pop r12
    pop rbx
    ret

audio_destroy:
    jmp free wrt ..plt

; void audio_render_block(AudioState *st, float *out_interleaved, int num_frames)
audio_render_block:
    push rbx
    push r12
    push r13
    push r14
    push r15
    sub rsp, 112
    mov rbx, rdi            ; st
    mov r12, rsi            ; out
    mov r13d, edx           ; num_frames
    xor r14d, r14d          ; i = 0

; Local stack slots inside 104 bytes:
; [rsp+0]  float t
; [rsp+4]  float root_midi
; [rsp+8]  int   meas
; [rsp+12] int   step
; [rsp+16] float bass
; [rsp+20] float rab
; [rsp+24] float dryL
; [rsp+28] float dryR
; [rsp+32] float ambL
; [rsp+36] float ambR
; [rsp+40] float ksL
; [rsp+44] float ksR
; [rsp+48] float alf
; [rsp+52] float clvL
; [rsp+56] float clvR
; [rsp+60] float rab_env
; [rsp+64] float rab_age
; [rsp+68] float rab_raw
; [rsp+72] float wn
; [rsp+76] float pink
; [rsp+80] float tide_sw
; [rsp+84] float lap1
; [rsp+88] float lap2
; [rsp+92] float crk_env

.sample_loop:
    cmp r14d, r13d
    jge .end_block

    mov rax, [rbx + AS_SIDX]
    lea rcx, [rax + 1]
    mov [rbx + AS_SIDX], rcx
    cmp rax, AUDIO_TOTAL_FRAMES
    jb .in_range
    mov dword [r12 + r14 * 8], 0
    mov dword [r12 + r14 * 8 + 4], 0
    jmp .next_sample

.in_range:
    cvtsi2ss xmm0, rax
    mulss xmm0, [rel f_inv_sr]
    movss [rsp + 0], xmm0   ; t

    mulss xmm0, [rel f_half]
    cvttss2si eax, xmm0
    cmp eax, 35
    jle .meas_ok
    mov eax, 35
.meas_ok:
    mov [rsp + 8], eax      ; meas
    lea rcx, [rel BASS_ROOTS]
    movss xmm0, [rcx + rax * 4]
    movss [rsp + 4], xmm0   ; root_midi

    movss xmm0, [rsp + 0]
    mulss xmm0, [rel f_4]
    cvttss2si eax, xmm0     ; step
    mov [rsp + 12], eax
    cmp eax, [rbx + AS_LAST_HB]
    je .after_step
    mov [rbx + AS_LAST_HB], eax
    mov r15d, eax
    and r15d, 7             ; local = step & 7

    ; Plucked violao arp_act
    movss xmm0, [rsp + 0]
    movss xmm1, [rel f_one]
    ucomiss xmm0, [rel f_38_0]
    jb .arp_chk
    movss xmm1, [rel f_0_45]
    ucomiss xmm0, [rel f_54_0]
    jb .arp_chk
    xorps xmm1, xmm1
    ucomiss xmm0, [rel f_67_5]
    jae .arp_chk
    movss xmm1, [rel f_0_55]
.arp_chk:
    ucomiss xmm1, [rel f_zero]
    jbe .arp_done
    ucomiss xmm0, [rel f_0_4]
    jbe .arp_done
    ucomiss xmm0, [rel f_67_5]
    jae .arp_done
    ucomiss xmm0, [rel f_56_0]
    jbe .arp_norm
    cmp r15d, 0
    je .do_pluck
    cmp r15d, 3
    je .do_pluck
    jmp .arp_done
.arp_norm:
    cmp r15d, 0
    je .do_pluck
    cmp r15d, 2
    je .do_pluck
    cmp r15d, 3
    je .do_pluck
    cmp r15d, 5
    je .do_pluck
    cmp r15d, 6
    jne .arp_done
.do_pluck:
    ; deg_idx = (step + local) % 6
    mov eax, [rsp + 12]
    add eax, r15d
    xor edx, edx
    mov ecx, 6
    div ecx                 ; edx = deg_idx
    lea rcx, [rel ARP_DEG]
    cvtsi2ss xmm0, dword [rcx + rdx * 4]
    addss xmm0, [rsp + 4]
    addss xmm0, [rel f_12]
    test r15d, r15d
    jnz .arp_note_ok
    movss xmm0, [rsp + 4]
    addss xmm0, [rel f_12]
.arp_note_ok:
    movss [rsp + 16], xmm1  ; save arp_act
    call midi_hz_x
    movss [rsp + 20], xmm0  ; freq
    movss xmm1, [rel f_0_14]
    test r15d, r15d
    jnz .vel_ok
    addss xmm1, [rel f_0_05]
.vel_ok:
    mulss xmm1, [rsp + 16]
    movss [rsp + 24], xmm1  ; vel
    mov edi, [rsp + 12]
    imul edi, edi, 193
    call hash_u_x
    mulss xmm0, [rel f_0_7]
    subss xmm0, [rel f_0_35]
    movaps xmm2, xmm0       ; pan
    movss xmm0, [rsp + 20]  ; freq
    movss xmm1, [rsp + 24]  ; vel
    mov eax, [rbx + AS_KS_NEXT]
    mov ecx, eax
    inc ecx
    mov [rbx + AS_KS_NEXT], ecx
    and eax, 3
    imul eax, eax, KSVOICE_SZ
    lea rdi, [rbx + AS_KS + rax]
    mov esi, [rsp + 12]
    imul esi, esi, 997
    add esi, 17
    call ks_pluck
.arp_done:

    ; Alfaia heartbeat
    movss xmm0, [rsp + 0]
    ucomiss xmm0, [rel f_3_5]
    jb .alf_trig_done
    ucomiss xmm0, [rel f_62_5]
    jae .alf_trig_done
    movss xmm1, [rel f_0_48]
    ucomiss xmm0, [rel f_18_0]
    jb .alf_sc_ok
    movss xmm1, [rel f_0_92]
    ucomiss xmm0, [rel f_36_0]
    jb .alf_sc_ok
    movss xmm1, [rel f_0_58]
    ucomiss xmm0, [rel f_56_0]
    jb .alf_sc_ok
    movaps xmm2, xmm0
    subss xmm2, [rel f_56_0]
    divss xmm2, [rel f_6_5]
    movss xmm1, [rel f_one]
    subss xmm1, xmm2
    mulss xmm1, [rel f_0_35]
.alf_sc_ok:
    test r15d, r15d
    je .alf_hit
    ucomiss xmm0, [rel f_16_0]
    jb .alf_chk40
    ucomiss xmm0, [rel f_40_0]
    jae .alf_chk40
    cmp r15d, 3
    je .alf_hit
    cmp r15d, 6
    je .alf_hit
.alf_chk40:
    ucomiss xmm0, [rel f_40_0]
    jb .alf_trig_done
    cmp r15d, 4
    jne .alf_trig_done
.alf_hit:
    ucomiss xmm1, [rel f_0_02]
    jbe .alf_trig_done
    xor eax, eax
    mov [rbx + AS_ALF_T], eax
    mov [rbx + AS_ALF_P1], eax
    mov [rbx + AS_ALF_P2], eax
    test r15d, r15d
    jz .alf_full
    mulss xmm1, [rel f_0_62]
.alf_full:
    movss [rbx + AS_ALF_VEL], xmm1
.alf_trig_done:

    ; Claves
    movss xmm0, [rsp + 0]
    ucomiss xmm0, [rel f_5_0]
    jb .clv_trig_done
    ucomiss xmm0, [rel f_60_0]
    jae .clv_trig_done
    mov eax, [rsp + 8]      ; meas
    cmp r15d, 3
    jne .clv_chk2
    test eax, 1
    jnz .clv_hit
.clv_chk2:
    ucomiss xmm0, [rel f_18_0]
    jb .clv_trig_done
    ucomiss xmm0, [rel f_38_0]
    jae .clv_trig_done
    cmp r15d, 6
    jne .clv_trig_done
.clv_hit:
    mov dword [rbx + AS_CLV_T], 0
    movss xmm1, [rel f_0_16]
    ucomiss xmm0, [rel f_36_0]
    jb .clv_vok
    movss xmm1, [rel f_0_09]
.clv_vok:
    movss [rbx + AS_CLV_VEL], xmm1
    movss xmm2, [rel f_neg0_28]
    test eax, 1
    jz .clv_pok
    movss xmm2, [rel f_0_32]
.clv_pok:
    movss [rbx + AS_CLV_PAN], xmm2
.clv_trig_done:

    ; Droplets & frogs (ambience only)
    cmp dword [rbx + AS_AMB], 0
    je .after_step
    mov eax, [rsp + 12]
    xor edx, edx
    mov ecx, 11
    div ecx
    cmp edx, 5
    jne .chk_frog_trig
    movss xmm0, [rsp + 0]
    ucomiss xmm0, [rel f_10]
    jbe .chk_frog_trig
    ucomiss xmm0, [rel f_66_0]
    jae .chk_frog_trig
    mov dword [rbx + AS_DROP_T], 0
    mov edi, [rsp + 12]
    imul edi, edi, 313
    call hash_u_x
    mulss xmm0, [rel f_1_4]
    subss xmm0, [rel f_0_7]
    movss [rbx + AS_DROP_PAN], xmm0
.chk_frog_trig:
    mov eax, [rsp + 12]
    xor edx, edx
    mov ecx, 19
    div ecx
    cmp edx, 7
    jne .after_step
    movss xmm0, [rsp + 0]
    ucomiss xmm0, [rel f_34_0]
    jbe .after_step
    ucomiss xmm0, [rel f_69_0]
    jae .after_step
    mov dword [rbx + AS_FROG_T], 0
.after_step:

    ; 1. Deep bass pedal
    movss xmm0, [rsp + 4]
    call midi_hz_x
    subss xmm0, [rbx + AS_BASS_FR]
    mulss xmm0, [rel f_2_5]
    mulss xmm0, [rel f_inv_sr]
    addss xmm0, [rbx + AS_BASS_FR]
    movss [rbx + AS_BASS_FR], xmm0
    mulss xmm0, [rel f_inv_sr]
    addss xmm0, [rbx + AS_BASS_PH]
    ucomiss xmm0, [rel f_one]
    jb .bph_ok
    subss xmm0, [rel f_one]
.bph_ok:
    movss [rbx + AS_BASS_PH], xmm0
    mulss xmm0, [rel f_2pi]
    movss [rsp + 68], xmm0  ; bp
    call sinf_x
    movss [rsp + 16], xmm0  ; acc
    movss xmm0, [rsp + 68]
    addss xmm0, xmm0
    call sinf_x
    mulss xmm0, [rel f_0_36]
    addss xmm0, [rsp + 16]
    movss [rsp + 16], xmm0
    movss xmm0, [rsp + 68]
    mulss xmm0, [rel f_3_0]
    call sinf_x
    mulss xmm0, [rel f_0_14]
    addss xmm0, [rsp + 16]
    movss [rsp + 16], xmm0
    movss xmm0, [rsp + 68]
    mulss xmm0, [rel f_4]
    call sinf_x
    mulss xmm0, [rel f_0_05]
    addss xmm0, [rsp + 16]
    movss [rsp + 16], xmm0

    movss xmm0, [rsp + 0]
    movss xmm1, [rel f_half]
    movss xmm2, [rel f_3_0]
    call smoothstep_01
    movss [rsp + 68], xmm0  ; e1
    movss xmm0, [rsp + 0]
    movss xmm1, [rel f_65_0]
    movss xmm2, [rel f_70_8]
    call smoothstep_01
    movss xmm1, [rel f_one]
    subss xmm1, xmm0
    mulss xmm1, [rsp + 68]
    mulss xmm1, [rel f_0_22]
    mulss xmm1, [rsp + 16]
    movss [rsp + 16], xmm1  ; bass

    ; 2. Bowed Rabeca
    xor eax, eax
    mov [rsp + 60], eax     ; rab_env = 0
    mov [rsp + 64], eax     ; rab_age = 0
    mov eax, [rbx + AS_RAB_FR]
    mov [rsp + 68], eax     ; rab_target
    xor ecx, ecx
    lea rdx, [rel RABECA_NOTES]
    movss xmm0, [rsp + 0]   ; t
.rab_scan:
    cmp ecx, 22
    jge .rab_scan_done
    mov rax, rcx
    shl rax, 4
    movss xmm1, xmm0
    subss xmm1, [rdx + rax + 0] ; dt = t - start
    ucomiss xmm1, [rel f_zero]
    jb .rab_next
    movss xmm2, [rdx + rax + 4] ; dur
    ucomiss xmm1, xmm2
    jae .rab_next
    movss [rsp + 64], xmm1  ; rab_age
    movss xmm3, xmm1
    divss xmm3, [rel f_0_22]
    minss xmm3, [rel f_one] ; a
    subss xmm2, xmm1
    divss xmm2, [rel f_0_32]
    minss xmm2, [rel f_one] ; r
    mulss xmm3, xmm2
    mulss xmm3, [rdx + rax + 12] ; vel
    movss [rsp + 60], xmm3  ; rab_env
    movss xmm0, [rdx + rax + 8] ; midi
    call midi_hz_x
    movss [rsp + 68], xmm0  ; rab_target
    jmp .rab_scan_done
.rab_next:
    inc ecx
    jmp .rab_scan
.rab_scan_done:
    movss xmm0, [rsp + 68]
    subss xmm0, [rbx + AS_RAB_FR]
    mulss xmm0, [rel f_22_0]
    mulss xmm0, [rel f_inv_sr]
    addss xmm0, [rbx + AS_RAB_FR]
    movss [rbx + AS_RAB_FR], xmm0

    movss xmm0, [rel f_5_25]
    mulss xmm0, [rel f_inv_sr]
    addss xmm0, [rbx + AS_RAB_VPH]
    ucomiss xmm0, [rel f_one]
    jb .vph_ok
    subss xmm0, [rel f_one]
.vph_ok:
    movss [rbx + AS_RAB_VPH], xmm0
    mulss xmm0, [rel f_2pi]
    call sinf_x
    movss xmm1, [rsp + 64]  ; rab_age
    xorps xmm2, xmm2
    ucomiss xmm1, [rel f_0_22]
    jbe .vib_ok
    subss xmm1, [rel f_0_22]
    mulss xmm1, [rel f_2_5]
    minss xmm1, [rel f_one]
    mulss xmm1, [rel f_0_0065]
    movaps xmm2, xmm1
.vib_ok:
    mulss xmm0, xmm2
    addss xmm0, [rel f_one]
    mulss xmm0, [rbx + AS_RAB_FR] ; f_rab
    mulss xmm0, [rel f_inv_sr]    ; dt_rab
    movss [rsp + 72], xmm0
    addss xmm0, [rbx + AS_RAB_PH]
    ucomiss xmm0, [rel f_one]
    jb .rph_ok
    subss xmm0, [rel f_one]
.rph_ok:
    movss [rbx + AS_RAB_PH], xmm0
    movss xmm1, [rsp + 72]
    call polyblep
    movss xmm1, [rbx + AS_RAB_PH]
    mulss xmm1, [rel f_two]
    subss xmm1, [rel f_one]
    subss xmm1, xmm0
    movss [rsp + 76], xmm1  ; saw

    mov rdi, rbx
    call rand_bi
    lea rdi, [rbx + AS_RAB_RBP]
    call biquad_tick
    mulss xmm0, [rel f_0_16]
    movss [rsp + 80], xmm0  ; rosin

    movss xmm0, [rbx + AS_RAB_PH]
    mulss xmm0, [rel f_2pi]
    call sinf_x
    mulss xmm0, [rel f_0_35]
    movss xmm1, [rsp + 76]
    mulss xmm1, [rel f_0_65]
    addss xmm0, xmm1
    addss xmm0, [rsp + 80]
    mulss xmm0, [rsp + 60]
    movss [rsp + 68], xmm0  ; rab_raw

    lea rdi, [rbx + AS_RAB_B1]
    call biquad_tick
    mulss xmm0, [rel f_1_15]
    movss [rsp + 20], xmm0

    lea rdi, [rbx + AS_RAB_B2]
    movss xmm0, [rsp + 68]
    call biquad_tick
    mulss xmm0, [rel f_0_85]
    addss xmm0, [rsp + 20]
    movss [rsp + 20], xmm0

    lea rdi, [rbx + AS_RAB_LP]
    movss xmm0, [rsp + 68]
    call biquad_tick
    mulss xmm0, [rel f_0_45]
    addss xmm0, [rsp + 20]
    mulss xmm0, [rel f_0_28]
    movss [rsp + 20], xmm0  ; rab

    ; 3. Karplus-Strong mix
    xor eax, eax
    mov [rsp + 40], eax
    mov [rsp + 44], eax
    xor r15d, r15d
.ks_loop:
    cmp r15d, 4
    jge .ks_done
    mov eax, r15d
    imul eax, eax, KSVOICE_SZ
    lea rdi, [rbx + AS_KS + rax]
    call ks_tick
    mov eax, r15d
    imul eax, eax, KSVOICE_SZ
    movss xmm1, [rbx + AS_KS + rax + KS_PAN]
    movss xmm2, [rel f_one]
    subss xmm2, xmm1
    mulss xmm2, [rel f_half]
    mulss xmm2, xmm0
    addss xmm2, [rsp + 40]
    movss [rsp + 40], xmm2
    movss xmm2, [rel f_one]
    addss xmm2, xmm1
    mulss xmm2, [rel f_half]
    mulss xmm2, xmm0
    addss xmm2, [rsp + 44]
    movss [rsp + 44], xmm2
    inc r15d
    jmp .ks_loop
.ks_done:

    ; 4. Alfaia
    mov dword [rsp + 48], 0
    movss xmm0, [rbx + AS_ALF_T]
    ucomiss xmm0, [rel f_0_7]
    jae .alf_done
    movss [rsp + 72], xmm0  ; at
    mulss xmm0, [rel f_neg32]
    call expf_x
    mulss xmm0, [rel f_56_0]
    addss xmm0, [rel f_47_0]
    mulss xmm0, [rel f_inv_sr]
    addss xmm0, [rbx + AS_ALF_P1]
    movss [rbx + AS_ALF_P1], xmm0

    movss xmm0, [rsp + 72]
    mulss xmm0, [rel f_neg38]
    call expf_x
    mulss xmm0, [rel f_78_0]
    addss xmm0, [rel f_75_0]
    mulss xmm0, [rel f_inv_sr]
    addss xmm0, [rbx + AS_ALF_P2]
    movss [rbx + AS_ALF_P2], xmm0

    mov rdi, rbx
    call rand_bi
    movss [rsp + 76], xmm0
    movss xmm0, [rsp + 72]
    mulss xmm0, [rel f_neg95]
    call expf_x
    mulss xmm0, [rsp + 76]
    mulss xmm0, [rel f_0_25]
    movss [rsp + 76], xmm0  ; thud

    movss xmm0, [rbx + AS_ALF_P1]
    mulss xmm0, [rel f_2pi]
    call sinf_x
    movss [rsp + 80], xmm0
    movss xmm0, [rsp + 72]
    mulss xmm0, [rel f_neg5_2]
    call expf_x
    mulss xmm0, [rsp + 80]
    addss xmm0, [rsp + 76]
    movss [rsp + 76], xmm0

    movss xmm0, [rbx + AS_ALF_P2]
    mulss xmm0, [rel f_2pi]
    call sinf_x
    movss [rsp + 80], xmm0
    movss xmm0, [rsp + 72]
    mulss xmm0, [rel f_neg11]
    call expf_x
    mulss xmm0, [rsp + 80]
    mulss xmm0, [rel f_0_35]
    addss xmm0, [rsp + 76]
    mulss xmm0, [rel f_0_38]
    mulss xmm0, [rbx + AS_ALF_VEL]
    movss [rsp + 48], xmm0
    movss xmm0, [rbx + AS_ALF_T]
    addss xmm0, [rel f_inv_sr]
    movss [rbx + AS_ALF_T], xmm0
.alf_done:

    ; 5. Claves
    xor eax, eax
    mov [rsp + 52], eax
    mov [rsp + 56], eax
    movss xmm0, [rbx + AS_CLV_T]
    ucomiss xmm0, [rel f_0_14]
    jae .clv_done
    movss [rsp + 72], xmm0  ; ct
    mulss xmm0, [rel f_2pi]
    movss [rsp + 76], xmm0
    mulss xmm0, [rel f_860]
    call sinf_x
    mulss xmm0, [rel f_0_65]
    movss [rsp + 80], xmm0
    movss xmm0, [rsp + 76]
    mulss xmm0, [rel f_2240]
    call sinf_x
    mulss xmm0, [rel f_0_45]
    addss xmm0, [rsp + 80]
    movss [rsp + 80], xmm0
    movss xmm0, [rsp + 72]
    mulss xmm0, [rel f_neg46]
    call expf_x
    mulss xmm0, [rsp + 80]
    mulss xmm0, [rbx + AS_CLV_VEL] ; c
    movss xmm1, [rel f_one]
    subss xmm1, [rbx + AS_CLV_PAN]
    mulss xmm1, [rel f_half]
    mulss xmm1, xmm0
    movss [rsp + 52], xmm1
    movss xmm1, [rel f_one]
    addss xmm1, [rbx + AS_CLV_PAN]
    mulss xmm1, [rel f_half]
    mulss xmm1, xmm0
    movss [rsp + 56], xmm1
    movss xmm0, [rbx + AS_CLV_T]
    addss xmm0, [rel f_inv_sr]
    movss [rbx + AS_CLV_T], xmm0
.clv_done:

    ; dryL, dryR
    movss xmm0, [rsp + 20]
    mulss xmm0, [rel f_0_56]
    addss xmm0, [rsp + 16]
    movss xmm1, [rsp + 40]
    mulss xmm1, [rel f_0_82]
    addss xmm0, xmm1
    addss xmm0, [rsp + 48]
    addss xmm0, [rsp + 52]
    movss [rsp + 24], xmm0  ; dryL

    movss xmm0, [rsp + 20]
    mulss xmm0, [rel f_0_44]
    addss xmm0, [rsp + 16]
    movss xmm1, [rsp + 44]
    mulss xmm1, [rel f_0_82]
    addss xmm0, xmm1
    addss xmm0, [rsp + 48]
    addss xmm0, [rsp + 56]
    movss [rsp + 28], xmm0  ; dryR

    ; 6. Estuarine Natural Ambience
    xor eax, eax
    mov [rsp + 32], eax
    mov [rsp + 36], eax
    cmp dword [rbx + AS_AMB], 0
    je .amb_done

    mov rdi, rbx
    call rand_bi
    movss [rsp + 72], xmm0  ; wn

    movss xmm1, [rbx + AS_PINK0]
    mulss xmm1, [rel f_0_997]
    movaps xmm2, xmm0
    mulss xmm2, [rel f_0_029]
    addss xmm1, xmm2
    movss [rbx + AS_PINK0], xmm1

    movss xmm2, [rbx + AS_PINK1]
    mulss xmm2, [rel f_0_985]
    movaps xmm3, xmm0
    mulss xmm3, [rel f_0_032]
    addss xmm2, xmm3
    movss [rbx + AS_PINK1], xmm2

    movss xmm3, [rbx + AS_PINK2]
    mulss xmm3, [rel f_0_950]
    movaps xmm4, xmm0
    mulss xmm4, [rel f_0_048]
    addss xmm3, xmm4
    movss [rbx + AS_PINK2], xmm3

    mulss xmm0, [rel f_0_02]
    addss xmm0, xmm1
    addss xmm0, xmm2
    addss xmm0, xmm3
    movss [rsp + 76], xmm0  ; pink

    movss xmm0, [rsp + 0]
    subss xmm0, [rel f_26_0]
    mulss xmm0, xmm0
    mulss xmm0, [rel f_neg0_012]
    call expf_x
    mulss xmm0, [rel f_0_65]
    addss xmm0, [rel f_0_45]
    movss [rsp + 80], xmm0  ; tide_sw

    movss xmm0, [rsp + 0]
    mulss xmm0, [rel f_0_47]
    call sinf_x
    mulss xmm0, [rel f_0_4]
    movss xmm1, [rsp + 0]
    mulss xmm1, [rel f_2pi]
    mulss xmm1, [rel f_0_21]
    addss xmm0, xmm1
    call sinf_x
    mulss xmm0, [rel f_half]
    addss xmm0, [rel f_half]
    movss [rsp + 84], xmm0  ; lap1

    movss xmm0, [rsp + 0]
    mulss xmm0, [rel f_2pi]
    mulss xmm0, [rel f_0_27]
    addss xmm0, [rel f_1_9]
    call sinf_x
    mulss xmm0, [rel f_half]
    addss xmm0, [rel f_half]
    movss [rsp + 88], xmm0  ; lap2

    movss xmm0, [rsp + 76]
    subss xmm0, [rbx + AS_WLP1]
    movss xmm1, [rsp + 84]
    mulss xmm1, [rel f_0_035]
    addss xmm1, [rel f_0_012]
    mulss xmm0, xmm1
    addss xmm0, [rbx + AS_WLP1]
    movss [rbx + AS_WLP1], xmm0
    movss xmm1, [rsp + 84]
    mulss xmm1, [rel f_0_09]
    addss xmm1, [rel f_0_06]
    mulss xmm0, xmm1
    mulss xmm0, [rsp + 80]
    movss [rsp + 32], xmm0

    movss xmm0, [rsp + 76]
    subss xmm0, [rbx + AS_WLP2]
    movss xmm1, [rsp + 88]
    mulss xmm1, [rel f_0_030]
    addss xmm1, [rel f_0_010]
    mulss xmm0, xmm1
    addss xmm0, [rbx + AS_WLP2]
    movss [rbx + AS_WLP2], xmm0
    movss xmm1, [rsp + 88]
    mulss xmm1, [rel f_0_09]
    addss xmm1, [rel f_0_06]
    mulss xmm0, xmm1
    mulss xmm0, [rsp + 80]
    movss [rsp + 36], xmm0

    ; Breeze
    lea rdi, [rbx + AS_BRZ_BP]
    movss xmm0, [rsp + 72]
    call biquad_tick
    movss [rsp + 96], xmm0
    movss xmm0, [rsp + 0]
    mulss xmm0, [rel f_0_18]
    call sinf_x
    mulss xmm0, [rel f_0_014]
    addss xmm0, [rel f_0_012]
    mulss xmm0, [rsp + 96]
    movss xmm1, [rsp + 0]
    ucomiss xmm1, [rel f_44_0]
    jbe .brz_ok
    subss xmm1, [rel f_44_0]
    divss xmm1, [rel f_18_0]
    movss xmm2, [rel f_one]
    subss xmm2, xmm1
    maxss xmm2, [rel f_zero]
    mulss xmm0, xmm2
.brz_ok:
    movaps xmm1, xmm0
    addss xmm1, [rsp + 32]
    movss [rsp + 32], xmm1
    mulss xmm0, [rel f_0_9]
    addss xmm0, [rsp + 36]
    movss [rsp + 36], xmm0

    ; Water droplet
    movss xmm0, [rbx + AS_DROP_T]
    ucomiss xmm0, [rel f_0_035]
    jae .drop_done
    movss [rsp + 96], xmm0  ; dt
    divss xmm0, [rel f_0_035]
    mulss xmm0, [rel f_850]
    addss xmm0, [rel f_820]
    mulss xmm0, [rel f_2pi]
    mulss xmm0, [rsp + 96]
    call sinf_x
    movss [rsp + 76], xmm0
    movss xmm0, [rsp + 96]
    mulss xmm0, [rel f_neg120]
    call expf_x
    mulss xmm0, [rsp + 76]
    mulss xmm0, [rel f_0_045] ; dv
    movss xmm1, [rel f_half]
    movss xmm2, [rbx + AS_DROP_PAN]
    mulss xmm2, [rel f_half]
    movaps xmm3, xmm1
    subss xmm3, xmm2
    mulss xmm3, xmm0
    addss xmm3, [rsp + 32]
    movss [rsp + 32], xmm3
    addss xmm1, xmm2
    mulss xmm1, xmm0
    addss xmm1, [rsp + 36]
    movss [rsp + 36], xmm1
    movss xmm0, [rbx + AS_DROP_T]
    addss xmm0, [rel f_inv_sr]
    movss [rbx + AS_DROP_T], xmm0
.drop_done:

    ; Crickets
    mov dword [rsp + 92], 0
    movss xmm0, [rsp + 0]
    ucomiss xmm0, [rel f_20_0]
    jbe .crk_done
    subss xmm0, [rel f_20_0]
    divss xmm0, [rel f_14_0]
    minss xmm0, [rel f_one]
    movss xmm1, [rsp + 0]
    subss xmm1, [rel f_66_0]
    divss xmm1, [rel f_5_0]
    maxss xmm1, [rel f_zero]
    movss xmm2, [rel f_one]
    subss xmm2, xmm1
    mulss xmm0, xmm2
    ucomiss xmm0, [rel f_zero]
    jbe .crk_done
    movss [rsp + 92], xmm0

    ; Cricket 1
    movss xmm0, [rsp + 0]
    movss xmm1, [rel f_0_92]
    call fmodf_x
    xorps xmm1, xmm1
    ucomiss xmm0, [rel f_0_16]
    jae .c1_gok
    mulss xmm0, [rel f_2pi]
    mulss xmm0, [rel f_24_0]
    call sinf_x
    maxss xmm0, [rel f_zero]
    mulss xmm0, xmm0
    movaps xmm1, xmm0
.c1_gok:
    movss [rsp + 76], xmm1
    movss xmm0, [rsp + 0]
    mulss xmm0, [rel f_2pi]
    mulss xmm0, [rel f_4280]
    call sinf_x
    mulss xmm0, [rsp + 76]
    mulss xmm0, [rel f_0_018]
    mulss xmm0, [rsp + 92]
    movss [rsp + 76], xmm0  ; c1

    ; Cricket 2
    movss xmm0, [rsp + 0]
    addss xmm0, [rel f_0_41]
    movss xmm1, [rel f_1_15f]
    call fmodf_x
    xorps xmm1, xmm1
    ucomiss xmm0, [rel f_0_18]
    jae .c2_gok
    mulss xmm0, [rel f_2pi]
    mulss xmm0, [rel f_21_0]
    call sinf_x
    maxss xmm0, [rel f_zero]
    mulss xmm0, xmm0
    movaps xmm1, xmm0
.c2_gok:
    movss [rsp + 80], xmm1
    movss xmm0, [rsp + 0]
    mulss xmm0, [rel f_2pi]
    mulss xmm0, [rel f_4840]
    call sinf_x
    mulss xmm0, [rsp + 80]
    mulss xmm0, [rel f_0_015]
    mulss xmm0, [rsp + 92]  ; c2

    movss xmm1, [rsp + 76]
    mulss xmm1, [rel f_0_8]
    movaps xmm2, xmm0
    mulss xmm2, [rel f_0_25]
    addss xmm1, xmm2
    addss xmm1, [rsp + 32]
    movss [rsp + 32], xmm1

    movss xmm1, [rsp + 76]
    mulss xmm1, [rel f_0_25]
    mulss xmm0, [rel f_0_8]
    addss xmm1, xmm0
    addss xmm1, [rsp + 36]
    movss [rsp + 36], xmm1
.crk_done:

    ; Frogs
    movss xmm0, [rbx + AS_FROG_T]
    ucomiss xmm0, [rel f_0_18]
    jae .amb_done
    movss [rsp + 96], xmm0  ; ft
    mulss xmm0, [rel f_2pi]
    mulss xmm0, [rel f_34_0]
    call sinf_x
    mulss xmm0, [rel f_half]
    addss xmm0, [rel f_half]
    movss [rsp + 76], xmm0  ; pulse

    movss xmm0, [rsp + 96]
    divss xmm0, [rel f_0_18]
    mulss xmm0, [rel f_pi]
    call sinf_x
    mulss xmm0, [rsp + 76]
    movss [rsp + 76], xmm0

    movss xmm0, [rsp + 96]
    divss xmm0, [rel f_0_18]
    mulss xmm0, [rel f_160]
    addss xmm0, [rel f_520]
    mulss xmm0, [rel f_2pi]
    mulss xmm0, [rsp + 96]
    call sinf_x
    mulss xmm0, [rsp + 76]
    mulss xmm0, [rel f_0_032] ; fg

    movaps xmm1, xmm0
    mulss xmm1, [rel f_0_3]
    addss xmm1, [rsp + 32]
    movss [rsp + 32], xmm1
    mulss xmm0, [rel f_0_7]
    addss xmm0, [rsp + 36]
    movss [rsp + 36], xmm0
    movss xmm0, [rbx + AS_FROG_T]
    addss xmm0, [rel f_inv_sr]
    movss [rbx + AS_FROG_T], xmm0
.amb_done:

    ; 7. 4-channel Householder FDN Stereo Reverb
    movss xmm0, [rsp + 24]
    mulss xmm0, [rel f_0_75]
    movss xmm1, [rsp + 20]
    mulss xmm1, [rel f_0_40]
    addss xmm0, xmm1
    movss xmm1, [rsp + 32]
    mulss xmm1, [rel f_0_15]
    addss xmm0, xmm1        ; in0

    movss xmm1, [rsp + 28]
    mulss xmm1, [rel f_0_75]
    movss xmm2, [rsp + 20]
    mulss xmm2, [rel f_0_40]
    addss xmm1, xmm2
    movss xmm2, [rsp + 36]
    mulss xmm2, [rel f_0_15]
    addss xmm1, xmm2        ; in1

    mov eax, [rbx + AS_R0]
    mov ecx, [rbx + AS_R1]
    mov edx, [rbx + AS_R2]
    mov esi, [rbx + AS_R3]

    movss xmm2, [rbx + AS_REV0 + rax * 4] ; d0
    movss xmm3, [rbx + AS_REV1 + rcx * 4] ; d1
    movss xmm4, [rbx + AS_REV2 + rdx * 4] ; d2
    movss xmm5, [rbx + AS_REV3 + rsi * 4] ; d3

    ; wetL = (d0 + d2) * 0.24, wetR = (d1 + d3) * 0.24
    movaps xmm6, xmm2
    addss xmm6, xmm4
    mulss xmm6, [rel f_0_24]
    movaps xmm7, xmm3
    addss xmm7, xmm5
    mulss xmm7, [rel f_0_24]

    ; rlp_k = rlp_k * 0.45 + d_k * 0.55
    movss xmm8, [rbx + AS_RLP0]
    mulss xmm8, [rel f_0_45]
    mulss xmm2, [rel f_0_55]
    addss xmm8, xmm2
    movss [rbx + AS_RLP0], xmm8

    movss xmm9, [rbx + AS_RLP1]
    mulss xmm9, [rel f_0_45]
    mulss xmm3, [rel f_0_55]
    addss xmm9, xmm3
    movss [rbx + AS_RLP1], xmm9

    movss xmm10, [rbx + AS_RLP2]
    mulss xmm10, [rel f_0_45]
    mulss xmm4, [rel f_0_55]
    addss xmm10, xmm4
    movss [rbx + AS_RLP2], xmm10

    movss xmm11, [rbx + AS_RLP3]
    mulss xmm11, [rel f_0_45]
    mulss xmm5, [rel f_0_55]
    addss xmm11, xmm5
    movss [rbx + AS_RLP3], xmm11

    movaps xmm12, xmm8
    addss xmm12, xmm9
    addss xmm12, xmm10
    addss xmm12, xmm11
    mulss xmm12, [rel f_half] ; sum

    movss xmm13, [rel f_0_72]
    subss xmm8, xmm12
    mulss xmm8, xmm13
    addss xmm8, xmm0
    movss [rbx + AS_REV0 + rax * 4], xmm8

    subss xmm9, xmm12
    mulss xmm9, xmm13
    addss xmm9, xmm1
    movss [rbx + AS_REV1 + rcx * 4], xmm9

    subss xmm10, xmm12
    mulss xmm10, xmm13
    movaps xmm14, xmm0
    mulss xmm14, [rel f_0_7]
    movaps xmm15, xmm1
    mulss xmm15, [rel f_0_3]
    addss xmm14, xmm15
    addss xmm10, xmm14
    movss [rbx + AS_REV2 + rdx * 4], xmm10

    subss xmm11, xmm12
    mulss xmm11, xmm13
    mulss xmm1, [rel f_0_7]
    mulss xmm0, [rel f_0_3]
    addss xmm1, xmm0
    addss xmm11, xmm1
    movss [rbx + AS_REV3 + rsi * 4], xmm11

    inc eax
    cmp eax, 1487
    jl .r0ok
    xor eax, eax
.r0ok:
    mov [rbx + AS_R0], eax

    inc ecx
    cmp ecx, 1901
    jl .r1ok
    xor ecx, ecx
.r1ok:
    mov [rbx + AS_R1], ecx

    inc edx
    cmp edx, 2371
    jl .r2ok
    xor edx, edx
.r2ok:
    mov [rbx + AS_R2], edx

    inc esi
    cmp esi, 2857
    jl .r3ok
    xor esi, esi
.r3ok:
    mov [rbx + AS_R3], esi

    ; mixL = dryL + wetL + ambL
    addss xmm6, [rsp + 24]
    addss xmm6, [rsp + 32]
    addss xmm7, [rsp + 28]
    addss xmm7, [rsp + 36]

    ; Master fade
    movss xmm0, [rsp + 0]   ; t
    movss xmm1, [rel f_one] ; fade
    ucomiss xmm0, [rel f_0_20]
    jae .fade_hi
    movaps xmm1, xmm0
    divss xmm1, [rel f_0_20]
    jmp .fade_apply
.fade_hi:
    ucomiss xmm0, [rel f_69_0]
    jbe .fade_apply
    movss xmm2, [rel f_71_75]
    subss xmm2, xmm0
    divss xmm2, [rel f_2_75]
    ucomiss xmm2, [rel f_zero]
    ja .fade_sm
    xorps xmm1, xmm1
    jmp .fade_apply
.fade_sm:
    movss xmm3, [rel f_3_0]
    movaps xmm4, xmm2
    addss xmm4, xmm4
    subss xmm3, xmm4
    mulss xmm2, xmm2
    mulss xmm2, xmm3
    movaps xmm1, xmm2
.fade_apply:
    mulss xmm6, xmm1
    mulss xmm7, xmm1

    ; DC blocker
    movss xmm2, xmm6
    subss xmm2, [rbx + AS_DCX0]
    movss xmm3, [rbx + AS_DCY0]
    mulss xmm3, [rel f_0_9993]
    addss xmm2, xmm3
    movss [rbx + AS_DCX0], xmm6
    movss [rbx + AS_DCY0], xmm2

    movss xmm4, xmm7
    subss xmm4, [rbx + AS_DCX1]
    movss xmm5, [rbx + AS_DCY1]
    mulss xmm5, [rel f_0_9993]
    addss xmm4, xmm5
    movss [rbx + AS_DCX1], xmm7
    movss [rbx + AS_DCY1], xmm4

    ucomiss xmm0, [rel f_71_80]
    jb .tail_ok
    xorps xmm2, xmm2
    xorps xmm4, xmm4
.tail_ok:
    movss [rsp + 80], xmm4  ; save outR
    movaps xmm0, xmm2
    mulss xmm0, [rel f_0_90]
    call tanhf_x
    movss [r12 + r14 * 8], xmm0

    movss xmm0, [rsp + 80]
    mulss xmm0, [rel f_0_90]
    call tanhf_x
    movss [r12 + r14 * 8 + 4], xmm0

.next_sample:
    inc r14d
    jmp .sample_loop

.end_block:
    add rsp, 112
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbx
    ret

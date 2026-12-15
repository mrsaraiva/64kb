; Pure NASM x86-64 Audio Synthesizer for SOLARIS (72s @ 48kHz stereo float32)
; Uses x87 FPU (fsin/fcos/f2xm1/fscale) — zero libm dependency.

section .rodata
align 16
c_tau:          dq 6.28318530717958647692
c_inv_sr:       dq 0.000020833333333333333333
c_two:          dq 2.0
c_three:        dq 3.0
c_pad_h2_a:     dq 0.28
c_pad_h2_b:     dq 0.35
c_pad_h3_a:     dq 0.10
c_pad_h3_b:     dq 0.25
c_chime_ov:     dq 0.22

c_freqs:
    dq 36.708, 73.416, 110.000, 146.832, 164.814
    dq 184.997, 220.000, 293.665, 329.628, 440.000

c_chime_freqs:
    dq 587.33, 440.00, 659.25, 880.00, 739.99, 1174.66
    dq 880.00, 1318.51, 987.77, 659.25, 440.00, 587.33

c_chime_times:
    dd 5.5, 12.0, 18.0, 24.5, 30.0, 36.0
    dd 39.5, 41.2, 45.0, 50.5, 56.5, 62.5

c_chime_samples:
    dd 264000, 576000, 864000, 1176000, 1440000, 1728000
    dd 1896000, 1977600, 2160000, 2424000, 2712000, 3000000

c_chime_pans:
    dd -0.35, 0.35, -0.28, 0.28, -0.35, 0.35
    dd -0.28, 0.28, -0.35, 0.35, -0.28, 0.28

c_rv_len:
    dd 1987, 2633, 3541, 4493

c_rv_ptrs:
    dq aud_rv0, aud_rv1, aud_rv2, aud_rv3

c_f0:           dd 0.0
c_f05:          dd 0.5
c_f1:           dd 1.0
c_f2:           dd 2.0
c_f3:           dd 3.0
c_f20:          dd 20.0
c_fm20:         dd -20.0
c_inv_8m:       dd 0.00000011920928955078125 ; 1 / 8388608.0
c_inv_sr_f:     dd 0.000020833333333333333
c_f005:         dd 0.05
c_f01:          dd 0.10
c_f015:         dd 0.15
c_f02:          dd 0.20
c_f022:         dd 0.22
c_f025:         dd 0.25
c_f028:         dd 0.28
c_f03:          dd 0.30
c_f032:         dd 0.32
c_f035:         dd 0.35
c_f042:         dd 0.42
c_f045:         dd 0.45
c_f055:         dd 0.55
c_f062:         dd 0.62
c_f07:          dd 0.70
c_f072:         dd 0.72
c_f084:         dd 0.84
c_f085:         dd 0.85
c_f0875:        dd 0.875
c_f16:          dd 1.60
c_f25:          dd 2.50
c_f00018:       dd 0.0018
c_f00022:       dd 0.0022
c_f0025:        dd 0.025
c_f0028:        dd 0.028
c_f0035:        dd 0.035
c_f0045:        dd 0.045
c_f008:         dd 0.08
c_f006:         dd 0.06
c_f014:         dd 0.14
c_f016:         dd 0.16
c_f018:         dd 0.18
c_f019:         dd 0.19
c_f013:         dd 0.13
c_f023:         dd 0.23
c_f029:         dd 0.29
c_f037:         dd 0.37
c_f041:         dd 0.41
c_f071:         dd 0.71
c_f09994:       dd 0.9994
c_f0999935:     dd 0.999935
c_f1570796:     dd 1.5707963
c_f6:           dd 6.0
c_f10:          dd 10.0
c_f16_0:        dd 16.0
c_f18_0:        dd 18.0
c_f22_0:        dd 22.0
c_f26_0:        dd 26.0
c_f28_0:        dd 28.0
c_f34_0:        dd 34.0
c_f41_0:        dd 41.0
c_f42_0:        dd 42.0
c_f48_0:        dd 48.0
c_f54_0:        dd 54.0
c_f56_0:        dd 56.0
c_f58_0:        dd 58.0
c_f62_0:        dd 62.0
c_f64_0:        dd 64.0
c_f66_5:        dd 66.5
c_f71_2:        dd 71.2
c_f71_8:        dd 71.8
c_chime_amp:    dd 0.32
c_chime_thresh: dd 0.0002
c_chime_ratio:  dq 2.756

section .bss align=16
aud_bss_start:
aud_ph:         resq 10
aud_ch_ph:      resq 6
aud_rng:        resd 1
aud_wlp_l:      resd 2
aud_wlp_r:      resd 2
aud_wbp_l0:     resd 1
aud_wbp_r0:     resd 1
aud_plp_l:      resd 1
aud_plp_r:      resd 1
aud_ch_env:     resd 3
aud_ch_pan:     resd 3
aud_ch_idx:     resd 1
aud_rv_pos:     resd 4
aud_rv_lp:      resd 4
aud_dc_x:       resd 2
aud_dc_y:       resd 2
aud_side_lp:    resd 1
aud_rv0:        resd 1987
aud_rv1:        resd 2633
aud_rv2:        resd 3541
aud_rv3:        resd 4493
aud_bss_end:

section .text

; double sin_d(double x) - xmm0 -> xmm0
sin_d:
    movsd [rsp - 8], xmm0
    fld qword [rsp - 8]
    fsin
    fstp qword [rsp - 8]
    movsd xmm0, [rsp - 8]
    ret

; double cos_d(double x) - xmm0 -> xmm0
cos_d:
    movsd [rsp - 8], xmm0
    fld qword [rsp - 8]
    fcos
    fstp qword [rsp - 8]
    movsd xmm0, [rsp - 8]
    ret

; float sin_f(float x) - xmm0 -> xmm0
sin_f:
    cvtss2sd xmm0, xmm0
    movsd [rsp - 8], xmm0
    fld qword [rsp - 8]
    fsin
    fstp qword [rsp - 8]
    cvtsd2ss xmm0, [rsp - 8]
    ret

; float cos_f(float x) - xmm0 -> xmm0
cos_f:
    cvtss2sd xmm0, xmm0
    movsd [rsp - 8], xmm0
    fld qword [rsp - 8]
    fcos
    fstp qword [rsp - 8]
    cvtsd2ss xmm0, [rsp - 8]
    ret

; float tanh_f(float x) - xmm0 -> xmm0 via x87 exp(2x)
tanh_f:
    minss xmm0, [rel c_f20]
    maxss xmm0, [rel c_fm20]
    cvtss2sd xmm0, xmm0
    addsd xmm0, xmm0
    movsd [rsp - 8], xmm0
    fld qword [rsp - 8]
    fldl2e
    fmulp st1, st0
    fld st0
    frndint
    fsub st1, st0
    fxch st1
    f2xm1
    fld1
    faddp st1, st0
    fscale
    fstp st1
    fld st0
    fld1
    fsubp st1, st0
    fxch st1
    fld1
    faddp st1, st0
    fdivp st1, st0
    fstp qword [rsp - 8]
    cvtsd2ss xmm0, [rsp - 8]
    ret

; float smoothstep_f(float e0, float e1, float x) -> xmm0
smoothstep_f:
    subss xmm2, xmm0
    subss xmm1, xmm0
    divss xmm2, xmm1
    maxss xmm2, [rel c_f0]
    minss xmm2, [rel c_f1]
    movaps xmm0, xmm2
    mulss xmm0, xmm2
    movss xmm1, [rel c_f3]
    addss xmm2, xmm2
    subss xmm1, xmm2
    mulss xmm0, xmm1
    ret

; float solar_altitude(float t) - xmm0 -> xmm0
solar_altitude:
    sub rsp, 24
    movss [rsp], xmm0       ; t

    ; dawn = smoothstep(3, 18, t)
    movss xmm0, [rel c_f3]
    movss xmm1, [rel c_f18_0]
    movss xmm2, [rsp]
    call smoothstep_f
    movss [rsp + 4], xmm0   ; dawn

    ; climb = smoothstep(18, 41, t)
    movss xmm0, [rel c_f18_0]
    movss xmm1, [rel c_f41_0]
    movss xmm2, [rsp]
    call smoothstep_f
    movss [rsp + 8], xmm0   ; climb

    ; set = 1 - smoothstep(42, 58, t)
    movss xmm0, [rel c_f42_0]
    movss xmm1, [rel c_f58_0]
    movss xmm2, [rsp]
    call smoothstep_f
    movss xmm1, [rel c_f1]
    subss xmm1, xmm0        ; set

    movss xmm0, [rsp + 4]
    mulss xmm0, [rel c_f015]
    movss xmm2, [rsp + 8]
    mulss xmm2, [rel c_f085]
    addss xmm0, xmm2
    maxss xmm0, [rel c_f0]
    minss xmm0, [rel c_f1]

    movss xmm2, [rsp]
    ucomiss xmm2, [rel c_f42_0]
    jb .done
    mulss xmm0, xmm1
.done:
    add rsp, 24
    ret

; void solaris_audio_init(void)
solaris_audio_init:
    lea rdi, [rel aud_bss_start]
    lea rcx, [rel aud_bss_end]
    sub rcx, rdi
    shr rcx, 2
    xor eax, eax
    rep stosd
    mov dword [rel aud_rng], 0x5A1A815D
    ret

; void solaris_audio_render(float *out_stereo [rdi], int frames [esi], int start_frame [edx], int music_only [ecx])
solaris_audio_render:
    push rbp
    mov rbp, rsp
    push rbx
    push r12
    push r13
    push r14
    push r15
    sub rsp, 104

    ; Stack locals:
    ; [rsp+0]  = out_stereo (qword)
    ; [rsp+8]  = frames (dword)
    ; [rsp+12] = start_frame (dword)
    ; [rsp+16] = music_only (dword)
    ; [rsp+20] = t (float)
    ; [rsp+24] = alt (float)
    ; [rsp+28] = env_master (float)
    ; [rsp+32] = hard_tail (float)
    ; [rsp+36] = zenith (float)
    ; [rsp+40] = nocturne (float)
    ; [rsp+44] = lfo1 (float)
    ; [rsp+48] = lfo2 (float)
    ; [rsp+52] = pad_l (float)
    ; [rsp+56] = pad_r (float)
    ; [rsp+60] = ch_l (float)
    ; [rsp+64] = ch_r (float)
    ; [rsp+68] = wind_l (float)
    ; [rsp+72] = wind_r (float)
    ; [rsp+76] = pad_s (float)
    ; [rsp+80] = rv_rd[0..3] (16 bytes: +80..+92)

    mov [rsp], rdi
    mov [rsp + 8], esi
    mov [rsp + 12], edx
    mov [rsp + 16], ecx

    xor r12d, r12d          ; sample index i = 0
.loop_i:
    cmp r12d, [rsp + 8]
    jge .done_render

    mov r13d, [rsp + 12]
    add r13d, r12d          ; f = start_frame + i
    cvtsi2ss xmm0, r13d
    mulss xmm0, [rel c_inv_sr_f]
    movss [rsp + 20], xmm0  ; t

    call solar_altitude
    movss [rsp + 24], xmm0  ; alt

    ; env_master = smoothstep(0.05, 2.5, t) * (1 - smoothstep(66.5, 71.2, t))
    movss xmm0, [rel c_f005]
    movss xmm1, [rel c_f25]
    movss xmm2, [rsp + 20]
    call smoothstep_f
    movss [rsp + 28], xmm0
    movss xmm0, [rel c_f66_5]
    movss xmm1, [rel c_f71_2]
    movss xmm2, [rsp + 20]
    call smoothstep_f
    movss xmm1, [rel c_f1]
    subss xmm1, xmm0
    mulss xmm1, [rsp + 28]
    movss [rsp + 28], xmm1  ; env_master

    ; hard_tail = 1 - smoothstep(71.2, 71.8, t)
    movss xmm0, [rel c_f71_2]
    movss xmm1, [rel c_f71_8]
    movss xmm2, [rsp + 20]
    call smoothstep_f
    movss xmm1, [rel c_f1]
    subss xmm1, xmm0
    movss [rsp + 32], xmm1  ; hard_tail

    ; zenith = smoothstep(28, 42, t) * (1 - smoothstep(48, 62, t))
    movss xmm0, [rel c_f28_0]
    movss xmm1, [rel c_f42_0]
    movss xmm2, [rsp + 20]
    call smoothstep_f
    movss [rsp + 36], xmm0
    movss xmm0, [rel c_f48_0]
    movss xmm1, [rel c_f62_0]
    movss xmm2, [rsp + 20]
    call smoothstep_f
    movss xmm1, [rel c_f1]
    subss xmm1, xmm0
    mulss xmm1, [rsp + 36]
    movss [rsp + 36], xmm1  ; zenith

    ; nocturne = smoothstep(56, 64, t)
    movss xmm0, [rel c_f56_0]
    movss xmm1, [rel c_f64_0]
    movss xmm2, [rsp + 20]
    call smoothstep_f
    movss [rsp + 40], xmm0  ; nocturne

    ; lfo1 = sinf(t * 0.19) * 0.0018, lfo2 = cosf(t * 0.13) * 0.0022
    movss xmm0, [rsp + 20]
    mulss xmm0, [rel c_f019]
    call sin_f
    mulss xmm0, [rel c_f00018]
    movss [rsp + 44], xmm0

    movss xmm0, [rsp + 20]
    mulss xmm0, [rel c_f013]
    call cos_f
    mulss xmm0, [rel c_f00022]
    movss [rsp + 48], xmm0

    xor eax, eax
    mov [rsp + 52], eax     ; pad_l = 0
    mov [rsp + 56], eax     ; pad_r = 0

    ; --- 1. 10-partial harmonic pad ---
    xor r14d, r14d          ; k = 0..9
.loop_k:
    movss xmm0, [rsp + 48]
    test r14d, 1
    jz .lfo_e2
    movss xmm0, [rsp + 44]
.lfo_e2:
    addss xmm0, [rel c_f1]
    cvtss2sd xmm0, xmm0
    lea rax, [rel c_freqs]
    mulsd xmm0, [rax + r14 * 8]
    mulsd xmm0, [rel c_inv_sr]
    lea rbx, [rel aud_ph]
    addsd xmm0, [rbx + r14 * 8]
    cvtss2sd xmm2, [rel c_f1]
    ucomisd xmm0, xmm2
    jb .ph_ok
    subsd xmm0, xmm2
.ph_ok:
    movsd [rbx + r14 * 8], xmm0

    mulsd xmm0, [rel c_tau]
    call sin_d
    movsd [rsp + 96], xmm0  ; acc = sin(p)

    lea rbx, [rel aud_ph]
    movsd xmm0, [rbx + r14 * 8]
    mulsd xmm0, [rel c_tau]
    mulsd xmm0, [rel c_two]
    call sin_d
    cvtss2sd xmm1, [rsp + 24] ; alt
    mulsd xmm1, [rel c_pad_h2_b]
    addsd xmm1, [rel c_pad_h2_a]
    mulsd xmm0, xmm1
    addsd xmm0, [rsp + 96]
    movsd [rsp + 96], xmm0

    lea rbx, [rel aud_ph]
    movsd xmm0, [rbx + r14 * 8]
    mulsd xmm0, [rel c_tau]
    mulsd xmm0, [rel c_three]
    call sin_d
    cvtss2sd xmm1, [rsp + 36] ; zenith
    mulsd xmm1, [rel c_pad_h3_b]
    addsd xmm1, [rel c_pad_h3_a]
    mulsd xmm0, xmm1
    addsd xmm0, [rsp + 96]
    cvtsd2ss xmm0, xmm0     ; float s

    cmp r14d, 2
    jl .no_shaper
    cmp r14d, 7
    jg .no_shaper
    movss xmm1, [rsp + 24]
    mulss xmm1, [rel c_f085]
    addss xmm1, [rel c_f07]
    mulss xmm0, xmm1
    call tanh_f
.no_shaper:
    movss [rsp + 76], xmm0  ; save s

    ; Weight w for partial k = r14d
    cmp r14d, 0
    jne .k1
    movss xmm3, [rel c_f03]
    jmp .k_done
.k1:
    cmp r14d, 1
    jne .k2
    movss xmm3, [rel c_f024] ; wait define c_f024!
    jmp .k_done
.k2:
    cmp r14d, 2
    jne .k3
    movss xmm0, [rel c_f6]
    movss xmm1, [rel c_f20]
    movss xmm2, [rsp + 20]
    call smoothstep_f
    mulss xmm0, [rel c_f012]
    addss xmm0, [rel c_f014]
    movaps xmm3, xmm0
    jmp .k_done
.k3:
    cmp r14d, 3
    jne .k4
    movss xmm0, [rel c_f10]
    movss xmm1, [rel c_f26_0]
    movss xmm2, [rsp + 20]
    call smoothstep_f
    mulss xmm0, [rel c_f01]
    movaps xmm3, xmm0
    jmp .k_done
.k4:
    cmp r14d, 4
    jne .k5
    movss xmm0, [rel c_f16_0]
    movss xmm1, [rel c_f34_0]
    movss xmm2, [rsp + 20]
    call smoothstep_f
    mulss xmm0, [rel c_f01]
    movss xmm1, [rsp + 40]
    mulss xmm1, [rel c_f05]
    movss xmm2, [rel c_f1]
    subss xmm2, xmm1
    mulss xmm0, xmm2
    movaps xmm3, xmm0
    jmp .k_done
.k5:
    cmp r14d, 5
    jne .k6
    movss xmm3, [rsp + 36]
    mulss xmm3, [rel c_f009]
    jmp .k_done
.k6:
    cmp r14d, 6
    jne .k7
    movss xmm3, [rsp + 24]
    mulss xmm3, [rel c_f07]
    addss xmm3, [rel c_f03]
    mulss xmm3, [rel c_f011]
    jmp .k_done
.k7:
    cmp r14d, 7
    jne .k8
    movss xmm3, [rsp + 40]
    mulss xmm3, [rel c_f04]
    addss xmm3, [rsp + 24]
    mulss xmm3, [rel c_f008]
    jmp .k_done
.k8:
    cmp r14d, 8
    jne .k9
    movss xmm3, [rsp + 40]
    mulss xmm3, [rel c_f05]
    addss xmm3, [rsp + 36]
    mulss xmm3, [rel c_f006]
    jmp .k_done
.k9:
    movss xmm3, [rsp + 36]
    mulss xmm3, [rel c_f04]
    movss xmm1, [rsp + 40]
    mulss xmm1, [rel c_f06]
    addss xmm3, xmm1
    mulss xmm3, [rel c_f005]
.k_done:
    movss [rsp + 80], xmm3  ; save w

    ; pan = (k < 2) ? 0.0 : 0.22 * sinf(t*0.23 + k*1.5707963) * ((k&1)?-1:1)
    xorps xmm0, xmm0
    cmp r14d, 2
    jl .pan_zero
    cvtsi2ss xmm0, r14d
    mulss xmm0, [rel c_f1570796]
    movss xmm1, [rsp + 20]
    mulss xmm1, [rel c_f023]
    addss xmm0, xmm1
    call sin_f
    mulss xmm0, [rel c_f022]
    test r14d, 1
    jz .pan_zero
    xorps xmm0, [rel c_sign_bit]
.pan_zero:
    ; pad_l += s * w * (0.5 - 0.5 * pan); pad_r += s * w * (0.5 + 0.5 * pan)
    mulss xmm0, [rel c_f05]
    movss xmm1, [rel c_f05]
    subss xmm1, xmm0        ; 0.5 - 0.5*pan
    movss xmm2, [rel c_f05]
    addss xmm2, xmm0        ; 0.5 + 0.5*pan
    movss xmm3, [rsp + 76]  ; s
    mulss xmm3, [rsp + 80]  ; s * w
    mulss xmm1, xmm3
    mulss xmm2, xmm3
    addss xmm1, [rsp + 52]
    movss [rsp + 52], xmm1
    addss xmm2, [rsp + 56]
    movss [rsp + 56], xmm2

    inc r14d
    cmp r14d, 10
    jl .loop_k

    ; Low-pass pad: lp_cut = 0.045 + 0.18*alt + 0.08*zenith
    movss xmm0, [rsp + 24]
    mulss xmm0, [rel c_f018]
    addss xmm0, [rel c_f0045]
    movss xmm1, [rsp + 36]
    mulss xmm1, [rel c_f008]
    addss xmm0, xmm1        ; lp_cut

    movss xmm1, [rsp + 52]
    movss xmm2, [rel aud_plp_l]
    subss xmm1, xmm2
    mulss xmm1, xmm0
    addss xmm2, xmm1
    movss [rel aud_plp_l], xmm2

    movss xmm1, [rsp + 56]
    movss xmm2, [rel aud_plp_r]
    subss xmm1, xmm2
    mulss xmm1, xmm0
    addss xmm2, xmm1
    movss [rel aud_plp_r], xmm2

    ; --- 2. Crystalline stone chimes ---
    xor r14d, r14d
    lea rbx, [rel c_chime_samples]
    lea r15, [rel c_chime_pans]
.loop_trig:
    cmp r13d, [rbx + r14 * 4]
    jne .trig_next
    mov eax, [rel aud_ch_idx]
    mov edx, eax
    inc edx
    mov [rel aud_ch_idx], edx
    ; slot = eax % 3
    xor edx, edx
    mov ecx, 3
    div ecx                 ; edx = slot
    lea rcx, [rel aud_ch_ph]
    mov eax, edx
    shl eax, 1
    xorps xmm0, xmm0
    movsd [rcx + rax * 8], xmm0
    movsd [rcx + rax * 8 + 8], xmm0
    lea rcx, [rel aud_ch_env]
    mov eax, [rel c_chime_amp]
    mov [rcx + rdx * 4], eax
    lea rcx, [rel aud_ch_pan]
    mov eax, [r15 + r14 * 4]
    mov [rcx + rdx * 4], eax
.trig_next:
    inc r14d
    cmp r14d, 12
    jl .loop_trig

    xor eax, eax
    mov [rsp + 60], eax     ; ch_l = 0
    mov [rsp + 64], eax     ; ch_r = 0

    xor r14d, r14d          ; s = 0..2
.loop_slot:
    lea rbx, [rel aud_ch_env]
    movss xmm0, [rbx + r14 * 4]
    ucomiss xmm0, [rel c_chime_thresh]
    jbe .slot_next

    ; Find most recent trigger matching slot (c = 11 down to 0)
    movsd xmm5, [rel c_chime_freqs] ; default 587.33
    mov ecx, 11
    lea r8, [rel c_chime_times]
    lea r9, [rel c_chime_freqs]
    movss xmm1, [rsp + 20]  ; t
.find_cf:
    ucomiss xmm1, [r8 + rcx * 4]
    jb .cf_prev
    mov eax, ecx
    xor edx, edx
    mov r10d, 3
    div r10d
    cmp edx, r14d
    jne .cf_prev
    movsd xmm5, [r9 + rcx * 8]
    jmp .cf_found
.cf_prev:
    dec ecx
    jns .find_cf
.cf_found:
    movsd [rsp + 96], xmm5  ; save cf
    mov eax, r14d
    shl eax, 1              ; s*2
    lea rbx, [rel aud_ch_ph]
    movsd xmm0, xmm5
    mulsd xmm0, [rel c_inv_sr]
    addsd xmm0, [rbx + rax * 8]
    cvtss2sd xmm1, [rel c_f1]
    ucomisd xmm0, xmm1
    jb .cp0_ok
    subsd xmm0, xmm1
.cp0_ok:
    movsd [rbx + rax * 8], xmm0

    movsd xmm0, [rsp + 96]
    mulsd xmm0, [rel c_chime_ratio]
    mulsd xmm0, [rel c_inv_sr]
    addsd xmm0, [rbx + rax * 8 + 8]
    ucomisd xmm0, xmm1
    jb .cp1_ok
    subsd xmm0, xmm1
.cp1_ok:
    movsd [rbx + rax * 8 + 8], xmm0

    movsd xmm0, [rbx + rax * 8]
    mulsd xmm0, [rel c_tau]
    call sin_d
    movsd [rsp + 96], xmm0  ; sin(p0)

    mov eax, r14d
    shl eax, 1
    lea rbx, [rel aud_ch_ph]
    movsd xmm0, [rbx + rax * 8 + 8]
    mulsd xmm0, [rel c_tau]
    call sin_d
    mulsd xmm0, [rel c_chime_ov]
    lea rbx, [rel aud_ch_env]
    cvtss2sd xmm1, [rbx + r14 * 4]
    mulsd xmm0, xmm1
    addsd xmm0, [rsp + 96]
    cvtsd2ss xmm0, xmm0     ; tone
    mulss xmm0, [rbx + r14 * 4] ; cv = tone * ch_env[s]

    lea rcx, [rel aud_ch_pan]
    movss xmm1, [rcx + r14 * 4]
    mulss xmm1, [rel c_f05]
    movss xmm2, [rel c_f05]
    subss xmm2, xmm1
    mulss xmm2, xmm0
    addss xmm2, [rsp + 60]
    movss [rsp + 60], xmm2

    movss xmm2, [rel c_f05]
    addss xmm2, xmm1
    mulss xmm2, xmm0
    addss xmm2, [rsp + 64]
    movss [rsp + 64], xmm2

    movss xmm0, [rbx + r14 * 4]
    mulss xmm0, [rel c_f0999935]
    movss [rbx + r14 * 4], xmm0

.slot_next:
    inc r14d
    cmp r14d, 3
    jl .loop_slot

    ; --- 3. Desert wind ambience (active only when music_only == 0) ---
    xor eax, eax
    mov [rsp + 68], eax
    mov [rsp + 72], eax
    cmp dword [rsp + 16], 0
    jne .skip_wind

    ; n1, n2 via LCG
    mov eax, [rel aud_rng]
    imul eax, eax, 1664525
    add eax, 1013904223
    mov edx, eax
    shr edx, 8
    and edx, 0xFFFFFF
    cvtsi2ss xmm0, edx
    mulss xmm0, [rel c_inv_8m]
    subss xmm0, [rel c_f1]
    movss [rsp + 76], xmm0  ; n1

    imul eax, eax, 1664525
    add eax, 1013904223
    mov [rel aud_rng], eax
    shr eax, 8
    and eax, 0xFFFFFF
    cvtsi2ss xmm0, eax
    mulss xmm0, [rel c_inv_8m]
    subss xmm0, [rel c_f1]
    movss [rsp + 80], xmm0  ; n2

    ; gust = 0.45 + 0.35*sin(t*0.37) + 0.20*cos(t*0.71)
    movss xmm0, [rsp + 20]
    mulss xmm0, [rel c_f037]
    call sin_f
    mulss xmm0, [rel c_f035]
    addss xmm0, [rel c_f045]
    movss [rsp + 84], xmm0
    movss xmm0, [rsp + 20]
    mulss xmm0, [rel c_f071]
    call cos_f
    mulss xmm0, [rel c_f02]
    addss xmm0, [rsp + 84]
    movss [rsp + 84], xmm0  ; gust

    ; ext = 1 - 0.62*smoothstep(16, 22, t)
    movss xmm0, [rel c_f16_0]
    movss xmm1, [rel c_f22_0]
    movss xmm2, [rsp + 20]
    call smoothstep_f
    mulss xmm0, [rel c_f062]
    movss xmm1, [rel c_f1]
    subss xmm1, xmm0
    movss [rsp + 88], xmm1  ; ext

    ; night_air = 0.28 * smoothstep(54, 62, t)
    movss xmm0, [rel c_f54_0]
    movss xmm1, [rel c_f62_0]
    movss xmm2, [rsp + 20]
    call smoothstep_f
    mulss xmm0, [rel c_f028]
    mulss xmm0, [rel c_f008]
    movss xmm1, [rsp + 88]
    mulss xmm1, [rel c_f014]
    addss xmm0, xmm1
    addss xmm0, [rel c_f005]
    mulss xmm0, [rsp + 84]
    movss [rsp + 84], xmm0  ; w_amt

    ; c1 = 0.025 + 0.035*(0.5 + 0.5*sin(t*0.29))
    movss xmm0, [rsp + 20]
    mulss xmm0, [rel c_f029]
    call sin_f
    mulss xmm0, [rel c_f05]
    addss xmm0, [rel c_f05]
    mulss xmm0, [rel c_f0035]
    addss xmm0, [rel c_f0025]
    movss [rsp + 88], xmm0  ; c1

    ; c2 = 0.08 + 0.06*(0.5 + 0.5*cos(t*0.41))
    movss xmm0, [rsp + 20]
    mulss xmm0, [rel c_f041]
    call cos_f
    mulss xmm0, [rel c_f05]
    addss xmm0, [rel c_f05]
    mulss xmm0, [rel c_f006]
    addss xmm0, [rel c_f008]
    movss [rsp + 92], xmm0  ; c2

    ; Update wind filters L & R
    movss xmm0, [rsp + 88]  ; c1
    movss xmm1, [rsp + 76]  ; n1
    movss xmm2, [rel aud_wlp_l]
    subss xmm1, xmm2
    mulss xmm1, xmm0
    addss xmm2, xmm1
    movss [rel aud_wlp_l], xmm2
    movss xmm3, [rel aud_wlp_l + 4]
    subss xmm2, xmm3
    mulss xmm2, xmm0
    addss xmm3, xmm2
    movss [rel aud_wlp_l + 4], xmm3

    movss xmm1, [rsp + 80]  ; n2
    movss xmm2, [rel aud_wlp_r]
    subss xmm1, xmm2
    mulss xmm1, xmm0
    addss xmm2, xmm1
    movss [rel aud_wlp_r], xmm2
    movss xmm3, [rel aud_wlp_r + 4]
    subss xmm2, xmm3
    mulss xmm2, xmm0
    addss xmm3, xmm2
    movss [rel aud_wlp_r + 4], xmm3

    movss xmm0, [rsp + 92]  ; c2
    movss xmm1, [rsp + 76]
    movss xmm2, [rel aud_wbp_l0]
    subss xmm1, xmm2
    mulss xmm1, xmm0
    addss xmm2, xmm1
    movss [rel aud_wbp_l0], xmm2
    subss xmm2, [rel aud_wlp_l + 4]
    mulss xmm2, [rel c_f042]
    movss xmm3, [rel aud_wlp_l + 4]
    mulss xmm3, [rel c_f16]
    addss xmm2, xmm3
    mulss xmm2, [rsp + 84]
    movss [rsp + 68], xmm2  ; wind_l

    movss xmm1, [rsp + 80]
    movss xmm2, [rel aud_wbp_r0]
    subss xmm1, xmm2
    mulss xmm1, xmm0
    addss xmm2, xmm1
    movss [rel aud_wbp_r0], xmm2
    subss xmm2, [rel aud_wlp_r + 4]
    mulss xmm2, [rel c_f042]
    movss xmm3, [rel aud_wlp_r + 4]
    mulss xmm3, [rel c_f16]
    addss xmm2, xmm3
    mulss xmm2, [rsp + 84]
    movss [rsp + 72], xmm2  ; wind_r

.skip_wind:
    ; dry_l = (plp_l*0.55 + ch_l + wind_l) * env_master
    movss xmm4, [rel aud_plp_l]
    mulss xmm4, [rel c_f055]
    addss xmm4, [rsp + 60]
    addss xmm4, [rsp + 68]
    mulss xmm4, [rsp + 28]  ; dry_l

    movss xmm5, [rel aud_plp_r]
    mulss xmm5, [rel c_f055]
    addss xmm5, [rsp + 64]
    addss xmm5, [rsp + 72]
    mulss xmm5, [rsp + 28]  ; dry_r

    ; --- 4. 4-line Householder FDN Cathedral Stereo Reverb ---
    lea r8, [rel c_rv_ptrs]
    lea r9, [rel aud_rv_pos]
    lea r10, [rel aud_rv_lp]
    lea r11, [rel c_rv_len]
    xorps xmm6, xmm6        ; sum = 0
    xor r14d, r14d
.rv_read:
    mov rax, [r8 + r14 * 8]
    mov ecx, [r9 + r14 * 4]
    movss xmm0, [rax + rcx * 4]
    movss xmm1, [r10 + r14 * 4]
    subss xmm0, xmm1
    mulss xmm0, [rel c_f032]
    addss xmm1, xmm0
    movss [r10 + r14 * 4], xmm1
    movss [rsp + 80 + r14 * 4], xmm1
    addss xmm6, xmm1
    inc r14d
    cmp r14d, 4
    jl .rv_read

    mulss xmm6, [rel c_f05] ; half_sum
    movss xmm7, [rel c_f0875]
    mulss xmm7, [rsp + 32]  ; fb = 0.875 * hard_tail

    ; in_mix[0..3]
    movss xmm0, xmm4
    mulss xmm0, [rel c_f07]
    movss xmm1, xmm5
    mulss xmm1, [rel c_f03]
    addss xmm0, xmm1        ; dry_l*0.7 + dry_r*0.3
    movss [rsp + 72], xmm0  ; save in_mix[2]

    movss xmm0, xmm5
    mulss xmm0, [rel c_f07]
    movss xmm1, xmm4
    mulss xmm1, [rel c_f03]
    addss xmm0, xmm1        ; dry_r*0.7 + dry_l*0.3
    movss [rsp + 76], xmm0  ; save in_mix[3]

    movss [rsp + 64], xmm4  ; in_mix[0]
    movss [rsp + 68], xmm5  ; in_mix[1]

    xor r14d, r14d
.rv_write:
    movss xmm0, xmm6
    subss xmm0, [rsp + 80 + r14 * 4] ; mat = half_sum - rd[k]
    mulss xmm0, xmm7
    movss xmm1, [rsp + 64 + r14 * 4]
    mulss xmm1, [rel c_f032]
    addss xmm0, xmm1
    mov rax, [r8 + r14 * 8]
    mov ecx, [r9 + r14 * 4]
    movss [rax + rcx * 4], xmm0
    inc ecx
    cmp ecx, [r11 + r14 * 4]
    jl .pos_ok
    xor ecx, ecx
.pos_ok:
    mov [r9 + r14 * 4], ecx
    inc r14d
    cmp r14d, 4
    jl .rv_write

    ; Symmetric Mid/Side Hadamard stereo decorrelation with high-passed side
    movss xmm0, [rsp + 80]
    addss xmm0, [rsp + 84]
    addss xmm0, [rsp + 88]
    addss xmm0, [rsp + 92]
    mulss xmm0, [rel c_f025] ; mid

    movss xmm1, [rsp + 80]
    subss xmm1, [rsp + 84]
    addss xmm1, [rsp + 88]
    subss xmm1, [rsp + 92]
    mulss xmm1, [rel c_f016] ; side_raw

    movss xmm2, [rel aud_side_lp]
    movss xmm3, xmm1
    subss xmm3, xmm2
    mulss xmm3, [rel c_f0028]
    addss xmm2, xmm3
    movss [rel aud_side_lp], xmm2
    subss xmm1, xmm2        ; side = side_raw - side_lp

    movss xmm2, xmm0
    addss xmm2, xmm1
    mulss xmm2, [rel c_f084] ; wet_l
    subss xmm0, xmm1
    mulss xmm0, [rel c_f084] ; wet_r

    ; mix_l = (dry_l * 0.72 + wet_l) * hard_tail
    mulss xmm4, [rel c_f072]
    addss xmm4, xmm2
    mulss xmm4, [rsp + 32]  ; mix_l

    mulss xmm5, [rel c_f072]
    addss xmm5, xmm0
    mulss xmm5, [rsp + 32]  ; mix_r

    ; --- 5. DC blocker + soft tanh saturation ---
    movss xmm0, xmm4
    subss xmm0, [rel aud_dc_x]
    movss xmm1, [rel aud_dc_y]
    mulss xmm1, [rel c_f09994]
    addss xmm0, xmm1        ; dcl
    movss [rel aud_dc_x], xmm4
    movss [rel aud_dc_y], xmm0
    movss [rsp + 64], xmm5  ; save mix_r
    mulss xmm0, [rel c_f085]
    call tanh_f
    mulss xmm0, [rsp + 32]
    mov rbx, [rsp]
    movss [rbx + r12 * 8], xmm0

    movss xmm5, [rsp + 64]
    movss xmm0, xmm5
    subss xmm0, [rel aud_dc_x + 4]
    movss xmm1, [rel aud_dc_y + 4]
    mulss xmm1, [rel c_f09994]
    addss xmm0, xmm1        ; dcr
    movss [rel aud_dc_x + 4], xmm5
    movss [rel aud_dc_y + 4], xmm0
    mulss xmm0, [rel c_f085]
    call tanh_f
    mulss xmm0, [rsp + 32]
    mov rbx, [rsp]
    movss [rbx + r12 * 8 + 4], xmm0

    inc r12d
    jmp .loop_i

.done_render:
    add rsp, 104
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbx
    pop rbp
    ret

section .rodata
align 16
c_sign_bit: dd 0x80000000, 0, 0, 0
c_f004:     dd 0.04
c_f024:     dd 0.24
c_f04:      dd 0.40
c_f06:      dd 0.60
c_f009:     dd 0.09
c_f011:     dd 0.11
c_f012:     dd 0.12

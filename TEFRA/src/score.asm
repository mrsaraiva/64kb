; Pure x86-64 NASM 48 kHz Stereo Procedural Score & Volcanic Foley Synthesizer
; Zero C, zero libm, zero x87 — exact IEEE-754 float32 SSE2 mirror of web/synth.c
; Includes src/events.inc directly so picture and sound share one clock.

%define AUDIO_SAMPLE_RATE   48000
%define AUDIO_DURATION_SEC  68
%define AUDIO_TOTAL_FRAMES  (AUDIO_SAMPLE_RATE * AUDIO_DURATION_SEC)

%define FDN_D0  1481
%define FDN_D1  1993
%define FDN_D2  2579
%define FDN_D3  3467
%define NUM_EVENTS 16

section .bss
    alignb 16
    s_rb0:      resd FDN_D0
    s_rb1:      resd FDN_D1
    s_rb2:      resd FDN_D2
    s_rb3:      resd FDN_D3

    ; Synthesizer state (zeroed on each render_audio_buffer call)
    s_state_begin:
    s_v_ph:         resd 12         ; 4 voices x 3 oscillators
    s_timp_ph:      resd 5
    s_rumb_ph1:     resd 1
    s_rumb_ph2:     resd 1
    s_burst_ph:     resd 1
    s_clot_ph:      resd 1
    s_mus_lp_l:     resd 1
    s_mus_lp_r:     resd 1
    s_brass_lp_l:   resd 1
    s_brass_lp_r:   resd 1
    s_rng:          resd 1
    s_pink0:        resd 1
    s_pink1:        resd 1
    s_pink2:        resd 1
    s_brown:        resd 1
    s_roar_lp1:     resd 1
    s_roar_bp1:     resd 1
    s_roar_lp2:     resd 1
    s_roar_bp2:     resd 1
    s_wind_lp1:     resd 1
    s_wind_bp1:     resd 1
    s_wind_lp2:     resd 1
    s_wind_bp2:     resd 1
    s_steam_lp:     resd 1
    s_glass_lp1:    resd 1
    s_glass_bp1:    resd 1
    s_glass_lp2:    resd 1
    s_glass_bp2:    resd 1
    s_i0:           resd 1
    s_i1:           resd 1
    s_i2:           resd 1
    s_i3:           resd 1
    s_rd0:          resd 1
    s_rd1:          resd 1
    s_rd2:          resd 1
    s_rd3:          resd 1
    s_dc_xl:        resd 1
    s_dc_yl:        resd 1
    s_dc_xr:        resd 1
    s_dc_yr:        resd 1
    ; 240 Hz control-rate state
    s_ctrl_rem:     resd 1
    s_c_sum_h:      resd 1
    s_c_front:      resd 1
    s_c_cello_amp:  resd 1
    s_c_brass_amp:  resd 1
    s_c_mus_fc:     resd 1
    s_c_brass_fc:   resd 1
    s_c_timp_env:   resd 1
    s_c_timp_f0:    resd 1
    s_c_timp_pan:   resd 1
    s_c_rumb_amp:   resd 1
    s_c_roar_amp:   resd 1
    s_c_roar_f1:    resd 1
    s_c_roar_f2:    resd 1
    s_c_burst_noise:resd 1
    s_c_burst_sub:  resd 1
    s_c_burst_hz:   resd 1
    s_c_burst_pan:  resd 1
    s_c_steam_amp:  resd 1
    s_c_steam_pan:  resd 1
    s_c_crack_amp:  resd 1
    s_c_crack_pan:  resd 1
    s_c_clot_amp:   resd 1
    s_c_clot_hz:    resd 1
    s_c_clot_pan:   resd 1
    s_c_wind_amp:   resd 1
    s_c_wind_f1:    resd 1
    s_c_wind_f2:    resd 1
    s_c_wind_pan:   resd 1
    s_c_onset_amp:  resd 1
    s_c_onset_pan:  resd 1
    s_v_hz:         resd 4
    s_dt:           resd 1
    s_inv960:       resd 1
    ; temporaries inside control block
    s_t:            resd 1
    s_bar_t:        resd 1
    s_glide:        resd 1
    s_vib:          resd 1
    s_energy:       resd 1
    s_sum_h:        resd 1
    s_b_noise:      resd 1
    s_b_sub:        resd 1
    s_b_hz:         resd 1
    s_b_pan:        resd 1
    s_b_wsum:       resd 1
    s_st_burst:     resd 1
    s_st_pan:       resd 1
    s_cr_amp:       resd 1
    s_cr_pan:       resd 1
    s_on_amp:       resd 1
    s_on_pan:       resd 1
    s_ev_x:         resd 1
    s_ev_pan:       resd 1
    s_ev_g:         resd 1
    s_ev_onset:     resd 1
    s_ev_swell:     resd 1
    s_state_end:

section .rodata
    align 4
    events_table:
%include "events.inc"

    vent_base:
        dd 14.0, 22.0, 34.0, 45.0, 38.0, 24.0, 16.0

    bar_hz:
        dd 41.2034, 82.4069,  82.4069,  82.4069
        dd 41.2034, 82.4069,  82.4069,  87.3071
        dd 41.2034, 82.4069,  87.3071,  97.9989
        dd 41.2034, 61.7354,  82.4069, 164.8140
        dd 41.2034, 61.7354,  87.3071, 174.6140
        dd 41.2034, 61.7354,  97.9989, 195.9980
        dd 43.6535, 65.4064,  87.3071, 220.0000
        dd 41.2034, 61.7354, 123.4710, 174.6140
        dd 43.6535, 65.4064, 130.8130, 195.9980
        dd 43.6535, 82.4069, 123.4710, 174.6140
        dd 41.2034, 61.7354, 130.8130, 174.6140
        dd 43.6535, 87.3071, 130.8130, 195.9980
        dd 41.2034, 61.7354, 123.4710, 174.6140
        dd 41.2034, 82.4069, 123.4710, 174.6140
        dd 41.2034, 82.4069, 123.4710, 174.6140
        dd 41.2034, 82.4069, 123.4710, 164.8140
        dd 41.2034, 82.4069,  82.4069, 164.8140

    detune_tbl:     dd 0.9965, 1.0, 1.0035
    pan_l_tbl:      dd 0.68, 0.50, 0.32
    timp_ratio:     dd 1.0, 1.504, 1.984, 2.441, 2.912
    timp_gain:      dd 0.46, 0.24, 0.14, 0.09, 0.05

    sc_48000:       dd 48000.0
    sc_960:         dd 960.0
    sc_1:           dd 1.0
    sc_n1:          dd -1.0
    sc_2:           dd 2.0
    sc_3:           dd 3.0
    sc_n3:          dd -3.0
    sc_4:           dd 4.0
    sc_5:           dd 5.0
    sc_6:           dd 6.0
    sc_7:           dd 7.0
    sc_8:           dd 8.0
    sc_9:           dd 9.0
    sc_10:          dd 10.0
    sc_12:          dd 12.0
    sc_13:          dd 13.0
    sc_13p5:        dd 13.5
    sc_15:          dd 15.0
    sc_16:          dd 16.0
    sc_22:          dd 22.0
    sc_24:          dd 24.0
    sc_25:          dd 25.0
    sc_26:          dd 26.0
    sc_27:          dd 27.0
    sc_28:          dd 28.0
    sc_32:          dd 32.0
    sc_34:          dd 34.0
    sc_35:          dd 35.0
    sc_36p2:        dd 36.2
    sc_38:          dd 38.0
    sc_40:          dd 40.0
    sc_44:          dd 44.0
    sc_45:          dd 45.0
    sc_48:          dd 48.0
    sc_51p8:        dd 51.8
    sc_52:          dd 52.0
    sc_52p5:        dd 52.5
    sc_53:          dd 53.0
    sc_54:          dd 54.0
    sc_55p2:        dd 55.2
    sc_56p5:        dd 56.5
    sc_57p5:        dd 57.5
    sc_60:          dd 60.0
    sc_60p5:        dd 60.5
    sc_62p5:        dd 62.5
    sc_63:          dd 63.0
    sc_64p2:        dd 64.2
    sc_65p5:        dd 65.5
    sc_66p2:        dd 66.2
    sc_66p8:        dd 66.8
    sc_67p6:        dd 67.6
    sc_67p85:       dd 67.85
    sc_75:          dd 75.0
    sc_80:          dd 80.0
    sc_95:          dd 95.0
    sc_110:         dd 110.0
    sc_120:         dd 120.0
    sc_140:         dd 140.0
    sc_160:         dd 160.0
    sc_180:         dd 180.0
    sc_185:         dd 185.0
    sc_220:         dd 220.0
    sc_240:         dd 240.0
    sc_340:         dd 340.0
    sc_420:         dd 420.0
    sc_440:         dd 440.0
    sc_950:         dd 950.0
    sc_1150:        dd 1150.0

    sc_0p5:         dd 0.5
    sc_n0p5:        dd -0.5
    sc_0p25:        dd 0.25
    sc_n0p25:       dd -0.25
    sc_0p125:       dd 0.125
    sc_0p0625:      dd 0.0625
    sc_5p96e8:      dd 5.9604645e-8
    sc_4p65e10:     dd 4.65661287e-10
    sc_1e4:         dd 1.0e-4
    sc_0p001:       dd 0.001
    sc_0p0024:      dd 0.0024
    sc_0p004:       dd 0.004
    sc_0p0045:      dd 0.0045
    sc_0p005:       dd 0.005
    sc_0p006:       dd 0.006
    sc_0p01:        dd 0.01
    sc_0p018:       dd 0.018
    sc_0p02:        dd 0.02
    sc_0p025:       dd 0.025
    sc_0p05:        dd 0.05
    sc_0p055:       dd 0.055
    sc_0p06:        dd 0.06
    sc_0p07:        dd 0.07
    sc_0p075:       dd 0.075
    sc_0p09:        dd 0.090
    sc_0p10:        dd 0.10
    sc_0p11:        dd 0.11
    sc_0p115:       dd 0.115
    sc_0p12:        dd 0.12
    sc_0p14:        dd 0.14
    sc_n0p15:       dd -0.15
    sc_0p16:        dd 0.16
    sc_0p18:        dd 0.18
    sc_n0p18:       dd -0.18
    sc_0p19:        dd 0.19
    sc_0p20:        dd 0.20
    sc_0p22:        dd 0.22
    sc_0p24:        dd 0.24
    sc_0p28:        dd 0.28
    sc_n0p28:       dd -0.28
    sc_0p30:        dd 0.30
    sc_0p32:        dd 0.32
    sc_0p34:        dd 0.34
    sc_0p35:        dd 0.35
    sc_n0p35:       dd -0.35
    sc_0p36:        dd 0.36
    sc_0p38:        dd 0.38
    sc_0p40:        dd 0.40
    sc_0p42:        dd 0.42
    sc_0p44:        dd 0.44
    sc_0p45:        dd 0.45
    sc_0p454545:    dd 0.454545
    sc_0p48:        dd 0.48
    sc_0p52:        dd 0.52
    sc_0p54:        dd 0.54
    sc_0p55:        dd 0.55
    sc_0p62:        dd 0.62
    sc_0p625:       dd 0.625
    sc_0p65:        dd 0.65
    sc_0p70:        dd 0.70
    sc_0p72:        dd 0.72
    sc_0p75:        dd 0.75
    sc_n0p75:       dd -0.75
    sc_0p78:        dd 0.78
    sc_0p80:        dd 0.80
    sc_0p85:        dd 0.85
    sc_0p875:       dd 0.875
    sc_0p90:        dd 0.90
    sc_0p932:       dd 0.932
    sc_0p95:        dd 0.95
    sc_0p9993:      dd 0.9993
    sc_1p05:        dd 1.05
    sc_1p1:         dd 1.1
    sc_1p10:        dd 1.10
    sc_1p15:        dd 1.15
    sc_1p25:        dd 1.25
    sc_1p32:        dd 1.32
    sc_1p35:        dd 1.35
    sc_1p4:         dd 1.4
    sc_1p42:        dd 1.42
    sc_1p45:        dd 1.45
    sc_1p5:         dd 1.5
    sc_1p55:        dd 1.55
    sc_1p65:        dd 1.65
    sc_1p8:         dd 1.8
    sc_2p0:         dd 2.0
    sc_2p2:         dd 2.2
    sc_2p4:         dd 2.4
    sc_2p8:         dd 2.8
    sc_3p2:         dd 3.2
    sc_3p35:        dd 3.35
    sc_4p4:         dd 4.4
    sc_4p5:         dd 4.5
    sc_4p8:         dd 4.8
    sc_6p3:         dd 6.3
    sc_7p5:         dd 7.5
    sc_11p5:        dd 11.5
    sc_11p95:       dd 11.95
    sc_12p6:        dd 12.6

    sc_pk0:         dd 0.99765
    sc_pk0w:        dd 0.0990460
    sc_pk1:         dd 0.96300
    sc_pk1w:        dd 0.2965164
    sc_pk2:         dd 0.57000
    sc_pk2w:        dd 1.0526913
    sc_pkw:         dd 0.1848

    sc_e1:          dd 41.2034
    sc_b1:          dd 61.7354
    sc_e2:          dd 82.4069

    sc_sin_a:       dd -76.70586
    sc_sin_b:       dd 81.60525
    sc_sin_c:       dd 41.34170
    sc_tau:         dd 6.2831853

section .text

; uint32_t s_pcg32(uint32_t x = edi) -> eax
s_pcg32:
    imul    edi, edi, 747796405
    add     edi, 0xAC564B05         ; 2891336453u
    mov     ecx, edi
    shr     ecx, 28
    add     ecx, 4
    mov     eax, edi
    shr     eax, cl
    xor     eax, edi
    imul    eax, eax, 277803737
    mov     ecx, eax
    shr     ecx, 22
    xor     eax, ecx
    ret

; float s_rnd_u(uint32_t x = edi) -> xmm0
s_rnd_u:
    call    s_pcg32
    shr     eax, 8
    xorps   xmm0, xmm0
    cvtsi2ss xmm0, eax
    mulss   xmm0, [rel sc_5p96e8]
    ret

; float s_clampf(float x=xmm0, float a=xmm1, float b=xmm2) -> xmm0
s_clampf:
    ucomiss xmm1, xmm0
    jbe     .a_ok
    movaps  xmm0, xmm1
.a_ok:
    ucomiss xmm0, xmm2
    jbe     .b_ok
    movaps  xmm0, xmm2
.b_ok:
    ret

; float s_smoothf(float a=xmm0, float b=xmm1, float x=xmm2) -> xmm0
s_smoothf:
    subss   xmm2, xmm0
    subss   xmm1, xmm0
    movaps  xmm0, xmm2
    divss   xmm0, xmm1
    xorps   xmm1, xmm1
    movss   xmm2, [rel sc_1]
    call    s_clampf
    movaps  xmm1, xmm0
    mulss   xmm1, xmm0
    movss   xmm2, [rel sc_2]
    mulss   xmm2, xmm0
    movss   xmm3, [rel sc_3]
    subss   xmm3, xmm2
    mulss   xmm1, xmm3
    movaps  xmm0, xmm1
    ret

; float s_smootherf(float x=xmm0) -> xmm0
s_smootherf:
    xorps   xmm1, xmm1
    movss   xmm2, [rel sc_1]
    call    s_clampf
    movaps  xmm1, xmm0
    mulss   xmm1, xmm0
    mulss   xmm1, xmm0              ; t3
    movaps  xmm2, xmm0
    mulss   xmm2, [rel sc_6]
    subss   xmm2, [rel sc_15]
    mulss   xmm2, xmm0
    addss   xmm2, [rel sc_10]
    mulss   xmm1, xmm2
    movaps  xmm0, xmm1
    ret

; float s_exp_neg(float x=xmm0) -> xmm0
s_exp_neg:
    xorps   xmm1, xmm1
    ucomiss xmm1, xmm0              ; 0.0 >= x
    jb      .chk80
    movss   xmm0, [rel sc_1]
    ret
.chk80:
    ucomiss xmm0, [rel sc_80]       ; x > 80.0
    jbe     .go
    xorps   xmm0, xmm0
    ret
.go:
    mulss   xmm0, [rel sc_0p0625]
    addss   xmm0, [rel sc_1]
    movss   xmm1, [rel sc_1]
    divss   xmm1, xmm0
    mulss   xmm1, xmm1
    mulss   xmm1, xmm1
    mulss   xmm1, xmm1
    mulss   xmm1, xmm1
    movaps  xmm0, xmm1
    ret

; float s_sin2pi(float p=xmm0) -> xmm0
s_sin2pi:
    cvttss2si eax, xmm0
    xorps   xmm1, xmm1
    cvtsi2ss xmm1, eax
    subss   xmm0, xmm1
    xorps   xmm1, xmm1
    ucomiss xmm1, xmm0              ; 0.0 > x
    jbe     .ge0
    addss   xmm0, [rel sc_1]
.ge0:
    ucomiss xmm0, [rel sc_0p5]
    jbe     .le05
    subss   xmm0, [rel sc_1]
.le05:
    ucomiss xmm0, [rel sc_0p25]
    jbe     .chk_n25
    movss   xmm1, [rel sc_0p5]
    subss   xmm1, xmm0
    movaps  xmm0, xmm1
    jmp     .poly
.chk_n25:
    movss   xmm1, [rel sc_n0p25]
    ucomiss xmm1, xmm0              ; -0.25 > x
    jbe     .poly
    movss   xmm1, [rel sc_n0p5]
    subss   xmm1, xmm0
    movaps  xmm0, xmm1
.poly:
    movaps  xmm1, xmm0
    mulss   xmm1, xmm0              ; x2
    movss   xmm2, [rel sc_sin_a]
    mulss   xmm2, xmm1
    addss   xmm2, [rel sc_sin_b]
    mulss   xmm2, xmm1
    subss   xmm2, [rel sc_sin_c]
    mulss   xmm2, xmm1
    addss   xmm2, [rel sc_tau]
    mulss   xmm0, xmm2
    ret

; float s_soft_tanh(float x=xmm0) -> xmm0
s_soft_tanh:
    ucomiss xmm0, [rel sc_3]
    jb      .chk_lo
    movss   xmm0, [rel sc_1]
    ret
.chk_lo:
    movss   xmm1, [rel sc_n3]
    ucomiss xmm1, xmm0
    jb      .go
    movss   xmm0, [rel sc_n1]
    ret
.go:
    movaps  xmm1, xmm0
    mulss   xmm1, xmm0              ; x2
    movaps  xmm2, xmm1
    addss   xmm2, [rel sc_27]
    mulss   xmm0, xmm2
    mulss   xmm1, [rel sc_9]
    addss   xmm1, [rel sc_27]
    divss   xmm0, xmm1
    ret

; float s_warm_saw(float ph=xmm0) -> xmm0
s_warm_saw:
    movss   xmm1, [rel sc_2]
    mulss   xmm1, xmm0
    subss   xmm1, [rel sc_1]        ; s
    movaps  xmm2, xmm1
    mulss   xmm2, xmm1
    mulss   xmm2, xmm1              ; s*s*s
    mulss   xmm2, [rel sc_0p24]
    subss   xmm1, xmm2
    movaps  xmm0, xmm1
    ret

; void render_audio_buffer(float *out = rdi, int frames = esi, int include_sfx = edx)
render_audio_buffer:
    push    rbp
    push    rbx
    push    r12
    push    r13
    push    r14
    push    r15
    sub     rsp, 40                 ; 16-byte aligned

    mov     r12, rdi                ; out_pcm
    mov     r13d, esi               ; total frames
    mov     r14d, edx               ; include_sfx

    ; Zero reverb buffers + synth state
    lea     rdi, [rel s_rb0]
    xor     eax, eax
    mov     ecx, (s_state_end - s_rb0) / 4
    rep     stosd

    ; Initialize non-zero defaults matching synth.c
    mov     dword [rel s_rng], 0x54454652
    movss   xmm0, [rel sc_0p05]
    movss   [rel s_c_mus_fc], xmm0
    movss   [rel s_c_brass_fc], xmm0
    movss   xmm0, [rel sc_e1]
    movss   [rel s_c_timp_f0], xmm0
    movss   [rel s_v_hz + 0], xmm0
    movss   xmm0, [rel sc_e2]
    movss   [rel s_v_hz + 4], xmm0
    movss   [rel s_v_hz + 8], xmm0
    movss   [rel s_v_hz + 12], xmm0
    movss   xmm0, [rel sc_0p02]
    movss   [rel s_c_roar_f1], xmm0
    movss   xmm0, [rel sc_0p05]
    movss   [rel s_c_roar_f2], xmm0
    movss   xmm0, [rel sc_45]
    movss   [rel s_c_burst_hz], xmm0
    movss   xmm0, [rel sc_160]
    movss   [rel s_c_clot_hz], xmm0
    movss   xmm0, [rel sc_0p025]
    movss   [rel s_c_wind_f1], xmm0
    movss   xmm0, [rel sc_0p06]
    movss   [rel s_c_wind_f2], xmm0

    movss   xmm0, [rel sc_1]
    divss   xmm0, [rel sc_48000]
    movss   [rel s_dt], xmm0
    movss   xmm0, [rel sc_1]
    divss   xmm0, [rel sc_960]
    movss   [rel s_inv960], xmm0

    xor     r15d, r15d              ; n = 0

.sample_loop:
    cmp     r15d, r13d
    jae     .done

    cmp     dword [rel s_ctrl_rem], 0
    jg      .ctrl_done

    mov     dword [rel s_ctrl_rem], 200
    xorps   xmm0, xmm0
    cvtsi2ss xmm0, r15d
    divss   xmm0, [rel sc_48000]
    movss   [rel s_t], xmm0         ; t = (float)n / 48000.0f

    ; 1. Musical bar & glide in E Phrygian
    mulss   xmm0, [rel sc_0p25]
    cvttss2si ebx, xmm0             ; bar
    cmp     ebx, 16
    jle     .bar_ok
    mov     ebx, 16
.bar_ok:
    mov     ebp, ebx
    cmp     ebp, 16
    jge     .nbar_ok
    inc     ebp
.nbar_ok:
    xorps   xmm1, xmm1
    cvtsi2ss xmm1, ebx
    mulss   xmm1, [rel sc_4]
    movss   xmm2, [rel s_t]
    subss   xmm2, xmm1
    movss   [rel s_bar_t], xmm2     ; bar_t

    movss   xmm0, [rel sc_3p35]
    movss   xmm1, [rel sc_4]
    call    s_smoothf
    movss   [rel s_glide], xmm0

    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_4p4]
    call    s_sin2pi
    mulss   xmm0, [rel sc_0p0024]
    movss   xmm1, [rel sc_1]
    addss   xmm1, xmm0
    movss   [rel s_vib], xmm1

    xor     ecx, ecx
.vhz_loop:
    mov     eax, ebx
    shl     eax, 4
    lea     rdx, [rel bar_hz]
    add     rdx, rax
    movss   xmm0, [rdx + rcx*4]         ; h0
    mov     eax, ebp
    shl     eax, 4
    lea     rdx, [rel bar_hz]
    add     rdx, rax
    movss   xmm1, [rdx + rcx*4]         ; h1
    subss   xmm1, xmm0
    mulss   xmm1, [rel s_glide]
    addss   xmm0, xmm1                  ; hz
    cmp     ecx, 2
    jl      .vhz_store
    mulss   xmm0, [rel s_vib]
.vhz_store:
    lea     rdx, [rel s_v_hz]
    movss   [rdx + rcx*4], xmm0
    inc     ecx
    cmp     ecx, 4
    jl      .vhz_loop

    ; c_cello_amp = smoothf(1.8, 4.5, t) * (1.0 - smoothf(64.2, 66.8, t))
    movss   xmm0, [rel sc_1p8]
    movss   xmm1, [rel sc_4p5]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   [rsp], xmm0
    movss   xmm0, [rel sc_64p2]
    movss   xmm1, [rel sc_66p8]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp]
    mulss   xmm0, xmm1
    movss   [rel s_c_cello_amp], xmm0

    ; c_brass_amp = smoothf(11.95, 12.6, t) * (1.0 - smoothf(51.8, 55.2, t))
    movss   xmm0, [rel sc_11p95]
    movss   xmm1, [rel sc_12p6]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   [rsp], xmm0
    movss   xmm0, [rel sc_51p8]
    movss   xmm1, [rel sc_55p2]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp]
    mulss   xmm0, xmm1
    movss   [rel s_c_brass_amp], xmm0

    ; cut_c & c_mus_fc
    movss   xmm0, [rel sc_4]
    movss   xmm1, [rel sc_12]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    mulss   xmm0, [rel sc_340]
    movss   xmm1, [rel sc_220]
    addss   xmm1, xmm0
    movss   [rsp], xmm1
    movss   xmm0, [rel sc_12]
    movss   xmm1, [rel sc_44]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    mulss   xmm0, [rel sc_950]
    movss   [rsp + 4], xmm0
    movss   xmm0, [rel sc_52]
    movss   xmm1, [rel sc_60]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_0p55]
    mulss   xmm1, xmm0
    movss   xmm2, [rel sc_1]
    subss   xmm2, xmm1
    movss   xmm0, [rsp + 4]
    mulss   xmm0, xmm2
    movss   xmm1, [rsp]
    addss   xmm1, xmm0              ; cut_c
    movss   xmm0, [rel sc_tau]
    mulss   xmm0, xmm1
    mulss   xmm0, [rel s_dt]
    movss   xmm1, [rel sc_0p01]
    movss   xmm2, [rel sc_0p55]
    call    s_clampf
    movss   [rel s_c_mus_fc], xmm0

    ; cut_b & c_brass_fc
    movss   xmm0, [rel sc_12]
    movss   xmm1, [rel sc_44]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1150]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_180]
    addss   xmm0, xmm1
    movss   xmm1, [rel sc_tau]
    mulss   xmm1, xmm0
    mulss   xmm1, [rel s_dt]
    movaps  xmm0, xmm1
    movss   xmm1, [rel sc_0p01]
    movss   xmm2, [rel sc_0p55]
    call    s_clampf
    movss   [rel s_c_brass_fc], xmm0

    ; 2. Timpani
    xorps   xmm0, xmm0
    movss   [rel s_c_timp_env], xmm0
    movss   [rel s_c_timp_pan], xmm0
    movss   xmm0, [rel sc_e1]
    movss   [rel s_c_timp_f0], xmm0

    movss   xmm0, [rel s_t]
    ucomiss xmm0, [rel sc_12]
    jb      .timp_done
    movss   xmm1, [rel sc_52p5]
    ucomiss xmm1, xmm0
    jbe     .timp_done

    ucomiss xmm0, [rel sc_40]
    jb      .timp_beats
    movss   xmm1, [rel sc_44]
    ucomiss xmm1, xmm0
    jbe     .timp_chk44
    ; 40 <= t < 44: crescendo 8 Hz roll
    subss   xmm0, [rel sc_40]       ; rt
    movss   [rsp], xmm0
    movaps  xmm1, xmm0
    mulss   xmm1, [rel sc_8]
    cvttss2si ebp, xmm1             ; stroke
    xorps   xmm1, xmm1
    cvtsi2ss xmm1, ebp
    mulss   xmm1, [rel sc_0p125]
    movss   xmm2, [rsp]
    subss   xmm2, xmm1
    movss   [rsp + 4], xmm2         ; st
    movss   xmm0, [rsp]
    mulss   xmm0, [rel sc_0p25]
    call    s_smootherf
    movss   xmm1, [rel sc_0p85]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_0p25]
    addss   xmm0, xmm1
    movss   [rsp + 8], xmm0         ; swell
    movss   xmm0, [rsp + 4]
    mulss   xmm0, [rel sc_13]
    call    s_exp_neg
    movss   [rsp + 12], xmm0
    xorps   xmm0, xmm0
    movss   xmm1, [rel sc_0p006]
    movss   xmm2, [rsp + 4]
    call    s_smoothf
    movss   xmm1, [rsp + 12]
    mulss   xmm1, xmm0
    mulss   xmm1, [rsp + 8]
    movss   [rel s_c_timp_env], xmm1
    test    ebp, 1
    jz      .roll_even
    movss   xmm0, [rel sc_b1]
    movss   xmm1, [rel sc_0p28]
    jmp     .roll_set
.roll_even:
    movss   xmm0, [rel sc_e1]
    movss   xmm1, [rel sc_n0p28]
.roll_set:
    movss   [rel s_c_timp_f0], xmm0
    movss   [rel s_c_timp_pan], xmm1
    jmp     .timp_done

.timp_chk44:
    movss   xmm1, [rel sc_48]
    ucomiss xmm1, xmm0
    jbe     .timp_beats
    ; 44 <= t < 48: peak hit at 44.0s
    subss   xmm0, [rel sc_44]
    movss   [rsp], xmm0
    mulss   xmm0, [rel sc_2p4]
    call    s_exp_neg
    movss   [rsp + 4], xmm0
    xorps   xmm0, xmm0
    movss   xmm1, [rel sc_0p005]
    movss   xmm2, [rsp]
    call    s_smoothf
    movss   xmm1, [rsp + 4]
    mulss   xmm1, xmm0
    mulss   xmm1, [rel sc_1p25]
    movss   [rel s_c_timp_env], xmm1
    movss   xmm0, [rel sc_e1]
    movss   [rel s_c_timp_f0], xmm0
    jmp     .timp_done

.timp_beats:
    movss   xmm0, [rel s_bar_t]
    movss   xmm1, [rel sc_3]
    ucomiss xmm1, xmm0              ; 3.0 > bar_t
    ja      .beat1
    subss   xmm0, xmm1
    movss   [rsp], xmm0             ; st = bar_t - 3.0
    movss   xmm1, [rel sc_0p62]
    movss   [rsp + 4], xmm1         ; acc
    movss   xmm1, [rel sc_b1]
    movss   [rel s_c_timp_f0], xmm1
    movss   xmm1, [rel sc_0p22]
    movss   [rel s_c_timp_pan], xmm1
    jmp     .beat_env
.beat1:
    movss   [rsp], xmm0             ; st = bar_t
    movss   xmm1, [rel sc_0p85]
    movss   [rsp + 4], xmm1
    mov     eax, ebx
    shl     eax, 4
    lea     rdx, [rel bar_hz]
    movss   xmm1, [rdx + rax]
    movss   [rel s_c_timp_f0], xmm1
    movss   xmm1, [rel sc_n0p18]
    movss   [rel s_c_timp_pan], xmm1
.beat_env:
    movss   xmm0, [rsp]
    mulss   xmm0, [rel sc_3p2]
    call    s_exp_neg
    movss   [rsp + 8], xmm0
    xorps   xmm0, xmm0
    movss   xmm1, [rel sc_0p006]
    movss   xmm2, [rsp]
    call    s_smoothf
    movss   xmm1, [rsp + 8]
    mulss   xmm1, xmm0
    mulss   xmm1, [rsp + 4]
    movss   [rel s_c_timp_env], xmm1
.timp_done:

    ; 3. Volcanic clock & events (when include_sfx != 0)
    test    r14d, r14d
    jz      .ctrl_done

    movss   xmm0, [rel sc_12]
    movss   xmm1, [rel sc_15]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   [rsp], xmm0
    movss   xmm0, [rel sc_52]
    movss   xmm1, [rel sc_57p5]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp]
    mulss   xmm0, xmm1
    movss   [rel s_energy], xmm0

    xorps   xmm0, xmm0
    movss   [rel s_c_front], xmm0
    movss   xmm1, [rel s_t]
    ucomiss xmm1, [rel sc_12]
    jb      .front_done
    subss   xmm1, [rel sc_12]
    mulss   xmm1, [rel sc_0p454545]
    movaps  xmm0, xmm1
    call    s_exp_neg
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   [rel s_c_front], xmm1
.front_done:

    xorps   xmm0, xmm0
    movss   [rel s_sum_h], xmm0
    xor     ebx, ebx                ; i = 0..6
.vent_loop:
    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_0p90]
    cvttss2si ebp, xmm0             ; ti
    xorps   xmm1, xmm1
    cvtsi2ss xmm1, ebp
    subss   xmm0, xmm1
    movss   [rsp], xmm0             ; tf
    imul    eax, ebx, 17
    lea     edi, [rbp + rax]
    call    s_rnd_u
    movss   [rsp + 4], xmm0         ; n0
    imul    eax, ebx, 17
    lea     edi, [rbp + rax + 1]
    call    s_rnd_u
    movss   [rsp + 8], xmm0         ; n1
    movss   xmm0, [rsp]
    call    s_smootherf
    movss   xmm1, [rsp + 8]
    subss   xmm1, [rsp + 4]
    mulss   xmm1, xmm0
    movss   xmm0, [rsp + 4]
    addss   xmm0, xmm1              ; vn
    movss   xmm1, [rel sc_0p22]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_0p78]
    addss   xmm0, xmm1
    movss   xmm1, [rel s_energy]
    lea     rdx, [rel vent_base]
    mulss   xmm1, [rdx + rbx*4]
    mulss   xmm1, xmm0
    movss   xmm0, [rel s_sum_h]
    addss   xmm0, xmm1
    movss   [rel s_sum_h], xmm0
    inc     ebx
    cmp     ebx, 7
    jl      .vent_loop

    xorps   xmm0, xmm0
    movss   [rel s_b_noise], xmm0
    movss   [rel s_b_sub], xmm0
    movss   [rel s_b_pan], xmm0
    movss   [rel s_st_burst], xmm0
    movss   [rel s_st_pan], xmm0
    movss   [rel s_cr_amp], xmm0
    movss   [rel s_cr_pan], xmm0
    movss   [rel s_on_amp], xmm0
    movss   [rel s_on_pan], xmm0
    movss   xmm0, [rel sc_45]
    movss   [rel s_b_hz], xmm0
    movss   xmm0, [rel sc_0p001]
    movss   [rel s_b_wsum], xmm0

    xor     ebx, ebx                ; e = 0..15
.ev_loop:
    mov     eax, ebx
    shl     eax, 4
    lea     rdx, [rel events_table]
    movss   xmm0, [rel s_t]
    subss   xmm0, [rdx + rax]       ; x = t - EVENTS[e].time
    xorps   xmm1, xmm1
    ucomiss xmm0, xmm1
    jb      .ev_next
    movss   [rel s_ev_x], xmm0
    mov     ebp, [rdx + rax + 4]    ; k
    mov     ecx, [rdx + rax + 8]    ; v
    xorps   xmm1, xmm1
    cmp     ecx, 7
    je      .ev_pan_set
    sub     ecx, 3
    cvtsi2ss xmm1, ecx
    mulss   xmm1, [rel sc_0p22]
.ev_pan_set:
    movss   [rel s_ev_pan], xmm1

    movss   xmm0, [rel s_ev_x]
    movss   xmm1, [rel sc_0p25]
    ucomiss xmm1, xmm0              ; 0.25 > x
    jbe     .ev_kind
    mulss   xmm0, [rel sc_48]
    call    s_exp_neg
    mulss   xmm0, [rel sc_0p55]
    movss   xmm1, [rel s_on_amp]
    addss   xmm1, xmm0
    movss   [rel s_on_amp], xmm1
    movss   xmm1, [rel s_ev_pan]
    movss   [rel s_on_pan], xmm1

.ev_kind:
    movss   xmm0, [rel s_ev_x]
    cmp     ebp, EV_BURST
    jne     .chk_ev_crack
    movss   xmm1, [rel sc_7]
    ucomiss xmm1, xmm0
    jbe     .ev_next
    movss   xmm1, [rel sc_0p80]
    ucomiss xmm1, xmm0              ; 0.8 > x
    jbe     .burst_decay
    mulss   xmm0, [rel sc_1p25]
    call    s_smootherf
    jmp     .burst_g_ok
.burst_decay:
    subss   xmm0, [rel sc_0p80]
    mulss   xmm0, [rel sc_0p625]
    call    s_exp_neg
.burst_g_ok:
    movss   [rel s_ev_g], xmm0
    mov     eax, ebx
    shl     eax, 4
    lea     rdx, [rel events_table]
    movss   xmm1, [rdx + rax + 12]  ; height
    movss   xmm2, [rel sc_1]
    cmp     dword [rdx + rax + 8], 7
    jne     .b_v1
    movss   xmm2, [rel sc_4p8]
.b_v1:
    mulss   xmm1, xmm2
    mulss   xmm1, xmm0
    movss   xmm2, [rel s_sum_h]
    addss   xmm2, xmm1
    movss   [rel s_sum_h], xmm2

    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_26]
    call    s_exp_neg
    mov     eax, ebx
    shl     eax, 4
    lea     rdx, [rel events_table]
    movss   xmm1, [rel sc_1p05]
    cmp     dword [rdx + rax + 8], 7
    jne     .b_on1
    movss   xmm1, [rel sc_1p35]
.b_on1:
    mulss   xmm0, xmm1
    movss   [rel s_ev_onset], xmm0

    movss   xmm1, [rdx + rax + 12]
    mulss   xmm1, [rel sc_0p055]
    movss   xmm2, [rel s_ev_g]
    mulss   xmm2, xmm1
    movaps  xmm3, xmm0
    mulss   xmm3, [rel sc_0p95]
    addss   xmm2, xmm3
    movss   [rel s_ev_swell], xmm2
    movss   xmm3, [rel s_b_noise]
    addss   xmm3, xmm2
    movss   [rel s_b_noise], xmm3

    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_2p2]
    call    s_exp_neg
    mov     eax, ebx
    shl     eax, 4
    lea     rdx, [rel events_table]
    movss   xmm1, [rdx + rax + 12]
    mulss   xmm1, [rel sc_0p055]
    mulss   xmm0, xmm1
    movss   xmm1, [rel s_ev_onset]
    mulss   xmm1, [rel sc_0p85]
    addss   xmm0, xmm1
    movss   xmm1, [rel s_b_sub]
    addss   xmm1, xmm0
    movss   [rel s_b_sub], xmm1

    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_1p8]
    call    s_exp_neg
    movss   xmm1, [rel sc_25]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_35]
    addss   xmm0, xmm1
    movss   [rel s_b_hz], xmm0

    movss   xmm0, [rel s_ev_pan]
    mulss   xmm0, [rel s_ev_swell]
    movss   xmm1, [rel s_b_pan]
    addss   xmm1, xmm0
    movss   [rel s_b_pan], xmm1
    movss   xmm0, [rel s_b_wsum]
    addss   xmm0, [rel s_ev_swell]
    movss   [rel s_b_wsum], xmm0
    jmp     .ev_next

.chk_ev_crack:
    cmp     ebp, EV_CRACK
    jne     .chk_ev_steam
    movss   xmm1, [rel sc_1p8]
    ucomiss xmm1, xmm0
    jbe     .ev_next
    mulss   xmm0, [rel sc_38]
    call    s_exp_neg
    mulss   xmm0, [rel sc_1p45]
    movss   [rsp], xmm0
    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_7p5]
    call    s_exp_neg
    movss   xmm1, [rel sc_0p40]
    mulss   xmm1, xmm0
    movss   xmm0, [rsp]
    addss   xmm0, xmm1              ; snap
    movss   xmm1, [rel sc_1]
    movss   xmm2, [rel sc_n0p15]
    cmp     ebx, 15
    jne     .cr_set
    movss   xmm1, [rel sc_1p25]
    movss   xmm2, [rel sc_0p12]
.cr_set:
    mulss   xmm0, xmm1
    movss   xmm1, [rel s_cr_amp]
    addss   xmm1, xmm0
    movss   [rel s_cr_amp], xmm1
    movss   [rel s_cr_pan], xmm2
    jmp     .ev_next

.chk_ev_steam:
    cmp     ebp, EV_STEAM
    jne     .chk_ev_plate
    movss   xmm1, [rel sc_4p5]
    ucomiss xmm1, xmm0
    jbe     .ev_next
    mulss   xmm0, [rel sc_28]
    call    s_exp_neg
    mulss   xmm0, [rel sc_1p65]
    movss   [rsp], xmm0             ; pop
    xorps   xmm0, xmm0
    movss   xmm1, [rel sc_0p18]
    movss   xmm2, [rel s_ev_x]
    call    s_smoothf
    movss   [rsp + 4], xmm0
    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_0p85]
    call    s_exp_neg
    movss   xmm1, [rsp + 4]
    mulss   xmm1, xmm0
    mulss   xmm1, [rel sc_1p10]
    movss   xmm0, [rsp]
    addss   xmm0, xmm1
    movss   xmm1, [rel s_st_burst]
    addss   xmm1, xmm0
    movss   [rel s_st_burst], xmm1
    movss   xmm0, [rel s_ev_pan]
    movss   [rel s_st_pan], xmm0
    jmp     .ev_next

.chk_ev_plate:
    cmp     ebp, EV_PLATE
    jne     .chk_ev_fall
    movss   xmm1, [rel sc_1p5]
    ucomiss xmm1, xmm0
    jbe     .ev_next
    mulss   xmm0, [rel sc_32]
    call    s_exp_neg
    mulss   xmm0, [rel sc_1p55]
    movss   [rsp], xmm0
    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_5]
    call    s_exp_neg
    mulss   xmm0, [rel sc_0p45]
    movss   xmm1, [rsp]
    addss   xmm1, xmm0
    movss   xmm0, [rel s_cr_amp]
    addss   xmm0, xmm1
    movss   [rel s_cr_amp], xmm0
    movss   xmm0, [rel sc_n0p35]
    test    ebx, 1
    jz      .pl_pan
    movss   xmm0, [rel sc_0p35]
.pl_pan:
    movss   [rel s_cr_pan], xmm0
    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_8]
    call    s_exp_neg
    mulss   xmm0, [rel sc_0p65]
    movss   xmm1, [rel s_b_sub]
    addss   xmm1, xmm0
    movss   [rel s_b_sub], xmm1
    jmp     .ev_next

.chk_ev_fall:
    cmp     ebp, EV_FALL
    jne     .ev_next
    movss   xmm1, [rel sc_4]
    ucomiss xmm1, xmm0
    jbe     .ev_next
    mulss   xmm0, [rel sc_22]
    call    s_exp_neg
    mulss   xmm0, [rel sc_1p15]
    movss   [rsp], xmm0
    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_1p1]
    call    s_exp_neg
    mulss   xmm0, [rel sc_0p55]
    movss   xmm1, [rsp]
    addss   xmm1, xmm0
    movss   xmm0, [rel s_b_sub]
    addss   xmm0, xmm1
    movss   [rel s_b_sub], xmm0
    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_1p4]
    call    s_exp_neg
    movss   xmm1, [rel sc_24]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_24]
    addss   xmm0, xmm1
    movss   [rel s_b_hz], xmm0

.ev_next:
    inc     ebx
    cmp     ebx, NUM_EVENTS
    jl      .ev_loop

    ; Continuous foley parameters from sum_h
    movss   xmm0, [rel s_sum_h]
    movss   [rel s_c_sum_h], xmm0
    mulss   xmm0, [rel sc_0p0045]
    xorps   xmm1, xmm1
    movss   xmm2, [rel sc_1p4]
    call    s_clampf
    movss   [rsp + 16], xmm0        ; h_norm

    ; pre_rumb & c_rumb_amp
    movss   xmm0, [rel sc_2]
    movss   xmm1, [rel sc_11p5]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   [rsp], xmm0
    movss   xmm0, [rel sc_12]
    movss   xmm1, [rel sc_13p5]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp]
    mulss   xmm0, xmm1
    mulss   xmm0, [rel sc_0p28]
    movss   [rsp], xmm0             ; pre_rumb

    movss   xmm0, [rel sc_53]
    movss   xmm1, [rel sc_60p5]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm2, [rel sc_0p22]
    mulss   xmm2, [rel s_c_front]
    movss   xmm3, [rel sc_0p48]
    mulss   xmm3, [rsp + 16]
    addss   xmm2, xmm3
    mulss   xmm2, xmm1
    movss   xmm0, [rsp]
    addss   xmm0, xmm2
    movss   [rel s_c_rumb_amp], xmm0

    ; c_roar_amp, c_roar_f1, c_roar_f2
    movss   xmm0, [rel sc_0p65]
    mulss   xmm0, [rsp + 16]
    movss   xmm1, [rel sc_0p14]
    addss   xmm1, xmm0
    mulss   xmm1, [rel s_energy]
    movss   [rel s_c_roar_amp], xmm1

    movss   xmm0, [rel sc_160]
    mulss   xmm0, [rsp + 16]
    movss   xmm1, [rel sc_95]
    addss   xmm1, xmm0
    movss   xmm0, [rel sc_tau]
    mulss   xmm0, xmm1
    mulss   xmm0, [rel s_dt]
    movss   xmm1, [rel sc_0p005]
    movss   xmm2, [rel sc_0p35]
    call    s_clampf
    movss   [rel s_c_roar_f1], xmm0

    movss   xmm0, [rel sc_440]
    mulss   xmm0, [rsp + 16]
    movss   xmm1, [rel sc_240]
    addss   xmm1, xmm0
    movss   xmm0, [rel sc_tau]
    mulss   xmm0, xmm1
    mulss   xmm0, [rel s_dt]
    movss   xmm1, [rel sc_0p01]
    movss   xmm2, [rel sc_0p45]
    call    s_clampf
    movss   [rel s_c_roar_f2], xmm0

    movss   xmm0, [rel s_b_noise]
    movss   [rel s_c_burst_noise], xmm0
    movss   xmm0, [rel s_b_sub]
    movss   [rel s_c_burst_sub], xmm0
    movss   xmm0, [rel s_b_hz]
    movss   [rel s_c_burst_hz], xmm0
    movss   xmm0, [rel s_b_pan]
    divss   xmm0, [rel s_b_wsum]
    movss   xmm1, [rel sc_n0p75]
    movss   xmm2, [rel sc_0p75]
    call    s_clampf
    movss   [rel s_c_burst_pan], xmm0

    ; PCG granular basalt splits (8 Hz slots)
    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_8]
    cvttss2si ebx, xmm0             ; g_slot
    xorps   xmm1, xmm1
    cvtsi2ss xmm1, ebx
    mulss   xmm1, [rel sc_0p125]
    movss   xmm2, [rel s_t]
    subss   xmm2, xmm1
    movss   [rsp], xmm2             ; g_age
    imul    edi, ebx, 131
    add     edi, 17
    call    s_pcg32
    mov     ebp, eax                ; gh
    movss   xmm0, [rel s_t]
    ucomiss xmm0, [rel sc_13]
    jb      .g_done
    movss   xmm1, [rel sc_63]
    ucomiss xmm1, xmm0
    jbe     .g_done
    mov     edi, ebp
    call    s_rnd_u
    movss   xmm1, [rel sc_0p42]
    mulss   xmm1, [rel s_energy]
    movss   xmm2, [rel sc_0p18]
    addss   xmm2, xmm1
    ucomiss xmm2, xmm0              ; thresh > rnd
    jbe     .g_done
    movss   xmm0, [rsp]
    mulss   xmm0, [rel sc_110]
    call    s_exp_neg
    movss   [rsp + 4], xmm0
    lea     edi, [rbp + 1]
    call    s_rnd_u
    movss   xmm1, [rel sc_0p35]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_0p22]
    addss   xmm0, xmm1
    movss   xmm1, [rsp + 4]
    mulss   xmm1, xmm0
    movss   xmm0, [rel s_cr_amp]
    addss   xmm0, xmm1
    movss   [rel s_cr_amp], xmm0
    lea     edi, [rbp + 2]
    call    s_rnd_u
    mulss   xmm0, [rel sc_2]
    subss   xmm0, [rel sc_1]
    mulss   xmm0, [rel sc_0p65]
    movss   [rel s_cr_pan], xmm0
.g_done:
    movss   xmm0, [rel s_cr_amp]
    movss   [rel s_c_crack_amp], xmm0
    movss   xmm0, [rel s_cr_pan]
    movss   [rel s_c_crack_pan], xmm0

    ; PCG clot landing thuds (5 Hz slots)
    xorps   xmm0, xmm0
    movss   [rel s_c_clot_amp], xmm0
    movss   [rel s_c_clot_pan], xmm0
    movss   xmm0, [rel sc_160]
    movss   [rel s_c_clot_hz], xmm0

    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_5]
    cvttss2si ebx, xmm0             ; c_slot
    xorps   xmm1, xmm1
    cvtsi2ss xmm1, ebx
    mulss   xmm1, [rel sc_0p20]
    movss   xmm2, [rel s_t]
    subss   xmm2, xmm1
    movss   [rsp], xmm2             ; c_age
    imul    edi, ebx, 977
    add     edi, 53
    call    s_pcg32
    mov     ebp, eax                ; ch
    movss   xmm0, [rel s_t]
    ucomiss xmm0, [rel sc_13p5]
    jb      .cl_done
    movss   xmm1, [rel sc_56p5]
    ucomiss xmm1, xmm0
    jbe     .cl_done
    mov     edi, ebp
    call    s_rnd_u
    movss   xmm1, [rel sc_0p55]
    mulss   xmm1, [rel s_energy]
    ucomiss xmm1, xmm0
    jbe     .cl_done
    movss   xmm0, [rsp]
    mulss   xmm0, [rel sc_34]
    call    s_exp_neg
    movss   [rsp + 4], xmm0
    xorps   xmm0, xmm0
    movss   xmm1, [rel sc_0p004]
    movss   xmm2, [rsp]
    call    s_smoothf
    movss   xmm1, [rsp + 4]
    mulss   xmm1, xmm0
    movss   [rsp + 4], xmm1
    lea     edi, [rbp + 1]
    call    s_rnd_u
    movss   xmm1, [rel sc_0p30]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_0p20]
    addss   xmm0, xmm1
    movss   xmm1, [rsp + 4]
    mulss   xmm1, xmm0
    movss   [rel s_c_clot_amp], xmm1
    lea     edi, [rbp + 2]
    call    s_rnd_u
    movss   xmm1, [rel sc_160]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_120]
    addss   xmm0, xmm1
    movss   [rel s_c_clot_hz], xmm0
    lea     edi, [rbp + 3]
    call    s_rnd_u
    mulss   xmm0, [rel sc_2]
    subss   xmm0, [rel sc_1]
    mulss   xmm0, [rel sc_0p70]
    movss   [rel s_c_clot_pan], xmm0
.cl_done:

    ; Steam hiss
    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_6p3]
    call    s_sin2pi
    movss   xmm1, [rel sc_0p28]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_0p72]
    addss   xmm0, xmm1
    movss   [rsp], xmm0             ; flutter

    movss   xmm0, [rel sc_2p8]
    movss   xmm1, [rel sc_5]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    mulss   xmm0, [rel sc_0p07]
    movss   [rsp + 4], xmm0
    movss   xmm0, [rel sc_54]
    movss   xmm1, [rel sc_62p5]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp + 4]
    mulss   xmm0, xmm1
    movss   xmm1, [rel s_energy]
    mulss   xmm1, [rel sc_0p14]
    addss   xmm0, xmm1              ; base_steam
    movss   xmm1, [rel s_st_burst]
    mulss   xmm1, [rel sc_0p32]
    addss   xmm0, xmm1
    mulss   xmm0, [rsp]
    movss   [rel s_c_steam_amp], xmm0

    movss   xmm0, [rel s_st_burst]
    ucomiss xmm0, [rel sc_0p05]
    jbe     .st_pan_drift
    movss   xmm0, [rel s_st_pan]
    jmp     .st_pan_set
.st_pan_drift:
    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_0p19]
    call    s_sin2pi
    movss   xmm1, [rel sc_0p25]
    mulss   xmm1, xmm0
    movaps  xmm0, xmm1
.st_pan_set:
    movss   [rel s_c_steam_pan], xmm0

    ; Arctic wind
    movss   xmm0, [rel sc_65p5]
    movss   xmm1, [rel sc_67p6]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm2, [rel sc_0p10]
    mulss   xmm2, [rel s_energy]
    movss   xmm0, [rel sc_0p24]
    subss   xmm0, xmm2
    mulss   xmm0, xmm1
    movss   [rel s_c_wind_amp], xmm0

    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_0p07]
    call    s_sin2pi
    movss   xmm1, [rel sc_75]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_185]
    addss   xmm0, xmm1              ; wf1
    movss   xmm1, [rel sc_tau]
    mulss   xmm1, xmm0
    mulss   xmm1, [rel s_dt]
    movaps  xmm0, xmm1
    movss   xmm1, [rel sc_0p005]
    movss   xmm2, [rel sc_0p30]
    call    s_clampf
    movss   [rel s_c_wind_f1], xmm0

    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_0p11]
    addss   xmm0, [rel sc_0p30]
    call    s_sin2pi
    movss   xmm1, [rel sc_140]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_420]
    addss   xmm0, xmm1              ; wf2
    movss   xmm1, [rel sc_tau]
    mulss   xmm1, xmm0
    mulss   xmm1, [rel s_dt]
    movaps  xmm0, xmm1
    movss   xmm1, [rel sc_0p01]
    movss   xmm2, [rel sc_0p40]
    call    s_clampf
    movss   [rel s_c_wind_f2], xmm0

    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_0p05]
    call    s_sin2pi
    movss   xmm1, [rel sc_0p30]
    mulss   xmm1, xmm0
    movss   [rel s_c_wind_pan], xmm1

    movss   xmm0, [rel s_on_amp]
    movss   [rel s_c_onset_amp], xmm0
    movss   xmm0, [rel s_on_pan]
    movss   [rel s_c_onset_pan], xmm0

.ctrl_done:
    dec     dword [rel s_ctrl_rem]

    ; --- Sample-rate synthesis ---
    mov     edi, [rel s_rng]
    call    s_pcg32
    mov     [rel s_rng], eax
    xorps   xmm0, xmm0
    cvtsi2ss xmm0, eax
    mulss   xmm0, [rel sc_4p65e10]
    movss   [rsp], xmm0             ; w

    movss   xmm1, [rel sc_pk0]
    mulss   xmm1, [rel s_pink0]
    movaps  xmm2, xmm0
    mulss   xmm2, [rel sc_pk0w]
    addss   xmm1, xmm2
    movss   [rel s_pink0], xmm1

    movss   xmm2, [rel sc_pk1]
    mulss   xmm2, [rel s_pink1]
    movaps  xmm3, xmm0
    mulss   xmm3, [rel sc_pk1w]
    addss   xmm2, xmm3
    movss   [rel s_pink1], xmm2

    movss   xmm3, [rel sc_pk2]
    mulss   xmm3, [rel s_pink2]
    movaps  xmm4, xmm0
    mulss   xmm4, [rel sc_pk2w]
    addss   xmm3, xmm4
    movss   [rel s_pink2], xmm3

    addss   xmm1, xmm2
    addss   xmm1, xmm3
    movaps  xmm2, xmm0
    mulss   xmm2, [rel sc_pkw]
    addss   xmm1, xmm2
    mulss   xmm1, [rel sc_0p18]
    movss   [rsp + 4], xmm1         ; pink

    movss   xmm1, [rel s_brown]
    subss   xmm0, xmm1
    movss   xmm2, [rel sc_0p018]
    mulss   xmm2, xmm0
    addss   xmm1, xmm2
    movaps  xmm0, xmm1
    movss   xmm1, [rel sc_n1]
    movss   xmm2, [rel sc_1]
    call    s_clampf
    movss   [rel s_brown], xmm0

    ; 1. Cello & Low Brass (4 voices x 3 detuned oscillators)
    xorps   xmm0, xmm0
    movss   [rsp + 8], xmm0         ; vc_l
    movss   [rsp + 12], xmm0        ; vc_r
    movss   [rsp + 16], xmm0        ; br_l
    movss   [rsp + 20], xmm0        ; br_r

    xor     ebx, ebx                ; v = 0..3
.v_loop:
    lea     rdx, [rel s_v_hz]
    movss   xmm0, [rdx + rbx*4]
    mulss   xmm0, [rel s_dt]
    movss   [rsp + 24], xmm0        ; base_f
    xor     ebp, ebp                ; o = 0..2
.o_loop:
    imul    eax, ebx, 3
    add     eax, ebp
    lea     rdx, [rel s_v_ph]
    movss   xmm0, [rsp + 24]
    lea     rcx, [rel detune_tbl]
    mulss   xmm0, [rcx + rbp*4]
    addss   xmm0, [rdx + rax*4]     ; p
    ucomiss xmm0, [rel sc_1]
    jb      .ph_ok
    subss   xmm0, [rel sc_1]
.ph_ok:
    movss   [rdx + rax*4], xmm0
    movss   [rsp + 28], xmm0        ; save p
    call    s_warm_saw
    movss   [rsp + 32], xmm0        ; save s

    lea     rcx, [rel pan_l_tbl]
    movss   xmm4, [rcx + rbp*4]     ; pan_l
    movss   xmm5, [rel sc_1]
    subss   xmm5, xmm4              ; pan_r

    cmp     ebx, 2
    jge     .v_upper
    ; v < 2
    movss   xmm0, [rsp + 28]
    call    s_sin2pi
    movss   xmm1, [rel sc_0p55]
    mulss   xmm1, xmm0
    movss   xmm2, [rel sc_0p45]
    mulss   xmm2, [rsp + 32]
    addss   xmm1, xmm2              ; cs

    lea     rcx, [rel pan_l_tbl]
    movss   xmm4, [rcx + rbp*4]     ; pan_l
    movss   xmm5, [rel sc_1]
    subss   xmm5, xmm4              ; pan_r

    movaps  xmm2, xmm1
    mulss   xmm2, [rel sc_0p075]
    movaps  xmm3, xmm2
    mulss   xmm2, xmm4
    addss   xmm2, [rsp + 8]
    movss   [rsp + 8], xmm2
    mulss   xmm3, xmm5
    addss   xmm3, [rsp + 12]
    movss   [rsp + 12], xmm3

    movss   xmm1, [rsp + 4]         ; pink
    mulss   xmm1, [rel sc_0p06]
    addss   xmm1, [rsp + 32]        ; s + pink * 0.06
    mulss   xmm1, [rel sc_0p115]
    movaps  xmm2, xmm1
    mulss   xmm1, xmm4
    addss   xmm1, [rsp + 16]
    movss   [rsp + 16], xmm1
    mulss   xmm2, xmm5
    addss   xmm2, [rsp + 20]
    movss   [rsp + 20], xmm2
    jmp     .o_next

.v_upper:
    movss   xmm1, [rsp]             ; w
    mulss   xmm1, [rel sc_0p025]
    addss   xmm1, [rsp + 32]        ; bow = s + w * 0.025
    mulss   xmm1, [rel sc_0p09]
    movaps  xmm2, xmm1
    mulss   xmm1, xmm5              ; pan_r
    addss   xmm1, [rsp + 8]
    movss   [rsp + 8], xmm1
    mulss   xmm2, xmm4              ; pan_l
    addss   xmm2, [rsp + 12]
    movss   [rsp + 12], xmm2

.o_next:
    inc     ebp
    cmp     ebp, 3
    jl      .o_loop
    inc     ebx
    cmp     ebx, 4
    jl      .v_loop

    ; Low-pass cello & brass
    movss   xmm0, [rsp + 8]
    mulss   xmm0, [rel s_c_cello_amp]
    subss   xmm0, [rel s_mus_lp_l]
    mulss   xmm0, [rel s_c_mus_fc]
    addss   xmm0, [rel s_mus_lp_l]
    movss   [rel s_mus_lp_l], xmm0

    movss   xmm1, [rsp + 12]
    mulss   xmm1, [rel s_c_cello_amp]
    subss   xmm1, [rel s_mus_lp_r]
    mulss   xmm1, [rel s_c_mus_fc]
    addss   xmm1, [rel s_mus_lp_r]
    movss   [rel s_mus_lp_r], xmm1

    movss   xmm2, [rsp + 16]
    mulss   xmm2, [rel s_c_brass_amp]
    subss   xmm2, [rel s_brass_lp_l]
    mulss   xmm2, [rel s_c_brass_fc]
    addss   xmm2, [rel s_brass_lp_l]
    movss   [rel s_brass_lp_l], xmm2

    movss   xmm3, [rsp + 20]
    mulss   xmm3, [rel s_c_brass_amp]
    subss   xmm3, [rel s_brass_lp_r]
    mulss   xmm3, [rel s_c_brass_fc]
    addss   xmm3, [rel s_brass_lp_r]
    movss   [rel s_brass_lp_r], xmm3

    addss   xmm0, xmm2
    mulss   xmm0, [rel sc_1p32]
    movss   [rsp + 8], xmm0         ; mus_l
    addss   xmm1, xmm3
    mulss   xmm1, [rel sc_1p32]
    movss   [rsp + 12], xmm1        ; mus_r

    ; 2. Timpani (5 inharmonic modes)
    movss   xmm0, [rel s_c_timp_env]
    ucomiss xmm0, [rel sc_1e4]
    jbe     .timp_s_done
    movss   xmm1, [rel sc_0p14]
    mulss   xmm1, xmm0
    addss   xmm1, [rel sc_1]
    movss   [rsp + 24], xmm1        ; pitch_drop
    xorps   xmm0, xmm0
    movss   [rsp + 28], xmm0        ; ts
    xor     ebx, ebx
.tm_loop:
    movss   xmm0, [rel s_c_timp_f0]
    lea     rcx, [rel timp_ratio]
    mulss   xmm0, [rcx + rbx*4]
    mulss   xmm0, [rsp + 24]
    mulss   xmm0, [rel s_dt]
    lea     rdx, [rel s_timp_ph]
    addss   xmm0, [rdx + rbx*4]
    ucomiss xmm0, [rel sc_1]
    jb      .tm_ph_ok
    subss   xmm0, [rel sc_1]
.tm_ph_ok:
    movss   [rdx + rbx*4], xmm0
    call    s_sin2pi
    lea     rcx, [rel timp_gain]
    mulss   xmm0, [rcx + rbx*4]
    addss   xmm0, [rsp + 28]
    movss   [rsp + 28], xmm0
    inc     ebx
    cmp     ebx, 5
    jl      .tm_loop

    movss   xmm0, [rsp + 28]
    mulss   xmm0, [rel s_c_timp_env]
    mulss   xmm0, [rel sc_0p52]
    movss   xmm1, [rel sc_0p35]
    mulss   xmm1, [rel s_c_timp_pan]
    movss   xmm2, [rel sc_0p5]
    subss   xmm2, xmm1
    mulss   xmm2, xmm0
    addss   xmm2, [rsp + 8]
    movss   [rsp + 8], xmm2
    movss   xmm2, [rel sc_0p5]
    addss   xmm2, xmm1
    mulss   xmm2, xmm0
    addss   xmm2, [rsp + 12]
    movss   [rsp + 12], xmm2
.timp_s_done:

    ; 3. Volcanic Foley
    xorps   xmm0, xmm0
    movss   [rsp + 16], xmm0        ; sfx_l
    movss   [rsp + 20], xmm0        ; sfx_r
    test    r14d, r14d
    jz      .sfx_done

    ; Ground rumble
    movss   xmm0, [rel sc_28]
    mulss   xmm0, [rel s_dt]
    addss   xmm0, [rel s_rumb_ph1]
    ucomiss xmm0, [rel sc_1]
    jb      .rp1_ok
    subss   xmm0, [rel sc_1]
.rp1_ok:
    movss   [rel s_rumb_ph1], xmm0

    movss   xmm1, [rel sc_36p2]
    mulss   xmm1, [rel s_dt]
    addss   xmm1, [rel s_rumb_ph2]
    ucomiss xmm1, [rel sc_1]
    jb      .rp2_ok
    subss   xmm1, [rel sc_1]
.rp2_ok:
    movss   [rel s_rumb_ph2], xmm1

    call    s_sin2pi
    movss   xmm1, [rel sc_0p52]
    mulss   xmm1, xmm0
    movss   [rsp + 24], xmm1

    movss   xmm0, [rel s_rumb_ph2]
    call    s_sin2pi
    movss   xmm1, [rel sc_0p36]
    mulss   xmm1, xmm0
    addss   xmm1, [rsp + 24]
    movss   [rsp + 24], xmm1

    movss   xmm0, [rel s_rumb_ph1]
    mulss   xmm0, [rel sc_2]
    ucomiss xmm0, [rel sc_1]
    jb      .p2a_ok
    subss   xmm0, [rel sc_1]
.p2a_ok:
    call    s_sin2pi
    movss   xmm1, [rel sc_0p22]
    mulss   xmm1, xmm0
    addss   xmm1, [rsp + 24]
    movss   [rsp + 24], xmm1

    movss   xmm0, [rel s_rumb_ph1]
    mulss   xmm0, [rel sc_3]
.p3a_wrap:
    ucomiss xmm0, [rel sc_1]
    jb      .p3a_ok
    subss   xmm0, [rel sc_1]
    jmp     .p3a_wrap
.p3a_ok:
    call    s_sin2pi
    movss   xmm1, [rel sc_0p14]
    mulss   xmm1, xmm0
    addss   xmm1, [rsp + 24]
    movss   [rsp + 24], xmm1

    movss   xmm0, [rel s_rumb_ph2]
    mulss   xmm0, [rel sc_2]
    ucomiss xmm0, [rel sc_1]
    jb      .p2b_ok
    subss   xmm0, [rel sc_1]
.p2b_ok:
    call    s_sin2pi
    movss   xmm1, [rel sc_0p16]
    mulss   xmm1, xmm0
    addss   xmm1, [rsp + 24]
    mulss   xmm1, [rel s_c_rumb_amp]
    mulss   xmm1, [rel sc_0p44]
    movaps  xmm2, xmm1
    addss   xmm1, [rsp + 16]
    movss   [rsp + 16], xmm1
    addss   xmm2, [rsp + 20]
    movss   [rsp + 20], xmm2

    ; Fountain roar
    movss   xmm0, [rel s_brown]
    mulss   xmm0, [rel sc_1p8]
    movss   xmm1, [rsp + 4]         ; pink
    mulss   xmm1, [rel sc_0p85]
    addss   xmm0, xmm1              ; r_src

    movss   xmm1, [rel s_roar_lp1]
    subss   xmm0, xmm1
    mulss   xmm0, [rel s_c_roar_f1]
    addss   xmm0, xmm1
    movss   [rel s_roar_lp1], xmm0

    movss   xmm2, [rel s_roar_bp1]
    movaps  xmm3, xmm0
    subss   xmm3, xmm2
    mulss   xmm3, [rel s_c_roar_f1]
    addss   xmm3, xmm2
    movss   [rel s_roar_bp1], xmm3
    subss   xmm0, xmm3              ; roar_lp1 - roar_bp1
    mulss   xmm0, [rel sc_1p4]

    movss   xmm1, [rsp + 4]         ; pink
    movss   xmm2, [rel s_roar_lp2]
    subss   xmm1, xmm2
    mulss   xmm1, [rel s_c_roar_f2]
    addss   xmm1, xmm2
    movss   [rel s_roar_lp2], xmm1

    movss   xmm3, [rel s_roar_bp2]
    movaps  xmm4, xmm1
    subss   xmm4, xmm3
    mulss   xmm4, [rel s_c_roar_f2]
    addss   xmm4, xmm3
    movss   [rel s_roar_bp2], xmm4
    subss   xmm1, xmm4
    mulss   xmm1, [rel sc_1p1]
    addss   xmm0, xmm1

    movss   xmm1, [rel s_c_burst_noise]
    mulss   xmm1, [rel sc_0p45]
    addss   xmm1, [rel s_c_roar_amp]
    mulss   xmm0, xmm1              ; roar

    movss   xmm1, [rel sc_0p28]
    mulss   xmm1, [rel s_c_burst_pan]
    movss   xmm2, [rel sc_0p52]
    subss   xmm2, xmm1
    mulss   xmm2, xmm0
    addss   xmm2, [rsp + 16]
    movss   [rsp + 16], xmm2
    movss   xmm2, [rel sc_0p52]
    addss   xmm2, xmm1
    mulss   xmm2, xmm0
    addss   xmm2, [rsp + 20]
    movss   [rsp + 20], xmm2

    ; Burst sub
    movss   xmm0, [rel s_c_burst_sub]
    ucomiss xmm0, [rel sc_1e4]
    jbe     .bsub_done
    movss   xmm0, [rel s_c_burst_hz]
    mulss   xmm0, [rel s_dt]
    addss   xmm0, [rel s_burst_ph]
    ucomiss xmm0, [rel sc_1]
    jb      .bph_ok
    subss   xmm0, [rel sc_1]
.bph_ok:
    movss   [rel s_burst_ph], xmm0
    call    s_sin2pi
    mulss   xmm0, [rel sc_0p42]
    movss   xmm1, [rel s_brown]
    mulss   xmm1, [rel sc_0p55]
    addss   xmm0, xmm1
    mulss   xmm0, [rel s_c_burst_sub]
    movss   xmm1, [rel sc_0p32]
    mulss   xmm1, [rel s_c_burst_pan]
    movss   xmm2, [rel sc_0p5]
    subss   xmm2, xmm1
    mulss   xmm2, xmm0
    addss   xmm2, [rsp + 16]
    movss   [rsp + 16], xmm2
    movss   xmm2, [rel sc_0p5]
    addss   xmm2, xmm1
    mulss   xmm2, xmm0
    addss   xmm2, [rsp + 20]
    movss   [rsp + 20], xmm2
.bsub_done:

    ; Clot thuds
    movss   xmm0, [rel s_c_clot_amp]
    ucomiss xmm0, [rel sc_1e4]
    jbe     .clot_s_done
    movss   xmm0, [rel s_c_clot_hz]
    mulss   xmm0, [rel s_dt]
    addss   xmm0, [rel s_clot_ph]
    ucomiss xmm0, [rel sc_1]
    jb      .cph_ok
    subss   xmm0, [rel sc_1]
.cph_ok:
    movss   [rel s_clot_ph], xmm0
    call    s_sin2pi
    mulss   xmm0, [rel s_c_clot_amp]
    mulss   xmm0, [rel sc_0p38]
    movss   xmm1, [rel sc_0p40]
    mulss   xmm1, [rel s_c_clot_pan]
    movss   xmm2, [rel sc_0p5]
    subss   xmm2, xmm1
    mulss   xmm2, xmm0
    addss   xmm2, [rsp + 16]
    movss   [rsp + 16], xmm2
    movss   xmm2, [rel sc_0p5]
    addss   xmm2, xmm1
    mulss   xmm2, xmm0
    addss   xmm2, [rsp + 20]
    movss   [rsp + 20], xmm2
.clot_s_done:

    ; Glassy basalt crack resonators
    movss   xmm0, [rsp]             ; w
    mulss   xmm0, [rel s_c_crack_amp] ; g_ex
    movaps  xmm1, xmm0
    subss   xmm1, [rel s_glass_lp1]
    movss   xmm2, [rel sc_0p14]
    mulss   xmm2, [rel s_glass_bp1]
    subss   xmm1, xmm2
    movss   xmm2, [rel sc_0p28]
    mulss   xmm2, xmm1
    addss   xmm2, [rel s_glass_lp1]
    movss   [rel s_glass_lp1], xmm2
    movss   xmm3, [rel sc_0p28]
    mulss   xmm3, xmm2
    addss   xmm3, [rel s_glass_bp1]
    movss   [rel s_glass_bp1], xmm3

    movaps  xmm1, xmm0
    subss   xmm1, [rel s_glass_lp2]
    movss   xmm3, [rel sc_0p12]
    mulss   xmm3, [rel s_glass_bp2]
    subss   xmm1, xmm3
    movss   xmm3, [rel sc_0p54]
    mulss   xmm3, xmm1
    addss   xmm3, [rel s_glass_lp2]
    movss   [rel s_glass_lp2], xmm3
    movss   xmm4, [rel sc_0p54]
    mulss   xmm4, xmm3
    addss   xmm4, [rel s_glass_bp2]
    movss   [rel s_glass_bp2], xmm4

    mulss   xmm2, [rel sc_0p55]
    mulss   xmm3, [rel sc_0p45]
    addss   xmm2, xmm3
    mulss   xmm2, [rel sc_0p42]     ; crack_sig
    movss   xmm1, [rel sc_0p38]
    mulss   xmm1, [rel s_c_crack_pan]
    movss   xmm3, [rel sc_0p5]
    subss   xmm3, xmm1
    mulss   xmm3, xmm2
    addss   xmm3, [rsp + 16]
    movss   [rsp + 16], xmm3
    movss   xmm3, [rel sc_0p5]
    addss   xmm3, xmm1
    mulss   xmm3, xmm2
    addss   xmm3, [rsp + 20]
    movss   [rsp + 20], xmm3

    ; Snow-melt steam hiss
    movss   xmm0, [rsp]             ; w
    movss   xmm1, [rel s_steam_lp]
    movaps  xmm2, xmm0
    subss   xmm2, xmm1
    movss   xmm3, [rel sc_0p28]
    mulss   xmm3, xmm2
    addss   xmm1, xmm3
    movss   [rel s_steam_lp], xmm1
    subss   xmm0, xmm1              ; w - steam_lp
    mulss   xmm0, [rel s_c_steam_amp]
    mulss   xmm0, [rel sc_0p34]
    movss   xmm1, [rel sc_0p35]
    mulss   xmm1, [rel s_c_steam_pan]
    movss   xmm2, [rel sc_0p5]
    subss   xmm2, xmm1
    mulss   xmm2, xmm0
    addss   xmm2, [rsp + 16]
    movss   [rsp + 16], xmm2
    movss   xmm2, [rel sc_0p5]
    addss   xmm2, xmm1
    mulss   xmm2, xmm0
    addss   xmm2, [rsp + 20]
    movss   [rsp + 20], xmm2

    ; Arctic tundra wind
    movss   xmm0, [rsp + 4]         ; pink
    movss   xmm1, [rel s_wind_lp1]
    subss   xmm0, xmm1
    movss   xmm2, [rel s_c_wind_f1]
    mulss   xmm2, xmm0
    addss   xmm1, xmm2
    movss   [rel s_wind_lp1], xmm1

    movss   xmm2, [rel s_wind_bp1]
    movaps  xmm3, xmm1
    subss   xmm3, xmm2
    movss   xmm4, [rel s_c_wind_f1]
    mulss   xmm4, xmm3
    addss   xmm2, xmm4
    movss   [rel s_wind_bp1], xmm2
    subss   xmm1, xmm2
    mulss   xmm1, [rel sc_1p4]

    movss   xmm0, [rsp + 4]         ; pink
    movss   xmm2, [rel s_wind_lp2]
    subss   xmm0, xmm2
    movss   xmm3, [rel s_c_wind_f2]
    mulss   xmm3, xmm0
    addss   xmm2, xmm3
    movss   [rel s_wind_lp2], xmm2

    movss   xmm3, [rel s_wind_bp2]
    movaps  xmm4, xmm2
    subss   xmm4, xmm3
    movss   xmm5, [rel s_c_wind_f2]
    mulss   xmm5, xmm4
    addss   xmm3, xmm5
    movss   [rel s_wind_bp2], xmm3
    subss   xmm2, xmm3
    mulss   xmm2, [rel sc_0p90]
    addss   xmm1, xmm2
    mulss   xmm1, [rel s_c_wind_amp] ; wsig

    movss   xmm2, [rel sc_0p35]
    mulss   xmm2, [rel s_c_wind_pan]
    movss   xmm3, [rel sc_0p5]
    subss   xmm3, xmm2
    mulss   xmm3, xmm1
    addss   xmm3, [rsp + 16]
    movss   [rsp + 16], xmm3
    movss   xmm3, [rel sc_0p5]
    addss   xmm3, xmm2
    mulss   xmm3, xmm1
    addss   xmm3, [rsp + 20]
    movss   [rsp + 20], xmm3

    ; Event attack transient
    movss   xmm0, [rel s_c_onset_amp]
    ucomiss xmm0, [rel sc_1e4]
    jbe     .sfx_done
    movss   xmm1, [rsp + 4]         ; pink
    mulss   xmm1, [rel sc_1p15]
    movss   xmm2, [rsp]             ; w
    mulss   xmm2, [rel sc_0p38]
    addss   xmm1, xmm2
    mulss   xmm1, xmm0              ; atk
    movss   xmm2, [rel sc_0p35]
    mulss   xmm2, [rel s_c_onset_pan]
    movss   xmm3, [rel sc_0p5]
    subss   xmm3, xmm2
    mulss   xmm3, xmm1
    addss   xmm3, [rsp + 16]
    movss   [rsp + 16], xmm3
    movss   xmm3, [rel sc_0p5]
    addss   xmm3, xmm2
    mulss   xmm3, xmm1
    addss   xmm3, [rsp + 20]
    movss   [rsp + 20], xmm3

.sfx_done:
    ; 4. 4-line Householder FDN stereo reverb
    movss   xmm6, [rsp + 8]
    addss   xmm6, [rsp + 16]        ; in_l
    movss   xmm7, [rsp + 12]
    addss   xmm7, [rsp + 20]        ; in_r

    mov     eax, [rel s_i0]
    lea     rcx, [rel s_rb0]
    movss   xmm0, [rcx + rax*4]     ; t0
    mov     eax, [rel s_i1]
    lea     rcx, [rel s_rb1]
    movss   xmm1, [rcx + rax*4]     ; t1
    mov     eax, [rel s_i2]
    lea     rcx, [rel s_rb2]
    movss   xmm2, [rcx + rax*4]     ; t2
    mov     eax, [rel s_i3]
    lea     rcx, [rel s_rb3]
    movss   xmm3, [rcx + rax*4]     ; t3

    movss   [rsp + 24], xmm0
    movss   [rsp + 28], xmm1
    movss   [rsp + 32], xmm2
    movss   [rsp + 36], xmm3

    movss   xmm4, [rel s_rd0]
    subss   xmm0, xmm4
    movss   xmm5, [rel sc_0p34]
    mulss   xmm5, xmm0
    addss   xmm4, xmm5
    movss   [rel s_rd0], xmm4

    movss   xmm5, [rel s_rd1]
    subss   xmm1, xmm5
    mulss   xmm1, [rel sc_0p34]
    addss   xmm5, xmm1
    movss   [rel s_rd1], xmm5

    movss   xmm0, [rel s_rd2]
    subss   xmm2, xmm0
    mulss   xmm2, [rel sc_0p34]
    addss   xmm0, xmm2
    movss   [rel s_rd2], xmm0

    movss   xmm1, [rel s_rd3]
    subss   xmm3, xmm1
    mulss   xmm3, [rel sc_0p34]
    addss   xmm1, xmm3
    movss   [rel s_rd3], xmm1

    movaps  xmm2, xmm4
    addss   xmm2, xmm5
    addss   xmm2, xmm0
    addss   xmm2, xmm1
    mulss   xmm2, [rel sc_0p5]      ; hsum

    ; rb0[i0] = in_l * 0.30 + (hsum - rd0) * 0.932
    movaps  xmm3, xmm6
    mulss   xmm3, [rel sc_0p30]
    movaps  xmm5, xmm2
    subss   xmm5, xmm4
    mulss   xmm5, [rel sc_0p932]
    addss   xmm3, xmm5
    mov     eax, [rel s_i0]
    lea     rcx, [rel s_rb0]
    movss   [rcx + rax*4], xmm3
    inc     eax
    cmp     eax, FDN_D0
    jl      .i0_ok
    xor     eax, eax
.i0_ok:
    mov     [rel s_i0], eax

    ; rb1[i1] = in_r * 0.30 + (hsum - rd1) * 0.932
    movaps  xmm3, xmm7
    mulss   xmm3, [rel sc_0p30]
    movaps  xmm5, xmm2
    subss   xmm5, [rel s_rd1]
    mulss   xmm5, [rel sc_0p932]
    addss   xmm3, xmm5
    mov     eax, [rel s_i1]
    lea     rcx, [rel s_rb1]
    movss   [rcx + rax*4], xmm3
    inc     eax
    cmp     eax, FDN_D1
    jl      .i1_ok
    xor     eax, eax
.i1_ok:
    mov     [rel s_i1], eax

    ; rb2[i2] = in_l * 0.24 + (hsum - rd2) * 0.932
    movaps  xmm3, xmm6
    mulss   xmm3, [rel sc_0p24]
    movaps  xmm5, xmm2
    subss   xmm5, xmm0
    mulss   xmm5, [rel sc_0p932]
    addss   xmm3, xmm5
    mov     eax, [rel s_i2]
    lea     rcx, [rel s_rb2]
    movss   [rcx + rax*4], xmm3
    inc     eax
    cmp     eax, FDN_D2
    jl      .i2_ok
    xor     eax, eax
.i2_ok:
    mov     [rel s_i2], eax

    ; rb3[i3] = in_r * 0.24 + (hsum - rd3) * 0.932
    movaps  xmm3, xmm7
    mulss   xmm3, [rel sc_0p24]
    movaps  xmm5, xmm2
    subss   xmm5, xmm1
    mulss   xmm5, [rel sc_0p932]
    addss   xmm3, xmm5
    mov     eax, [rel s_i3]
    lea     rcx, [rel s_rb3]
    movss   [rcx + rax*4], xmm3
    inc     eax
    cmp     eax, FDN_D3
    jl      .i3_ok
    xor     eax, eax
.i3_ok:
    mov     [rel s_i3], eax

    ; mix_l, mix_r
    mulss   xmm6, [rel sc_0p80]
    movss   xmm0, [rsp + 24]
    addss   xmm0, [rsp + 32]
    mulss   xmm0, [rel sc_0p28]
    addss   xmm6, xmm0              ; mix_l

    mulss   xmm7, [rel sc_0p80]
    movss   xmm1, [rsp + 28]
    addss   xmm1, [rsp + 36]
    mulss   xmm1, [rel sc_0p28]
    addss   xmm7, xmm1              ; mix_r

    ; 5. DC blocker, fade, soft limiter, silent last 100 ms
    movaps  xmm0, xmm6
    subss   xmm0, [rel s_dc_xl]
    movss   xmm1, [rel sc_0p9993]
    mulss   xmm1, [rel s_dc_yl]
    addss   xmm0, xmm1              ; yl
    movss   [rel s_dc_xl], xmm6
    movss   [rel s_dc_yl], xmm0
    movss   [rsp + 24], xmm0

    movaps  xmm1, xmm7
    subss   xmm1, [rel s_dc_xr]
    movss   xmm2, [rel sc_0p9993]
    mulss   xmm2, [rel s_dc_yr]
    addss   xmm1, xmm2              ; yr
    movss   [rel s_dc_xr], xmm7
    movss   [rel s_dc_yr], xmm1
    movss   [rsp + 28], xmm1

    xorps   xmm2, xmm2
    cvtsi2ss xmm2, r15d
    divss   xmm2, [rel sc_48000]
    movss   [rsp + 32], xmm2        ; tf

    xorps   xmm0, xmm0
    movss   xmm1, [rel sc_0p35]
    call    s_smoothf
    movss   [rsp + 36], xmm0
    movss   xmm0, [rel sc_66p2]
    movss   xmm1, [rel sc_67p85]
    movss   xmm2, [rsp + 32]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp + 36]
    mulss   xmm0, xmm1              ; env
    movss   [rsp + 36], xmm0

    cmp     r15d, AUDIO_TOTAL_FRAMES - 5760
    jb      .env_ready
    mov     eax, AUDIO_TOTAL_FRAMES - 4800
    sub     eax, r15d
    xorps   xmm0, xmm0
    cvtsi2ss xmm0, eax
    mulss   xmm0, [rel s_inv960]
    xorps   xmm1, xmm1
    movss   xmm2, [rel sc_1]
    call    s_clampf
    mulss   xmm0, [rsp + 36]
    movss   [rsp + 36], xmm0
.env_ready:

    movss   xmm0, [rsp + 24]        ; yl
    mulss   xmm0, [rel sc_1p42]
    call    s_soft_tanh
    mulss   xmm0, [rel sc_0p875]
    mulss   xmm0, [rsp + 36]
    movss   [r12 + r15*8], xmm0

    movss   xmm0, [rsp + 28]        ; yr
    mulss   xmm0, [rel sc_1p42]
    call    s_soft_tanh
    mulss   xmm0, [rel sc_0p875]
    mulss   xmm0, [rsp + 36]
    movss   [r12 + r15*8 + 4], xmm0

    inc     r15d
    jmp     .sample_loop

.done:
    add     rsp, 40
    pop     r15
    pop     r14
    pop     r13
    pop     r12
    pop     rbx
    pop     rbp
    ret

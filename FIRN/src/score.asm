; Pure x86-64 NASM 48 kHz Stereo Procedural Score & Glacial Foley Synthesizer for #39 · FIRN
; Zero C, zero libm, zero x87 — exact IEEE-754 float32 SSE2 mirror of web/synth.c
; Includes src/events.inc directly so picture and sound share one physical clock.

%define AUDIO_SAMPLE_RATE   48000
%define AUDIO_DURATION_SEC  70
%define AUDIO_TOTAL_FRAMES  (AUDIO_SAMPLE_RATE * AUDIO_DURATION_SEC)

%define FDN_D0      1553
%define FDN_D1      2089
%define FDN_D2      2749
%define FDN_D3      3671
%define COMB_N      139
%define NUM_EVENTS  16

section .bss
    alignb 16
    s_rb0:          resd FDN_D0
    s_rb1:          resd FDN_D1
    s_rb2:          resd FDN_D2
    s_rb3:          resd FDN_D3
    s_comb_buf:     resd COMB_N

    ; Synthesizer state (zeroed on every render_audio_buffer call)
    s_v_ph:         resd 12         ; 4 string voices x 3 detuned saws
    s_glass_ph:     resd 4          ; 4 stretched glass harmonica partials
    s_pad_ph:       resd 8          ; 8 additive aurora pad harmonics
    s_drop_ph:      resd 1
    s_bg_drop_ph:   resd 1
    s_ice_sub_ph:   resd 1
    s_str_lp_l:     resd 1
    s_str_lp_r:     resd 1
    s_rng:          resd 1
    s_pink0:        resd 1
    s_pink1:        resd 1
    s_pink2:        resd 1
    s_brown:        resd 1
    s_tor_lp:       resd 1
    s_tor_bp:       resd 1
    s_comb_i:       resd 1
    s_mod_lp0:      resd 1
    s_mod_bp0:      resd 1
    s_mod_lp1:      resd 1
    s_mod_bp1:      resd 1
    s_mod_lp2:      resd 1
    s_mod_bp2:      resd 1
    s_wind_lp1:     resd 1
    s_wind_bp1:     resd 1
    s_wind_lp2:     resd 1
    s_wind_bp2:     resd 1
    s_shim_lp:      resd 1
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

    ; 240 Hz control-rate cached parameters
    s_ctrl_rem:         resd 1
    s_v_hz:             resd 4
    s_c_glass_hz:       resd 1
    s_c_glass_amp:      resd 1
    s_c_glass_pan:      resd 1
    s_c_str_amp:        resd 1
    s_c_str_fc:         resd 1
    s_c_pad_amp:        resd 1
    s_c_pad_f0:         resd 1
    s_c_pad_w:          resd 8
    s_c_rev_fb:         resd 1
    s_c_rev_wet:        resd 1
    s_c_drop_amp:       resd 1
    s_c_drop_hz:        resd 1
    s_c_drop_pan:       resd 1
    s_c_bg_drop_amp:    resd 1
    s_c_bg_drop_hz:     resd 1
    s_c_bg_drop_pan:    resd 1
    s_c_groan_ex:       resd 1
    s_c_groan_sub:      resd 1
    s_c_groan_sub_hz:   resd 1
    s_c_groan_bend:     resd 1
    s_c_groan_pan:      resd 1
    s_c_tor_amp:        resd 1
    s_c_tor_fc:         resd 1
    s_c_tor_fb:         resd 1
    s_c_tor_pan:        resd 1
    s_c_wind_amp:       resd 1
    s_c_wind_f1:        resd 1
    s_c_wind_f2:        resd 1
    s_c_wind_pan:       resd 1
    s_c_shim_amp:       resd 1
    s_c_onset_amp:      resd 1
    s_c_onset_pan:      resd 1
    s_dt:               resd 1
    s_inv960:           resd 1

    ; Control-rate scratch slots
    s_t:                resd 1
    s_bar_t:            resd 1
    s_glide:            resd 1
    s_vib:              resd 1
    s_d_amp:            resd 1
    s_d_hz:             resd 1
    s_d_pan:            resd 1
    s_gr_ex:            resd 1
    s_gr_sub:           resd 1
    s_gr_shz:           resd 1
    s_gr_bend:          resd 1
    s_gr_pan:           resd 1
    s_pl_surge:         resd 1
    s_gu_surge:         resd 1
    s_gu_pan:           resd 1
    s_au_shim:          resd 1
    s_on_amp:           resd 1
    s_on_pan:           resd 1
    s_ev_x:             resd 1
    s_ev_a:             resd 1
    s_ev_pan:           resd 1
    s_d_age:            resd 1
    s_d_zone:           resd 1
    s_tor_zone:         resd 1
    s_state_end:

section .rodata
    align 4
    events_table:
%include "events.inc"

    bar_hz:
        dd 73.4162, 110.0000, 164.8140, 174.6140, 587.3300
        dd 73.4162, 110.0000, 164.8140, 195.9980, 659.2550
        dd 65.4064,  97.9989, 146.8320, 174.6140, 523.2510
        dd 36.7081,  73.4162, 146.8320, 164.8140, 440.0000
        dd 36.7081,  87.3071, 130.8130, 174.6140, 349.2280
        dd 58.2705,  87.3071, 146.8320, 164.8140, 329.6280
        dd 36.7081,  87.3071, 130.8130, 155.5630, 293.6650
        dd 58.2705,  87.3071, 130.8130, 220.0000, 587.3300
        dd 65.4064,  97.9989, 146.8320, 195.9980, 659.2550
        dd 58.2705, 110.0000, 164.8140, 174.6140, 523.2510
        dd 36.7081, 110.0000, 164.8140, 184.9970, 587.3300
        dd 36.7081, 110.0000, 164.8140, 184.9970, 739.9890
        dd 36.7081, 110.0000, 164.8140, 220.0000, 880.0000
        dd 36.7081,  73.4162, 146.8320, 184.9970, 587.3300

    detune_tbl:     dd 0.9968, 1.0, 1.0032
    pan_l_tbl:      dd 0.70, 0.50, 0.30
    glass_ratio:    dd 1.0, 2.004, 3.013, 4.028
    glass_gain:     dd 0.54, 0.24, 0.13, 0.06
    drop_f0_tbl:    dd 760.0, 920.0, 680.0, 1060.0
    pad_gain_tbl:   dd 0.30, 0.22, 0.16, 0.12, 0.09, 0.06, 0.04, 0.025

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
    sc_9:           dd 9.0
    sc_10:          dd 10.0
    sc_12:          dd 12.0
    sc_15:          dd 15.0
    sc_16:          dd 16.0
    sc_18:          dd 18.0
    sc_20:          dd 20.0
    sc_21:          dd 21.0
    sc_22:          dd 22.0
    sc_24:          dd 24.0
    sc_27:          dd 27.0
    sc_28:          dd 28.0
    sc_31:          dd 31.0
    sc_32:          dd 32.0
    sc_33:          dd 33.0
    sc_34:          dd 34.0
    sc_35:          dd 35.0
    sc_38:          dd 38.0
    sc_41:          dd 41.0
    sc_42:          dd 42.0
    sc_46:          dd 46.0
    sc_48:          dd 48.0
    sc_50:          dd 50.0
    sc_52:          dd 52.0
    sc_54:          dd 54.0
    sc_55:          dd 55.0
    sc_56:          dd 56.0
    sc_58:          dd 58.0
    sc_60:          dd 60.0
    sc_65:          dd 65.0
    sc_66:          dd 66.0
    sc_80:          dd 80.0
    sc_140:         dd 140.0
    sc_150:         dd 150.0
    sc_195:         dd 195.0
    sc_220:         dd 220.0
    sc_240:         dd 240.0
    sc_260:         dd 260.0
    sc_380:         dd 380.0
    sc_460:         dd 460.0
    sc_620:         dd 620.0
    sc_800:         dd 800.0
    sc_820:         dd 820.0
    sc_880:         dd 880.0
    sc_1100:        dd 1100.0

    sc_d2:          dd 73.4162
    sc_a2:          dd 110.0
    sc_d3:          dd 146.8320
    sc_e3:          dd 164.8140
    sc_f3:          dd 174.6140
    sc_d5:          dd 587.3300

    sc_5p96e8:      dd 5.9604645e-8
    sc_4p65e10:     dd 4.65661287e-10
    sc_1e4:         dd 1.0e-4
    sc_0p0018:      dd 0.0018
    sc_0p0022:      dd 0.0022
    sc_0p008:       dd 0.008
    sc_0p01:        dd 0.01
    sc_0p015:       dd 0.015
    sc_0p018:       dd 0.018
    sc_0p019:       dd 0.0190
    sc_0p020:       dd 0.020
    sc_0p03:        dd 0.03
    sc_0p038:       dd 0.038
    sc_0p04:        dd 0.04
    sc_0p0445:      dd 0.0445
    sc_0p045:       dd 0.045
    sc_0p046:       dd 0.046
    sc_0p05:        dd 0.05
    sc_0p055:       dd 0.055
    sc_0p06:        dd 0.06
    sc_0p0625:      dd 0.0625
    sc_0p07:        dd 0.07
    sc_0p078:       dd 0.078
    sc_0p08:        dd 0.08
    sc_0p085:       dd 0.085
    sc_0p095:       dd 0.095
    sc_0p10:        dd 0.10
    sc_0p106:       dd 0.1060
    sc_0p11:        dd 0.11
    sc_0p13:        dd 0.13
    sc_0p14:        dd 0.14
    sc_0p15:        dd 0.15
    sc_0p16:        dd 0.16
    sc_0p165:       dd 0.165
    sc_0p17:        dd 0.17
    sc_0p18:        dd 0.18
    sc_0p20:        dd 0.20
    sc_0p22:        dd 0.22
    sc_0p23:        dd 0.23
    sc_0p24:        dd 0.24
    sc_0p25:        dd 0.25
    sc_n0p25:       dd -0.25
    sc_0p26:        dd 0.26
    sc_0p28:        dd 0.28
    sc_0p30:        dd 0.30
    sc_0p32:        dd 0.32
    sc_0p3333333:   dd 0.3333333
    sc_0p34:        dd 0.34
    sc_0p35:        dd 0.35
    sc_0p38:        dd 0.38
    sc_0p40:        dd 0.40
    sc_0p42:        dd 0.42
    sc_0p45:        dd 0.45
    sc_0p46:        dd 0.46
    sc_0p48:        dd 0.48
    sc_0p5:         dd 0.5
    sc_n0p5:        dd -0.5
    sc_0p52:        dd 0.52
    sc_0p55:        dd 0.55
    sc_0p58:        dd 0.58
    sc_0p60:        dd 0.60
    sc_0p65:        dd 0.65
    sc_0p68:        dd 0.68
    sc_0p72:        dd 0.72
    sc_0p75:        dd 0.75
    sc_0p76:        dd 0.76
    sc_0p8:         dd 0.8
    sc_0p80:        dd 0.80
    sc_0p85:        dd 0.85
    sc_0p86:        dd 0.86
    sc_0p875:       dd 0.875
    sc_0p895:       dd 0.895
    sc_0p90:        dd 0.90
    sc_0p95:        dd 0.95
    sc_0p9993:      dd 0.9993

    sc_1p10:        dd 1.10
    sc_1p2:         dd 1.2
    sc_1p30:        dd 1.30
    sc_1p35:        dd 1.35
    sc_1p45:        dd 1.45
    sc_1p7:         dd 1.7
    sc_1p9:         dd 1.9
    sc_2p2:         dd 2.2
    sc_2p6:         dd 2.6
    sc_2p8:         dd 2.8
    sc_3p6:         dd 3.6
    sc_3p75:        dd 3.75
    sc_3p8:         dd 3.8
    sc_4p1:         dd 4.1
    sc_4p5:         dd 4.5
    sc_4p65:        dd 4.65
    sc_4p90:        dd 4.90
    sc_8p5:         dd 8.5
    sc_14p5:        dd 14.5
    sc_15p5:        dd 15.5
    sc_47p5:        dd 47.5
    sc_50p5:        dd 50.5
    sc_65p5:        dd 65.5
    sc_65p8:        dd 65.8
    sc_68p2:        dd 68.2
    sc_68p4:        dd 68.4
    sc_68p5:        dd 68.5
    sc_68p6:        dd 68.6
    sc_68p7:        dd 68.7
    sc_69p85:       dd 69.85

    sc_pk0:         dd 0.99765
    sc_pk0w:        dd 0.0990460
    sc_pk1:         dd 0.96300
    sc_pk1w:        dd 0.2965164
    sc_pk2:         dd 0.57000
    sc_pk2w:        dd 1.0526913
    sc_pkw:         dd 0.1848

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
    mulss   xmm1, xmm0              ; t * t
    movss   xmm2, [rel sc_2]
    mulss   xmm2, xmm0
    movss   xmm3, [rel sc_3]
    subss   xmm3, xmm2
    mulss   xmm1, xmm3
    movaps  xmm0, xmm1
    ret

; float s_exp_neg(float x=xmm0) -> xmm0
s_exp_neg:
    xorps   xmm1, xmm1
    ucomiss xmm1, xmm0
    jb      .chk80
    movss   xmm0, [rel sc_1]
    ret
.chk80:
    ucomiss xmm0, [rel sc_80]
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
    ucomiss xmm1, xmm0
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
    ucomiss xmm1, xmm0
    jbe     .poly
    movss   xmm1, [rel sc_n0p5]
    subss   xmm1, xmm0
    movaps  xmm0, xmm1
.poly:
    movaps  xmm1, xmm0
    mulss   xmm1, xmm0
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
    mulss   xmm1, xmm0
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
    subss   xmm1, [rel sc_1]
    movaps  xmm2, xmm1
    mulss   xmm2, xmm1
    mulss   xmm2, xmm1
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

    ; Zero reverb buffers + comb + synth state
    lea     rdi, [rel s_rb0]
    xor     eax, eax
    mov     ecx, (s_state_end - s_rb0) / 4
    rep     stosd

    ; Non-zero initial state matching synth.c
    mov     dword [rel s_rng], 0x4649524E
    movss   xmm0, [rel sc_d2]
    movss   [rel s_v_hz + 0], xmm0
    movss   xmm0, [rel sc_a2]
    movss   [rel s_v_hz + 4], xmm0
    movss   xmm0, [rel sc_e3]
    movss   [rel s_v_hz + 8], xmm0
    movss   xmm0, [rel sc_f3]
    movss   [rel s_v_hz + 12], xmm0
    movss   xmm0, [rel sc_d5]
    movss   [rel s_c_glass_hz], xmm0
    movss   xmm0, [rel sc_0p05]
    movss   [rel s_c_str_fc], xmm0
    movss   xmm0, [rel sc_d3]
    movss   [rel s_c_pad_f0], xmm0
    movss   xmm0, [rel sc_0p90]
    movss   [rel s_c_rev_fb], xmm0
    movss   xmm0, [rel sc_0p28]
    movss   [rel s_c_rev_wet], xmm0
    movss   xmm0, [rel sc_800]
    movss   [rel s_c_drop_hz], xmm0
    movss   xmm0, [rel sc_1100]
    movss   [rel s_c_bg_drop_hz], xmm0
    movss   xmm0, [rel sc_34]
    movss   [rel s_c_groan_sub_hz], xmm0
    movss   xmm0, [rel sc_1]
    movss   [rel s_c_groan_bend], xmm0
    movss   xmm0, [rel sc_0p04]
    movss   [rel s_c_tor_fc], xmm0
    movss   xmm0, [rel sc_0p58]
    movss   [rel s_c_tor_fb], xmm0
    movss   xmm0, [rel sc_0p03]
    movss   [rel s_c_wind_f1], xmm0
    movss   xmm0, [rel sc_0p07]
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

    ; 1. Musical bar & smooth cluster glide (14 bars x 5.0 s = 70.0 s)
    mulss   xmm0, [rel sc_0p20]
    cvttss2si ebx, xmm0             ; bar
    cmp     ebx, 13
    jle     .bar_ok
    mov     ebx, 13
.bar_ok:
    mov     ebp, ebx
    cmp     ebp, 13
    jge     .nbar_ok
    inc     ebp
.nbar_ok:
    xorps   xmm1, xmm1
    cvtsi2ss xmm1, ebx
    mulss   xmm1, [rel sc_5]
    movss   xmm2, [rel s_t]
    subss   xmm2, xmm1
    movss   [rel s_bar_t], xmm2     ; bar_t

    movss   xmm0, [rel sc_4p1]
    movss   xmm1, [rel sc_5]
    call    s_smoothf
    movss   [rel s_glide], xmm0

    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_4p1]
    call    s_sin2pi
    mulss   xmm0, [rel sc_0p0022]
    movss   xmm1, [rel sc_1]
    addss   xmm1, xmm0
    movss   [rel s_vib], xmm1

    xor     ecx, ecx
.vhz_loop:
    imul    eax, ebx, 20            ; 5 floats (20 B) per bar_hz row
    lea     rdx, [rel bar_hz]
    add     rdx, rax
    movss   xmm0, [rdx + rcx*4]     ; h0
    imul    eax, ebp, 20
    lea     rdx, [rel bar_hz]
    add     rdx, rax
    movss   xmm1, [rdx + rcx*4]     ; h1
    subss   xmm1, xmm0
    mulss   xmm1, [rel s_glide]
    addss   xmm0, xmm1              ; hz
    cmp     ecx, 2
    jl      .vhz_store
    mulss   xmm0, [rel s_vib]
.vhz_store:
    lea     rdx, [rel s_v_hz]
    movss   [rdx + rcx*4], xmm0
    inc     ecx
    cmp     ecx, 4
    jl      .vhz_loop

    ; Glass harmonica control
    imul    eax, ebx, 20
    lea     rdx, [rel bar_hz]
    movss   xmm0, [rdx + rax + 16]  ; gh0
    movss   [rsp], xmm0
    imul    eax, ebp, 20
    movss   xmm1, [rdx + rax + 16]  ; gh1
    movss   [rsp + 4], xmm1
    movss   xmm0, [rel sc_4p65]
    movss   xmm1, [rel sc_5]
    movss   xmm2, [rel s_bar_t]
    call    s_smoothf
    movss   xmm1, [rsp + 4]
    subss   xmm1, [rsp]
    mulss   xmm1, xmm0
    movss   xmm0, [rsp]
    addss   xmm0, xmm1
    movss   [rel s_c_glass_hz], xmm0

    movss   xmm0, [rel sc_0p15]
    movss   xmm1, [rel sc_1p35]
    movss   xmm2, [rel s_bar_t]
    call    s_smoothf
    movss   [rsp], xmm0
    movss   xmm0, [rel sc_3p75]
    movss   xmm1, [rel sc_4p90]
    movss   xmm2, [rel s_bar_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp]
    mulss   xmm0, xmm1
    movss   [rsp], xmm0             ; bowl_env

    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_3p6]
    call    s_sin2pi
    mulss   xmm0, [rel sc_0p24]
    movss   xmm1, [rel sc_0p76]
    addss   xmm1, xmm0
    movss   [rsp + 4], xmm1         ; bowl_rot

    movss   xmm0, [rel sc_1p2]
    movss   xmm1, [rel sc_4]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   [rsp + 8], xmm0
    movss   xmm0, [rel sc_65p5]
    movss   xmm1, [rel sc_68p5]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp + 8]
    mulss   xmm0, xmm1              ; glass_act
    movss   xmm1, [rsp]
    mulss   xmm1, [rsp + 4]
    mulss   xmm1, xmm0
    mulss   xmm1, [rel sc_0p165]
    movss   [rel s_c_glass_amp], xmm1

    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_0p11]
    call    s_sin2pi
    movss   xmm1, [rel sc_0p34]
    mulss   xmm1, xmm0
    movss   [rel s_c_glass_pan], xmm1

    ; Slow string cluster amplitude & filter
    movss   xmm0, [rel sc_0p8]
    movss   xmm1, [rel sc_3p8]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   [rsp], xmm0
    movss   xmm0, [rel sc_65p8]
    movss   xmm1, [rel sc_68p6]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp]
    mulss   xmm0, xmm1
    movss   [rel s_c_str_amp], xmm0

    movss   xmm0, [rel sc_4]
    movss   xmm1, [rel sc_18]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_380]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_260]
    addss   xmm0, xmm1
    movss   [rsp], xmm0
    movss   xmm0, [rel sc_48]
    movss   xmm1, [rel sc_60]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_820]
    mulss   xmm1, xmm0
    movss   xmm0, [rsp]
    addss   xmm0, xmm1              ; cut_s
    movss   xmm1, [rel sc_tau]
    mulss   xmm1, xmm0
    mulss   xmm1, [rel s_dt]
    movaps  xmm0, xmm1
    movss   xmm1, [rel sc_0p01]
    movss   xmm2, [rel sc_0p52]
    call    s_clampf
    movss   [rel s_c_str_fc], xmm0

    ; Shimmering additive Aurora Borealis pad
    movss   xmm0, [rel sc_47p5]
    movss   xmm1, [rel sc_55]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   [rsp], xmm0
    movss   xmm0, [rel sc_65p5]
    movss   xmm1, [rel sc_68p7]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp]
    mulss   xmm0, xmm1
    mulss   xmm0, [rel sc_0p23]
    movss   [rel s_c_pad_amp], xmm0
    movss   xmm1, [rel sc_d3]
    movss   [rel s_c_pad_f0], xmm1

    ucomiss xmm0, [rel sc_1e4]
    jbe     .pad_ctrl_done
    xor     ebx, ebx
.pad_ctrl_loop:
    xorps   xmm1, xmm1
    cvtsi2ss xmm1, ebx              ; (float)k
    movaps  xmm2, xmm1
    mulss   xmm2, [rel sc_0p085]
    movss   xmm0, [rel sc_0p24]
    addss   xmm0, xmm2
    movss   xmm2, [rel s_t]
    mulss   xmm2, xmm0
    mulss   xmm1, [rel sc_0p17]
    addss   xmm2, xmm1
    movaps  xmm0, xmm2
    call    s_sin2pi
    movss   xmm1, [rel sc_0p45]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_0p55]
    addss   xmm0, xmm1              ; lfo
    lea     rcx, [rel pad_gain_tbl]
    movss   xmm1, [rcx + rbx*4]
    mulss   xmm1, xmm0
    lea     rcx, [rel s_c_pad_w]
    movss   [rcx + rbx*4], xmm1
    inc     ebx
    cmp     ebx, 8
    jl      .pad_ctrl_loop
.pad_ctrl_done:

    ; Space-adaptive reverb
    movss   xmm0, [rel sc_14p5]
    movss   xmm1, [rel sc_20]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   [rsp], xmm0
    movss   xmm0, [rel sc_52]
    movss   xmm1, [rel sc_58]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_0p35]
    mulss   xmm1, xmm0
    movss   xmm2, [rel sc_1]
    subss   xmm2, xmm1
    movss   xmm0, [rsp]
    mulss   xmm0, xmm2              ; in_cave
    movss   xmm1, [rel sc_0p046]
    mulss   xmm1, xmm0
    movss   xmm2, [rel sc_0p895]
    addss   xmm2, xmm1
    movss   [rel s_c_rev_fb], xmm2
    movss   xmm1, [rel sc_0p16]
    mulss   xmm1, xmm0
    movss   xmm2, [rel sc_0p24]
    addss   xmm2, xmm1
    movss   [rel s_c_rev_wet], xmm2

    ; 2. Physical Glacial Foley
    test    r14d, r14d
    jz      .ctrl_done

    xorps   xmm0, xmm0
    movss   [rel s_d_amp], xmm0
    movss   [rel s_d_pan], xmm0
    movss   [rel s_gr_ex], xmm0
    movss   [rel s_gr_sub], xmm0
    movss   [rel s_gr_pan], xmm0
    movss   [rel s_pl_surge], xmm0
    movss   [rel s_gu_surge], xmm0
    movss   [rel s_gu_pan], xmm0
    movss   [rel s_au_shim], xmm0
    movss   [rel s_on_amp], xmm0
    movss   [rel s_on_pan], xmm0
    movss   xmm0, [rel sc_820]
    movss   [rel s_d_hz], xmm0
    movss   xmm0, [rel sc_34]
    movss   [rel s_gr_shz], xmm0
    movss   xmm0, [rel sc_1]
    movss   [rel s_gr_bend], xmm0

    xor     ebx, ebx                ; e = 0
.ev_loop:
    mov     eax, ebx
    shl     eax, 4
    lea     rcx, [rel events_table]
    add     rcx, rax
    movss   xmm0, [rel s_t]
    subss   xmm0, [rcx]             ; x = t - EVENTS[e].time
    xorps   xmm1, xmm1
    ucomiss xmm0, xmm1
    jb      .ev_next
    movss   [rel s_ev_x], xmm0
    mov     ebp, [rcx + 4]          ; k = kind
    mov     edx, [rcx + 8]          ; s = slot
    movss   xmm1, [rcx + 12]        ; a = amp
    movss   [rel s_ev_a], xmm1

    ; pan = ((float)((s & 3) - 1) - 0.5f) * 0.28f
    mov     eax, edx
    and     eax, 3
    dec     eax
    xorps   xmm2, xmm2
    cvtsi2ss xmm2, eax
    subss   xmm2, [rel sc_0p5]
    mulss   xmm2, [rel sc_0p28]
    movss   [rel s_ev_pan], xmm2

    ; if (x < 0.22f)
    movss   xmm1, [rel sc_0p22]
    ucomiss xmm1, xmm0
    jbe     .chk_ev_kind
    mulss   xmm0, [rel sc_52]
    call    s_exp_neg
    mulss   xmm0, [rel sc_0p58]
    mulss   xmm0, [rel s_ev_a]
    addss   xmm0, [rel s_on_amp]
    movss   [rel s_on_amp], xmm0
    movss   xmm0, [rel s_ev_pan]
    movss   [rel s_on_pan], xmm0

.chk_ev_kind:
    mov     eax, ebx
    shl     eax, 4
    lea     rcx, [rel events_table]
    mov     edx, [rcx + rax + 8]    ; reload slot

    cmp     ebp, EV_DROP
    je      .ev_drop
    cmp     ebp, EV_GROAN
    je      .ev_groan
    cmp     ebp, EV_PLUNGE
    je      .ev_plunge
    cmp     ebp, EV_GUST
    je      .ev_gust
    cmp     ebp, EV_AURORA
    je      .ev_aurora
    jmp     .ev_next

.ev_drop:
    movss   xmm0, [rel s_ev_x]
    movss   xmm1, [rel sc_0p35]
    ucomiss xmm1, xmm0
    jbe     .ev_next
    and     edx, 3
    lea     rcx, [rel drop_f0_tbl]
    movss   xmm1, [rcx + rdx*4]
    movss   [rsp], xmm1             ; f0
    mulss   xmm0, [rel sc_42]
    call    s_exp_neg
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rel sc_0p68]
    mulss   xmm0, xmm1
    movss   xmm1, [rel sc_1]
    addss   xmm1, xmm0
    movss   [rsp + 4], xmm1         ; chirp
    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_21]
    call    s_exp_neg
    movss   [rsp + 8], xmm0
    xorps   xmm0, xmm0
    movss   xmm1, [rel sc_0p0018]
    movss   xmm2, [rel s_ev_x]
    call    s_smoothf
    movss   xmm1, [rsp + 8]
    mulss   xmm1, xmm0
    mulss   xmm1, [rel s_ev_a]      ; env
    ucomiss xmm1, [rel s_d_amp]
    jbe     .ev_next
    movss   [rel s_d_amp], xmm1
    movss   xmm0, [rsp]
    mulss   xmm0, [rsp + 4]
    movss   [rel s_d_hz], xmm0
    movss   xmm0, [rel s_ev_pan]
    movss   [rel s_d_pan], xmm0
    jmp     .ev_next

.ev_groan:
    movss   xmm0, [rel s_ev_x]
    movss   xmm1, [rel sc_2p8]
    ucomiss xmm1, xmm0
    jbe     .ev_next
    mulss   xmm0, [rel sc_24]
    call    s_exp_neg
    mulss   xmm0, [rel sc_1p35]
    movss   [rsp], xmm0
    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_2p6]
    call    s_exp_neg
    mulss   xmm0, [rel sc_0p48]
    movss   xmm1, [rsp]
    addss   xmm1, xmm0
    mulss   xmm1, [rel s_ev_a]
    movss   xmm0, [rel s_gr_ex]
    addss   xmm0, xmm1
    movss   [rel s_gr_ex], xmm0

    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_1p7]
    call    s_exp_neg
    mulss   xmm0, [rel sc_0p72]
    mulss   xmm0, [rel s_ev_a]
    movss   xmm1, [rel s_gr_sub]
    addss   xmm1, xmm0
    movss   [rel s_gr_sub], xmm1

    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_2p2]
    call    s_exp_neg
    movss   xmm1, [rel sc_12]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_31]
    addss   xmm0, xmm1
    movss   [rel s_gr_shz], xmm0

    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_1p9]
    call    s_exp_neg
    movss   xmm1, [rel sc_0p14]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_0p86]
    addss   xmm0, xmm1
    movss   [rel s_gr_bend], xmm0

    movss   xmm0, [rel s_ev_pan]
    movss   [rel s_gr_pan], xmm0
    jmp     .ev_next

.ev_plunge:
    movss   xmm0, [rel s_ev_x]
    movss   xmm1, [rel sc_3p6]
    ucomiss xmm1, xmm0
    jbe     .ev_next
    mulss   xmm0, [rel sc_18]
    call    s_exp_neg
    mulss   xmm0, [rel sc_0p95]
    movss   [rsp], xmm0
    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_0p95]
    call    s_exp_neg
    mulss   xmm0, [rel sc_0p65]
    movss   xmm1, [rsp]
    addss   xmm1, xmm0
    mulss   xmm1, [rel s_ev_a]
    movss   xmm0, [rel s_pl_surge]
    addss   xmm0, xmm1
    movss   [rel s_pl_surge], xmm0
    jmp     .ev_next

.ev_gust:
    movss   xmm0, [rel s_ev_x]
    movss   xmm1, [rel sc_3p8]
    ucomiss xmm1, xmm0
    jbe     .ev_next
    mulss   xmm0, [rel sc_16]
    call    s_exp_neg
    mulss   xmm0, [rel sc_0p85]
    movss   [rsp], xmm0
    xorps   xmm0, xmm0
    movss   xmm1, [rel sc_0p35]
    movss   xmm2, [rel s_ev_x]
    call    s_smoothf
    movss   [rsp + 4], xmm0
    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_0p85]
    call    s_exp_neg
    movss   xmm1, [rsp + 4]
    mulss   xmm1, xmm0
    mulss   xmm1, [rel sc_0p75]
    movss   xmm0, [rsp]
    addss   xmm0, xmm1
    mulss   xmm0, [rel s_ev_a]
    movss   xmm1, [rel s_gu_surge]
    addss   xmm1, xmm0
    movss   [rel s_gu_surge], xmm1
    movss   xmm0, [rel s_ev_pan]
    movss   [rel s_gu_pan], xmm0
    jmp     .ev_next

.ev_aurora:
    movss   xmm0, [rel s_ev_x]
    movss   xmm1, [rel sc_4p5]
    ucomiss xmm1, xmm0
    jbe     .ev_next
    mulss   xmm0, [rel sc_22]
    call    s_exp_neg
    mulss   xmm0, [rel sc_0p90]
    movss   [rsp], xmm0
    xorps   xmm0, xmm0
    movss   xmm1, [rel sc_0p60]
    movss   xmm2, [rel s_ev_x]
    call    s_smoothf
    movss   [rsp + 4], xmm0
    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_0p75]
    call    s_exp_neg
    movss   xmm1, [rsp + 4]
    mulss   xmm1, xmm0
    mulss   xmm1, [rel sc_0p55]
    movss   xmm0, [rsp]
    addss   xmm0, xmm1
    mulss   xmm0, [rel s_ev_a]
    movss   xmm1, [rel s_au_shim]
    addss   xmm1, xmm0
    movss   [rel s_au_shim], xmm1

.ev_next:
    inc     ebx
    cmp     ebx, NUM_EVENTS
    jl      .ev_loop

    movss   xmm0, [rel s_d_amp]
    movss   [rel s_c_drop_amp], xmm0
    movss   xmm0, [rel s_d_hz]
    movss   [rel s_c_drop_hz], xmm0
    movss   xmm0, [rel s_d_pan]
    movss   [rel s_c_drop_pan], xmm0

    ; Secondary PCG cave water drips (Minnaert bubbles) during Act III
    xorps   xmm0, xmm0
    movss   [rel s_c_bg_drop_amp], xmm0
    movss   [rel s_c_bg_drop_pan], xmm0
    movss   xmm0, [rel sc_1100]
    movss   [rel s_c_bg_drop_hz], xmm0

    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_3]
    cvttss2si ebx, xmm0             ; d_slot
    xorps   xmm1, xmm1
    cvtsi2ss xmm1, ebx
    mulss   xmm1, [rel sc_0p3333333]
    movss   xmm0, [rel s_t]
    subss   xmm0, xmm1
    movss   [rel s_d_age], xmm0

    imul    edi, ebx, 251
    add     edi, 41
    call    s_pcg32
    mov     ebp, eax                ; dh

    movss   xmm0, [rel sc_31]
    movss   xmm1, [rel sc_35]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   [rsp], xmm0
    movss   xmm0, [rel sc_50]
    movss   xmm1, [rel sc_54]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp]
    mulss   xmm0, xmm1
    movss   [rel s_d_zone], xmm0

    ucomiss xmm0, [rel sc_0p05]
    jbe     .bg_drip_done
    movss   xmm1, [rel sc_0p22]
    ucomiss xmm1, [rel s_d_age]
    jbe     .bg_drip_done
    mov     edi, ebp
    call    s_rnd_u
    movss   xmm1, [rel sc_0p52]
    mulss   xmm1, [rel s_d_zone]
    ucomiss xmm1, xmm0
    jbe     .bg_drip_done

    lea     edi, [ebp + 1]
    call    s_rnd_u
    movss   xmm1, [rel sc_620]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_880]
    addss   xmm0, xmm1
    movss   [rsp], xmm0             ; bf0

    movss   xmm0, [rel s_d_age]
    mulss   xmm0, [rel sc_46]
    call    s_exp_neg
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rel sc_0p58]
    mulss   xmm0, xmm1
    movss   xmm1, [rel sc_1]
    addss   xmm1, xmm0
    movss   [rsp + 4], xmm1         ; bchirp

    movss   xmm0, [rel s_d_age]
    mulss   xmm0, [rel sc_28]
    call    s_exp_neg
    movss   [rsp + 8], xmm0
    xorps   xmm0, xmm0
    movss   xmm1, [rel sc_0p0018]
    movss   xmm2, [rel s_d_age]
    call    s_smoothf
    movss   xmm1, [rsp + 8]
    mulss   xmm1, xmm0
    movss   [rsp + 8], xmm1
    lea     edi, [ebp + 2]
    call    s_rnd_u
    movss   xmm1, [rel sc_0p30]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_0p25]
    addss   xmm0, xmm1
    movss   xmm1, [rsp + 8]
    mulss   xmm1, xmm0
    movss   [rel s_c_bg_drop_amp], xmm1

    movss   xmm0, [rsp]
    mulss   xmm0, [rsp + 4]
    movss   [rel s_c_bg_drop_hz], xmm0

    lea     edi, [ebp + 3]
    call    s_rnd_u
    mulss   xmm0, [rel sc_2]
    subss   xmm0, [rel sc_1]
    mulss   xmm0, [rel sc_0p65]
    movss   [rel s_c_bg_drop_pan], xmm0
.bg_drip_done:

    ; Stochastic micro ice creaks
    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_4]
    cvttss2si ebx, xmm0             ; cr_slot
    xorps   xmm1, xmm1
    cvtsi2ss xmm1, ebx
    mulss   xmm1, [rel sc_0p25]
    movss   xmm0, [rel s_t]
    subss   xmm0, xmm1
    movss   [rsp], xmm0             ; cr_age

    imul    edi, ebx, 173
    add     edi, 19
    call    s_pcg32
    mov     ebp, eax                ; ch

    movss   xmm0, [rel s_t]
    ucomiss xmm0, [rel sc_6]
    jb      .creak_done
    movss   xmm1, [rel sc_65]
    ucomiss xmm1, xmm0
    jbe     .creak_done
    mov     edi, ebp
    call    s_rnd_u
    movss   xmm1, [rel sc_0p16]
    ucomiss xmm1, xmm0
    jbe     .creak_done
    movss   xmm0, [rsp]
    mulss   xmm0, [rel sc_55]
    call    s_exp_neg
    movss   [rsp + 4], xmm0
    lea     edi, [ebp + 1]
    call    s_rnd_u
    movss   xmm1, [rel sc_0p20]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_0p14]
    addss   xmm0, xmm1
    movss   xmm1, [rsp + 4]
    mulss   xmm1, xmm0
    movss   xmm0, [rel s_gr_ex]
    addss   xmm0, xmm1
    movss   [rel s_gr_ex], xmm0
.creak_done:

    movss   xmm0, [rel s_gr_ex]
    movss   [rel s_c_groan_ex], xmm0
    movss   xmm0, [rel s_gr_sub]
    movss   [rel s_c_groan_sub], xmm0
    movss   xmm0, [rel s_gr_shz]
    movss   [rel s_c_groan_sub_hz], xmm0
    movss   xmm0, [rel s_gr_bend]
    movss   [rel s_c_groan_bend], xmm0
    movss   xmm0, [rel s_gr_pan]
    movss   [rel s_c_groan_pan], xmm0

    ; Moulin torrent
    movss   xmm0, [rel sc_8p5]
    movss   xmm1, [rel sc_15p5]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   [rsp], xmm0
    movss   xmm0, [rel sc_32]
    movss   xmm1, [rel sc_41]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp]
    mulss   xmm0, xmm1
    movss   [rel s_tor_zone], xmm0

    mulss   xmm0, [rel sc_0p34]
    movss   xmm1, [rel s_pl_surge]
    mulss   xmm1, [rel sc_0p26]
    addss   xmm0, xmm1
    movss   [rel s_c_tor_amp], xmm0

    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_0p18]
    call    s_sin2pi
    movss   xmm1, [rel sc_140]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_240]
    mulss   xmm0, [rel s_tor_zone]
    movss   xmm2, [rel sc_220]
    addss   xmm2, xmm0
    addss   xmm2, xmm1              ; tor_hz
    movss   xmm0, [rel sc_tau]
    mulss   xmm0, xmm2
    mulss   xmm0, [rel s_dt]
    movss   xmm1, [rel sc_0p015]
    movss   xmm2, [rel sc_0p38]
    call    s_clampf
    movss   [rel s_c_tor_fc], xmm0

    movss   xmm0, [rel sc_15]
    movss   xmm1, [rel sc_22]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   [rsp], xmm0
    movss   xmm0, [rel sc_33]
    movss   xmm1, [rel sc_38]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rel sc_0p20]
    mulss   xmm0, [rsp]
    mulss   xmm0, xmm1
    movss   xmm1, [rel sc_0p48]
    addss   xmm1, xmm0
    movss   [rel s_c_tor_fb], xmm1

    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_0p22]
    call    s_sin2pi
    movss   xmm1, [rel sc_0p28]
    mulss   xmm1, xmm0
    movss   [rel s_c_tor_pan], xmm1

    ; Arctic wind
    movss   xmm0, [rel sc_15]
    movss   xmm1, [rel sc_21]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    mulss   xmm1, [rel sc_0p26]
    movss   [rsp], xmm1
    movss   xmm0, [rel sc_50p5]
    movss   xmm1, [rel sc_56]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   [rsp + 4], xmm0
    movss   xmm0, [rel sc_66]
    movss   xmm1, [rel sc_68p4]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp + 4]
    mulss   xmm0, xmm1
    mulss   xmm0, [rel sc_0p18]
    movss   xmm1, [rsp]
    addss   xmm1, xmm0              ; surf_wind
    movss   xmm0, [rel s_gu_surge]
    mulss   xmm0, [rel sc_0p24]
    addss   xmm1, xmm0
    movss   [rel s_c_wind_amp], xmm1

    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_0p08]
    call    s_sin2pi
    movss   xmm1, [rel sc_80]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_195]
    addss   xmm0, xmm1
    movss   xmm1, [rel sc_tau]
    mulss   xmm1, xmm0
    mulss   xmm1, [rel s_dt]
    movaps  xmm0, xmm1
    movss   xmm1, [rel sc_0p008]
    movss   xmm2, [rel sc_0p30]
    call    s_clampf
    movss   [rel s_c_wind_f1], xmm0

    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_0p13]
    addss   xmm0, [rel sc_0p25]
    call    s_sin2pi
    movss   xmm1, [rel sc_150]
    mulss   xmm1, xmm0
    movss   xmm0, [rel sc_460]
    addss   xmm0, xmm1
    movss   xmm1, [rel sc_tau]
    mulss   xmm1, xmm0
    mulss   xmm1, [rel s_dt]
    movaps  xmm0, xmm1
    movss   xmm1, [rel sc_0p015]
    movss   xmm2, [rel sc_0p42]
    call    s_clampf
    movss   [rel s_c_wind_f2], xmm0

    movss   xmm0, [rel s_gu_surge]
    ucomiss xmm0, [rel sc_0p10]
    jbe     .wind_pan_lfo
    movss   xmm0, [rel s_gu_pan]
    jmp     .wind_pan_set
.wind_pan_lfo:
    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_0p06]
    call    s_sin2pi
    movss   xmm1, [rel sc_0p30]
    mulss   xmm1, xmm0
    movaps  xmm0, xmm1
.wind_pan_set:
    movss   [rel s_c_wind_pan], xmm0

    movss   xmm0, [rel s_au_shim]
    mulss   xmm0, [rel sc_0p22]
    movss   [rel s_c_shim_amp], xmm0
    movss   xmm0, [rel s_on_amp]
    movss   [rel s_c_onset_amp], xmm0
    movss   xmm0, [rel s_on_pan]
    movss   [rel s_c_onset_pan], xmm0

.ctrl_done:
    dec     dword [rel s_ctrl_rem]

    ; --- Sample-rate synthesis (48 kHz) ---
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

    movaps  xmm1, xmm0
    subss   xmm1, [rel s_brown]
    movss   xmm2, [rel sc_0p018]
    mulss   xmm2, xmm1
    movss   xmm0, [rel s_brown]
    addss   xmm0, xmm2
    movss   xmm1, [rel sc_n1]
    movss   xmm2, [rel sc_1]
    call    s_clampf
    movss   [rel s_brown], xmm0

    ; 1. Slow Bowed String Cluster
    xorps   xmm0, xmm0
    movss   [rsp + 8], xmm0         ; st_l
    movss   [rsp + 12], xmm0        ; st_r

    xor     ebx, ebx                ; v = 0
.str_v_loop:
    lea     rcx, [rel s_v_hz]
    movss   xmm0, [rcx + rbx*4]
    mulss   xmm0, [rel s_dt]
    movss   [rsp + 16], xmm0        ; base_f
    xor     ebp, ebp                ; o = 0
.str_o_loop:
    imul    eax, ebx, 3
    add     eax, ebp
    lea     rcx, [rel s_v_ph]
    movss   xmm0, [rcx + rax*4]
    lea     rdx, [rel detune_tbl]
    movss   xmm1, [rsp + 16]
    mulss   xmm1, [rdx + rbp*4]
    addss   xmm0, xmm1
    ucomiss xmm0, [rel sc_1]
    jb      .str_ph_ok
    subss   xmm0, [rel sc_1]
.str_ph_ok:
    movss   [rcx + rax*4], xmm0
    movss   [rsp + 20], xmm0        ; p
    call    s_warm_saw
    movss   [rsp + 24], xmm0        ; s

    lea     rcx, [rel pan_l_tbl]
    movss   xmm4, [rcx + rbp*4]     ; pl
    movss   xmm5, [rel sc_1]
    subss   xmm5, xmm4              ; pr

    test    ebx, ebx
    jnz     .str_upper
    movss   xmm0, [rsp + 20]
    call    s_sin2pi
    lea     rcx, [rel pan_l_tbl]
    movss   xmm4, [rcx + rbp*4]
    movss   xmm5, [rel sc_1]
    subss   xmm5, xmm4
    movss   xmm1, [rel sc_0p60]
    mulss   xmm1, xmm0
    movss   xmm2, [rel sc_0p40]
    mulss   xmm2, [rsp + 24]
    addss   xmm1, xmm2              ; sub
    mulss   xmm1, [rel sc_0p095]
    movaps  xmm2, xmm1
    mulss   xmm2, xmm4
    addss   xmm2, [rsp + 8]
    movss   [rsp + 8], xmm2
    mulss   xmm1, xmm5
    addss   xmm1, [rsp + 12]
    movss   [rsp + 12], xmm1
    jmp     .str_o_next

.str_upper:
    movss   xmm1, [rsp]             ; w
    mulss   xmm1, [rel sc_0p020]
    movss   xmm0, [rsp + 24]
    addss   xmm0, xmm1              ; bow
    mulss   xmm0, [rel sc_0p078]
    movaps  xmm1, xmm0
    mulss   xmm1, xmm5              ; * pr
    addss   xmm1, [rsp + 8]
    movss   [rsp + 8], xmm1
    mulss   xmm0, xmm4              ; * pl
    addss   xmm0, [rsp + 12]
    movss   [rsp + 12], xmm0

.str_o_next:
    inc     ebp
    cmp     ebp, 3
    jl      .str_o_loop
    inc     ebx
    cmp     ebx, 4
    jl      .str_v_loop

    movss   xmm0, [rsp + 8]
    mulss   xmm0, [rel s_c_str_amp]
    subss   xmm0, [rel s_str_lp_l]
    movss   xmm1, [rel s_c_str_fc]
    mulss   xmm1, xmm0
    addss   xmm1, [rel s_str_lp_l]
    movss   [rel s_str_lp_l], xmm1
    mulss   xmm1, [rel sc_1p30]
    movss   [rsp + 8], xmm1         ; mus_l

    movss   xmm0, [rsp + 12]
    mulss   xmm0, [rel s_c_str_amp]
    subss   xmm0, [rel s_str_lp_r]
    movss   xmm1, [rel s_c_str_fc]
    mulss   xmm1, xmm0
    addss   xmm1, [rel s_str_lp_r]
    movss   [rel s_str_lp_r], xmm1
    mulss   xmm1, [rel sc_1p30]
    movss   [rsp + 12], xmm1        ; mus_r

    ; 2. Glass Harmonica
    movss   xmm0, [rel s_c_glass_amp]
    ucomiss xmm0, [rel sc_1e4]
    jbe     .glass_done
    xorps   xmm0, xmm0
    movss   [rsp + 16], xmm0        ; gs
    xor     ebx, ebx
.glass_loop:
    movss   xmm0, [rel s_c_glass_hz]
    lea     rcx, [rel glass_ratio]
    mulss   xmm0, [rcx + rbx*4]
    mulss   xmm0, [rel s_dt]
    lea     rcx, [rel s_glass_ph]
    addss   xmm0, [rcx + rbx*4]
    ucomiss xmm0, [rel sc_1]
    jb      .glass_ph_ok
    subss   xmm0, [rel sc_1]
.glass_ph_ok:
    movss   [rcx + rbx*4], xmm0
    call    s_sin2pi
    lea     rcx, [rel glass_gain]
    mulss   xmm0, [rcx + rbx*4]
    addss   xmm0, [rsp + 16]
    movss   [rsp + 16], xmm0
    inc     ebx
    cmp     ebx, 4
    jl      .glass_loop

    movss   xmm0, [rsp + 16]
    mulss   xmm0, [rel s_c_glass_amp]
    movss   xmm1, [rel sc_0p35]
    mulss   xmm1, [rel s_c_glass_pan]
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
.glass_done:

    ; 3. Shimmering Additive Aurora Pad
    movss   xmm0, [rel s_c_pad_amp]
    ucomiss xmm0, [rel sc_1e4]
    jbe     .pad_done
    xorps   xmm0, xmm0
    movss   [rsp + 16], xmm0        ; pl_acc
    movss   [rsp + 20], xmm0        ; pr_acc
    xor     ebx, ebx
.pad_loop:
    lea     eax, [ebx + 1]
    xorps   xmm1, xmm1
    cvtsi2ss xmm1, eax
    movss   xmm0, [rel s_c_pad_f0]
    mulss   xmm0, xmm1
    mulss   xmm0, [rel s_dt]
    lea     rcx, [rel s_pad_ph]
    addss   xmm0, [rcx + rbx*4]
    ucomiss xmm0, [rel sc_1]
    jb      .pad_ph_ok
    subss   xmm0, [rel sc_1]
.pad_ph_ok:
    movss   [rcx + rbx*4], xmm0
    call    s_sin2pi
    lea     rcx, [rel s_c_pad_w]
    mulss   xmm0, [rcx + rbx*4]     ; sig
    test    ebx, 1
    jnz     .pad_odd
    movaps  xmm1, xmm0
    mulss   xmm1, [rel sc_0p65]
    addss   xmm1, [rsp + 16]
    movss   [rsp + 16], xmm1
    mulss   xmm0, [rel sc_0p35]
    addss   xmm0, [rsp + 20]
    movss   [rsp + 20], xmm0
    jmp     .pad_next
.pad_odd:
    movaps  xmm1, xmm0
    mulss   xmm1, [rel sc_0p35]
    addss   xmm1, [rsp + 16]
    movss   [rsp + 16], xmm1
    mulss   xmm0, [rel sc_0p65]
    addss   xmm0, [rsp + 20]
    movss   [rsp + 20], xmm0
.pad_next:
    inc     ebx
    cmp     ebx, 8
    jl      .pad_loop

    movss   xmm0, [rsp + 16]
    mulss   xmm0, [rel s_c_pad_amp]
    addss   xmm0, [rsp + 8]
    movss   [rsp + 8], xmm0
    movss   xmm0, [rsp + 20]
    mulss   xmm0, [rel s_c_pad_amp]
    addss   xmm0, [rsp + 12]
    movss   [rsp + 12], xmm0
.pad_done:

    ; 4. Procedural Glacial Foley
    xorps   xmm0, xmm0
    movss   [rsp + 16], xmm0        ; sfx_l
    movss   [rsp + 20], xmm0        ; sfx_r
    test    r14d, r14d
    jz      .sfx_done

    ; (a) Hero Minnaert bubble water drops
    movss   xmm0, [rel s_c_drop_amp]
    ucomiss xmm0, [rel sc_1e4]
    jbe     .hero_drop_done
    movss   xmm0, [rel s_c_drop_hz]
    mulss   xmm0, [rel s_dt]
    addss   xmm0, [rel s_drop_ph]
    ucomiss xmm0, [rel sc_1]
    jb      .hdrop_ph_ok
    subss   xmm0, [rel sc_1]
.hdrop_ph_ok:
    movss   [rel s_drop_ph], xmm0
    call    s_sin2pi
    movss   xmm1, [rel s_c_drop_amp]
    mulss   xmm1, [rel sc_0p46]
    mulss   xmm0, xmm1              ; ds
    movss   xmm1, [rel sc_0p38]
    mulss   xmm1, [rel s_c_drop_pan]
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
.hero_drop_done:

    ; Secondary cave Minnaert drips
    movss   xmm0, [rel s_c_bg_drop_amp]
    ucomiss xmm0, [rel sc_1e4]
    jbe     .bg_drop_done
    movss   xmm0, [rel s_c_bg_drop_hz]
    mulss   xmm0, [rel s_dt]
    addss   xmm0, [rel s_bg_drop_ph]
    ucomiss xmm0, [rel sc_1]
    jb      .bdrop_ph_ok
    subss   xmm0, [rel sc_1]
.bdrop_ph_ok:
    movss   [rel s_bg_drop_ph], xmm0
    call    s_sin2pi
    movss   xmm1, [rel s_c_bg_drop_amp]
    mulss   xmm1, [rel sc_0p30]
    mulss   xmm0, xmm1              ; bds
    movss   xmm1, [rel sc_0p40]
    mulss   xmm1, [rel s_c_bg_drop_pan]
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
.bg_drop_done:

    ; (b) Glacial ice groans & creaks: 3-mode SVF + sub flexure
    movss   xmm0, [rsp + 4]         ; pink
    mulss   xmm0, [rel sc_0p75]
    movss   xmm1, [rsp]             ; w
    mulss   xmm1, [rel sc_0p35]
    addss   xmm0, xmm1
    mulss   xmm0, [rel s_c_groan_ex] ; g_in

    movss   xmm4, [rel s_c_groan_bend]
    movss   xmm1, [rel sc_0p019]
    mulss   xmm1, xmm4              ; f_m0
    movaps  xmm2, xmm0
    subss   xmm2, [rel s_mod_lp0]
    movss   xmm3, [rel sc_0p045]
    mulss   xmm3, [rel s_mod_bp0]
    subss   xmm2, xmm3
    mulss   xmm2, xmm1
    addss   xmm2, [rel s_mod_lp0]
    movss   [rel s_mod_lp0], xmm2
    mulss   xmm1, xmm2
    addss   xmm1, [rel s_mod_bp0]
    movss   [rel s_mod_bp0], xmm1

    movss   xmm1, [rel sc_0p0445]
    mulss   xmm1, xmm4              ; f_m1
    movaps  xmm2, xmm0
    subss   xmm2, [rel s_mod_lp1]
    movss   xmm3, [rel sc_0p038]
    mulss   xmm3, [rel s_mod_bp1]
    subss   xmm2, xmm3
    mulss   xmm2, xmm1
    addss   xmm2, [rel s_mod_lp1]
    movss   [rel s_mod_lp1], xmm2
    mulss   xmm1, xmm2
    addss   xmm1, [rel s_mod_bp1]
    movss   [rel s_mod_bp1], xmm1

    movss   xmm1, [rel sc_0p106]
    mulss   xmm1, xmm4              ; f_m2
    movaps  xmm2, xmm0
    subss   xmm2, [rel s_mod_lp2]
    movss   xmm3, [rel sc_0p055]
    mulss   xmm3, [rel s_mod_bp2]
    subss   xmm2, xmm3
    mulss   xmm2, xmm1
    addss   xmm2, [rel s_mod_lp2]
    movss   [rel s_mod_lp2], xmm2
    mulss   xmm1, xmm2
    addss   xmm1, [rel s_mod_bp2]
    movss   [rel s_mod_bp2], xmm1

    movss   xmm0, [rel s_mod_lp0]
    mulss   xmm0, [rel sc_0p52]
    movss   xmm1, [rel s_mod_lp1]
    mulss   xmm1, [rel sc_0p34]
    addss   xmm0, xmm1
    movss   xmm1, [rel s_mod_lp2]
    mulss   xmm1, [rel sc_0p20]
    addss   xmm0, xmm1
    mulss   xmm0, [rel sc_0p55]
    movss   [rsp + 24], xmm0        ; groan_sig

    movss   xmm0, [rel s_c_groan_sub]
    ucomiss xmm0, [rel sc_1e4]
    jbe     .groan_sub_done
    movss   xmm0, [rel s_c_groan_sub_hz]
    mulss   xmm0, [rel s_dt]
    addss   xmm0, [rel s_ice_sub_ph]
    ucomiss xmm0, [rel sc_1]
    jb      .gsub_ph_ok
    subss   xmm0, [rel sc_1]
.gsub_ph_ok:
    movss   [rel s_ice_sub_ph], xmm0
    call    s_sin2pi
    mulss   xmm0, [rel sc_0p42]
    movss   xmm1, [rel s_brown]
    mulss   xmm1, [rel sc_0p28]
    addss   xmm0, xmm1
    mulss   xmm0, [rel s_c_groan_sub]
    addss   xmm0, [rsp + 24]
    movss   [rsp + 24], xmm0
.groan_sub_done:
    movss   xmm0, [rsp + 24]
    movss   xmm1, [rel sc_0p35]
    mulss   xmm1, [rel s_c_groan_pan]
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

    ; (c) Moulin torrent: bandpass + feedback comb
    movss   xmm0, [rel s_brown]
    mulss   xmm0, [rel sc_1p35]
    movss   xmm1, [rsp + 4]         ; pink
    mulss   xmm1, [rel sc_0p95]
    addss   xmm0, xmm1              ; t_src
    subss   xmm0, [rel s_tor_lp]
    movss   xmm1, [rel s_c_tor_fc]
    mulss   xmm0, xmm1
    addss   xmm0, [rel s_tor_lp]
    movss   [rel s_tor_lp], xmm0
    movaps  xmm2, xmm0
    subss   xmm2, [rel s_tor_bp]
    mulss   xmm2, xmm1
    addss   xmm2, [rel s_tor_bp]
    movss   [rel s_tor_bp], xmm2
    subss   xmm0, xmm2              ; bp_out

    mov     eax, [rel s_comb_i]
    lea     rcx, [rel s_comb_buf]
    movss   xmm1, [rcx + rax*4]     ; c_del
    movaps  xmm2, xmm1
    mulss   xmm2, [rel s_c_tor_fb]
    addss   xmm2, xmm0              ; c_new
    movss   [rcx + rax*4], xmm2
    inc     eax
    cmp     eax, COMB_N
    jl      .comb_ok
    xor     eax, eax
.comb_ok:
    mov     [rel s_comb_i], eax
    mulss   xmm0, [rel sc_0p65]
    mulss   xmm1, [rel sc_0p45]
    addss   xmm0, xmm1
    mulss   xmm0, [rel s_c_tor_amp] ; tor_sig
    movss   xmm1, [rel sc_0p30]
    mulss   xmm1, [rel s_c_tor_pan]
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

    ; (d) Arctic wind: dual drifting formant bandpasses
    movss   xmm0, [rsp + 4]         ; pink
    movss   xmm1, [rel s_c_wind_f1]
    movaps  xmm2, xmm0
    subss   xmm2, [rel s_wind_lp1]
    mulss   xmm2, xmm1
    addss   xmm2, [rel s_wind_lp1]
    movss   [rel s_wind_lp1], xmm2
    movaps  xmm3, xmm2
    subss   xmm3, [rel s_wind_bp1]
    mulss   xmm3, xmm1
    addss   xmm3, [rel s_wind_bp1]
    movss   [rel s_wind_bp1], xmm3
    subss   xmm2, xmm3
    mulss   xmm2, [rel sc_1p35]

    movss   xmm1, [rel s_c_wind_f2]
    subss   xmm0, [rel s_wind_lp2]
    mulss   xmm0, xmm1
    addss   xmm0, [rel s_wind_lp2]
    movss   [rel s_wind_lp2], xmm0
    movaps  xmm3, xmm0
    subss   xmm3, [rel s_wind_bp2]
    mulss   xmm3, xmm1
    addss   xmm3, [rel s_wind_bp2]
    movss   [rel s_wind_bp2], xmm3
    subss   xmm0, xmm3
    mulss   xmm0, [rel sc_0p90]
    addss   xmm2, xmm0
    mulss   xmm2, [rel s_c_wind_amp] ; wsig

    movss   xmm1, [rel sc_0p35]
    mulss   xmm1, [rel s_c_wind_pan]
    movss   xmm0, [rel sc_0p5]
    subss   xmm0, xmm1
    mulss   xmm0, xmm2
    addss   xmm0, [rsp + 16]
    movss   [rsp + 16], xmm0
    movss   xmm0, [rel sc_0p5]
    addss   xmm0, xmm1
    mulss   xmm0, xmm2
    addss   xmm0, [rsp + 20]
    movss   [rsp + 20], xmm0

    ; (e) High crystalline shimmer + frame-accurate onset transient
    movss   xmm0, [rsp]             ; w
    movaps  xmm1, xmm0
    subss   xmm1, [rel s_shim_lp]
    mulss   xmm1, [rel sc_0p32]
    addss   xmm1, [rel s_shim_lp]
    movss   [rel s_shim_lp], xmm1
    subss   xmm0, xmm1
    mulss   xmm0, [rel s_c_shim_amp] ; shim
    movaps  xmm1, xmm0
    mulss   xmm1, [rel sc_0p48]
    addss   xmm1, [rsp + 16]
    movss   [rsp + 16], xmm1
    mulss   xmm0, [rel sc_0p52]
    addss   xmm0, [rsp + 20]
    movss   [rsp + 20], xmm0

    movss   xmm0, [rel s_c_onset_amp]
    ucomiss xmm0, [rel sc_1e4]
    jbe     .sfx_done
    movss   xmm1, [rsp + 4]         ; pink
    mulss   xmm1, [rel sc_1p10]
    movss   xmm2, [rsp]             ; w
    mulss   xmm2, [rel sc_0p40]
    addss   xmm1, xmm2
    mulss   xmm1, xmm0              ; atk
    movss   xmm2, [rel sc_0p35]
    mulss   xmm2, [rel s_c_onset_pan]
    movss   xmm0, [rel sc_0p5]
    subss   xmm0, xmm2
    mulss   xmm0, xmm1
    addss   xmm0, [rsp + 16]
    movss   [rsp + 16], xmm0
    movss   xmm0, [rel sc_0p5]
    addss   xmm0, xmm2
    mulss   xmm0, xmm1
    addss   xmm0, [rsp + 20]
    movss   [rsp + 20], xmm0

.sfx_done:
    ; 5. 4-Line Householder FDN Stereo Reverb
    movss   xmm0, [rsp + 8]
    addss   xmm0, [rsp + 16]        ; in_l
    movss   [rsp + 8], xmm0
    movss   xmm1, [rsp + 12]
    addss   xmm1, [rsp + 20]        ; in_r
    movss   [rsp + 12], xmm1

    mov     eax, [rel s_i0]
    lea     rcx, [rel s_rb0]
    movss   xmm2, [rcx + rax*4]     ; t0
    mov     eax, [rel s_i1]
    lea     rcx, [rel s_rb1]
    movss   xmm3, [rcx + rax*4]     ; t1
    mov     eax, [rel s_i2]
    lea     rcx, [rel s_rb2]
    movss   xmm4, [rcx + rax*4]     ; t2
    mov     eax, [rel s_i3]
    lea     rcx, [rel s_rb3]
    movss   xmm5, [rcx + rax*4]     ; t3

    movss   xmm6, [rel sc_0p32]

    movaps  xmm7, xmm2
    subss   xmm7, [rel s_rd0]
    mulss   xmm7, xmm6
    addss   xmm7, [rel s_rd0]
    movss   [rel s_rd0], xmm7

    movaps  xmm0, xmm3
    subss   xmm0, [rel s_rd1]
    mulss   xmm0, xmm6
    addss   xmm0, [rel s_rd1]
    movss   [rel s_rd1], xmm0

    movaps  xmm1, xmm4
    subss   xmm1, [rel s_rd2]
    mulss   xmm1, xmm6
    addss   xmm1, [rel s_rd2]
    movss   [rel s_rd2], xmm1

    movaps  xmm6, xmm5
    subss   xmm6, [rel s_rd3]
    mulss   xmm6, [rel sc_0p32]
    addss   xmm6, [rel s_rd3]
    movss   [rel s_rd3], xmm6

    ; hsum = ((rd0 + rd1) + (rd2 + rd3)) * 0.5f
    addss   xmm7, xmm0
    addss   xmm1, xmm6
    addss   xmm7, xmm1
    mulss   xmm7, [rel sc_0p5]      ; hsum

    movss   xmm6, [rel s_c_rev_fb]

    mov     eax, [rel s_i0]
    lea     rcx, [rel s_rb0]
    movss   xmm0, [rsp + 8]
    mulss   xmm0, [rel sc_0p28]
    movaps  xmm1, xmm7
    subss   xmm1, [rel s_rd0]
    mulss   xmm1, xmm6
    addss   xmm0, xmm1
    movss   [rcx + rax*4], xmm0
    inc     eax
    cmp     eax, FDN_D0
    jl      .i0_ok
    xor     eax, eax
.i0_ok:
    mov     [rel s_i0], eax

    mov     eax, [rel s_i1]
    lea     rcx, [rel s_rb1]
    movss   xmm0, [rsp + 12]
    mulss   xmm0, [rel sc_0p28]
    movaps  xmm1, xmm7
    subss   xmm1, [rel s_rd1]
    mulss   xmm1, xmm6
    addss   xmm0, xmm1
    movss   [rcx + rax*4], xmm0
    inc     eax
    cmp     eax, FDN_D1
    jl      .i1_ok
    xor     eax, eax
.i1_ok:
    mov     [rel s_i1], eax

    mov     eax, [rel s_i2]
    lea     rcx, [rel s_rb2]
    movss   xmm0, [rsp + 8]
    mulss   xmm0, [rel sc_0p22]
    movaps  xmm1, xmm7
    subss   xmm1, [rel s_rd2]
    mulss   xmm1, xmm6
    addss   xmm0, xmm1
    movss   [rcx + rax*4], xmm0
    inc     eax
    cmp     eax, FDN_D2
    jl      .i2_ok
    xor     eax, eax
.i2_ok:
    mov     [rel s_i2], eax

    mov     eax, [rel s_i3]
    lea     rcx, [rel s_rb3]
    movss   xmm0, [rsp + 12]
    mulss   xmm0, [rel sc_0p22]
    movaps  xmm1, xmm7
    subss   xmm1, [rel s_rd3]
    mulss   xmm1, xmm6
    addss   xmm0, xmm1
    movss   [rcx + rax*4], xmm0
    inc     eax
    cmp     eax, FDN_D3
    jl      .i3_ok
    xor     eax, eax
.i3_ok:
    mov     [rel s_i3], eax

    ; mix_l = in_l * 0.80f + (t0 + t2) * c_rev_wet
    addss   xmm2, xmm4
    mulss   xmm2, [rel s_c_rev_wet]
    movss   xmm0, [rsp + 8]
    mulss   xmm0, [rel sc_0p80]
    addss   xmm0, xmm2              ; mix_l

    addss   xmm3, xmm5
    mulss   xmm3, [rel s_c_rev_wet]
    movss   xmm1, [rsp + 12]
    mulss   xmm1, [rel sc_0p80]
    addss   xmm1, xmm3              ; mix_r

    ; 6. DC blocker, master fade, soft limiter & 120 ms silent tail
    movaps  xmm2, xmm0
    subss   xmm2, [rel s_dc_xl]
    movss   xmm3, [rel sc_0p9993]
    mulss   xmm3, [rel s_dc_yl]
    addss   xmm2, xmm3              ; yl
    movss   [rel s_dc_xl], xmm0
    movss   [rel s_dc_yl], xmm2
    movss   [rsp + 8], xmm2

    movaps  xmm2, xmm1
    subss   xmm2, [rel s_dc_xr]
    movss   xmm3, [rel sc_0p9993]
    mulss   xmm3, [rel s_dc_yr]
    addss   xmm2, xmm3              ; yr
    movss   [rel s_dc_xr], xmm1
    movss   [rel s_dc_yr], xmm2
    movss   [rsp + 12], xmm2

    xorps   xmm2, xmm2
    cvtsi2ss xmm2, r15d
    divss   xmm2, [rel sc_48000]
    movss   [rsp + 16], xmm2        ; tf

    xorps   xmm0, xmm0
    movss   xmm1, [rel sc_0p40]
    call    s_smoothf
    movss   [rsp + 20], xmm0
    movss   xmm0, [rel sc_68p2]
    movss   xmm1, [rel sc_69p85]
    movss   xmm2, [rsp + 16]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp + 20]
    mulss   xmm0, xmm1              ; env

    cmp     r15d, AUDIO_TOTAL_FRAMES - 5760
    jb      .tail_ok
    movss   [rsp + 20], xmm0
    mov     eax, AUDIO_TOTAL_FRAMES - 4800
    sub     eax, r15d
    xorps   xmm0, xmm0
    cvtsi2ss xmm0, eax
    mulss   xmm0, [rel s_inv960]
    xorps   xmm1, xmm1
    movss   xmm2, [rel sc_1]
    call    s_clampf
    mulss   xmm0, [rsp + 20]
.tail_ok:
    movss   [rsp + 20], xmm0        ; final env

    movss   xmm0, [rsp + 8]
    mulss   xmm0, [rel sc_1p45]
    call    s_soft_tanh
    mulss   xmm0, [rel sc_0p875]
    mulss   xmm0, [rsp + 20]
    movss   [r12 + r15*8 + 0], xmm0

    movss   xmm0, [rsp + 12]
    mulss   xmm0, [rel sc_1p45]
    call    s_soft_tanh
    mulss   xmm0, [rel sc_0p875]
    mulss   xmm0, [rsp + 20]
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

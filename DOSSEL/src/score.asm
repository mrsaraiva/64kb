; Pure x86-64 NASM 48 kHz Stereo Procedural Score & Atlantic Rainforest Foley Synthesizer
; Zero C, zero libm, zero x87 — exact IEEE-754 float32 SSE2 mirror of web/synth.c
; Includes src/events.inc directly so picture and sound share one clock.

%define AUDIO_SAMPLE_RATE   48000
%define AUDIO_DURATION_SEC  68
%define AUDIO_TOTAL_FRAMES  (AUDIO_SAMPLE_RATE * AUDIO_DURATION_SEC)

%define FDN_D0  1511
%define FDN_D1  2039
%define FDN_D2  2677
%define FDN_D3  3557
%define NUM_EVENTS 16

section .bss
    alignb 16
    s_rb0:          resd FDN_D0
    s_rb1:          resd FDN_D1
    s_rb2:          resd FDN_D2
    s_rb3:          resd FDN_D3

    s_state_begin:
    s_v_ph:         resd 12         ; 4 voices x 3 oscillators
    s_mar_ph1:      resd 3
    s_mar_ph2:      resd 3
    s_mar_ph3:      resd 3
    s_mar_f0:       resd 3
    s_mar_e1:       resd 3
    s_mar_e2:       resd 3
    s_mar_e3:       resd 3
    s_mar_hit:      resd 3
    s_mar_pan:      resd 3
    s_prev_gstep:   resd 1
    s_str_lp_l:     resd 1
    s_str_lp_r:     resd 1
    s_mal_lp:       resd 1
    s_rng:          resd 1
    s_pink0:        resd 1
    s_pink1:        resd 1
    s_pink2:        resd 1
    s_drip_ph:      resd 1
    s_thud_ph:      resd 1
    s_micro_ph:     resd 1
    s_sabia_phc:    resd 1
    s_sabia_ph2:    resd 1
    s_pressure:     resd 1
    s_pitch:        resd 1
    s_air_fast:     resd 1
    s_air_slow:     resd 1
    s_air_lp:       resd 1
    s_bird_echo:    resd 2048
    s_cic_lp1:      resd 1
    s_cic_bp1:      resd 1
    s_cic_lp2:      resd 1
    s_cic_bp2:      resd 1
    s_brz_lp1:      resd 1
    s_brz_bp1:      resd 1
    s_brz_lp2:      resd 1
    s_brz_bp2:      resd 1
    s_leaf_lp:      resd 1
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

    ; 400 Hz control-rate state
    s_ctrl_rem:     resd 1
    s_v_hz:         resd 4
    s_c_str_amp:    resd 1
    s_c_str_fc:     resd 1
    s_c_high_amp:   resd 1
    s_c_mar_gain:   resd 1
    s_c_drip_bub:   resd 1
    s_c_drip_hz:    resd 1
    s_c_drip_slap:  resd 1
    s_c_drip_thud:  resd 1
    s_c_drip_pan:   resd 1
    s_c_micro_amp:  resd 1
    s_c_micro_hz:   resd 1
    s_c_micro_pan:  resd 1
    s_c_sabia_amp:  resd 1
    s_c_sabia_hz:   resd 1
    s_c_sabia_air:  resd 1
    s_c_sabia_pan:  resd 1
    s_c_cic_amp:    resd 1
    s_c_cic_pan:    resd 1
    s_c_brz_amp:    resd 1
    s_c_brz_f1:     resd 1
    s_c_brz_f2:     resd 1
    s_c_brz_pan:    resd 1
    s_c_rustle_amp: resd 1
    s_c_rustle_pan: resd 1

    ; Temporaries
    s_dt:           resd 1
    s_inv960:       resd 1
    s_t:            resd 1
    s_bar_t:        resd 1
    s_glide:        resd 1
    s_vib:          resd 1
    s_dr_bub:       resd 1
    s_dr_hz:        resd 1
    s_dr_slap:      resd 1
    s_dr_thud:      resd 1
    s_dr_pan:       resd 1
    s_sb_amp:       resd 1
    s_sb_hz:        resd 1
    s_sb_air:       resd 1
    s_sb_pan:       resd 1
    s_ci_amp:       resd 1
    s_ci_pan:       resd 1
    s_rs_amp:       resd 1
    s_rs_pan:       resd 1
    s_ev_x:         resd 1
    s_ev_amp:       resd 1
    s_ev_pan:       resd 1
    s_ev_atk:       resd 1
    s_d_age:        resd 1
    s_under_wet:    resd 1
    s_w:            resd 1
    s_pink:         resd 1
    s_mal_noise:    resd 1
    s_mus_l:        resd 1
    s_mus_r:        resd 1
    s_sfx_l:        resd 1
    s_sfx_r:        resd 1
    s_state_end:

section .rodata
    align 4
    events_table:
%include "events.inc"

    str_hz_tbl:
        dd  73.4162, 146.8324, 220.0000, 293.6648
        dd  73.4162, 146.8324, 220.0000, 329.6276
        dd 123.4710, 184.9972, 246.9417, 369.9944
        dd 110.0000, 164.8138, 277.1826, 415.3047
        dd  73.4162, 146.8324, 277.1826, 369.9944
        dd  82.4069, 164.8138, 246.9417, 415.3047
        dd  92.4986, 184.9972, 277.1826, 440.0000
        dd  73.4162, 164.8138, 246.9417, 415.3047
        dd 110.0000, 220.0000, 329.6276, 493.8833
        dd  73.4162, 184.9972, 293.6648, 554.3653
        dd  82.4069, 207.6523, 329.6276, 587.3295
        dd  73.4162, 220.0000, 369.9944, 659.2551
        dd  92.4986, 220.0000, 329.6276, 554.3653
        dd  73.4162, 146.8324, 293.6648, 587.3295
        dd  82.4069, 164.8138, 329.6276, 493.8833
        dd 110.0000, 164.8138, 277.1826, 440.0000
        dd  73.4162, 146.8324, 220.0000, 369.9944

    mar_scale_tbl:
        dd 293.6648, 329.6276, 369.9944, 415.3047
        dd 440.0000, 493.8833, 554.3653, 659.2551

    mar_deg_tbl:
        dd 0, 2, 4, 3,  5, 4, 6, 2,  4, 3, 5, 7,  6, 4, 2, 1

    mar_vel_tbl:
        dd 0.75, 0.00, 0.00, 0.00, 0.00, 0.00, 0.55, 0.00, 0.00, 0.00, 0.65, 0.00, 0.00, 0.00, 0.00, 0.00
        dd 0.92, 0.00, 0.00, 0.78, 0.00, 0.00, 0.85, 0.00, 0.88, 0.00, 0.00, 0.76, 0.00, 0.00, 0.80, 0.00
        dd 1.00, 0.52, 0.64, 0.88, 0.56, 0.66, 0.92, 0.50, 0.96, 0.54, 0.68, 0.86, 0.60, 0.52, 0.84, 0.58
        dd 0.90, 0.00, 0.00, 0.00, 0.00, 0.00, 0.74, 0.00, 0.00, 0.00, 0.00, 0.00, 0.78, 0.00, 0.00, 0.00

    ; Start and length in ms, entry/apex/exit Hz, percent pressure (web/synth.c).
    sabia_notes:
        dw 0, 187, 1760, 2110, 1840, 118
        dw 229, 81, 2160, 2430, 2720, 71
        dw 332, 253, 2540, 2280, 1590, 95
        dw 812, 137, 1510, 1870, 1810, 84
        dw 981, 219, 2010, 2450, 2120, 100
        dw 1414, 95, 2640, 2420, 1980, 67
        dw 1535, 115, 1820, 1940, 2310, 81
        dw 1702, 213, 2280, 2020, 1440, 88

    sc_1p004:       dd 1.004
    sc_0p001:       dd 0.001

    detune_tbl:     dd 0.9968, 1.0000, 1.0032
    pan_l_tbl:      dd 0.68, 0.50, 0.32

    init_mar_f0:    dd 293.6648, 369.9944, 146.8324
    init_mar_pan:   dd -0.25, 0.25, 0.0

    sc_48000:       dd 48000.0
    sc_960:         dd 960.0
    sc_1:           dd 1.0
    sc_n1:          dd -1.0
    sc_2:           dd 2.0
    sc_3:           dd 3.0
    sc_n3:          dd -3.0
    sc_4:           dd 4.0
    sc_6:           dd 6.0
    sc_9:           dd 9.0
    sc_10:          dd 10.0
    sc_15:          dd 15.0
    sc_16:          dd 16.0
    sc_18:          dd 18.0
    sc_19:          dd 19.0
    sc_20:          dd 20.0
    sc_22:          dd 22.0
    sc_24:          dd 24.0
    sc_26:          dd 26.0
    sc_27:          dd 27.0
    sc_30:          dd 30.0
    sc_36:          dd 36.0
    sc_38:          dd 38.0
    sc_42:          dd 42.0
    sc_45:          dd 45.0
    sc_46:          dd 46.0
    sc_49:          dd 49.0
    sc_54:          dd 54.0
    sc_58:          dd 58.0
    sc_64:          dd 64.0
    sc_65:          dd 65.0
    sc_66:          dd 66.0
    sc_72:          dd 72.0
    sc_78:          dd 78.0
    sc_80:          dd 80.0
    sc_85:          dd 85.0
    sc_130:         dd 130.0
    sc_135:         dd 135.0
    sc_148:         dd 148.0
    sc_164:         dd 164.0
    sc_260:         dd 260.0
    sc_310:         dd 310.0
    sc_320:         dd 320.0
    sc_420:         dd 420.0
    sc_520:         dd 520.0
    sc_720:         dd 720.0
    sc_800:         dd 800.0
    sc_880:         dd 880.0
    sc_950:         dd 950.0
    sc_1050:        dd 1050.0
    sc_1250:        dd 1250.0
    sc_1300:        dd 1300.0
    sc_2400:        dd 2400.0

    sc_0p5:         dd 0.5
    sc_n0p5:        dd -0.5
    sc_0p25:        dd 0.25
    sc_n0p25:       dd -0.25
    sc_0p0625:      dd 0.0625
    sc_5p96e8:      dd 5.9604645e-8
    sc_4p65e10:     dd 4.65661287e-10
    sc_1e4:         dd 1.0e-4
    sc_1e5:         dd 1.0e-5
    sc_0p0012:      dd 0.0012
    sc_0p0015:      dd 0.0015
    sc_0p002:       dd 0.002
    sc_0p0026:      dd 0.0026
    sc_0p008:       dd 0.008
    sc_0p01:        dd 0.01
    sc_0p014:       dd 0.014
    sc_0p015:       dd 0.015
    sc_0p018:       dd 0.018
    sc_0p03:        dd 0.030
    sc_0p04:        dd 0.04
    sc_0p045:       dd 0.045
    sc_0p05:        dd 0.05
    sc_0p06:        dd 0.06
    sc_0p062:       dd 0.062
    sc_0p068:       dd 0.068
    sc_0p076:       dd 0.076
    sc_0p08:        dd 0.08
    sc_0p082:       dd 0.082
    sc_0p095:       dd 0.095
    sc_0p10:        dd 0.10
    sc_0p11:        dd 0.11
    sc_0p1111111:   dd 0.1111111
    sc_0p12:        dd 0.12
    sc_0p13:        dd 0.13
    sc_0p14:        dd 0.14
    sc_n0p14:       dd -0.14
    sc_0p16:        dd 0.16
    sc_0p18:        dd 0.18
    sc_0p185:       dd 0.185
    sc_0p21:        dd 0.21
    sc_0p22:        dd 0.22
    sc_n0p22:       dd -0.22
    sc_0p23:        dd 0.23
    sc_0p24:        dd 0.24
    sc_0p28:        dd 0.28
    sc_0p29:        dd 0.29
    sc_0p3:         dd 0.3
    sc_0p30:        dd 0.30
    sc_0p32:        dd 0.32
    sc_0p34:        dd 0.34
    sc_n0p34:       dd -0.34
    sc_0p35:        dd 0.35
    sc_0p36:        dd 0.36
    sc_0p38:        dd 0.38
    sc_0p4:         dd 0.4
    sc_0p42:        dd 0.42
    sc_0p45:        dd 0.45
    sc_n0p45:       dd -0.45
    sc_0p48:        dd 0.48
    sc_0p52:        dd 0.52
    sc_0p55:        dd 0.55
    sc_0p58:        dd 0.58
    sc_0p6:         dd 0.6
    sc_0p62:        dd 0.62
    sc_0p65:        dd 0.65
    sc_0p68:        dd 0.68
    sc_0p72:        dd 0.72
    sc_0p75:        dd 0.75
    sc_0p80:        dd 0.80
    sc_0p82:        dd 0.82
    sc_0p85:        dd 0.85
    sc_0p865:       dd 0.865
    sc_0p88:        dd 0.88
    sc_0p9:         dd 0.9
    sc_0p918:       dd 0.918
    sc_0p95:        dd 0.95
    sc_0p994500:    dd 0.994500
    sc_0p998850:    dd 0.998850
    sc_0p9993:      dd 0.9993
    sc_0p999780:    dd 0.999780
    sc_0p999964:    dd 0.999964
    sc_1p05:        dd 1.05
    sc_1p15:        dd 1.15
    sc_1p2:         dd 1.2
    sc_1p24:        dd 1.24
    sc_1p35:        dd 1.35
    sc_1p45:        dd 1.45
    sc_1p5:         dd 1.5
    sc_1p65:        dd 1.65
    sc_1p8:         dd 1.8
    sc_1p82:        dd 1.82
    sc_2p04:        dd 2.04
    sc_3p2:         dd 3.2
    sc_3p30:        dd 3.30
    sc_3p4:         dd 3.4
    sc_3p5:         dd 3.5
    sc_3p98:        dd 3.98
    sc_5p1:         dd 5.1
    sc_5p5:         dd 5.5
    sc_9p20:        dd 9.20
    sc_12p0:        dd 12.0
    sc_14p0:        dd 14.0
    sc_62p5:        dd 62.5
    sc_63p8:        dd 63.8
    sc_66p5:        dd 66.5
    sc_66p8:        dd 66.8
    sc_67p2:        dd 67.2
    sc_67p5:        dd 67.5
    sc_67p85:       dd 67.85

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
    mulss   xmm1, xmm0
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
    jb      .pos
    movss   xmm0, [rel sc_1]
    ret
.pos:
    ucomiss xmm0, [rel sc_80]
    jbe     .calc
    xorps   xmm0, xmm0
    ret
.calc:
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
    jbe     .le_half
    subss   xmm0, [rel sc_1]
.le_half:
    ucomiss xmm0, [rel sc_0p25]
    jbe     .chk_neg_q
    movss   xmm1, [rel sc_0p5]
    subss   xmm1, xmm0
    movaps  xmm0, xmm1
    jmp     .poly
.chk_neg_q:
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
    ucomiss xmm1, xmm0              ; -3.0 >= x
    jb      .calc
    movss   xmm0, [rel sc_n1]
    ret
.calc:
    movaps  xmm1, xmm0
    mulss   xmm1, xmm0              ; x2
    movaps  xmm2, xmm1
    addss   xmm2, [rel sc_27]       ; 27 + x2
    mulss   xmm0, xmm2              ; x * (27 + x2)
    mulss   xmm1, [rel sc_9]
    addss   xmm1, [rel sc_27]       ; 27 + 9*x2
    divss   xmm0, xmm1
    ret

; float s_warm_saw(float ph=xmm0) -> xmm0
s_warm_saw:
    mulss   xmm0, [rel sc_2]
    subss   xmm0, [rel sc_1]        ; s
    movaps  xmm1, xmm0
    mulss   xmm1, xmm0
    mulss   xmm1, xmm0              ; s^3
    mulss   xmm1, [rel sc_0p24]
    subss   xmm0, xmm1
    ret

; void render_audio_buffer(float *out_pcm = rdi, int total_frames = esi, int include_sfx = edx)
render_audio_buffer:
    push    rbp
    push    rbx
    push    r12
    push    r13
    push    r14
    push    r15
    sub     rsp, 40                 ; 8 + 48 + 40 = 96 (16-byte aligned)

    mov     r12, rdi                ; out_pcm
    mov     r13d, esi               ; total_frames
    mov     r14d, edx               ; include_sfx

    ; Zero reverb buffers and synth state
    lea     rdi, [rel s_rb0]
    lea     rcx, [rel s_state_end]
    sub     rcx, rdi
    shr     rcx, 2
    xor     eax, eax
    rep     stosd

    ; Non-zero initial state matching web/synth.c
    mov     eax, [rel init_mar_f0 + 0]
    mov     [rel s_mar_f0 + 0], eax
    mov     eax, [rel init_mar_f0 + 4]
    mov     [rel s_mar_f0 + 4], eax
    mov     eax, [rel init_mar_f0 + 8]
    mov     [rel s_mar_f0 + 8], eax

    mov     eax, [rel init_mar_pan + 0]
    mov     [rel s_mar_pan + 0], eax
    mov     eax, [rel init_mar_pan + 4]
    mov     [rel s_mar_pan + 4], eax
    mov     eax, [rel init_mar_pan + 8]
    mov     [rel s_mar_pan + 8], eax

    mov     dword [rel s_prev_gstep], -1
    mov     dword [rel s_rng], 0x444F5353

    mov     eax, [rel str_hz_tbl + 0]
    mov     [rel s_v_hz + 0], eax
    mov     eax, [rel str_hz_tbl + 4]
    mov     [rel s_v_hz + 4], eax
    mov     eax, [rel str_hz_tbl + 8]
    mov     [rel s_v_hz + 8], eax
    mov     eax, [rel str_hz_tbl + 12]
    mov     [rel s_v_hz + 12], eax

    mov     eax, [rel sc_0p05]
    mov     [rel s_c_str_fc], eax
    mov     eax, [rel sc_800]
    mov     [rel s_c_drip_hz], eax
    mov     eax, [rel sc_1300]
    mov     [rel s_c_micro_hz], eax
    mov     eax, [rel sc_2400]
    mov     [rel s_c_sabia_hz], eax
    mov     eax, [rel sc_0p04]
    mov     [rel s_c_brz_f1], eax
    mov     eax, [rel sc_0p11]
    mov     [rel s_c_brz_f2], eax

    movss   xmm0, [rel sc_1]
    divss   xmm0, [rel sc_48000]
    movss   [rel s_dt], xmm0

    movss   xmm0, [rel sc_1]
    divss   xmm0, [rel sc_960]
    movss   [rel s_inv960], xmm0

    xor     ebx, ebx                ; n = 0

.sample_loop:
    cmp     ebx, r13d
    jge     .done

    ; --- 16th-note grid trigger: gstep = n / 12000 ---
    mov     eax, ebx
    xor     edx, edx
    mov     ecx, 12000
    div     ecx                     ; eax = gstep
    cmp     eax, [rel s_prev_gstep]
    je      .grid_done
    mov     [rel s_prev_gstep], eax

    mov     ecx, eax
    sar     ecx, 4                  ; bar = gstep >> 4
    mov     edx, eax
    and     edx, 15                 ; step = gstep & 15
    cmp     ecx, 16
    jge     .grid_done

    ; act = bar < 4 ? 0 : (bar < 9 ? 1 : (bar < 13 ? 2 : 3))
    xor     ebp, ebp
    cmp     ecx, 4
    jl      .act_ok
    mov     ebp, 1
    cmp     ecx, 9
    jl      .act_ok
    mov     ebp, 2
    cmp     ecx, 13
    jl      .act_ok
    mov     ebp, 3
.act_ok:
    mov     eax, ebp
    shl     eax, 4
    add     eax, edx
    lea     rsi, [rel mar_vel_tbl]
    movss   xmm0, [rsi + rax*4]     ; vel
    test    ecx, ecx
    jnz     .chk_vel
    test    edx, edx
    jnz     .chk_vel
    xorps   xmm0, xmm0              ; bar == 0 && step == 0 -> vel = 0.0
.chk_vel:
    xorps   xmm1, xmm1
    ucomiss xmm0, xmm1
    jbe     .chk_bass_mar

    mov     r8d, edx
    and     r8d, 1                  ; slot = step & 1
    lea     rsi, [rel mar_deg_tbl]
    mov     r9d, [rsi + rdx*4]
    mov     eax, ecx
    and     eax, 3
    add     r9d, eax
    and     r9d, 7                  ; deg = (MAR_DEG[step] + (bar & 3)) & 7

    movss   xmm1, [rel sc_1]        ; oct = 1.0
    cmp     ebp, 2
    jne     .chk_act0_oct
    mov     eax, edx
    and     eax, 3
    cmp     eax, 3
    jne     .chk_act0_oct
    movss   xmm1, [rel sc_2]
.chk_act0_oct:
    test    ebp, ebp
    jnz     .oct_ready
    movss   xmm1, [rel sc_0p5]
.oct_ready:
    lea     rsi, [rel mar_scale_tbl]
    movss   xmm2, [rsi + r9*4]
    mulss   xmm2, xmm1              ; hz = MAR_SCALE[deg] * oct

    lea     rsi, [rel s_mar_f0]
    movss   [rsi + r8*4], xmm2
    lea     rsi, [rel s_mar_e1]
    movss   [rsi + r8*4], xmm0
    movaps  xmm2, xmm0
    mulss   xmm2, [rel sc_0p42]
    lea     rsi, [rel s_mar_e2]
    movss   [rsi + r8*4], xmm2
    movaps  xmm2, xmm0
    mulss   xmm2, [rel sc_0p18]
    lea     rsi, [rel s_mar_e3]
    movss   [rsi + r8*4], xmm2
    lea     rsi, [rel s_mar_hit]
    movss   [rsi + r8*4], xmm0

    xorps   xmm2, xmm2
    cvtsi2ss xmm2, r9d
    mulss   xmm2, [rel sc_0p095]
    addss   xmm2, [rel sc_n0p34]
    lea     rsi, [rel s_mar_pan]
    movss   [rsi + r8*4], xmm2

.chk_bass_mar:
    cmp     ecx, 2
    jl      .grid_done
    test    edx, edx
    jz      .do_bass_mar
    cmp     ebp, 1
    jl      .grid_done
    cmp     ebp, 2
    jg      .grid_done
    cmp     edx, 6
    jne     .grid_done
.do_bass_mar:
    movss   xmm0, [rel sc_0p85]
    movss   xmm3, [rel sc_n0p14]
    test    edx, edx
    jz      .bvel_ok
    movss   xmm0, [rel sc_0p62]
    movss   xmm3, [rel sc_0p16]
.bvel_ok:
    mov     eax, ecx
    shl     eax, 2
    inc     eax
    lea     rsi, [rel str_hz_tbl]
    movss   xmm1, [rsi + rax*4]     ; STR_HZ[bar][1]
    movss   [rel s_mar_f0 + 8], xmm1
    movss   [rel s_mar_e1 + 8], xmm0
    movaps  xmm2, xmm0
    mulss   xmm2, [rel sc_0p36]
    movss   [rel s_mar_e2 + 8], xmm2
    movaps  xmm2, xmm0
    mulss   xmm2, [rel sc_0p12]
    movss   [rel s_mar_e3 + 8], xmm2
    movaps  xmm2, xmm0
    mulss   xmm2, [rel sc_0p80]
    movss   [rel s_mar_hit + 8], xmm2
    movss   [rel s_mar_pan + 8], xmm3
.grid_done:

    ; --- 400 Hz control block (every 120 samples) ---
    cmp     dword [rel s_ctrl_rem], 0
    jg      .ctrl_done
    mov     dword [rel s_ctrl_rem], 120

    xorps   xmm0, xmm0
    cvtsi2ss xmm0, ebx
    divss   xmm0, [rel sc_48000]
    movss   [rel s_t], xmm0

    ; 1. Symphonic Strings
    mulss   xmm0, [rel sc_0p25]
    cvttss2si r15d, xmm0            ; bar
    cmp     r15d, 16
    jle     .bar_ok
    mov     r15d, 16
.bar_ok:
    mov     ebp, r15d
    cmp     ebp, 16
    jge     .nbar_ok
    inc     ebp                     ; nbar
.nbar_ok:
    xorps   xmm1, xmm1
    cvtsi2ss xmm1, r15d
    mulss   xmm1, [rel sc_4]
    movss   xmm2, [rel s_t]
    subss   xmm2, xmm1
    movss   [rel s_bar_t], xmm2

    movss   xmm0, [rel sc_3p30]
    movss   xmm1, [rel sc_4]
    call    s_smoothf
    movss   [rel s_glide], xmm0

    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_5p1]
    call    s_sin2pi
    mulss   xmm0, [rel sc_0p0026]
    addss   xmm0, [rel sc_1]
    movss   [rel s_vib], xmm0

    xor     ecx, ecx
.str_v_loop:
    mov     eax, r15d
    shl     eax, 2
    add     eax, ecx
    lea     rsi, [rel str_hz_tbl]
    movss   xmm0, [rsi + rax*4]     ; h0
    mov     eax, ebp
    shl     eax, 2
    add     eax, ecx
    movss   xmm1, [rsi + rax*4]     ; h1
    subss   xmm1, xmm0
    mulss   xmm1, [rel s_glide]
    addss   xmm0, xmm1              ; hz
    cmp     ecx, 2
    jl      .no_vib
    mulss   xmm0, [rel s_vib]
.no_vib:
    lea     rdi, [rel s_v_hz]
    movss   [rdi + rcx*4], xmm0
    inc     ecx
    cmp     ecx, 4
    jl      .str_v_loop

    ; c_str_amp
    movss   xmm0, [rel sc_1p2]
    movss   xmm1, [rel sc_5p5]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   [rsp], xmm0

    movss   xmm0, [rel sc_14p0]
    movss   xmm1, [rel sc_38]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    mulss   xmm0, [rel sc_0p48]
    addss   xmm0, [rel sc_0p52]
    mulss   xmm0, [rsp]
    movss   [rsp], xmm0

    movss   xmm0, [rel sc_63p8]
    movss   xmm1, [rel sc_67p2]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp]
    mulss   xmm0, xmm1
    movss   [rel s_c_str_amp], xmm0

    ; c_high_amp
    movss   xmm0, [rel sc_12p0]
    movss   xmm1, [rel sc_22]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   [rsp], xmm0

    movss   xmm0, [rel sc_36]
    movss   xmm1, [rel sc_45]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    mulss   xmm0, [rel sc_0p45]
    addss   xmm0, [rel sc_0p65]
    movss   xmm1, [rsp]
    mulss   xmm1, xmm0
    movss   [rel s_c_high_amp], xmm1

    ; cut_s & c_str_fc
    movss   xmm0, [rel sc_6]
    movss   xmm1, [rel sc_20]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    mulss   xmm0, [rel sc_420]
    addss   xmm0, [rel sc_310]
    movss   [rsp], xmm0

    movss   xmm0, [rel sc_24]
    movss   xmm1, [rel sc_45]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    mulss   xmm0, [rel sc_1250]
    movss   [rsp + 4], xmm0

    movss   xmm0, [rel sc_58]
    movss   xmm1, [rel sc_66]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    mulss   xmm0, [rel sc_0p35]
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp + 4]
    mulss   xmm0, xmm1
    addss   xmm0, [rsp]             ; cut_s

    movss   xmm1, [rel sc_tau]
    mulss   xmm1, xmm0
    mulss   xmm1, [rel s_dt]
    movaps  xmm0, xmm1
    movss   xmm1, [rel sc_0p01]
    movss   xmm2, [rel sc_0p52]
    call    s_clampf
    movss   [rel s_c_str_fc], xmm0

    ; c_mar_gain
    movss   xmm0, [rel sc_1p5]
    movss   xmm1, [rel sc_3p5]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   [rsp], xmm0

    movss   xmm0, [rel sc_62p5]
    movss   xmm1, [rel sc_66p5]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp]
    mulss   xmm0, xmm1
    movss   [rel s_c_mar_gain], xmm0

    ; 2. Atlantic Rainforest Foley
    test    r14d, r14d
    jz      .ctrl_done

    xor     eax, eax
    mov     [rel s_dr_bub], eax
    mov     [rel s_dr_slap], eax
    mov     [rel s_dr_thud], eax
    mov     [rel s_dr_pan], eax
    mov     [rel s_sb_amp], eax
    mov     [rel s_sb_air], eax
    mov     [rel s_sb_pan], eax
    mov     [rel s_ci_amp], eax
    mov     [rel s_ci_pan], eax
    mov     [rel s_rs_amp], eax
    mov     [rel s_rs_pan], eax
    mov     eax, [rel sc_800]
    mov     [rel s_dr_hz], eax
    mov     eax, [rel sc_2400]
    mov     [rel s_sb_hz], eax

    xor     r15d, r15d              ; e = 0
.ev_loop:
    cmp     r15d, NUM_EVENTS
    jge     .ev_done

    mov     eax, r15d
    shl     eax, 4
    lea     rsi, [rel events_table]
    movss   xmm0, [rel s_t]
    subss   xmm0, [rsi + rax]       ; x = t - EVENTS[e].time
    xorps   xmm1, xmm1
    ucomiss xmm0, xmm1
    jb      .ev_next
    movss   [rel s_ev_x], xmm0

    mov     ebp, [rsi + rax + 4]    ; kind
    mov     ecx, [rsi + rax + 8]    ; loc
    mov     [rsp + 8], ecx
    movss   xmm1, [rsi + rax + 12]  ; amp
    movss   [rel s_ev_amp], xmm1

    xorps   xmm2, xmm2
    cvtsi2ss xmm2, ecx
    mulss   xmm2, [rel sc_0p18]
    addss   xmm2, [rel sc_n0p45]
    movss   [rel s_ev_pan], xmm2

    cmp     ebp, EV_DRIP
    je      .ev_drip
    cmp     ebp, EV_SABIA
    je      .ev_sabia
    cmp     ebp, EV_CICADA
    je      .ev_cicada
    cmp     ebp, EV_GUST
    je      .ev_gust
    jmp     .ev_next

.ev_drip:
    ucomiss xmm0, [rel sc_0p35]
    jae     .ev_next

    xorps   xmm0, xmm0
    movss   xmm1, [rel sc_0p0012]
    movss   xmm2, [rel s_ev_x]
    call    s_smoothf
    movss   [rel s_ev_atk], xmm0

    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_78]
    call    s_exp_neg
    movss   xmm1, [rel s_ev_atk]
    mulss   xmm1, xmm0
    mulss   xmm1, [rel s_ev_amp]
    mulss   xmm1, [rel sc_1p45]
    addss   xmm1, [rel s_dr_slap]
    movss   [rel s_dr_slap], xmm1

    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_46]
    call    s_exp_neg
    movss   xmm1, [rel s_ev_atk]
    mulss   xmm1, xmm0
    mulss   xmm1, [rel s_ev_amp]
    mulss   xmm1, [rel sc_1p15]
    addss   xmm1, [rel s_dr_thud]
    movss   [rel s_dr_thud], xmm1

    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_38]
    call    s_exp_neg
    movss   xmm1, [rel s_ev_atk]
    mulss   xmm1, xmm0
    mulss   xmm1, [rel s_ev_amp]
    mulss   xmm1, [rel sc_1p35]     ; b_env
    ucomiss xmm1, [rel s_dr_bub]
    jbe     .ev_next
    movss   [rel s_dr_bub], xmm1

    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_26]
    xorps   xmm1, xmm1
    movss   xmm2, [rel sc_1]
    call    s_clampf
    mulss   xmm0, [rel sc_1p65]
    addss   xmm0, [rel sc_1]
    mov     ecx, [rsp + 8]
    xorps   xmm1, xmm1
    cvtsi2ss xmm1, ecx
    mulss   xmm1, [rel sc_85]
    addss   xmm1, [rel sc_720]      ; base_b
    mulss   xmm1, xmm0
    movss   [rel s_dr_hz], xmm1
    mov     eax, [rel s_ev_pan]
    mov     [rel s_dr_pan], eax
    jmp     .ev_next

.ev_sabia:
    ucomiss xmm0, [rel sc_2p04]
    jae     .ev_next
    movss   [rel s_sb_pan], xmm2
    mulss   xmm2, [rel sc_0p08]
    addss   xmm2, [rel sc_1]
    mulss   xmm2, xmm0
    movaps  xmm4, xmm2              ; local phrase clock
    lea     rsi, [rel sabia_notes]
    xor     ebp, ebp
    mov     r8d, ecx
    shl     r8d, 10                 ; seed per caller, independent of ambient RNG
.sb_note:
    xorps   xmm0, xmm0
    test    ebp, ebp
    jz      .sb_first
    mov     edi, r8d
    call    s_rnd_u
    mulss   xmm0, [rel sc_0p015]
.sb_first:
    movzx   eax, word [rsi]
    cvtsi2ss xmm1, eax
    mulss   xmm1, [rel sc_0p001]
    addss   xmm1, xmm0
    movaps  xmm5, xmm4
    subss   xmm5, xmm1              ; age
    xorps   xmm0, xmm0
    ucomiss xmm5, xmm0
    jb      .ev_next
    movzx   eax, word [rsi + 2]
    cvtsi2ss xmm1, eax
    mulss   xmm1, [rel sc_0p001]
    ucomiss xmm5, xmm1
    jb      .sb_active
    inc     ebp
    add     r8d, 64
    add     rsi, 12
    cmp     ebp, 8
    jb      .sb_note
    jmp     .ev_next
.sb_active:
    movaps  xmm6, xmm5
    divss   xmm6, xmm1              ; normalized syllable time u
    imul    eax, [rsp + 8], 3
    add     eax, ebp
    and     eax, 7
    imul    eax, eax, 12
    lea     rdi, [rel sabia_notes]
    add     rdi, rax
    movzx   eax, word [rdi + 4]
    cvtsi2ss xmm7, eax
    movzx   eax, word [rdi + 6]
    cvtsi2ss xmm8, eax
    movzx   eax, word [rdi + 8]
    cvtsi2ss xmm9, eax
    subss   xmm9, xmm8
    subss   xmm8, xmm7
    xorps   xmm0, xmm0
    movss   xmm1, [rel sc_0p38]
    movaps  xmm2, xmm6
    call    s_smoothf
    mulss   xmm8, xmm0
    addss   xmm7, xmm8
    movss   xmm0, [rel sc_0p32]
    movss   xmm1, [rel sc_1]
    movaps  xmm2, xmm6
    call    s_smoothf
    mulss   xmm9, xmm0
    addss   xmm7, xmm9              ; two overlapping glides

    ; Smoothly interpolate independent pitch offsets at 22 Hz.
    movaps  xmm2, xmm5
    mulss   xmm2, [rel sc_22]
    cvttss2si r9d, xmm2
    cvtsi2ss xmm0, r9d
    subss   xmm2, xmm0
    xorps   xmm0, xmm0
    movss   xmm1, [rel sc_1]
    call    s_smoothf
    movaps  xmm8, xmm0
    lea     edi, [r8 + r9 + 2]
    call    s_rnd_u
    movaps  xmm9, xmm0
    lea     edi, [r8 + r9 + 3]
    call    s_rnd_u
    subss   xmm0, xmm9
    mulss   xmm0, xmm8
    addss   xmm9, xmm0
    subss   xmm9, [rel sc_0p5]
    mulss   xmm9, [rel sc_0p018]

    xorps   xmm8, xmm8
    cmp     ebp, 2
    je      .sb_trill
    cmp     ebp, 7
    jne     .sb_hz
.sb_trill:
    movss   xmm0, [rel s_ev_pan]
    mulss   xmm0, [rel sc_10]
    addss   xmm0, [rel sc_36]
    mulss   xmm0, xmm5
    call    s_sin2pi
    movaps  xmm8, xmm0
    movss   xmm0, [rel sc_0p16]
    movss   xmm1, [rel sc_0p68]
    movaps  xmm2, xmm6
    call    s_smoothf
    mulss   xmm8, xmm0
.sb_hz:
    movss   xmm0, [rel s_ev_pan]
    mulss   xmm0, [rel sc_0p14]
    addss   xmm0, [rel sc_1]
    addss   xmm0, xmm9
    movaps  xmm1, xmm8
    mulss   xmm1, [rel sc_0p015]
    addss   xmm0, xmm1
    mulss   xmm0, xmm7
    movss   [rel s_sb_hz], xmm0

    xorps   xmm0, xmm0
    movss   xmm1, [rel sc_0p008]
    movaps  xmm2, xmm5
    call    s_smoothf
    movaps  xmm7, xmm0
    movss   xmm0, [rel sc_0p52]
    movss   xmm1, [rel sc_1]
    movaps  xmm2, xmm6
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    mulss   xmm7, xmm1
    movzx   eax, word [rsi + 10]
    cvtsi2ss xmm0, eax
    mulss   xmm0, [rel sc_0p01]
    mulss   xmm7, xmm0
    mulss   xmm7, [rel s_ev_amp]
    lea     edi, [r8 + 1]
    call    s_rnd_u
    mulss   xmm0, [rel sc_0p11]
    addss   xmm0, [rel sc_0p95]
    mulss   xmm7, xmm0
    mulss   xmm6, [rel sc_0p21]
    mulss   xmm8, [rel sc_0p16]
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm6
    addss   xmm1, xmm8
    mulss   xmm7, xmm1
    movss   [rel s_sb_amp], xmm7

    movss   xmm0, [rel sc_0p002]
    movss   xmm1, [rel sc_0p018]
    movaps  xmm2, xmm5
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   [rel s_sb_air], xmm1
    jmp     .ev_next

.ev_cicada:
    ucomiss xmm0, [rel sc_3p4]
    jae     .ev_next

    mulss   xmm0, [rel sc_164]
    call    s_sin2pi                ; pulse
    xorps   xmm1, xmm1
    ucomiss xmm0, xmm1
    jbe     .pm_zero
    mulss   xmm0, xmm0
    jmp     .pm_ok
.pm_zero:
    xorps   xmm0, xmm0
.pm_ok:
    mulss   xmm0, [rel sc_0p62]
    addss   xmm0, [rel sc_0p38]
    movss   [rsp + 20], xmm0        ; 0.38 + 0.62*pm

    xorps   xmm0, xmm0
    movss   xmm1, [rel sc_0p002]
    movss   xmm2, [rel s_ev_x]
    call    s_smoothf
    movss   [rsp + 24], xmm0

    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_18]
    call    s_exp_neg
    movss   xmm1, [rel sc_0p75]
    mulss   xmm1, xmm0
    movss   [rsp + 28], xmm1

    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_0p85]
    call    s_exp_neg
    movss   xmm1, [rel sc_0p95]
    mulss   xmm1, xmm0
    addss   xmm1, [rsp + 28]

    movss   xmm0, [rsp + 24]
    mulss   xmm0, xmm1
    mulss   xmm0, [rsp + 20]
    mulss   xmm0, [rel s_ev_amp]
    addss   xmm0, [rel s_ci_amp]
    movss   [rel s_ci_amp], xmm0
    mov     eax, [rel s_ev_pan]
    mov     [rel s_ci_pan], eax
    jmp     .ev_next

.ev_gust:
    ucomiss xmm0, [rel sc_3p2]
    jae     .ev_next

    mulss   xmm0, [rel sc_19]
    call    s_sin2pi
    mulss   xmm0, [rel sc_0p32]
    addss   xmm0, [rel sc_0p68]
    movss   [rsp + 20], xmm0        ; flutter

    xorps   xmm0, xmm0
    movss   xmm1, [rel sc_0p002]
    movss   xmm2, [rel s_ev_x]
    call    s_smoothf
    movss   [rsp + 24], xmm0

    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_16]
    call    s_exp_neg
    movss   xmm1, [rel sc_1p15]
    mulss   xmm1, xmm0
    movss   [rsp + 28], xmm1

    movss   xmm0, [rel s_ev_x]
    mulss   xmm0, [rel sc_1p05]
    call    s_exp_neg
    movss   xmm1, [rel sc_0p72]
    mulss   xmm1, xmm0
    addss   xmm1, [rsp + 28]

    movss   xmm0, [rsp + 24]
    mulss   xmm0, xmm1
    mulss   xmm0, [rsp + 20]
    mulss   xmm0, [rel s_ev_amp]
    addss   xmm0, [rel s_rs_amp]
    movss   [rel s_rs_amp], xmm0

    movss   xmm0, [rel sc_n0p22]
    cmp     dword [rsp + 8], 5
    jne     .rs_pan_ok
    movss   xmm0, [rel sc_0p08]
.rs_pan_ok:
    movss   [rel s_rs_pan], xmm0

.ev_next:
    inc     r15d
    jmp     .ev_loop

.ev_done:
    mov     eax, [rel s_dr_bub]
    mov     [rel s_c_drip_bub], eax
    mov     eax, [rel s_dr_hz]
    mov     [rel s_c_drip_hz], eax
    mov     eax, [rel s_dr_slap]
    mov     [rel s_c_drip_slap], eax
    mov     eax, [rel s_dr_thud]
    mov     [rel s_c_drip_thud], eax
    mov     eax, [rel s_dr_pan]
    mov     [rel s_c_drip_pan], eax

    mov     eax, [rel s_sb_amp]
    mov     [rel s_c_sabia_amp], eax
    mov     eax, [rel s_sb_hz]
    mov     [rel s_c_sabia_hz], eax
    mov     eax, [rel s_sb_air]
    mov     [rel s_c_sabia_air], eax
    mov     eax, [rel s_sb_pan]
    mov     [rel s_c_sabia_pan], eax

    ; Background cicada shimmer
    movss   xmm0, [rel sc_18]
    movss   xmm1, [rel sc_24]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   [rsp], xmm0

    movss   xmm0, [rel sc_49]
    movss   xmm1, [rel sc_54]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp]
    mulss   xmm0, xmm1
    movss   [rsp], xmm0

    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_148]
    call    s_sin2pi
    mulss   xmm0, [rel sc_0p03]
    addss   xmm0, [rel sc_0p045]
    movss   xmm1, [rsp]
    mulss   xmm1, xmm0              ; bg_cic
    movss   xmm0, [rel s_ci_amp]
    addss   xmm0, xmm1
    movss   [rel s_c_cic_amp], xmm0

    movss   xmm0, [rel s_ci_amp]
    ucomiss xmm0, [rel sc_0p08]
    jbe     .cic_bg_pan
    mov     eax, [rel s_ci_pan]
    mov     [rel s_c_cic_pan], eax
    jmp     .cic_done
.cic_bg_pan:
    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_0p13]
    call    s_sin2pi
    movss   xmm1, [rel sc_0p35]
    mulss   xmm1, xmm0
    movss   [rel s_c_cic_pan], xmm1
.cic_done:

    ; Granular background leaf drips
    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_9]
    cvttss2si r15d, xmm0            ; d_slot
    xorps   xmm1, xmm1
    cvtsi2ss xmm1, r15d
    mulss   xmm1, [rel sc_0p1111111]
    movss   xmm0, [rel s_t]
    subss   xmm0, xmm1
    movss   [rel s_d_age], xmm0

    imul    edi, r15d, 313
    add     edi, 29
    call    s_pcg32
    mov     ebp, eax                ; dh

    movss   xmm0, [rel sc_0p4]
    movss   xmm1, [rel sc_1p8]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   [rsp], xmm0

    movss   xmm0, [rel sc_24]
    movss   xmm1, [rel sc_42]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    mulss   xmm0, [rel sc_0p82]
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp]
    mulss   xmm0, xmm1
    movss   [rsp], xmm0

    movss   xmm0, [rel sc_64]
    movss   xmm1, [rel sc_66p8]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp]
    mulss   xmm0, xmm1
    movss   [rel s_under_wet], xmm0

    xor     eax, eax
    mov     [rel s_c_micro_amp], eax
    mov     [rel s_c_micro_pan], eax
    mov     eax, [rel sc_1300]
    mov     [rel s_c_micro_hz], eax

    mov     edi, ebp
    call    s_rnd_u
    movss   xmm1, [rel sc_0p42]
    mulss   xmm1, [rel s_under_wet]
    ucomiss xmm0, xmm1
    jae     .micro_done

    xorps   xmm0, xmm0
    movss   xmm1, [rel sc_0p0015]
    movss   xmm2, [rel s_d_age]
    call    s_smoothf
    movss   [rsp], xmm0

    movss   xmm0, [rel s_d_age]
    mulss   xmm0, [rel sc_72]
    call    s_exp_neg
    movss   xmm1, [rsp]
    mulss   xmm1, xmm0
    movss   [rsp], xmm1

    lea     edi, [ebp + 1]
    call    s_rnd_u
    movss   xmm1, [rel sc_0p22]
    mulss   xmm1, xmm0
    addss   xmm1, [rel sc_0p14]
    movss   xmm0, [rsp]
    mulss   xmm0, xmm1
    movss   [rel s_c_micro_amp], xmm0

    lea     edi, [ebp + 2]
    call    s_rnd_u
    movss   xmm1, [rel sc_950]
    mulss   xmm1, xmm0
    addss   xmm1, [rel sc_1050]
    movss   [rsp], xmm1

    movss   xmm0, [rel s_d_age]
    mulss   xmm0, [rel sc_30]
    xorps   xmm1, xmm1
    movss   xmm2, [rel sc_1]
    call    s_clampf
    movss   xmm1, [rel sc_0p9]
    mulss   xmm1, xmm0
    addss   xmm1, [rel sc_1]
    movss   xmm0, [rsp]
    mulss   xmm0, xmm1
    movss   [rel s_c_micro_hz], xmm0

    lea     edi, [ebp + 3]
    call    s_rnd_u
    mulss   xmm0, [rel sc_2]
    subss   xmm0, [rel sc_1]
    mulss   xmm0, [rel sc_0p72]
    movss   [rel s_c_micro_pan], xmm0
.micro_done:

    ; Canopy breeze
    movss   xmm0, [rel sc_16]
    movss   xmm1, [rel sc_54]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_0p22]
    mulss   xmm1, xmm0
    addss   xmm1, [rel sc_0p10]     ; height_air
    movss   xmm0, [rel s_rs_amp]
    mulss   xmm0, [rel sc_0p35]
    addss   xmm1, xmm0
    movss   [rsp], xmm1

    movss   xmm0, [rel sc_0p3]
    movss   xmm1, [rel sc_2]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rsp]
    mulss   xmm1, xmm0
    movss   [rsp], xmm1

    movss   xmm0, [rel sc_65]
    movss   xmm1, [rel sc_67p5]
    movss   xmm2, [rel s_t]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp]
    mulss   xmm0, xmm1
    movss   [rel s_c_brz_amp], xmm0

    movss   xmm0, [rel s_rs_amp]
    xorps   xmm1, xmm1
    movss   xmm2, [rel sc_1p2]
    call    s_clampf
    movss   [rsp + 4], xmm0         ; clampf(rs_amp, 0, 1.2)

    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_0p08]
    call    s_sin2pi
    movss   xmm1, [rel sc_130]
    mulss   xmm1, xmm0
    addss   xmm1, [rel sc_310]
    movss   xmm2, [rel sc_260]
    mulss   xmm2, [rsp + 4]
    addss   xmm1, xmm2              ; bf1
    movss   xmm0, [rel sc_tau]
    mulss   xmm0, xmm1
    mulss   xmm0, [rel s_dt]
    movss   xmm1, [rel sc_0p008]
    movss   xmm2, [rel sc_0p38]
    call    s_clampf
    movss   [rel s_c_brz_f1], xmm0

    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_0p11]
    addss   xmm0, [rel sc_0p25]
    call    s_sin2pi
    movss   xmm1, [rel sc_320]
    mulss   xmm1, xmm0
    addss   xmm1, [rel sc_880]
    movss   xmm2, [rel sc_520]
    mulss   xmm2, [rsp + 4]
    addss   xmm1, xmm2              ; bf2
    movss   xmm0, [rel sc_tau]
    mulss   xmm0, xmm1
    mulss   xmm0, [rel s_dt]
    movss   xmm1, [rel sc_0p015]
    movss   xmm2, [rel sc_0p48]
    call    s_clampf
    movss   [rel s_c_brz_f2], xmm0

    movss   xmm0, [rel s_t]
    mulss   xmm0, [rel sc_0p06]
    call    s_sin2pi
    movss   xmm1, [rel sc_0p28]
    mulss   xmm1, xmm0
    movss   [rel s_c_brz_pan], xmm1

    mov     eax, [rel s_rs_amp]
    mov     [rel s_c_rustle_amp], eax
    mov     eax, [rel s_rs_pan]
    mov     [rel s_c_rustle_pan], eax

.ctrl_done:
    dec     dword [rel s_ctrl_rem]

    ; --- Sample-rate synthesis (48 kHz) ---
    mov     edi, [rel s_rng]
    call    s_pcg32
    mov     [rel s_rng], eax
    xorps   xmm0, xmm0
    cvtsi2ss xmm0, eax
    mulss   xmm0, [rel sc_4p65e10]
    movss   [rel s_w], xmm0         ; w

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
    mulss   xmm0, [rel sc_pkw]
    addss   xmm1, xmm0
    mulss   xmm1, [rel sc_0p18]
    movss   [rel s_pink], xmm1      ; pink

    ; 1. Warm Symphonic Strings
    xorps   xmm5, xmm5
    movss   [rsp], xmm5             ; st_l
    movss   [rsp + 4], xmm5         ; st_r
    xor     r15d, r15d              ; v = 0
.sr_v_loop:
    lea     rsi, [rel s_v_hz]
    movss   xmm0, [rsi + r15*4]
    mulss   xmm0, [rel s_dt]
    movss   [rsp + 8], xmm0         ; base_f

    cmp     r15d, 0
    jne     .vg1
    movss   xmm0, [rel sc_0p082]
    jmp     .vg_ok
.vg1:
    cmp     r15d, 1
    jne     .vg2
    movss   xmm0, [rel sc_0p076]
    jmp     .vg_ok
.vg2:
    cmp     r15d, 2
    jne     .vg3
    movss   xmm0, [rel sc_0p068]
    mulss   xmm0, [rel s_c_high_amp]
    jmp     .vg_ok
.vg3:
    movss   xmm0, [rel sc_0p062]
    mulss   xmm0, [rel s_c_high_amp]
.vg_ok:
    movss   [rsp + 12], xmm0        ; vgain

    xor     ebp, ebp                ; o = 0
.sr_o_loop:
    mov     eax, r15d
    imul    eax, eax, 3
    add     eax, ebp
    mov     [rsp + 16], eax
    lea     rsi, [rel s_v_ph]
    lea     rdi, [rel detune_tbl]
    movss   xmm0, [rsp + 8]
    mulss   xmm0, [rdi + rbp*4]
    addss   xmm0, [rsi + rax*4]     ; p
    ucomiss xmm0, [rel sc_1]
    jb      .ph_ok
    subss   xmm0, [rel sc_1]
.ph_ok:
    movss   [rsi + rax*4], xmm0
    movss   [rsp + 20], xmm0        ; p

    call    s_warm_saw
    movss   [rsp + 24], xmm0        ; s

    test    r15d, r15d
    jnz     .v_upper
    movss   xmm0, [rsp + 20]
    call    s_sin2pi
    movss   xmm1, [rel sc_0p58]
    mulss   xmm1, xmm0
    movss   xmm2, [rel sc_0p42]
    mulss   xmm2, [rsp + 24]
    addss   xmm1, xmm2              ; sig
    jmp     .sig_ok
.v_upper:
    movss   xmm1, [rel s_w]
    mulss   xmm1, [rel sc_0p014]
    movss   xmm0, [rsp + 24]
    addss   xmm0, xmm1
    movaps  xmm1, xmm0              ; sig
.sig_ok:
    lea     rdi, [rel pan_l_tbl]
    movss   xmm2, [rdi + rbp*4]     ; pan_l
    test    r15d, 1
    jz      .pan_ok
    movss   xmm3, [rel sc_1]
    subss   xmm3, xmm2
    movaps  xmm2, xmm3
.pan_ok:
    movss   xmm3, [rel sc_1]
    subss   xmm3, xmm2              ; 1 - pan_l
    mulss   xmm1, [rsp + 12]        ; sig * vgain
    movaps  xmm4, xmm1
    mulss   xmm4, xmm2
    addss   xmm4, [rsp]
    movss   [rsp], xmm4
    mulss   xmm1, xmm3
    addss   xmm1, [rsp + 4]
    movss   [rsp + 4], xmm1

    inc     ebp
    cmp     ebp, 3
    jl      .sr_o_loop
    inc     r15d
    cmp     r15d, 4
    jl      .sr_v_loop

    movss   xmm0, [rsp]
    mulss   xmm0, [rel s_c_str_amp]
    subss   xmm0, [rel s_str_lp_l]
    movss   xmm1, [rel s_c_str_fc]
    mulss   xmm1, xmm0
    addss   xmm1, [rel s_str_lp_l]
    movss   [rel s_str_lp_l], xmm1

    movss   xmm0, [rsp + 4]
    mulss   xmm0, [rel s_c_str_amp]
    subss   xmm0, [rel s_str_lp_r]
    movss   xmm1, [rel s_c_str_fc]
    mulss   xmm1, xmm0
    addss   xmm1, [rel s_str_lp_r]
    movss   [rel s_str_lp_r], xmm1

    ; 2. Rosewood Marimba
    movss   xmm0, [rel s_pink]
    subss   xmm0, [rel s_mal_lp]
    movss   xmm1, [rel sc_0p22]
    mulss   xmm1, xmm0
    addss   xmm1, [rel s_mal_lp]
    movss   [rel s_mal_lp], xmm1
    movss   xmm0, [rel s_pink]
    subss   xmm0, xmm1
    movss   [rel s_mal_noise], xmm0

    xorps   xmm0, xmm0
    movss   [rsp], xmm0             ; mar_l
    movss   [rsp + 4], xmm0         ; mar_r
    xor     r15d, r15d              ; m = 0
.mar_loop:
    lea     rsi, [rel s_mar_e1]
    movss   xmm0, [rsi + r15*4]
    ucomiss xmm0, [rel sc_1e5]
    jbe     .mar_next

    lea     rsi, [rel s_mar_f0]
    movss   xmm0, [rsi + r15*4]
    mulss   xmm0, [rel s_dt]
    movss   [rsp + 8], xmm0         ; f_dt

    lea     rsi, [rel s_mar_ph1]
    movss   xmm1, [rsi + r15*4]
    addss   xmm1, xmm0
    ucomiss xmm1, [rel sc_1]
    jb      .mp1_ok
    subss   xmm1, [rel sc_1]
.mp1_ok:
    movss   [rsi + r15*4], xmm1
    movss   [rsp + 12], xmm1        ; p1

    movss   xmm0, [rsp + 8]
    mulss   xmm0, [rel sc_3p98]
    lea     rsi, [rel s_mar_ph2]
    addss   xmm0, [rsi + r15*4]
.mp2_wrap:
    ucomiss xmm0, [rel sc_1]
    jb      .mp2_ok
    subss   xmm0, [rel sc_1]
    jmp     .mp2_wrap
.mp2_ok:
    movss   [rsi + r15*4], xmm0
    movss   [rsp + 16], xmm0        ; p2

    movss   xmm0, [rsp + 8]
    mulss   xmm0, [rel sc_9p20]
    lea     rsi, [rel s_mar_ph3]
    addss   xmm0, [rsi + r15*4]
.mp3_wrap:
    ucomiss xmm0, [rel sc_1]
    jb      .mp3_ok
    subss   xmm0, [rel sc_1]
    jmp     .mp3_wrap
.mp3_ok:
    movss   [rsi + r15*4], xmm0
    movss   [rsp + 20], xmm0        ; p3

    lea     rsi, [rel s_mar_e1]
    movss   xmm0, [rsi + r15*4]
    mulss   xmm0, [rel sc_0p999964]
    movss   [rsi + r15*4], xmm0

    lea     rsi, [rel s_mar_e2]
    movss   xmm0, [rsi + r15*4]
    mulss   xmm0, [rel sc_0p999780]
    movss   [rsi + r15*4], xmm0

    lea     rsi, [rel s_mar_e3]
    movss   xmm0, [rsi + r15*4]
    mulss   xmm0, [rel sc_0p998850]
    movss   [rsi + r15*4], xmm0

    lea     rsi, [rel s_mar_hit]
    movss   xmm0, [rsi + r15*4]
    mulss   xmm0, [rel sc_0p994500]
    movss   [rsi + r15*4], xmm0

    movss   xmm0, [rsp + 12]
    call    s_sin2pi
    lea     rsi, [rel s_mar_e1]
    mulss   xmm0, [rsi + r15*4]
    movss   [rsp + 24], xmm0

    movss   xmm0, [rsp + 16]
    call    s_sin2pi
    lea     rsi, [rel s_mar_e2]
    mulss   xmm0, [rsi + r15*4]
    addss   xmm0, [rsp + 24]
    movss   [rsp + 24], xmm0

    movss   xmm0, [rsp + 20]
    call    s_sin2pi
    lea     rsi, [rel s_mar_e3]
    mulss   xmm0, [rsi + r15*4]
    addss   xmm0, [rsp + 24]

    lea     rsi, [rel s_mar_hit]
    movss   xmm1, [rel s_mal_noise]
    mulss   xmm1, [rsi + r15*4]
    mulss   xmm1, [rel sc_0p42]
    addss   xmm0, xmm1              ; bar_sig

    movss   xmm1, [rel sc_0p185]
    cmp     r15d, 2
    jne     .mg_ok
    movss   xmm1, [rel sc_0p21]
.mg_ok:
    mulss   xmm1, [rel s_c_mar_gain]; g
    mulss   xmm0, xmm1              ; bar_sig * g

    lea     rsi, [rel s_mar_pan]
    movss   xmm2, [rel sc_0p38]
    mulss   xmm2, [rsi + r15*4]
    movss   xmm3, [rel sc_0p5]
    subss   xmm3, xmm2
    movaps  xmm4, xmm0
    mulss   xmm4, xmm3
    addss   xmm4, [rsp]
    movss   [rsp], xmm4

    movss   xmm3, [rel sc_0p5]
    addss   xmm3, xmm2
    mulss   xmm0, xmm3
    addss   xmm0, [rsp + 4]
    movss   [rsp + 4], xmm0

.mar_next:
    inc     r15d
    cmp     r15d, 3
    jl      .mar_loop

    movss   xmm0, [rel s_str_lp_l]
    mulss   xmm0, [rel sc_1p24]
    addss   xmm0, [rsp]
    movss   [rel s_mus_l], xmm0

    movss   xmm0, [rel s_str_lp_r]
    mulss   xmm0, [rel sc_1p24]
    addss   xmm0, [rsp + 4]
    movss   [rel s_mus_r], xmm0

    ; 3. Atlantic Rainforest Foley
    xorps   xmm0, xmm0
    movss   [rel s_sfx_l], xmm0
    movss   [rel s_sfx_r], xmm0
    test    r14d, r14d
    jz      .sfx_done

    ; A. Focal raindrop
    movss   xmm0, [rel s_c_drip_bub]
    ucomiss xmm0, [rel sc_1e4]
    ja      .do_drip_sr
    movss   xmm0, [rel s_c_drip_slap]
    ucomiss xmm0, [rel sc_1e4]
    jbe     .chk_micro_sr
.do_drip_sr:
    movss   xmm0, [rel s_c_drip_hz]
    mulss   xmm0, [rel s_dt]
    addss   xmm0, [rel s_drip_ph]
    ucomiss xmm0, [rel sc_1]
    jb      .dph_ok
    subss   xmm0, [rel sc_1]
.dph_ok:
    movss   [rel s_drip_ph], xmm0
    call    s_sin2pi
    mulss   xmm0, [rel s_c_drip_bub]
    mulss   xmm0, [rel sc_0p28]
    movss   [rsp], xmm0

    movss   xmm0, [rel sc_135]
    mulss   xmm0, [rel s_dt]
    addss   xmm0, [rel s_thud_ph]
    ucomiss xmm0, [rel sc_1]
    jb      .tph_ok
    subss   xmm0, [rel sc_1]
.tph_ok:
    movss   [rel s_thud_ph], xmm0
    call    s_sin2pi
    mulss   xmm0, [rel s_c_drip_thud]
    mulss   xmm0, [rel sc_0p22]
    addss   xmm0, [rsp]

    movss   xmm1, [rel s_pink]
    mulss   xmm1, [rel sc_0p9]
    movss   xmm2, [rel s_w]
    mulss   xmm2, [rel sc_0p35]
    addss   xmm1, xmm2
    mulss   xmm1, [rel s_c_drip_slap]
    mulss   xmm1, [rel sc_0p30]
    addss   xmm0, xmm1              ; dr

    movss   xmm2, [rel sc_0p38]
    mulss   xmm2, [rel s_c_drip_pan]
    movss   xmm3, [rel sc_0p5]
    subss   xmm3, xmm2
    movaps  xmm4, xmm0
    mulss   xmm4, xmm3
    addss   xmm4, [rel s_sfx_l]
    movss   [rel s_sfx_l], xmm4

    movss   xmm3, [rel sc_0p5]
    addss   xmm3, xmm2
    mulss   xmm0, xmm3
    addss   xmm0, [rel s_sfx_r]
    movss   [rel s_sfx_r], xmm0

.chk_micro_sr:
    movss   xmm0, [rel s_c_micro_amp]
    ucomiss xmm0, [rel sc_1e4]
    jbe     .chk_sabia_sr
    movss   xmm0, [rel s_c_micro_hz]
    mulss   xmm0, [rel s_dt]
    addss   xmm0, [rel s_micro_ph]
    ucomiss xmm0, [rel sc_1]
    jb      .mph_ok
    subss   xmm0, [rel sc_1]
.mph_ok:
    movss   [rel s_micro_ph], xmm0
    call    s_sin2pi
    mulss   xmm0, [rel sc_0p52]
    movss   xmm1, [rel s_mal_noise]
    mulss   xmm1, [rel sc_0p85]
    addss   xmm0, xmm1
    mulss   xmm0, [rel s_c_micro_amp]
    mulss   xmm0, [rel sc_0p28]     ; md

    movss   xmm2, [rel sc_0p42]
    mulss   xmm2, [rel s_c_micro_pan]
    movss   xmm3, [rel sc_0p5]
    subss   xmm3, xmm2
    movaps  xmm4, xmm0
    mulss   xmm4, xmm3
    addss   xmm4, [rel s_sfx_l]
    movss   [rel s_sfx_l], xmm4

    movss   xmm3, [rel sc_0p5]
    addss   xmm3, xmm2
    mulss   xmm0, xmm3
    addss   xmm0, [rel s_sfx_r]
    movss   [rel s_sfx_r], xmm0

.chk_sabia_sr:
    xorps   xmm4, xmm4
    movss   xmm5, [rel s_pressure]
    movss   xmm0, [rel s_c_sabia_amp]
    ucomiss xmm0, xmm4
    ja      .sb_voice
    ucomiss xmm5, [rel sc_1e5]
    ja      .sb_voice
    movss   [rel s_pressure], xmm4
    movss   [rel s_air_fast], xmm4
    movss   [rel s_air_slow], xmm4
    movss   [rel s_air_lp], xmm4
    jmp     .sb_echo
.sb_voice:
    ; Smooth 400 Hz controls at sample rate. Start each syllable at its own pitch.
    movss   xmm6, [rel s_pitch]
    ucomiss xmm5, xmm4
    jne     .sb_attack
    movss   xmm6, [rel s_c_sabia_hz]
.sb_attack:
    movaps  xmm1, xmm0
    subss   xmm1, xmm5
    mulss   xmm1, [rel sc_0p03]
    addss   xmm5, xmm1
    movss   [rel s_pressure], xmm5
    ucomiss xmm0, xmm4
    jbe     .sb_phases
    movss   xmm1, [rel s_c_sabia_hz]
    subss   xmm1, xmm6
    mulss   xmm1, [rel sc_0p018]
    addss   xmm6, xmm1
    movss   [rel s_pitch], xmm6
.sb_phases:
    mulss   xmm6, [rel s_dt]
    movss   xmm7, [rel s_sabia_phc]
    addss   xmm7, xmm6
    ucomiss xmm7, [rel sc_1]
    jb      .sb_secondary
    subss   xmm7, [rel sc_1]
.sb_secondary:
    movss   [rel s_sabia_phc], xmm7
    mulss   xmm6, [rel sc_1p004]
    addss   xmm6, [rel s_sabia_ph2]
    ucomiss xmm6, [rel sc_1]
    jb      .sb_tone
    subss   xmm6, [rel sc_1]
.sb_tone:
    movss   [rel s_sabia_ph2], xmm6
    movaps  xmm0, xmm6
    call    s_sin2pi
    mulss   xmm0, [rel sc_0p12]
    movaps  xmm4, xmm0
    movaps  xmm0, xmm7
    call    s_sin2pi
    addss   xmm4, xmm0
    ; Harmonics fall faster than the fundamental with falling pressure.
    movaps  xmm0, xmm7
    mulss   xmm0, [rel sc_2]
    call    s_sin2pi
    mulss   xmm0, [rel sc_0p16]
    movaps  xmm6, xmm0
    movaps  xmm0, xmm7
    mulss   xmm0, [rel sc_3]
    call    s_sin2pi
    movaps  xmm1, xmm5
    mulss   xmm1, [rel sc_0p06]
    mulss   xmm0, xmm1
    addss   xmm6, xmm0
    mulss   xmm6, xmm5
    addss   xmm4, xmm6

    ; Difference of two lowpasses, gated by the initial breath.
    movss   xmm0, [rel s_w]
    movaps  xmm1, xmm0
    subss   xmm0, [rel s_air_fast]
    mulss   xmm0, [rel sc_0p65]
    addss   xmm0, [rel s_air_fast]
    movss   [rel s_air_fast], xmm0
    subss   xmm1, [rel s_air_slow]
    mulss   xmm1, [rel sc_0p21]
    addss   xmm1, [rel s_air_slow]
    movss   [rel s_air_slow], xmm1
    subss   xmm0, xmm1
    movss   xmm1, [rel s_c_sabia_air]
    mulss   xmm1, [rel sc_0p29]
    mulss   xmm0, xmm1
    addss   xmm4, xmm0
    mulss   xmm4, xmm5

    ; Outer callers recede into the canopy.
    movss   xmm0, [rel s_c_sabia_pan]
    mulss   xmm0, [rel sc_4]
    mulss   xmm0, [rel s_c_sabia_pan]
    movaps  xmm1, xmm0
    mulss   xmm1, [rel sc_0p38]
    movss   xmm2, [rel sc_0p68]
    subss   xmm2, xmm1
    subss   xmm4, [rel s_air_lp]
    mulss   xmm4, xmm2
    addss   xmm4, [rel s_air_lp]
    movss   [rel s_air_lp], xmm4
    mulss   xmm0, [rel sc_0p04]
    movss   xmm1, [rel sc_0p21]
    subss   xmm1, xmm0
    mulss   xmm4, xmm1
.sb_echo:
    ; Two early paths before the shared Householder FDN. Write even in rests.
    lea     rsi, [rel s_bird_echo]
    mov     eax, ebx
    and     eax, 2047
    movss   [rsi + rax*4], xmm4
    movss   xmm2, [rel s_c_sabia_pan]
    mulss   xmm2, [rel sc_0p36]
    movss   xmm3, [rel sc_0p5]
    subss   xmm3, xmm2
    mulss   xmm3, xmm4
    lea     eax, [rbx - 659]
    and     eax, 2047
    movss   xmm0, [rsi + rax*4]
    mulss   xmm0, [rel sc_0p11]
    addss   xmm3, xmm0
    addss   xmm3, [rel s_sfx_l]
    movss   [rel s_sfx_l], xmm3
    addss   xmm2, [rel sc_0p5]
    mulss   xmm2, xmm4
    lea     eax, [rbx - 1249]
    and     eax, 2047
    movss   xmm0, [rsi + rax*4]
    mulss   xmm0, [rel sc_0p095]
    addss   xmm2, xmm0
    addss   xmm2, [rel s_sfx_r]
    movss   [rel s_sfx_r], xmm2

.chk_cic_sr:
    movss   xmm0, [rel s_c_cic_amp]
    ucomiss xmm0, [rel sc_1e4]
    jbe     .do_brz_sr
    movss   xmm0, [rel s_w]
    mulss   xmm0, [rel s_c_cic_amp] ; cex

    movss   xmm1, [rel s_cic_lp1]
    mulss   xmm1, [rel sc_0p14]
    movaps  xmm2, xmm0
    subss   xmm2, xmm1
    subss   xmm2, [rel s_cic_bp1]
    movss   xmm3, [rel sc_0p55]
    mulss   xmm3, xmm2
    addss   xmm3, [rel s_cic_lp1]
    movss   [rel s_cic_lp1], xmm3
    movss   xmm2, [rel sc_0p55]
    mulss   xmm2, xmm3
    addss   xmm2, [rel s_cic_bp1]
    movss   [rel s_cic_bp1], xmm2

    movss   xmm1, [rel s_cic_lp2]
    mulss   xmm1, [rel sc_0p14]
    movaps  xmm2, xmm0
    subss   xmm2, xmm1
    subss   xmm2, [rel s_cic_bp2]
    movss   xmm4, [rel sc_0p72]
    mulss   xmm4, xmm2
    addss   xmm4, [rel s_cic_lp2]
    movss   [rel s_cic_lp2], xmm4
    movss   xmm2, [rel sc_0p72]
    mulss   xmm2, xmm4
    addss   xmm2, [rel s_cic_bp2]
    movss   [rel s_cic_bp2], xmm2

    mulss   xmm3, [rel sc_0p6]
    mulss   xmm4, [rel sc_0p4]
    addss   xmm3, xmm4
    mulss   xmm3, [rel sc_0p25]     ; csig

    movss   xmm2, [rel sc_0p38]
    mulss   xmm2, [rel s_c_cic_pan]
    movss   xmm0, [rel sc_0p5]
    subss   xmm0, xmm2
    mulss   xmm0, xmm3
    addss   xmm0, [rel s_sfx_l]
    movss   [rel s_sfx_l], xmm0

    movss   xmm0, [rel sc_0p5]
    addss   xmm0, xmm2
    mulss   xmm0, xmm3
    addss   xmm0, [rel s_sfx_r]
    movss   [rel s_sfx_r], xmm0

.do_brz_sr:
    movss   xmm0, [rel s_pink]
    subss   xmm0, [rel s_brz_lp1]
    movss   xmm1, [rel s_c_brz_f1]
    mulss   xmm1, xmm0
    addss   xmm1, [rel s_brz_lp1]
    movss   [rel s_brz_lp1], xmm1

    movaps  xmm0, xmm1
    subss   xmm0, [rel s_brz_bp1]
    movss   xmm2, [rel s_c_brz_f1]
    mulss   xmm2, xmm0
    addss   xmm2, [rel s_brz_bp1]
    movss   [rel s_brz_bp1], xmm2

    movss   xmm0, [rel s_pink]
    subss   xmm0, [rel s_brz_lp2]
    movss   xmm3, [rel s_c_brz_f2]
    mulss   xmm3, xmm0
    addss   xmm3, [rel s_brz_lp2]
    movss   [rel s_brz_lp2], xmm3

    movaps  xmm0, xmm3
    subss   xmm0, [rel s_brz_bp2]
    movss   xmm4, [rel s_c_brz_f2]
    mulss   xmm4, xmm0
    addss   xmm4, [rel s_brz_bp2]
    movss   [rel s_brz_bp2], xmm4

    subss   xmm1, xmm2
    mulss   xmm1, [rel sc_1p35]
    subss   xmm3, xmm4
    mulss   xmm3, [rel sc_0p95]
    addss   xmm1, xmm3
    mulss   xmm1, [rel s_c_brz_amp]
    mulss   xmm1, [rel sc_0p55]     ; bsig

    movss   xmm2, [rel sc_0p32]
    mulss   xmm2, [rel s_c_brz_pan]
    movss   xmm0, [rel sc_0p5]
    subss   xmm0, xmm2
    mulss   xmm0, xmm1
    addss   xmm0, [rel s_sfx_l]
    movss   [rel s_sfx_l], xmm0

    movss   xmm0, [rel sc_0p5]
    addss   xmm0, xmm2
    mulss   xmm0, xmm1
    addss   xmm0, [rel s_sfx_r]
    movss   [rel s_sfx_r], xmm0

    movss   xmm0, [rel s_c_rustle_amp]
    ucomiss xmm0, [rel sc_1e4]
    jbe     .sfx_done

    movss   xmm0, [rel s_w]
    subss   xmm0, [rel s_leaf_lp]
    movss   xmm1, [rel sc_0p34]
    mulss   xmm1, xmm0
    addss   xmm1, [rel s_leaf_lp]
    movss   [rel s_leaf_lp], xmm1

    movss   xmm0, [rel s_w]
    subss   xmm0, xmm1
    mulss   xmm0, [rel sc_0p42]
    movss   xmm2, [rel s_pink]
    mulss   xmm2, [rel sc_0p85]
    addss   xmm0, xmm2
    mulss   xmm0, [rel s_c_rustle_amp]
    mulss   xmm0, [rel sc_0p28]     ; rsig

    movss   xmm2, [rel sc_0p36]
    mulss   xmm2, [rel s_c_rustle_pan]
    movss   xmm3, [rel sc_0p5]
    subss   xmm3, xmm2
    movaps  xmm4, xmm0
    mulss   xmm4, xmm3
    addss   xmm4, [rel s_sfx_l]
    movss   [rel s_sfx_l], xmm4

    movss   xmm3, [rel sc_0p5]
    addss   xmm3, xmm2
    mulss   xmm0, xmm3
    addss   xmm0, [rel s_sfx_r]
    movss   [rel s_sfx_r], xmm0

.sfx_done:
    ; 4. 4-line Householder FDN stereo reverb
    movss   xmm5, [rel s_mus_l]
    addss   xmm5, [rel s_sfx_l]     ; in_l
    movss   xmm6, [rel s_mus_r]
    addss   xmm6, [rel s_sfx_r]     ; in_r

    mov     eax, [rel s_i0]
    lea     rsi, [rel s_rb0]
    movss   xmm0, [rsi + rax*4]     ; t0
    mov     ecx, [rel s_i1]
    lea     rsi, [rel s_rb1]
    movss   xmm1, [rsi + rcx*4]     ; t1
    mov     edx, [rel s_i2]
    lea     rsi, [rel s_rb2]
    movss   xmm2, [rsi + rdx*4]     ; t2
    mov     r8d, [rel s_i3]
    lea     rsi, [rel s_rb3]
    movss   xmm3, [rsi + r8*4]      ; t3

    movss   [rsp], xmm0
    movss   [rsp + 4], xmm1
    movss   [rsp + 8], xmm2
    movss   [rsp + 12], xmm3

    subss   xmm0, [rel s_rd0]
    movss   xmm4, [rel sc_0p36]
    mulss   xmm4, xmm0
    addss   xmm4, [rel s_rd0]
    movss   [rel s_rd0], xmm4

    subss   xmm1, [rel s_rd1]
    movss   xmm7, [rel sc_0p36]
    mulss   xmm7, xmm1
    addss   xmm7, [rel s_rd1]
    movss   [rel s_rd1], xmm7

    subss   xmm2, [rel s_rd2]
    movss   xmm0, [rel sc_0p36]
    mulss   xmm0, xmm2
    addss   xmm0, [rel s_rd2]
    movss   [rel s_rd2], xmm0

    subss   xmm3, [rel s_rd3]
    movss   xmm1, [rel sc_0p36]
    mulss   xmm1, xmm3
    addss   xmm1, [rel s_rd3]
    movss   [rel s_rd3], xmm1

    movaps  xmm2, xmm4
    addss   xmm2, xmm7
    addss   xmm2, xmm0
    addss   xmm2, xmm1
    mulss   xmm2, [rel sc_0p5]      ; hsum

    ; rb0[i0] = in_l * 0.29 + (hsum - rd0) * 0.918
    movaps  xmm3, xmm5
    mulss   xmm3, [rel sc_0p29]
    movaps  xmm1, xmm2
    subss   xmm1, xmm4
    mulss   xmm1, [rel sc_0p918]
    addss   xmm3, xmm1
    lea     rsi, [rel s_rb0]
    movss   [rsi + rax*4], xmm3

    ; rb1[i1] = in_r * 0.29 + (hsum - rd1) * 0.918
    movaps  xmm3, xmm6
    mulss   xmm3, [rel sc_0p29]
    movaps  xmm1, xmm2
    subss   xmm1, xmm7
    mulss   xmm1, [rel sc_0p918]
    addss   xmm3, xmm1
    lea     rsi, [rel s_rb1]
    movss   [rsi + rcx*4], xmm3

    ; rb2[i2] = in_l * 0.23 + (hsum - rd2) * 0.918
    movaps  xmm3, xmm5
    mulss   xmm3, [rel sc_0p23]
    movaps  xmm1, xmm2
    subss   xmm1, xmm0
    mulss   xmm1, [rel sc_0p918]
    addss   xmm3, xmm1
    lea     rsi, [rel s_rb2]
    movss   [rsi + rdx*4], xmm3

    ; rb3[i3] = in_r * 0.23 + (hsum - rd3) * 0.918
    movaps  xmm3, xmm6
    mulss   xmm3, [rel sc_0p23]
    movaps  xmm1, xmm2
    subss   xmm1, [rel s_rd3]
    mulss   xmm1, [rel sc_0p918]
    addss   xmm3, xmm1
    lea     rsi, [rel s_rb3]
    movss   [rsi + r8*4], xmm3

    inc     eax
    cmp     eax, FDN_D0
    jl      .i0_ok
    xor     eax, eax
.i0_ok:
    mov     [rel s_i0], eax

    inc     ecx
    cmp     ecx, FDN_D1
    jl      .i1_ok
    xor     ecx, ecx
.i1_ok:
    mov     [rel s_i1], ecx

    inc     edx
    cmp     edx, FDN_D2
    jl      .i2_ok
    xor     edx, edx
.i2_ok:
    mov     [rel s_i2], edx

    inc     r8d
    cmp     r8d, FDN_D3
    jl      .i3_ok
    xor     r8d, r8d
.i3_ok:
    mov     [rel s_i3], r8d

    ; mix_l, mix_r
    mulss   xmm5, [rel sc_0p80]
    movss   xmm0, [rsp]
    addss   xmm0, [rsp + 8]
    mulss   xmm0, [rel sc_0p29]
    addss   xmm5, xmm0              ; mix_l

    mulss   xmm6, [rel sc_0p80]
    movss   xmm1, [rsp + 4]
    addss   xmm1, [rsp + 12]
    mulss   xmm1, [rel sc_0p29]
    addss   xmm6, xmm1              ; mix_r

    ; 5. DC blocker, master fade, soft limiter & 120 ms silent tail
    movaps  xmm0, xmm5
    subss   xmm0, [rel s_dc_xl]
    movss   xmm1, [rel sc_0p9993]
    mulss   xmm1, [rel s_dc_yl]
    addss   xmm0, xmm1              ; yl
    movss   [rel s_dc_xl], xmm5
    movss   [rel s_dc_yl], xmm0
    movss   [rsp], xmm0

    movaps  xmm0, xmm6
    subss   xmm0, [rel s_dc_xr]
    movss   xmm1, [rel sc_0p9993]
    mulss   xmm1, [rel s_dc_yr]
    addss   xmm0, xmm1              ; yr
    movss   [rel s_dc_xr], xmm6
    movss   [rel s_dc_yr], xmm0
    movss   [rsp + 4], xmm0

    xorps   xmm2, xmm2
    cvtsi2ss xmm2, ebx
    divss   xmm2, [rel sc_48000]
    movss   [rsp + 8], xmm2         ; tf

    xorps   xmm0, xmm0
    movss   xmm1, [rel sc_0p35]
    call    s_smoothf
    movss   [rsp + 12], xmm0

    movss   xmm0, [rel sc_66]
    movss   xmm1, [rel sc_67p85]
    movss   xmm2, [rsp + 8]
    call    s_smoothf
    movss   xmm1, [rel sc_1]
    subss   xmm1, xmm0
    movss   xmm0, [rsp + 12]
    mulss   xmm0, xmm1              ; env

    cmp     ebx, (AUDIO_TOTAL_FRAMES - 5760)
    jb      .env_ready
    movss   [rsp + 12], xmm0
    mov     eax, (AUDIO_TOTAL_FRAMES - 4800)
    sub     eax, ebx
    xorps   xmm0, xmm0
    cvtsi2ss xmm0, eax
    mulss   xmm0, [rel s_inv960]
    xorps   xmm1, xmm1
    movss   xmm2, [rel sc_1]
    call    s_clampf
    movss   xmm1, [rsp + 12]
    mulss   xmm1, xmm0
    movaps  xmm0, xmm1
.env_ready:
    movss   [rsp + 12], xmm0        ; env

    movss   xmm0, [rsp]
    mulss   xmm0, [rel sc_1p82]
    call    s_soft_tanh
    mulss   xmm0, [rel sc_0p865]
    mulss   xmm0, [rsp + 12]
    movss   [r12 + rbx*8], xmm0

    movss   xmm0, [rsp + 4]
    mulss   xmm0, [rel sc_1p82]
    call    s_soft_tanh
    mulss   xmm0, [rel sc_0p865]
    mulss   xmm0, [rsp + 12]
    movss   [r12 + rbx*8 + 4], xmm0

    inc     ebx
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
